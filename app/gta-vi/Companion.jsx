'use client';
import WeaponGuide,{guideText} from './WeaponGuide';
import {useEffect,useMemo,useState} from 'react';
import Atlas from './Atlas';
import {recognition} from './recognition';
import {missable,track,chapterView} from './planner.mjs';
import {searchMatch} from './quest-updates.mjs';
import './companion.css';

const filters=['All','Incomplete','Completed','Main story','Side','Collectibles','Missable','Required 100%'];
function matchesMapCategory(row,category){
  if(category==='Cocaine Flamingos')return row.subcategory==='Cocaine flamingos';
  if(category==='Collectible Weapons')return row.category==='Unique Items' && row.subcategory?.startsWith('Weapons · ');
  return !category || row.category===category;
}
const layers=['Story','Side missions','Weapons','Collectibles','Flamingos','Activities','Missable'];
const symbols=[
 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
 'M2 8l10-6 10 6-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 'M3 5h19v5H12l-2 4H8l-2 6H2l3-10H3z M8 10h4',
 'M2 9l5-6h10l5 6-10 12z M2 9h20 M7 3l5 18 5-18',
 'M19 6l3 2-1-4q-5-4-7 3l-2 6q-7-5-10 2h12l3-9z M8 15v7m4-7v7',
 'M5 22V3l14 3-14 8',
 'M12 2l10 10-10 10L2 12z M12 7v6m0 3v1'
];
const mapLayer=r=>missable(r)?'Missable':matchesMapCategory(r,'Cocaine Flamingos')?'Flamingos':
 matchesMapCategory(r,'Collectible Weapons')?'Weapons':r.category==='Side Missions'?'Side missions':group(r);
const group=r=>missable(r)?'Missable':r.category==='Main Story'?'Story':r.category==='Collectibles'?'Collectibles':'Activities';
const color=r=>({'Story':'story','Collectibles':'collect','Missable':'risk','Activities':'other'})[group(r)];
const required=r=>Boolean(r.official&&r.verification==='verified');
const percent=(n,d)=>d?(n*100/d).toFixed(2)+'%':'0.00%';

// Random encounters are unmarked flavour scenes: not on the 100% checklist and
// not in the progress menu. Anchored match on category OR subcategory (the
// catalog puts "Encounter leads" in category), plus structural id prefixes.
const isEncounter=r=>{
  const cat=String(r.category||'').trim();
  const sub=String(r.subcategory||'').trim();
  const id=String(r.id||'').trim();
  const anchored=/^(random[\s_-]*(encounters?|events?)|encounters?(\s*leads?)?|encounter\s*leads?)$/i;
  return anchored.test(cat)
    || anchored.test(sub)
    || /^encounter-/i.test(id)
    || /^place-game-random-events/i.test(id)
    || /^game:encounters?-/i.test(id);
};
const isUfoEncounter=r=>/ufo|alien abduction|truth is out there/i.test(
  `${r.id||''} ${r.name||''} ${r.category||''} ${r.subcategory||''} ${r.description||''}`
);
const ignored=r=>isEncounter(r)&&!isUfoEncounter(r);

export default function Companion({rows,plan,fields,save,toggle,write,visible,msg,undo,revert,dismiss,error,quickSkip}){
 const [theme,setTheme]=useState('dark');
 const [tab,setTab]=useState('Route'),[filter,setFilter]=useState('All'),[query,search]=useState(''),[disabled,setDisabled]=useState([]),[limit,more]=useState(40);
 const [selected,select]=useState(null),[detail,inspect]=useState(null),[focus,refocus]=useState(0);
 const [hiddenDone,setHiddenDone]=useState(new Set());
 const [chapterFilter,setChapterFilter]=useState('');
 const [storyOnly,setStoryOnly]=useState(false);
 const [hideCompleted,setHideCompleted]=useState(true);
 const view=useMemo(()=>chapterView(rows,plan,chapterFilter,storyOnly),[rows,plan,chapterFilter,storyOnly]);
 const protectedItem=r=>view.review.has(r.id);
 const [mapCategory,setMapCategory]=useState('');
 const [mapCharacter,setMapCharacter]=useState('');
 useEffect(()=>{try{const t=localStorage.getItem('gta-theme');if(t==='dark'||t==='light')setTheme(t);}catch{}},[]);
 useEffect(()=>{try{localStorage.setItem('gta-theme',theme);}catch{}},[theme]);
 const done=r=>Boolean(plan.done(r.id));

 function refreshRoute(){
   setHiddenDone(new Set(rows.filter(done).map(r=>r.id)));
   if(filter==='Completed')setFilter('All');
   more(40);
 }

 const describe=r=>{
   const cue=recognition(r)||r.description;
   if(r.missable===true&&r.trigger){
     const prerequisites=(r.prerequisites||[]).filter(id=>!plan.known(id)).map(id=>plan.idx.get(id)?.name).filter(Boolean);
     return [prerequisites.length?'Requires '+prerequisites.join(', ')+'.':'',r.id==='mission-clock-out'?'':cue,r.trigger].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' ');
   }
   return cue||'Gameplay details have not been documented.';
 };
 const local=r=>plan.isLocal?plan.isLocal(r):true;

 const unlocked=r=>{
   if(done(r))return true;
   const st=plan.status(r);
   if(st==='Completed'||st==='Missed'||st==='Deferred'||st==='Observed'||st==='Needs verification')return true;
   if(st==='Available later'||st==='Locked'||st==='Temporarily unavailable')return false;
   if(r.inMission){
     if(r.inMission===plan.current?.id||r.inMission===plan.next?.id)return true;
     if(plan.known&&plan.known(r.inMission))return true;
   }
   if(st==='During mission')return false;
   const stageId=plan.scheduledFor?plan.scheduledFor(r):(fields['stage.'+r.id]||r.recommendedStage);
   if(stageId){
     if(stageId==='cleanup'){if(plan.next)return false;}
     else if(plan.idx&&plan.idx.has(stageId)){
       const stageItem=plan.idx.get(stageId);
       const isMission=stageItem&&(
         stageItem.category==='Main Story'||
         stageItem.category==='Side Missions'||
         /mission/i.test(stageItem.category||'')||
         stageItem.isStoryAnchor||
         stageItem.anchorOrder!=null||
         stageItem.anchorChapter!=null||
         /^mission-/.test(stageId)
       );
       if(isMission){
         const known=plan.known?plan.known(stageId):done(stageItem);
         const earlier=plan.last&&plan.order&&plan.order.has(plan.last.id)&&plan.order.has(stageId)&&plan.order.get(stageId)<plan.order.get(plan.last.id);
         if(!(known||earlier))return false;
       }
     }
   }
   return true;
 };

 const deadlineText=r=>{
   if(!r.latestSafeMission)return '';
   const m=plan.idx.get(r.latestSafeMission)?.name||r.latestSafeMission;
   if(r.inMission===r.latestSafeMission)return `During ${m}`;
   return r.deadlineEvent==='complete'?`Before finishing ${m}`:`Before starting ${m}`;
 };

  // Search across chapters and completion states without changing saved filters.
  const searching=Boolean(query.trim());
  const matching=useMemo(()=>query.trim()
    ?rows.filter(r=>searchMatch(r,query,[guideText(r),recognition(r),r.description,r.location,r.regions].join(' ')))
    :rows
  ,[rows,query]);
  const pins=useMemo(()=>matching.filter(r=>r.coordinates&&(searching||(view.matches(r)&&(!ignored(r)||protectedItem(r))&&!disabled.includes(mapLayer(r))&&!(hideCompleted&&done(r)&&filter!=='Completed')&&matchesMapCategory(r,mapCategory)&&(!mapCharacter||r.character===mapCharacter)))),[searching,matching,disabled,mapCategory,mapCharacter,view,hideCompleted,filter]);
 const items=rows.filter(track),chapter=items.filter(r=>r.chapter===plan.chapter),official=items.filter(required);
 const progress=list=>percent(list.filter(done).length,list.length);
 const allow=r=>{
   if(hideCompleted&&done(r)&&filter!=='Completed')return false;
   return filter==='All'||({'Incomplete':!done(r),'Completed':done(r),'Main story':r.category==='Main Story','Side':/side|contact|stranger/i.test(r.category),'Collectibles':r.category==='Collectibles','Missable':missable(r),'Required 100%':required(r)})[filter];
 };
 const order=r=>plan.order.get(plan.scheduledFor(r))??plan.order.get(r.id)??r.storyOrder??99999;
 const chronological=(a,b)=>view.priority(a)-view.priority(b)||order(a)-order(b)||Number(missable(b))-Number(missable(a));

 const localOnly=r=>missable(r)||protectedItem(r)||(view.focused&&view.story(r))||tab!=='Route'||local(r)||r.id===plan.next?.id||r.id===plan.current?.id;
 const pendingReview=r=>tab==='Route'&&!query&&protectedItem(r)&&!view.story(r)&&view.priority(r)>2;
 const list=searching?matching.filter(track).sort(chronological):matching.filter(r=>track(r)&&view.matches(r)&&allow(r)&&!(filter==='All'&&pendingReview(r))&&
   (tab!=='Route'||!done(r)||!hiddenDone.has(r.id))&&
   (protectedItem(r)||query||tab!=='Route'||plan.status(r)!=='Deferred')&&
   (protectedItem(r)||query||tab!=='Route'||!ignored(r))&&
   (query||localOnly(r))
 ).sort(chronological);

 const candidates=view.focused?[...list.filter(protectedItem),...(list.includes(plan.next)?[plan.next]:[]),...list]:[...plan.queue,plan.head,...list].filter(Boolean);
 const hero=searching?null:candidates.find(r=>matching.includes(r)&&allow(r)&&!done(r)&&plan.status(r)==='Available now'&&(!ignored(r)||protectedItem(r))&&localOnly(r))
   || candidates.find(r=>matching.includes(r)&&allow(r)&&!done(r)&&plan.status(r)==='Available now'&&(!ignored(r)||protectedItem(r)));

 const groups=new Map();
 for(const r of list.filter(r=>tab!=='Route'||r!==(selected&&pins.includes(selected)&&!query?selected:hero)).slice(0,limit)){
   let label;
   if(protectedItem(r)&&!view.story(r))label=view.review.get(r.id);
   else if(query||tab==='Checklist')label=r.category;
   else if(tab==='Route'){
     const during=r.inMission&&(r.inMission===plan.next?.id||r.inMission===plan.current?.id);
     const dm=plan.idx.get(r.inMission);
     if(during&&dm)label=`During ${dm.name}`;
     else {
       const reg=(r.region||r.regions?.[0]||'').trim();
       label=`Chapter ${r.chapter||plan.chapter}${reg?' · '+reg:''}`;
     }
   }else{
     const stage=plan.idx.get(plan.scheduledFor(r));
     label=stage&&unlocked(stage)?'After '+stage.name:r.chapter?'Chapter '+r.chapter:'Open-world activities';
   }
   if(!groups.has(label))groups.set(label,[]);groups.get(label).push(r);
 }

 function target(r){
   if(searching){select(r);refocus(n=>n+1);return;}
   if(mapCharacter&&mapCharacter!==r.character)setMapCharacter('');
   if(!matchesMapCategory(r,mapCategory))setMapCategory('');
   const g=mapLayer(r);
   setDisabled(d=>{
     let next=d.includes(g)?d.filter(x=>x!==g):d;

     return next;
   });
   select(r);
   refocus(n=>n+1);
 }
 function skipControl(r){
   if(done(r)||protectedItem(r)||!plan.policy.optional(r))return null;
   const manual='defer.'+r.id,ack='risk.'+r.id,active='active.'+r.id;
   if(plan.status(r)==='Deferred')return <button onClick={()=>write({[manual]:false,[ack]:false,[active]:Boolean(plan.policy.policies(r).length)})}>Restore</button>;
   if(plan.policy.protectedBy.has(r.id))return <small>Needed for {plan.policy.protectedBy.get(r.id).name}</small>;
   if(missable(r)||r.inMission){
     const when=deadlineText(r);
     return <small title="Missable objectives cannot be skipped">{when?'Missable · '+when:'Missable · cannot skip'}</small>;
   }
   const risk=plan.policy.risk(r);
   const review=risk||!plan.policy.safe.has(r.id)||r.verification==='unverified';
   return <button onClick={()=>write({[manual]:true,[ack]:review,[active]:false})}>Skip for now</button>;
 }
 function actions(r){return <div className="cp-actions"><button disabled={!r.coordinates} title={r.coordinates?'Locate objective':'No verified coordinates'} onClick={()=>target(r)}>Show on map</button><button onClick={()=>inspect(r)}>Details</button>{skipControl(r)}</div>;}
 useEffect(()=>{if(!msg)return;const t=setTimeout(dismiss,6500);return()=>clearTimeout(t);},[msg]);
 useEffect(()=>{if(!detail)return;const key=e=>{if(e.key==='Escape')inspect(null);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[detail]);
 const [fold,setFold]=useState(false);
 const featured=!query&&tab==='Route'?(selected&&pins.includes(selected)?selected:hero):null;
 useEffect(()=>{if(featured&&selected)document.querySelector('.cp-scroll')?.scrollTo(0,0);},[selected,focus]);
 const fullProgress=progress(items);
 return <main className="cp" data-theme={theme}><header><a className="cp-brand" href="/"><b>VI</b> GTA VI Tracker <small>· Leonida Companion</small></a><label className="cp-search">⌕ <input aria-label="Search tracker" value={query} onChange={e=>{search(e.target.value);more(40);}} placeholder="Search Leonida"/></label><nav>{['Route','Checklist','Overview'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{setTab(t);more(40);}}>{t}</button>)}</nav><div className="cp-metrics" title="Official is the share of verified required catalog entries checked. Game weighting may differ."><small>Official <b>{progress(official)}</b></small><small>Full <b>{fullProgress}</b></small></div><button className="cp-theme-btn" onClick={()=>setTheme(t=>t==='dark'?'light':'dark')} aria-label="Toggle dark mode">{theme==='dark'?'☀ Light':'☾ Dark'}</button>{save?.cloud?<span>{save.pending?'Syncing…':'Cloud saved'}</span>:<a href="/signin-with-chatgpt?return_to=%2F">Sign in to sync</a>}</header>
 <div className="cp-body">
 <div className={'cp-tools'+(fold?' folded':'')}>
   <button className="cp-fold" aria-expanded={!fold} aria-label="Toggle map layers" onClick={()=>setFold(!fold)}><span>Map layers</span>{fold?'›':'‹'}</button>
   {layers.map((layer,i)=><button className="cp-switch" key={layer} title={layer} aria-label={layer} aria-pressed={!disabled.includes(layer)}
     onClick={()=>setDisabled(prev=>prev.includes(layer)?prev.filter(x=>x!==layer):[...prev,layer])}>
     <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d={symbols[i]}/></svg><span>{layer}</span><em/>
   </button>)}
   {!fold&&<><label>Category
     <select value={mapCategory} onChange={e=>setMapCategory(e.target.value)}>
       <option value="">All categories</option>
       {['Main Story','Side Missions','Collectibles','Cocaine Flamingos','Collectible Weapons','Activities','Random encounters','Unique Items','Discoveries','Trophies','Endings'].map(c=><option key={c}>{c}</option>)}
     </select>
   </label>
   <label>Character
     <select value={mapCharacter} onChange={e=>setMapCharacter(e.target.value)}>
       <option value="">All</option>
       <option>Jason</option>
       <option>Lucia</option>
     </select>
   </label>
   <div className="cp-chapters">
   <label>Chapter<select aria-label="Filter by chapter" value={chapterFilter} onChange={e=>{setChapterFilter(e.target.value);more(40);}}>
     <option value="">All chapters</option><option value="current">Current chapter</option>
     {view.chapters.map(n=><option key={n} value={n}>Chapter {n}</option>)}
   </select></label>
   <button aria-pressed={storyOnly} onClick={()=>{setStoryOnly(!storyOnly);setFilter('All');search('');more(40);}}>Story + missables</button>
 </div>
 <label className="cp-hide-completed"><input type="checkbox" checked={hideCompleted} onChange={e=>setHideCompleted(e.target.checked)}/>Hide completed</label>
 </>}
 </div> <div className="cp-map"><Atlas rows={pins} allRows={rows} selected={pins.includes(selected)?selected:null} focusToken={focus} onSelect={target} onDetails={inspect} onToggle={toggle} onLocate={location=>write({location})} location={fields.location} stops={fields.stops} isDone={done} pinClass={color} describe={describe} theme={theme}>
   </Atlas></div>
 <aside><div className="cp-intro"><div className="cp-route-title"><h1>Chapter {plan.chapter}</h1>
   {tab==='Route'&&<button onClick={refreshRoute}>↻ Refresh</button>}<b>{progress(chapter)}</b></div>
 <div className="cp-meter"><div style={{width:progress(chapter)}}/></div>
 {tab!=='Overview'&&<details className="cp-options"><summary>Filter · {filter}</summary><div className="cp-filters">{filters.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{if(tab==='Route'&&(f==='All'||f==='Completed'))setHiddenDone(new Set());setFilter(f);more(40);}}>{f}</button>)}</div></details>}</div>
 <div className="cp-scroll">
 {searching&&<p role="status">Searching all chapters, including completed objectives. <button onClick={()=>search('')}>Clear search</button></p>}
 {view.focused&&tab==='Route'&&<details className="cp-review" open={plan.mandatory.length>0||plan.during.length>0}>
   <summary>Check before advancing · {view.review.size} risks &amp; prerequisites</summary>
   <p>Includes earlier risks and prerequisites across filters. Undocumented cutoffs may still exist.</p>
   {[...view.review].map(([id,reason])=>{const r=plan.idx.get(id);return <button key={id} onClick={()=>{setTab('Checklist');setFilter('All');search(r.name);more(40);}}>{r.name} · {deadlineText(r)||reason} · {plan.status(r)}</button>;})}
 </details>}
 {error&&<p role="alert">{error}</p>}{(tab==='Overview'&&!query)?<><h2>My playthrough</h2><p>{items.filter(done).length} of {items.length} catalog objectives completed.</p><p>Last mission · {plan.idx.get(fields.lastMission)?.name||'No mission recorded'}</p><p>Chapter {plan.chapter} · {progress(chapter)}</p></>:<>{featured&&<article className="cp-hero">
   <div className="cp-cover"><small>{featured===hero?'Recommended next':featured.category}</small><h2>{featured.name}</h2></div>
   <div className="cp-meta">{[featured.character,featured.region].filter(Boolean).join(' · ')} {missable(featured)&&<b>Missable</b>}</div>
   {(deadlineText(featured)||featured.trigger)&&<strong className="cp-alert">{deadlineText(featured)||featured.trigger}</strong>}
   <p>{describe(featured)}</p>
   {featured.walkthrough&&featured.walkthrough!==describe(featured)&&<><h3>Instructions</h3><p>{featured.walkthrough}</p></>}
   <WeaponGuide row={featured}/>
   <small>{plan.status(featured)} · {required(featured)?'Required 100%':featured.official?'Requirement under review':'Optional'}</small>
   <div className="cp-actions">
   {track(featured)&&<button disabled={!save} onClick={()=>{toggle(featured);select(null);inspect(null);}}>{done(featured)?'Undo completion':'Mark complete'}</button>}
   {featured.coordinates&&<button onClick={()=>target(featured)}>Show on map</button>}
   {featured!==hero&&<button onClick={()=>{select(null);inspect(null);}}>Back to list</button>}
   {skipControl(featured)}
   </div>
 </article>}
 {[...groups].map(([label,entries],i)=><section key={label}><h3><span>{String(i+1).padStart(2,'0')}</span> {label}</h3>{entries.map(r=><article key={r.id} className={'cp-card '+(done(r)?'done ':'')+(missable(r)?'risk':'')}><label><input type="checkbox" disabled={!save} checked={done(r)} onChange={()=>toggle(r)}/><strong>{r.name}</strong></label><p>{describe(r)}</p><small>{[r.character,r.region,r.subcategory||r.category,plan.status(r)].filter(Boolean).join(' · ')}</small><div className="cp-badges">{missable(r)&&<b>Missable</b>}{deadlineText(r)&&`${deadlineText(r)} · `}{required(r)?'Required 100%':r.official?'Requirement under review':'Optional'}</div>{actions(r)}</article>)}</section>)}{!list.length&&<p>{query?'No matches for "'+query+'".':save?'No matching objectives.':'Opening playthrough…'}</p>}{list.length>limit&&<button onClick={()=>more(limit+50)}>Show more objectives</button>}</>}
 <footer><a href="/classic">Classic tracker · Profiles, route preferences &amp; backups ↗</a></footer></div></aside></div>
 {detail&&<div className="cp-overlay"><section role="dialog" aria-modal="true" aria-label="Objective details"><button autoFocus onClick={()=>inspect(null)}>Close</button><small>{detail.subcategory||detail.category}</small><h2>{detail.name}</h2><p>{describe(detail)}</p>{detail.walkthrough&&<p>{detail.walkthrough}</p>}<p>{[detail.region,detail.character,plan.status(detail)].filter(Boolean).join(' · ')}</p><WeaponGuide row={detail}/>{detail.coordinates&&<button onClick={()=>{target(detail);inspect(null);}}>Show on map</button>}</section></div>}
 {msg&&<div className="cp-toast" role="status">{msg} {undo&&<button onClick={revert}>Undo</button>}</div>}
</main>;
}
