'use client';
import {useEffect,useRef,useState} from 'react';
import './atlas.css';
import {recognition} from './recognition';
const base='/gta-data/map/';
let ready;
function script(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();fail(Error('Map library failed to load.'));};document.head.appendChild(s);});}
function libraries(){
 if(!ready){ready=(async()=>{if(!window.L)await script(base+'vendor/leaflet.js');if(!window.L.markerClusterGroup)await script(base+'vendor/leaflet.markercluster.js');return window.L;})().catch(e=>{ready=null;throw e;});}
 return ready;
}
export const project=p=>[-(16384-p.y)/32,(p.x+16384)/32];
export const unproject=p=>({x:Math.round(p.lng*32-16384),y:Math.round(16384+p.lat*32)});
const points=r=>r?.coordinates?[r.coordinates,...(r.additionalLocations||[])]:[];
export default function Atlas(props){
 const {rows,selected,onSelect,onLocate,location,stops,allRows,focusToken,isDone,onToggle}=props;
 const el=useRef(null),wrap=useRef(null),api=useRef(null),live=useRef(props),pick=useRef(false);
 live.current=props;
 const [loaded,setLoaded]=useState(false),[error,setError]=useState(''),[picking,setPicking]=useState(false),[full,setFull]=useState(false),[alt,setAlt]=useState(0),[distance,setDistance]=useState(0);
 useEffect(()=>{let canceled=false,map;
 Promise.all([libraries(),fetch(base+'tile-levels.json').then(r=>r.json()),fetch(base+'labels.json').then(r=>r.json())]).then(([L,levels,labels])=>{
 if(canceled)return;
 map=L.map(el.current,{crs:L.CRS.Simple,minZoom:-1,maxZoom:levels.length-1,maxBounds:[[-1050,-50],[50,1074]],preferCanvas:true,zoomControl:true,attributionControl:false});
 const OceanTiles=L.TileLayer.extend({getTileUrl(c){let [x0,y0,x1,y1]=levels[c.z];if(c.x<x0||c.y<y0||c.x>x1||c.y>y1)return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';return base+'tiles/'+c.z+'/'+c.x+'/'+c.y+'.webp';}});
 new OceanTiles('',{minNativeZoom:0,maxNativeZoom:levels.length-1,maxZoom:levels.length-1,noWrap:true}).addTo(map);
 const world=[[-800,235],[-230,610]];map.fitBounds(world,{padding:[6,6]});
 for(const l of labels){let node=document.createElement('span');node.textContent=l.name;L.marker([-l.y,l.x],{interactive:false,keyboard:false,zIndexOffset:-500,icon:L.divIcon({className:'ga-label',html:node,iconSize:[112,20],iconAnchor:[56,10]})}).addTo(map);}
 const clusters=L.markerClusterGroup({maxClusterRadius:42,showCoverageOnHover:false,removeOutsideVisibleBounds:true,animate:false,iconCreateFunction:c=>L.divIcon({className:'ga-cluster',html:String(c.getChildCount()),iconSize:[35,35]})}).addTo(map);
 const overlay=L.layerGroup().addTo(map);
 map.on('click',e=>{if(!pick.current)return;const p=unproject(e.latlng);if(Math.abs(p.x)>16384||Math.abs(p.y)>16384)return;live.current.onLocate(p);pick.current=false;setPicking(false);});
 const resize=new ResizeObserver(()=>map.invalidateSize());resize.observe(el.current);
 api.current={L,map,clusters,overlay,resize};setLoaded(true);
 }).catch(e=>!canceled&&setError(e.message));
 return()=>{canceled=true;api.current?.resize.disconnect();map?.remove();api.current=null;};
 },[]);
 useEffect(()=>{if(!loaded)return;
 const {L,clusters}=api.current;const list=[],icons={};
 for(const r of rows){const cls=isDone(r)?'done':props.pinClass?props.pinClass(r):r.category==='Main Story'?'story':r.category==='Collectibles'?'collect':'other';
 icons[cls]??=L.divIcon({className:'ga-pin '+cls,html:props.pinClass&&cls==='done'?'✓':'',iconSize:[12,12]});
 for(const p of points(r)){const marker=L.marker(project(p),{icon:icons[cls],title:r.name,alt:r.name,keyboard:true});marker.on('click',()=>onSelect(r));list.push(marker);}}
 clusters.clearLayers();clusters.addLayers(list);
 },[rows,loaded]);
 useEffect(()=>{if(!loaded)return;const {L,map,overlay}=api.current;overlay.clearLayers();
 const seq=(stops||[]).map(id=>allRows.find(x=>x.id===id)?.coordinates).filter(Boolean);if(location)seq.unshift(location);
 if(seq.length>1)L.polyline(seq.map(project),{color:'#f9c48e',weight:3,dashArray:'6 7',interactive:false}).addTo(overlay);
 setDistance(seq.reduce((sum,p,i)=>i?sum+Math.hypot(seq[i-1].x-p.x,seq[i-1].y-p.y):0,0));
 if(location)L.circleMarker(project(location),{radius:8,weight:3,color:'#fff',fillColor:'#63bbff',fillOpacity:1}).addTo(overlay).bindTooltip('Your location');
 const pos=points(selected)[alt]||selected?.coordinates;if(pos)L.circleMarker(project(pos),{radius:12,color:'#ffd28d',weight:4,fillOpacity:.2}).addTo(overlay);
 },[loaded,selected,alt,stops,location,allRows]);
 useEffect(()=>{setAlt(0);if(loaded&&selected?.coordinates)api.current.map.setView(project(selected.coordinates),Math.max(4,api.current.map.getZoom()),{animate:false});},[loaded,selected?.id,focusToken]);
 const selectedDone=selected&&isDone(selected);
 useEffect(()=>{
   if(!loaded||!props.pinClass||!selected?.coordinates)return;
   const {L,map}=api.current, node=document.createElement('div');
   const title=document.createElement('strong');title.textContent=selected.name;node.append(title);
   const desc=document.createElement('p');desc.textContent=props.describe(selected);node.append(desc);
   const category=document.createElement('small');category.textContent=selected.category;node.append(category);
   for(const [label,action] of [[selectedDone?'Undo completion':'Mark complete',()=>live.current.onToggle(selected)],['Open details',()=>live.current.onDetails(selected)]]){
     if(label!=='Open details'&&selected.trackable===false)continue;
     const button=document.createElement('button');button.textContent=label;button.onclick=action;node.append(button);
   }
   const popup=L.popup().setLatLng(project(points(selected)[alt]||selected.coordinates)).setContent(node).openOn(map);
   return ()=>popup.remove();
 },[loaded,selected,alt,focusToken,selectedDone,props.safe]);
 useEffect(()=>{if(!full)return;const close=e=>{if(e.key==='Escape')setFull(false);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[full]);
 return <section ref={wrap} className={'ga-atlas '+(full?'ga-full':'')}><div className="ga-toolbar"><strong>Leonida</strong><button onClick={()=>{pick.current=!pick.current;setPicking(pick.current);}} aria-pressed={picking}>{picking?'Cancel pin placement':'Set my location'}</button><button onClick={()=>setFull(!full)}>{full?'Exit fullscreen':'Fullscreen'}</button></div>{picking&&<div role="status">Tap a point on the map for your current location.</div>}{error&&<p role="alert">{error}</p>}<div ref={el} className="ga-canvas" aria-label="Interactive map of Leonida"/>{selected&&<div className="ga-selection"><div><strong>{props.describe?props.describe(selected):recognition(selected)}</strong><br/><small>{selected.name}</small></div>{selected.trackable!==false&&<button onClick={()=>onToggle(selected)}>{isDone(selected)?'Undo completion':'Mark complete'}</button>}{points(selected).length>1&&<label>Location <select value={alt} onChange={e=>{const n=Number(e.target.value);setAlt(n);api.current.map.setView(project(points(selected)[n]),5);}}>{points(selected).map((_,i)=><option key={i} value={i}>{i+1} of {points(selected).length}</option>)}</select></label>}</div>}<div className="ga-attrib"><span>{location?'Your pin · '+location.x+', '+location.y:'Manual location unset'}{distance>0?' · Direct route '+(distance/1000).toFixed(1)+' km':''}</span><span>Geography <a href="https://github.com/fbritoferreira/gta6">Open GTA 6 Map</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://gta6help.com/map/data/">GTA6Help</a> · <a href="https://jeanropke.github.io/GTAVIMap/">GTAVIMap</a> · <a href="https://leafletjs.com/">Leaflet</a></span></div></section>;
}
