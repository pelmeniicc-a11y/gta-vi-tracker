'use client';
import {useEffect,useRef,useState} from 'react';
import './atlas.css';
import {recognition} from './recognition';
import {badgeFor} from './badges';

const base='/gta-data/map/';
const gtadb='https://raw.githubusercontent.com/rolux/gtadb.org/main/maps/tiles/6/day/';
let ready;

function script(src){
  return new Promise((ok,fail)=>{
    const s=document.createElement('script');
    s.src=src;s.onload=ok;
    s.onerror=()=>{s.remove();fail(Error('Map library failed to load.'));};
    document.head.appendChild(s);
  });
}

function libraries(){
  if(!ready){
    ready=(async()=>{
      if(!window.L)await script(base+'vendor/leaflet.js');
      if(!window.L.markerClusterGroup)await script(base+'vendor/leaflet.markercluster.js');
      return window.L;
    })().catch(e=>{ready=null;throw e;});
  }
  return ready;
}

export const project=p=>{if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return[NaN,NaN];return[-(16384-p.y)/32,(p.x+16384)/32];};
export const unproject=p=>({x:Math.round(p.lng*32-16384),y:Math.round(16384+p.lat*32)});
const points=r=>r?.coordinates?[r.coordinates,...(r.additionalLocations||[])]:[];

export default function Atlas(props){
  const {rows,selected,onSelect,onLocate,location,stops,allRows,focusToken,isDone,onToggle}=props;
  const el=useRef(null),wrap=useRef(null),api=useRef(null),live=useRef(props),pick=useRef(false);
  const markerClicked=useRef(false);
  const prevSelected=useRef(null);
  const prevFocus=useRef(0);
  live.current=props;

  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState('');
  const [picking,setPicking]=useState(false);
  const [full,setFull]=useState(false);
  const [alt,setAlt]=useState(0);
  const [distance,setDistance]=useState(0);

  useEffect(()=>{
    let canceled=false,map;

    Promise.all([
      libraries(),
      fetch(base+'tile-levels.json').then(r=>r.json()),
      fetch(base+'labels.json').then(r=>r.json()),
    ]).then(([L,levels,labels])=>{
      if(canceled)return;

      map=L.map(el.current,{
        crs:L.CRS.Simple,
        minZoom:-1,
        maxZoom:levels.length-1,
        maxBounds:[[-1050,-50],[50,1074]],
        preferCanvas:true,
        zoomControl:true,
        attributionControl:false,
      });

      const DayTiles=L.TileLayer.extend({
        getTileUrl(c){
          const [x0,y0,x1,y1]=levels[c.z]||[];
          if(c.x<x0||c.y<y0||c.x>x1||c.y>y1){
            return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
          }
          return gtadb+c.z+'/'+c.z+','+c.y+','+c.x+'.jpg';
        },
      });

      new DayTiles('',{
        minNativeZoom:0,
        maxNativeZoom:levels.length-1,
        maxZoom:levels.length-1,
        noWrap:true,
        errorTileUrl:'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
      }).addTo(map);

      const world=[[-800,235],[-230,610]];
      map.fitBounds(world,{padding:[6,6]});

      for(const l of labels){
        const node=document.createElement('span');
        node.textContent=l.name;
        L.marker([-l.y,l.x],{
          interactive:false,keyboard:false,zIndexOffset:-500,
          icon:L.divIcon({className:'ga-label',html:node,iconSize:[180,24],iconAnchor:[90,12]}),
        }).addTo(map);
      }

      const clusters=L.markerClusterGroup({
        chunkedLoading:true,
        chunkInterval:150,
        chunkDelay:30,
        maxClusterRadius:18,
        showCoverageOnHover:false,
        animate:true,
        spiderfyOnMaxZoom:true,
        zoomToBoundsOnClick:true,
        spiderfyDistanceMultiplier:1.8,
        iconCreateFunction:c=>{
          const markers=c.getAllChildMarkers();
          const names=markers.slice(0,4).map(m=>m.options.title).filter(Boolean);
          const title=names.length
            ? names.join(', ')+(markers.length>4?`, +${markers.length-4} more`:'')
            : `${markers.length} objectives`;
          const safeTitle=title.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
          return L.divIcon({
            className:'ga-cluster',
            html:`<span title="${safeTitle}">${c.getChildCount()}</span>`,
            iconSize:[30,30],
            iconAnchor:[15,15],
          });
        },
      }).addTo(map);

      const overlay=L.layerGroup().addTo(map);

      map.on('click',e=>{
        if(!pick.current)return;
        const p=unproject(e.latlng);
        if(Math.abs(p.x)>16384||Math.abs(p.y)>16384)return;
        live.current.onLocate(p);
        pick.current=false;
        setPicking(false);
      });

      const resize=new ResizeObserver(()=>map.invalidateSize());
      resize.observe(el.current);

      api.current={L,map,clusters,overlay,resize};
      setLoaded(true);
    }).catch(e=>!canceled&&setError(e.message));

    return()=>{
      canceled=true;
      api.current?.resize.disconnect();
      map?.remove();
      api.current=null;
    };
  },[]);

  useEffect(()=>{
    if(!loaded||!api.current)return;
    const {L,clusters}=api.current;
    const list=[],icons={};

    for(const r of rows){
      try{
      const badge=badgeFor(r);
      const done=isDone(r);
      const key=`${badge.kind}|${badge.shape}|${badge.bg}|${done?'d':''}${badge.missable?'m':''}${badge.ring?'r':''}`;

      icons[key]??=(()=>{
        const spec=badge.shape==='pin'
          ? {size:[34,40],anchor:[17,38]}
          : badge.shape==='diamond'
            ? {size:[40,40],anchor:[20,20]}
            : badge.shape==='card'
              ? {size:[36,40],anchor:[18,20]}
              : {size:[34,34],anchor:[17,17]};
        return L.divIcon({
          className:'mg-marker'+(done?' is-done':''),
          html:`<span class="mg-shape mg-${badge.shape}${badge.ring?' has-ring':''}" style="--badge-bg:${badge.bg}">
                  ${badge.icon}
                  ${badge.missable?'<span class="mg-dot"></span>':''}
                </span>`,
          iconSize:spec.size,
          iconAnchor:spec.anchor,
        });
      })();

      points(r).forEach((p,i)=>{
        const proj=project(p);
        if(Number.isNaN(proj[0])||Number.isNaN(proj[1]))return;
        const marker=L.marker(proj,{
          icon:icons[key],title:r.name,alt:r.name,keyboard:true,
        });
        marker.on('click',()=>{
          markerClicked.current=true;
          setAlt(i);
          onSelect(r);
        });
        list.push(marker);
      });
      }catch(e){console.warn('Atlas marker failed for',r.id,e.message);}
    }

    clusters.clearLayers();
    clusters.addLayers(list);
    if(list.length){
      const {map}=api.current;
      const bounds=clusters.getBounds();
      map.fitBounds(bounds,{padding:[40,40],maxZoom:4});
    }
  },[rows,loaded]);

  useEffect(()=>{
    if(!loaded||!selected?.coordinates||!api.current)return;

    let useAlt=alt;
    if(!markerClicked.current){
      if(selected.id!==prevSelected.current || focusToken!==prevFocus.current){
        useAlt=0;
        if(alt!==0)setAlt(0);
      }
    }

    markerClicked.current=false;
    prevSelected.current=selected.id;
    prevFocus.current=focusToken;

    const pos=points(selected)[useAlt]||selected.coordinates;
    const {L,map}=api.current;
    map.setView(
      project(pos),
      Math.max(4,map.getZoom()),
      {animate:false}
    );
  },[loaded,selected?.id,focusToken,alt]);

  useEffect(()=>{
    if(!loaded||!api.current)return;
    const {L,map,overlay}=api.current;
    overlay.clearLayers();

    const seq=(stops||[]).map(id=>allRows.find(x=>x.id===id)?.coordinates).filter(Boolean);
    if(location)seq.unshift(location);

    if(seq.length>1){
      L.polyline(seq.map(project),{
        color:'#f9c48e',weight:3,dashArray:'6 7',interactive:false,
      }).addTo(overlay);
    }

    setDistance(seq.reduce((sum,p,i)=>i?sum+Math.hypot(seq[i-1].x-p.x,seq[i-1].y-p.y):0,0));

    if(location){
      L.circleMarker(project(location),{
        radius:8,weight:3,color:'#fff',fillColor:'#63bbff',fillOpacity:1,
      }).addTo(overlay).bindTooltip('Your location');
    }

    const pos=points(selected)[alt]||selected?.coordinates;
    if(pos){
      L.circleMarker(project(pos),{
        radius:12,color:'#ffd28d',weight:4,fillOpacity:.2,
      }).addTo(overlay);
    }
  },[loaded,selected,alt,stops,location,allRows]);

  const selectedDone=selected&&isDone(selected);

  useEffect(()=>{
    if(!loaded||!selected?.coordinates||!api.current)return;
    const {L,map}=api.current;
    const node=document.createElement('div');

    const title=document.createElement('strong');
    title.textContent=selected.name;
    node.append(title);

    const desc=document.createElement('p');
    desc.textContent=props.describe(selected);
    node.append(desc);

    const category=document.createElement('small');
    category.textContent=selected.category;
    node.append(category);

    for(const [label,action] of [
      [selectedDone?'Undo completion':'Mark complete',()=>live.current.onToggle(selected)],
      ['Open details',()=>live.current.onDetails(selected)],
    ]){
      if(label!=='Open details'&&selected.trackable===false)continue;
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=action;
      node.append(button);
    }

    const popup=L.popup()
      .setLatLng(project(points(selected)[alt]||selected.coordinates))
      .setContent(node)
      .openOn(map);

    return ()=>popup.remove();
  },[loaded,selected,alt,focusToken,selectedDone]);

  useEffect(()=>{
    if(!full)return;
    const close=e=>{if(e.key==='Escape')setFull(false);};
    window.addEventListener('keydown',close);
    return()=>window.removeEventListener('keydown',close);
  },[full]);

  return (
    <section ref={wrap} className={'ga-atlas '+(full?'ga-full':'')}>
      <div className="ga-toolbar">
        <strong>Leonida</strong>
        <button onClick={()=>{pick.current=!pick.current;setPicking(pick.current);}} aria-pressed={picking}>
          {picking?'Cancel pin placement':'Set my location'}
        </button>
        <button onClick={()=>setFull(!full)}>{full?'Exit fullscreen':'Fullscreen'}</button>
      </div>

      {picking&&<div role="status">Tap a point on the map for your current location.</div>}
      {error&&<p role="alert">{error}</p>}

      <div ref={el} className="ga-canvas" aria-label="Interactive map of Leonida"/>

      {selected&&(
        <div className="ga-selection">
          <div>
            <strong>{props.describe?props.describe(selected):recognition(selected)}</strong><br/>
            <small>{selected.name}</small>
          </div>
          {selected.trackable!==false&&(
            <button onClick={()=>onToggle(selected)}>
              {isDone(selected)?'Undo completion':'Mark complete'}
            </button>
          )}
          {points(selected).length>1&&(
            <label>
              Location
              <select value={alt} onChange={e=>{
                const n=Number(e.target.value);
                setAlt(n);
                markerClicked.current=true;
                api.current.map.setView(project(points(selected)[n]),Math.max(4,api.current.map.getZoom()),{animate:false});
              }}>
                {points(selected).map((_,i)=><option key={i} value={i}>{i+1} of {points(selected).length}</option>)}
              </select>
            </label>
          )}
        </div>
      )}

      <div className="ga-attrib">
        <span>
          {location?'Your pin · '+location.x+', '+location.y:'Manual location unset'}
          {distance>0?' · Direct route '+(distance/1000).toFixed(1)+' km':''}
        </span>
        <span>
          Geography <a href="https://github.com/fbritoferreira/gta6">Open GTA 6 Map</a> ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·{' '}
          <a href="https://gta6help.com/map/data/">GTA6Help</a> ·{' '}
          <a href="https://jeanropke.github.io/GTAVIMap/">GTAVIMap</a> ·{' '}
          <a href="https://leafletjs.com/">Leaflet</a>
        </span>
      </div>
    </section>
  );
}