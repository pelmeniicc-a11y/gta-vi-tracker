import {validField,readBackup} from '../../lib/gta/save.mjs';
const endpoint='/api/gta-vi/progress';
const valueOf=row=>JSON.parse(row.value);
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const transact=(db,fn)=>new Promise((resolve,reject)=>{
  const tx=db.transaction('cells','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Save interrupted'));
  fn(tx.objectStore('cells'));
});
export async function connect(onChange, onNotice, aliases={}) {
  const identity=await fetch(endpoint,{cache:'no-store'});
  if(!identity.ok && identity.status!==401) throw Error('Cannot open your saves. Reload to retry.');
  const cloud=identity.ok, initial=cloud?await identity.json():{scope:'guest',rows:[]};
  const open=indexedDB.open('pelmeniicc.gta.v1.'+initial.scope,1);
  open.onupgradeneeded=()=>open.result.createObjectStore('cells',{keyPath:['profile','key']});
  const db=await request(open);
  const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('gta.'+initial.scope):null;
  let closed=false, busy=false, again=false;
  async function snapshot(){
    if(closed)return;
    const rows=await request(db.transaction('cells').objectStore('cells').getAll());
    const profiles=Object.create(null);
    for(const r of rows){profiles[r.profile]??=Object.create(null);profiles[r.profile][r.key]=r.value;}
    onChange({profiles,cloud,pending:rows.filter(r=>r.pending).length,conflicts:rows.filter(r=>r.conflict),scope:initial.scope});
  }
  async function merge(remote){
    await transact(db,store=>{for(const r of remote){const q=store.get([r.profile,r.key]);q.onsuccess=()=>{if(!q.result?.pending)store.put({...r,value:valueOf(r),pending:false});};}});
  }
  async function write(profile,fields,onlyNew=false){
    if(!Object.entries(fields).every(([k,v])=>validField(k,v))) throw Error('Invalid profile change.');
    await transact(db,store=>{for(const [key,value] of Object.entries(fields)){
      const q=store.get([profile,key]);q.onsuccess=()=>{const old=q.result;if(onlyNew&&old)return;if(old?.conflict){q.transaction.abort();return;}
        store.put({profile,key,value,base:old?.pending?old.base:old?.revision??null,revision:crypto.randomUUID(),pending:cloud});};
    }});
    await snapshot();channel?.postMessage('changed');void flush();
  }
  async function flush(){
    if(!cloud||closed)return;if(busy){again=true;return;}busy=true;
    try{
      do{
        again=false;
        const rows=await request(db.transaction('cells').objectStore('cells').getAll());
        const events=rows.filter(r=>r.pending&&!r.conflict).slice(0,40);
        if(!events.length)break;
        const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Tracker-Request':'1','X-Tracker-Scope':initial.scope},body:JSON.stringify({events})});
        if(!response.ok)throw Error(response.status===401||response.status===409?'Your account changed. Reload before syncing.':'Cloud save pending. Your edits are stored on this device.');
        const ack=await response.json();
        await transact(db,store=>{for(const e of events){const q=store.get([e.profile,e.key]);q.onsuccess=()=>{
          const local=q.result;if(!local?.pending)return;
          const conflict=ack.conflicts.find(c=>c.sent===e.revision);
          if(conflict && conflict.row?.revision===local.revision){store.put({...local,pending:false});return;}
          if(conflict && (!conflict.row || JSON.stringify(local.value)!==conflict.row.value)){store.put({...local,conflict:{value:conflict.row?valueOf(conflict.row):null,revision:conflict.row?.revision??null}});return;}
          const synced=conflict?.row?.revision||e.revision;
          if(local.revision===e.revision)store.put({...local,revision:synced,pending:false});
          else store.put({...local,base:synced});
        };}});
        await snapshot();channel?.postMessage('changed');again=true;
      }while(again&&!closed);
    }catch(error){onNotice(error.message);}finally{busy=false;}
  }
  async function refresh(){if(closed)return;try{if(cloud){const r=await fetch(endpoint,{cache:'no-store'});if(!r.ok)throw Error('Sign in again to sync.');const data=await r.json();if(data.scope!==initial.scope)throw Error('Account changed. Reload to continue.');await merge(data.rows);}await snapshot();await flush();}catch(e){if(!closed)onNotice(e.message);}}
  await merge(initial.rows);
  const existing=await request(db.transaction('cells').objectStore('cells').getAll());
  for(const p of new Set(existing.map(r=>r.profile))){
    const old=existing.filter(r=>r.profile===p),seen=new Set(old.map(r=>r.key)),upgrade={};
    for(const cell of old){
      const pos=cell.key.indexOf('.');const prefix=cell.key.slice(0,pos+1),id=cell.key.slice(pos+1);
      const target=aliases[id];
      if(pos>=0&&target&&!seen.has(prefix+target)&&!Object.hasOwn(upgrade,prefix+target))upgrade[prefix+target]=cell.value;
    }
    if(Object.keys(upgrade).length)await write(p,upgrade,true);
  }
  if(initial.initial?.format && !existing.some(r=>r.profile==='chapter-one-import'&&r.key==='importVersion')){
    const fields=readBackup(initial.initial);
    await write('chapter-one-import',{...fields,importVersion:1},true);
    onNotice('Chapter 1 handoff merged. Existing edits were preserved. Review the completion sources in Progress.');
  }
  else if(!existing.length)await write('playthrough',{name:'My playthrough',chapter:1,spoilers:true},true);
  await snapshot();void flush();
  const onFocus=()=>void refresh();
  window.addEventListener('focus',onFocus);window.addEventListener('online',onFocus);
  const timer=setInterval(onFocus,60000);
  if(channel)channel.onmessage=()=>void snapshot();
  return {write,refresh,async resolve(row,keep){
    await transact(db,s=>{const q=s.get([row.profile,row.key]);q.onsuccess=()=>{
      const v=q.result;if(!v?.conflict||v.revision!==row.revision)return;
      s.put({profile:v.profile,key:v.key,value:keep?v.value:v.conflict.value,base:v.conflict.revision,revision:keep?crypto.randomUUID():v.conflict.revision,pending:keep});
    };});await snapshot();channel?.postMessage('changed');void flush();
  },close(){closed=true;clearInterval(timer);window.removeEventListener('focus',onFocus);window.removeEventListener('online',onFocus);channel?.close();}};
}
