import {decodeVideo,VIDEO_MAX_BYTES} from '../../bridge/src/shared/video.ts';
import {bridgeZip,setupGuide} from './downloads.generated.ts';
import { isPrinterOwner,csrf,sha256,tokenHash,type PrinterEnv } from './auth.ts';
import { validateCommand } from '../../bridge/src/shared/safety.ts';
import { emptyTelemetry,type Telemetry } from '../../bridge/src/shared/types.ts';
const secure={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:secure});
type Link={token_hash:string;paired_at:number;received_at:number|null;viewer_at:number;telemetry:string|null};
async function body(request:Request,max=120000){const bytes=await limitedBytes(request,max);try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw new Error('Invalid JSON');}}
async function limitedBytes(request:Request,max:number){if(Number(request.headers.get('content-length')||0)>max)throw new Error('Request too large');if(!request.body)throw new Error('Missing body');const reader=request.body.getReader(),parts:Uint8Array[]=[];let length=0;try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>max)throw new Error('Request too large');parts.push(value);}}finally{await reader.cancel().catch(()=>{});}const out=new Uint8Array(length);let off=0;for(const part of parts){out.set(part,off);off+=part.length;}return out;}
async function link(env:PrinterEnv){return env.DB.prepare('SELECT * FROM printer_link WHERE id=1').first<Link>();}
async function rate(env:PrinterEnv,key:string,limit:number,window:number){const now=Date.now();await env.DB.prepare('INSERT INTO printer_limits(key,started_at,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN started_at<? THEN 1 ELSE count+1 END, started_at=CASE WHEN started_at<? THEN ? ELSE started_at END').bind(key,now,now-window,now-window,now).run();const row=await env.DB.prepare('SELECT count FROM printer_limits WHERE key=?').bind(key).first<{count:number}>();return (row?.count||0)<=limit;}
const caps=['pause','resume','cancel','nozzle','bed','cooling','filtration','light','camera','speed','home','jog'];
function sanitizeTelemetry(input:unknown,sentAt:unknown,now:number):Telemetry {
  if(!input||typeof input!=='object')throw new Error('Missing telemetry');
  const data=input as Telemetry, template=emptyTelemetry();
  // Explicit schema projection rejects unexpected properties, including raw printer responses.
  const visit=(target:unknown,source:unknown):unknown=>{
    if(target===null)return source===null||typeof source==='boolean'||typeof source==='number'&&Number.isFinite(source)||typeof source==='string'&&source.length<=240?source:null;
    if(Array.isArray(target))return Array.isArray(source)?source.filter(x=>typeof x==='string'&&caps.includes(x)).slice(0,13):[];
    if(typeof target==='object'){const out:Record<string,unknown>={};for(const key of Object.keys(target!))out[key]=visit((target as Record<string,unknown>)[key],(source as Record<string,unknown>)?.[key]);return out;}
    return typeof target===typeof source?source:target;
  };
  const s=visit(template,data) as Telemetry;s.version=1;
  const states=['idle','printing','heating','paused','pausing','completed','cancelled','error','busy','offline','unknown'];if(!states.includes(s.printer.state))s.printer.state='unknown';
  if(typeof sentAt!=='number'||!Number.isFinite(sentAt))throw new Error('Missing bridge timestamp');
  const timestamp=(v:unknown)=>typeof v==='number'&&v<=sentAt+1000?now-Math.max(0,sentAt-v):null;
  s.sampledAt=timestamp(data.sampledAt);s.positionAt=timestamp(data.positionAt);s.camera.frameAt=timestamp(data.camera?.frameAt);
  if(s.job.eta!==null)s.job.eta=typeof s.job.remaining==='number'&&s.printer.state==='printing'?now+s.job.remaining*1000:null;
  if(data.model&&/^[a-f0-9]{64}$/.test(data.model.id)&&typeof data.model.filename==='string')s.model={id:data.model.id,filename:data.model.filename.slice(0,200),warning:typeof data.model.warning==='string'?data.model.warning.slice(0,240):null};else s.model=null;
  return s;
}
export async function printerRelay(request:Request,env:PrinterEnv):Promise<Response>{
  const url=new URL(request.url),path=url.pathname.replace(/^\/api\/printer\/?/,'');const now=Date.now();
  try{
    if(!env.DB||!env.BUCKET)return json({error:'Printer storage is unavailable'},503);
    if(path==='pair/start'&&request.method==='POST'){
      const ip=request.headers.get('CF-Connecting-IP')||'unknown';
      if(!await rate(env,'pair:'+await sha256(ip),5,600000))return json({error:'Pairing rate limit; try again in 10 minutes'},429);
      const b=await body(request,1000);
      if(!/^[a-f0-9]{64}$/.test(b.tokenHash)||!/^[a-f0-9]{64}$/.test(b.codeHash))return json({error:'Invalid pairing request'},400);
      await env.DB.batch([env.DB.prepare('DELETE FROM printer_pairing WHERE expires_at<?').bind(now),env.DB.prepare('DELETE FROM printer_limits WHERE started_at<?').bind(now-86400000)]);
      const count=await env.DB.prepare('SELECT count(*) AS n FROM printer_pairing').first<{n:number}>();if((count?.n||0)>100)return json({error:'Pairing is busy; try later'},429);
      await env.DB.prepare('INSERT INTO printer_pairing(code_hash,token_hash,expires_at) VALUES(?,?,?)').bind(b.codeHash,b.tokenHash,now+600000).run();return json({expiresIn:600});
    }
    if(path==='pair/status'&&request.method==='GET'){
      const hash=await tokenHash(request);if(!hash)return json({error:'Unauthorized'},401);
      const l=await link(env);if(l?.token_hash===hash)return json({paired:true});
      const p=await env.DB.prepare('SELECT expires_at FROM printer_pairing WHERE token_hash=? AND expires_at>?').bind(hash,now).first();return p?json({paired:false}):json({error:'Pairing expired'},401);
    }
    if(path.startsWith('bridge/')){
      const hash=await tokenHash(request),l=await link(env);if(!hash||!l||hash!==l.token_hash)return json({error:'Bridge not paired'},401);
      const prefix=`printer/${hash.slice(0,20)}/`;
      if(path==='bridge/pulse'&&request.method==='POST'){
        if(l.received_at&&now-l.received_at<900)return Response.json({error:'Slow down'},{status:429,headers:{...secure,'Retry-After':'1'}});
        const b=await body(request),s=sanitizeTelemetry(b.telemetry,b.sentAt,now);
        const writes=[env.DB.prepare('UPDATE printer_link SET received_at=?,telemetry=? WHERE id=1 AND token_hash=?').bind(now,JSON.stringify(s),hash)];
        if(Array.isArray(b.results))for(const r of b.results.slice(0,10)){if(typeof r.id==='string'&&['acknowledged','rejected','unknown'].includes(r.status))writes.push(env.DB.prepare("UPDATE printer_commands SET status=?,message=? WHERE id=? AND status='claimed'").bind(r.status,String(r.message||'').slice(0,180),r.id));}
        writes.push(env.DB.prepare("UPDATE printer_commands SET status='expired',message='Bridge did not receive the command in time' WHERE status='pending' AND expires_at<?").bind(now));
        writes.push(env.DB.prepare("UPDATE printer_commands SET status='unknown',message='No acknowledgement received; check the printer before trying again' WHERE status='claimed' AND expires_at<?").bind(now-90000));
        writes.push(env.DB.prepare('DELETE FROM printer_commands WHERE created_at<?').bind(now-86400000));
        await env.DB.batch(writes);
        const commands=await env.DB.prepare("UPDATE printer_commands SET status='claimed' WHERE id IN (SELECT id FROM printer_commands WHERE status='pending' AND expires_at>? ORDER BY created_at LIMIT 1) RETURNING id,payload,expires_at").bind(now).all<{id:string;payload:string;expires_at:number}>();
        return json({serverAt:now,viewerActive:now-l.viewer_at<15000,commands:commands.results.map(c=>({id:c.id,command:JSON.parse(c.payload),ttlMs:Math.max(0,c.expires_at-now)}))});
      }
      if(path==='bridge/camera'&&request.method==='PUT'){
        const bytes=await limitedBytes(request,1000000);if(bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)throw new Error('Invalid JPEG');
        await env.BUCKET.put(prefix+'camera.jpg',bytes,{httpMetadata:{contentType:'image/jpeg'},customMetadata:{frameAt:String(now)}});return json({ok:true});
      }
      if(path==='bridge/video'&&request.method==='PUT'){
        const bytes=await limitedBytes(request,VIDEO_MAX_BYTES),frames=decodeVideo(bytes);
        await env.BUCKET.put(prefix+'video.bin',bytes,{httpMetadata:{contentType:'application/octet-stream'},customMetadata:{frameAt:String(now),id:String(frames[frames.length-1].at)}});return json({ok:true});
      }
      if(path==='bridge/model'&&request.method==='PUT'){
        const id=request.headers.get('X-Model-ID');if(!id||!/^[a-f0-9]{64}$/.test(id))throw new Error('Invalid model identifier');
        const bytes=await limitedBytes(request,40000000);await env.BUCKET.put(prefix+'model.json',bytes,{httpMetadata:{contentType:'application/json',...(request.headers.get('Content-Type')==='application/gzip'?{contentEncoding:'gzip'}:{})},customMetadata:{id}});return json({ok:true});
      }
      if(path==='bridge/archive'&&request.method==='PUT'){
        const bytes=await limitedBytes(request,1600000);await env.BUCKET.put(prefix+'archive.json',bytes,{httpMetadata:{contentType:'application/json'}});return json({ok:true});
      }
      return json({error:'Not found'},404);
    }
    if(!isPrinterOwner(request,env))return json({error:'Sign in with the wiki owner account'},request.headers.has('oai-authenticated-user-email')?403:401);
    if(path==='download'&&request.method==='GET')return new Response(Uint8Array.from(atob(bridgeZip),c=>c.charCodeAt(0)),{headers:{...secure,'Content-Type':'application/zip','Content-Disposition':'attachment; filename=printer-bridge.zip'}});
    if(path==='guide'&&request.method==='GET')return new Response(setupGuide,{headers:{...secure,'Content-Type':'text/markdown; charset=utf-8','Content-Disposition':'attachment; filename=printer-setup.md'}});
    if(request.method!=='GET'&&!csrf(request))return json({error:'Invalid request origin'},403);
    if(path==='pair/approve'&&request.method==='POST'){
      const b=await body(request,1000);if(typeof b.code!=='string'||!/^[A-F0-9]{12}$/.test(b.code.replaceAll('-','').toUpperCase()))return json({error:'Enter the 12-character pairing code from the laptop'},400);
      if(!await rate(env,'approve',10,60000))return json({error:'Too many attempts; wait one minute'},429);
      const codeHash=await sha256(b.code.replaceAll('-','').toUpperCase()),p=await env.DB.prepare('SELECT token_hash FROM printer_pairing WHERE code_hash=? AND expires_at>?').bind(codeHash,now).first<{token_hash:string}>();
      if(!p)return json({error:'Code not found or expired'},400);const current=await link(env);
      if(current?.token_hash&&b.replace!==true)return json({error:'A laptop is already paired. Confirm replacing it.'},409);
      await env.DB.batch([env.DB.prepare('INSERT INTO printer_link(id,token_hash,paired_at,received_at,viewer_at,telemetry) VALUES(1,?,?,NULL,0,NULL) ON CONFLICT(id) DO UPDATE SET token_hash=excluded.token_hash,paired_at=excluded.paired_at,received_at=NULL,viewer_at=0,telemetry=NULL').bind(p.token_hash,now),env.DB.prepare('DELETE FROM printer_pairing WHERE code_hash=?').bind(codeHash),env.DB.prepare("UPDATE printer_commands SET status='expired',message='Bridge pairing changed' WHERE status IN ('pending','claimed')")]);return json({ok:true});
    }
    if(path==='pair/revoke'&&request.method==='POST'){
      await env.DB.batch([env.DB.prepare("UPDATE printer_link SET token_hash='',received_at=NULL,telemetry=NULL WHERE id=1"),env.DB.prepare("UPDATE printer_commands SET status='expired' WHERE status IN ('pending','claimed')")]);return json({ok:true});
    }
    const l=await link(env);
    if(path==='state'&&request.method==='GET'){
      if(l&&now-l.viewer_at>8000)await env.DB.prepare('UPDATE printer_link SET viewer_at=? WHERE id=1').bind(now).run();
      const commands=await env.DB.prepare('SELECT id,kind,status,message,created_at AS createdAt FROM printer_commands ORDER BY created_at DESC LIMIT 6').all();
      return json({serverAt:now,receivedAt:l?.received_at||null,bridgeOnline:!!l?.received_at&&now-l.received_at<10000,paired:!!l?.token_hash,telemetry:l?.telemetry?JSON.parse(l.telemetry):null,samples:[],history:[],commands:commands.results});
    }
    if(path==='command'&&request.method==='POST'){
      if(!l?.received_at||now-l.received_at>8000||!l.telemetry)return json({error:'Bridge offline; commands are disabled'},409);
      const command=validateCommand(await body(request,2000),JSON.parse(l.telemetry),now),id=crypto.randomUUID();
      await env.DB.prepare("UPDATE printer_commands SET status='expired' WHERE status='pending' AND expires_at<?").bind(now).run();
      const r=await env.DB.prepare("INSERT INTO printer_commands(id,kind,payload,status,created_at,expires_at) SELECT ?,?,?,'pending',?,? WHERE NOT EXISTS(SELECT 1 FROM printer_commands WHERE status IN ('pending','claimed') OR created_at>?) AND (SELECT count(*) FROM printer_commands WHERE created_at>?)<15").bind(id,command.kind,JSON.stringify(command),now,now+8000,now-800,now-60000).run();
      if(!r.meta.changes)return json({error:'Wait for the previous command to finish'},429);return json({id,status:'pending'},202);
    }
    if(['camera','video','model','archive'].includes(path)&&request.method==='GET'){
      if(!l?.token_hash)return json({error:'Pair the laptop first'},404);
      const key=`printer/${l.token_hash.slice(0,20)}/${path==='camera'?'camera.jpg':path==='video'?'video.bin':path+'.json'}`,object=await env.BUCKET.get(key);
      if(!object)return json({error:'Not available yet'},404);
      if(['camera','video'].includes(path)&&(!l.received_at||now-l.received_at>10000||now-Number(object.customMetadata?.frameAt||0)>8000))return json({error:'Camera frame is stale'},503);
      if(path==='model'&&url.searchParams.get('id')!==object.customMetadata?.id)return json({error:'Waiting for the matching model'},404);
      if(path==='video'&&url.searchParams.get('after')===object.customMetadata?.id)return new Response(null,{status:204,headers:secure});
      return new Response(object.body,{...(path==='model'&&object.httpMetadata?.contentEncoding==='gzip'?{encodeBody:'manual' as const}:{}),headers:{...secure,'Content-Type':path==='camera'?'image/jpeg':path==='video'?'application/octet-stream':'application/json',...(path==='model'&&object.httpMetadata?.contentEncoding==='gzip'?{'Content-Encoding':'gzip'}:{}),...(['camera','video'].includes(path)?{'X-Frame-At':object.customMetadata?.frameAt||'','X-Video-ID':object.customMetadata?.id||''}:{})}});
    }
    return json({error:'Not found'},404);
  }catch(e){const m=e instanceof Error?e.message:'Request failed';if(/D1|R2|SQL|binding/i.test(m)){console.error('Printer storage request failed');return json({error:'Printer storage is temporarily unavailable'},503);}return json({error:m.slice(0,200)},400);}
}
