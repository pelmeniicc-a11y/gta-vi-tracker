import {updateQuests,weight,searchMatch,quest} from '../app/gta-vi/quest-updates.mjs';
import {policyKey} from '../app/gta-vi/deferral.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {chapterView,createPlan,completion,versionNotice} from '../app/gta-vi/planner.mjs';
import {readBackup,migrateBackup} from '../lib/gta/save.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const manifest=json('public/gta-data/manifest.json'),rows=updateQuests(json('public/gta-data/'+manifest.catalog)),req=json('public/gta-data/'+manifest.requirements);
const coverage=json('public/gta-data/'+manifest.coverage),backup={format:'pelmeniicc-gta-vi',version:1,fields:{
 name:'Test route',chapter:1,lastMission:'mission-feng-shui',character:'Jason',
 'done.mission-feng-shui':{source:'Confirmed import',at:''},
 'done.mission-pick-up-groceries-drop-off-groceries--buy-groceries':{source:'Player',at:''},
 'done.mission-pick-up-groceries-drop-off-groceries--deliver-groceries-to-jasons-kitchen':{source:'Historical import',at:''},
 'done.mission-island-dreams':{source:'Player',at:''}
}},fields=readBackup(backup),plan=createPlan(rows,fields);
test('catalog identities, prerequisites, stages, coordinates and official thresholds',()=>{
 const ids=new Map(rows.map(r=>[r.id,r]));
 assert.equal(ids.size,rows.length);
 for(const r of rows){
   for(const id of [...r.prerequisites||[],r.parentId,r.inMission,r.latestSafeMission].filter(Boolean))assert(ids.has(id),r.id+' -> '+id);
   if(r.recommendedStage&&r.recommendedStage!=='cleanup')assert(plan.order.has(r.recommendedStage));
   for(const point of [r.coordinates,...r.additionalLocations||[]].filter(Boolean))assert(Number.isFinite(point.x)&&Math.abs(point.x)<=16384&&Number.isFinite(point.y)&&Math.abs(point.y)<=16384);
 }
 const visiting=new Set(),visited=new Set();
 function visit(id){if(visited.has(id))return;assert(!visiting.has(id),'cycle '+id);visiting.add(id);for(const pre of ids.get(id).prerequisites||[])visit(pre);visiting.delete(id);visited.add(id);}
 for(const r of rows)visit(r.id);
 for(const r of req){assert(r.target>0);for(const id of [...r.mapping.ids||[],...(r.mapping.sets||[]).flat()])assert(ids.has(id));}
 for(const [key,num] of Object.entries(manifest.sourceCounts.categoryChecks)){assert.equal(num.expected,num.actual,key);if(['stunt-jumps','base-jumps','under-the-bridge','knife-flights'].includes(key))assert.equal(rows.filter(r=>r.id.startsWith('place-game-'+key+'-')&&r.trackable!==false).length,num.actual);}
 assert.equal(manifest.sourceCounts.categorySum,manifest.sourceCounts.places);
 const cards=req.find(r=>r.atlasSlug==='collectible-card-sets');const set=new Set(cards.mapping.sets[0]);
 assert.equal(completion({},cards,id=>set.has(id)),1);set.delete([...set][0]);assert.equal(completion({},cards,id=>set.has(id)),0);
 assert.equal(rows.filter(r=>r.anchorOrder).length,coverage.anchorMissions);
});
test('handoff provenance, unlocked rewards, stage deadlines, triggers and deferred events',()=>{
 assert.equal(Object.values(fields).filter(v=>v?.source==='Confirmed import').length,1);
 assert.equal(Object.values(fields).filter(v=>v?.source==='Historical import').length,1);
 assert.equal(plan.last.id,'mission-feng-shui');assert.equal(plan.status(plan.head),'Available now');assert.equal(plan.next.id,'mission-coming-home');assert(!plan.ready);
 assert(!plan.done('mission-coming-home'));assert(!plan.done('mission-buck-me'));assert(!plan.done('cal-collect-phoenix'));assert(plan.done('mission-pick-up-groceries-drop-off-groceries'));
 assert(plan.idx.get('mission-steal-the-scooter').unlockedReward);assert(plan.idx.get('mission-tourist-trap').pnr);
 assert(plan.queue.length>0&&plan.queue.every(r=>plan.status(r)==='Available now'));
 const c=rows.find(r=>r.category==='Random encounters'&&!r.chapter);assert.equal(plan.status(c),'Waiting for trigger');assert.equal(createPlan(rows,{...fields,['defer.'+c.id]:true,['risk.'+c.id]:true}).status(c),'Deferred');
 const stage=createPlan(rows,{...fields,currentMission:'mission-tourist-trap'});const lost=rows.find(r=>r.latestSafeMission==='mission-tourist-trap'&&r.deadlineEvent==='start'&&!plan.done(r.id));assert.equal(stage.status(lost),'Missed');
 const obs=rows.find(r=>r.observation);assert.equal(obs.trackable,false);assert.equal(createPlan(rows,{...fields,['observed.'+obs.id]:true}).status(obs),'Observed');
 const all=rows.filter(r=>r.thresholdGrams);assert.equal(all.length,5);assert(all.every(r=>r.thresholdGrams>0));assert.equal(new Set(all.map(r=>r.id)).size,all.length);
 assert(versionNotice({knownBug:'Issue',fixedInVersion:'01.003.001'},'01.003.000'));assert.equal(versionNotice({knownBug:'Issue',fixedInVersion:'01.003.001'},'01.003.001'),'');
 assert.equal(migrateBackup({'done.old':{},'done.new':null},{old:'new'})['done.new'],null);
});
test('Worker persistence and additive migration preserve per-account data and newer decisions',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
 const migrations=readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort();
 for(const f of migrations.filter(f=>!f.includes('gta_progress')))sql.exec(read('drizzle/'+f));
 sql.exec('CREATE TABLE qa_existing(v TEXT); INSERT INTO qa_existing VALUES (\'retained\')');
 sql.exec(read('drizzle/'+migrations.find(f=>f.includes('gta_progress'))));
 assert.equal(sql.prepare('SELECT v FROM qa_existing').get().v,'retained');
 const prepare=(q,args=[])=>({bind:(...v)=>prepare(q,v),first:async()=>sql.prepare(q).get(...args)||null,all:async()=>({results:sql.prepare(q).all(...args)}),run:()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})});
 const DB={prepare,batch:async stmts=>{sql.exec('BEGIN');try{const result=stmts.map(s=>s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 const {default:worker}=await import('../dist/server/index.js');const site='https://tracker.test';
 const send=(user,events,scope,origin=site)=>worker.fetch(new Request(site+'/api/gta-vi/progress',{method:events?'POST':'GET',headers:{...(user?{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'}:{}),Origin:origin,'X-Tracker-Request':'1','X-Tracker-Scope':scope||''},...(events?{body:JSON.stringify({events})}:{})}),{DB},{waitUntil(){}});
 assert.equal((await send('')).status,401);const owner=await(await send('owner')).json(),other=await(await send('player')).json();
 assert.equal(owner.initial,null);assert.equal(other.initial,null);assert.notEqual(owner.scope,other.scope);
 const event={profile:'chapter-one-import',key:'done.future-stable-id',value:{source:'Player',at:''},revision:crypto.randomUUID(),base:null};
 assert.equal((await send('owner',[event],other.scope)).status,409);assert.equal((await send('owner',[event],owner.scope,'https://other.test')).status,403);
 for(let i=0;i<2;i++)assert.deepEqual((await(await send('owner',[event],owner.scope)).json()).conflicts,[]);
 const edit={...event,value:null,base:event.revision,revision:crypto.randomUUID()};assert.deepEqual((await(await send('owner',[edit],owner.scope)).json()).conflicts,[]);
 const sync=await(await send('owner',[{...event,revision:crypto.randomUUID()}],owner.scope)).json();assert.equal(sync.conflicts[0].row.value,'null');
 assert.equal((await(await send('owner')).json()).rows[0].revision,edit.revision);assert.equal((await(await send('player')).json()).rows.length,0);
 }finally{sql.close();}
});

test('Kenton collections, visits, sales and historical marks have separate identities',()=>{
 const sites=rows.filter(r=>r.id.startsWith('wreck-')),treasures=rows.filter(r=>r.parentId?.startsWith('wreck-'));
 assert.equal(sites.length,7);assert.equal(treasures.length,41);assert([...sites,...treasures].every(r=>r.coordinates));
 const cnt=sites.map(site=>treasures.filter(r=>r.parentId===site.id).length).sort();assert.deepEqual(cnt,[5,5,6,6,6,6,7]);
 const save={...fields,['done.'+quest]:{source:'Player',at:''}};
 const discover=req.find(q=>q.atlasSlug==='underwater-discoveries'),sets=req.find(q=>q.atlasSlug==='kenton-sets');
 assert.equal(discover.mapping.ids.length,33);const ocio='place-game-underwater-a85b4b58';
 assert(discover.mapping.ids.includes(ocio));assert(sites.every(site=>!discover.mapping.ids.includes(site.id)));
 let p=createPlan(rows,save);assert(p.needsReview(p.idx.get(quest)));assert(!p.done(quest));
 save['done.'+ocio]={source:'Player',at:''};
 for(const item of treasures.filter(r=>r.parentId===sites[0].id))save['done.'+item.id]={source:'Player',at:''};
 p=createPlan(rows,save);assert(p.done(sites[0].id));assert.equal(completion(save,sets,p.done),1);assert.equal(completion(save,discover,p.done),1);
 assert(!p.done('deliver-'+sites[0].id.slice(6)));assert(sites.filter(r=>r.batch===3).every(r=>p.status(r)==='Available later'));
 assert.deepEqual([32,96,98,322,337].map(n=>weight(n).metric),['907.2 g','2.722 kg','2.778 kg','9.129 kg','9.554 kg']);
 assert(searchMatch(p.idx.get('mission-island-dreams'),'diving with guys',''));
});

test('category policy, manual skips, risk acknowledgement and deadline resurfacing',()=>{
 const mission=(id,n)=>({id,name:id,category:'Main Story',anchorOrder:n,chapter:1,requirementsKnown:true});
 const normal=(id,extra={})=>({id,name:id,category:'Collectibles',subcategory:'Kenton deliveries',verification:'verified',requirementsKnown:true,...extra});
 const a=normal('a'),b=normal('b'),pre=normal('pre'),danger=normal('danger',{latestSafeMission:'end',prerequisites:['pre']});
 const unknown=normal('unknown',{subcategory:'Other'}), cat=policyKey('Collectibles');
 const catalog=[mission('start',1),mission('mid',2),mission('end',3),a,b,pre,danger,unknown];
 const fields={lastMission:'start','done.start':true,[cat]:true,'defer.b':true,'defer.danger':true,'risk.danger':true};
 const make=f=>createPlan(catalog,f);
 let p=make(fields);assert.equal(p.status(a),'Deferred');assert.equal(p.status(b),'Deferred');assert.equal(p.status(pre),'Available now');assert.equal(p.status(unknown),'Available now');assert(!p.done(a.id));assert.equal(p.status(danger),'Deferred');
 p=make({...fields,[cat]:false});assert.equal(p.status(a),'Available now');assert.equal(p.status(b),'Deferred');
 p=make({...fields,lastMission:'mid','done.mid':true,'done.pre':true});assert.equal(p.status(danger),'Available now');assert.equal(p.head.id,'danger');assert(!p.queue.some(r=>p.status(r)==='Deferred'));
});

test('chapter focus preserves earlier risks and prerequisites without changing saves',()=>{
 const data=[
  {id:'next',chapter:2,anchorOrder:1,category:'Main Story',requirementsKnown:true},
  {id:'pre',chapter:1,requirementsKnown:true},
  {id:'risk',chapter:1,latestSafeMission:'next',prerequisites:['pre']},
  {id:'roam',chapter:2,requirementsKnown:true},
  {id:'later',chapter:3,category:'Main Story'}
 ];
 const state={chapter:2},p=createPlan(data,state);
 const focus=chapterView(data,p,'current',true);
 assert.deepEqual(data.filter(focus.matches).map(r=>r.id),['next','pre','risk']);
 assert.ok(focus.priority(data[2])<focus.priority(data[0]));
 assert.ok(chapterView(data,p,'2',false).matches(data[3]));
 assert.deepEqual(state,{chapter:2});
});

test('Clock Out remains visible in chapter focus before and after Day Release',()=>{
 const clock=rows.find(r=>r.id==='mission-clock-out');
 for(const unlocked of [false,true]){
   const p=createPlan(rows,{chapter:1,'done.mission-day-release':unlocked});
   const view=chapterView(rows,p,'current',true);
   assert.equal(view.matches(clock),true);
   assert.ok(view.priority(clock)<=2);
   assert.equal(p.status(clock),unlocked?'Waiting for trigger':'Locked');
   assert.ok(clock.coordinates);
 }
});

test('weapon guides reference real catalog IDs without changing completion requirements',()=>{
 const guides=json('app/gta-vi/weapon-guides.json');
 for(const [id,g] of Object.entries(guides)){
   assert.match(rows.find(r=>r.id===id).subcategory,/^Weapons/);
   assert.ok(Object.values(g.ratings).every(n=>Number.isFinite(n)&&n>=0&&n<=10));
   assert.match(g.source,/^https:\/\/gta6\.game-log\.net\/wiki\/weapons\//);
 }
 const launcher=rows.find(r=>r.name==='Hauners H-AT');
 assert.equal(launcher.official,false);
 assert.equal(guides[launcher.id].pickups.length,3);
});
