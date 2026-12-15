'use client';
import {useEffect,useMemo,useState} from 'react';
import Atlas from './Atlas';
import {recognition} from './recognition';
import {missable,track} from './planner.mjs';
import {searchMatch} from './quest-updates.mjs';
import './companion.css';

const filters=['All','Incomplete','Completed','Main story','Side','Collectibles','Missable','Required 100%'];
const layers=['Story','Collectibles','Activities','Missable','Completed'];
const group=r=>missable(r)?'Missable':r.category==='Main Story'?'Story':r.category==='Collectibles'?'Collectibles':'Activities';
const color=r=>({'Story':'story','Collectibles':'collect','Missable':'risk','Activities':'other'})[group(r)];
const required=r=>Boolean(r.official&&r.verification==='verified');
const percent=(n,d)=>d?Math.round(n*100/d)+'%':'—';

export default function Companion({rows,plan,fields,save,toggle,write,visible,msg,undo,revert,dismiss,error,quickSkip}){
 const [tab,setTab]=useState('Route'),[filter,setFilter]=useState('All'),[query,search]=useState(''),[disabled,setDisabled]=useState([]),[limit,more]=useState(40);
 const [selected,select]=useState(null),[detail,inspect]=useState(null),[focus,refocus]=useState(0);
 const safe=fields.spoilers!==false,done=r=>Boolean(plan.done(r.id));
 const describe=r=>safe?'Gameplay details hidden while spoiler-safe is on.':recognition(r)||r.description||'Gameplay details have not been documented.';
 const matching=useMemo(()=>rows.filter(r=>visible(r)&&(!query||searchMatch(r,query,[recognition(r),r.description,r.location,r.regions].join(' ')))),[rows,plan,query,safe]);
 const pins=useMemo(()=>matching.filter(r=>r.coordinates&&!disabled.includes(group(r))&&!(done(r)&&disabled.includes('Completed'))),[matching,disabled]);
 const items=rows.filter(track),chapter=items.filter(r=>r.chapter===plan.chapter),official=items.filter(required);
 const progress=list=>percent(list.filter(done).length,list.length);
 const allow=r=>filter==='All'||({'Incomplete':!done(r),'Completed':done(r),'Main story':r.category==='Main Story','Side':/side|contact|stranger/i.test(r.category),'Collectibles':r.category==='Collectibles','Missable':missable(r),'Required 100%':required(r)})[filter];
 const order=r=>plan.order.get(plan.scheduledFor(r))??plan.order.get(r.id)??r.storyOrder??99999;
 const chronological=(a,b)=>(a.chapter??99)-(b.chapter??99)||order(a)-order(b)||Number(missable(b))-Number(missable(a));
 const list=matching.filter(r=>track(r)&&allow(r)&&(tab!=='Route'||plan.status(r)!=='Deferred')).sort(chronological);
 const candidates=[...plan.queue,plan.head,...list].filter(Boolean);
 const hero=candidates.find(r=>matching.includes(r)&&allow(r)&&!done(r)&&plan.status(r)==='Available now');
 const groups=new Map();
 for(const r of list.filter(r=>tab!=='Route'||r!==hero).slice(0,limit)){
   const stage=plan.idx.get(plan.scheduledFor(r)),label=tab==='Checklist'?r.category:stage&&visible(stage)?'After '+stage.name:r.chapter?'Chapter '+r.chapter:'Open-world activities';
   if(!groups.has(label))groups.set(label,[]);groups.get(label).push(r);
 }
 function target(r){setDisabled([]);select(r);refocus(n=>n+1);}
 function actions(r){return <div className="cp-actions"><button disabled={!r.coordinates} title={r.coordinates?'Locate objective':'No verified coordinates'} onClick={()=>target(r)}>Show on map</button><button onClick={()=>inspect(r)}>Details</button>{quickSkip(r)}</div>;}
 useEffect(()=>{if(!msg)return;const t=setTimeout(dismiss,6500);return()=>clearTimeout(t);},[msg]);
 useEffect(()=>{if(!detail)return;const key=e=>{if(e.key==='Escape')inspect(null);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[detail]);
 return <main className="cp"><header><a className="cp-brand" href="/"><b>VI</b> GTA VI Tracker <small>· Leonida Companion</small></a><label className="cp-search">⌕ <input aria-label="Search tracker" value={query} onChange={e=>{search(e.target.value);more(40);}} placeholder="Search missions, places, activities…"/></label><span className="cp-ring" style={{'--progress':progress(chapter)}}>{progress(chapter)}</span><div className="cp-metrics" title="Official is the share of verified required catalog entries checked. Game weighting may differ."><small>Official 100% checklist <b>{progress(official)}</b></small><small>Full completion <b>{progress(items)}</b></small></div><label><input type="checkbox" checked={safe} onChange={e=>write({spoilers:e.target.checked})}/> Spoiler-safe</label>{save?.cloud?<span>{save.pending?'Syncing…':'Cloud saved'}</span>:<a href="/signin-with-chatgpt?return_to=%2Fgta-vi">Sign in to sync</a>}</header>
 <div className="cp-body"><div className="cp-map"><Atlas rows={pins} allRows={rows} selected={pins.includes(selected)?selected:null} focusToken={focus} onSelect={target} onDetails={inspect} onToggle={toggle} onLocate={location=>write({location})} location={fields.location} stops={fields.stops} isDone={done} pinClass={color} describe={describe} safe={safe}/>
 <div className="cp-rail" aria-label="Map layers">{layers.map(l=><button key={l} aria-pressed={!disabled.includes(l)} onClick={()=>setDisabled(disabled.includes(l)?disabled.filter(x=>x!==l):[...disabled,l])}>{l}</button>)}</div><div className="cp-legend">{layers.map((l,i)=><span key={l} style={{'--dot':['#e74887','#4483cd','#dd961b','#c83244','#338659'][i]}}>{l}</span>)}</div></div>
 <aside><div className="cp-intro"><small>LEONIDA COMPANION</small><h1>Recommended Route</h1><p>Chapter {plan.chapter} · {progress(chapter)} complete</p><nav>{['Route','Checklist','Overview'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{setTab(t);more(40);}}>{t}</button>)}</nav>{tab!=='Overview'&&<div className="cp-filters">{filters.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);more(40);}}>{f}</button>)}</div>}</div>
 <div className="cp-scroll">{error&&<p role="alert">{error}</p>}{tab==='Overview'?<><h2>My playthrough</h2><p>{items.filter(done).length} of {items.length} catalog objectives completed.</p><p>Last mission · {plan.idx.get(fields.lastMission)?.name||'No mission recorded'}</p><p>Chapter {plan.chapter} · {progress(chapter)}</p></>:<>{tab==='Route'&&hero&&<article className="cp-hero"><small>RECOMMENDED NEXT</small><h2>{hero.name}</h2><p>{describe(hero)}</p><button disabled={!save} onClick={()=>toggle(hero)}>Mark complete</button>{actions(hero)}</article>}
 {[...groups].map(([label,entries],i)=><section key={label}><h3><span>{String(i+1).padStart(2,'0')}</span> {label}</h3>{entries.map(r=><article key={r.id} className={'cp-card '+(done(r)?'done ':'')+(missable(r)?'risk':'')}><label><input type="checkbox" disabled={!save} checked={done(r)} onChange={()=>toggle(r)}/><strong>{r.name}</strong></label><p>{describe(r)}</p><small>{[r.character,r.region,r.subcategory||r.category,plan.status(r)].filter(Boolean).join(' · ')}</small><div className="cp-badges">{missable(r)&&<b>Missable</b>}{required(r)?'Required 100%':r.official?'Requirement under review':'Optional'}</div>{actions(r)}</article>)}</section>)}{!list.length&&<p>{save?'No matching objectives.':'Opening playthrough…'}</p>}{list.length>limit&&<button onClick={()=>more(limit+50)}>Show more objectives</button>}</>}
 <footer><a href="/gta-vi/classic">Classic tracker · Profiles, route preferences &amp; backups ↗</a></footer></div></aside></div>
 {detail&&<div className="cp-overlay"><section role="dialog" aria-modal="true" aria-label="Objective details"><button autoFocus onClick={()=>inspect(null)}>Close</button><small>{detail.subcategory||detail.category}</small><h2>{detail.name}</h2><p>{describe(detail)}</p>{!safe&&<p>{detail.walkthrough}</p>}<p>{[detail.region,detail.character,plan.status(detail)].filter(Boolean).join(' · ')}</p>{detail.coordinates&&<button onClick={()=>{target(detail);inspect(null);}}>Show on map</button>}</section></div>}
 {msg&&<div className="cp-toast" role="status">{msg} {undo&&<button onClick={revert}>Undo</button>}</div>}</main>;
}
