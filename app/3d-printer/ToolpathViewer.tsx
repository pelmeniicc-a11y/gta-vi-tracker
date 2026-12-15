'use client';
import {useEffect,useMemo,useRef,useState,Component,type ReactNode} from 'react';
import {Canvas,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import * as THREE from 'three';
import {bedBounds,layerAlignment} from '../../bridge/src/shared/presentation';
import ToolpathFallback from './ToolpathFallback';
import type {ModelData,Telemetry} from '../../bridge/src/shared/types';
class ViewerBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?<div className="empty-view"><strong>3D view unavailable</strong><span>Enable hardware acceleration or try another browser.</span></div>:this.props.children;}}
function Geometry({model,current,mode,fit,reset,future}:{model:ModelData;current:number;mode:string;fit:number;reset:number;future:boolean}){
  const controls=useRef<any>(null);const {camera,invalidate,size}=useThree();
  const geometry=useMemo(()=>{
    const n=model.layers.length,lines=new Float32Array(n*6),surface=new Float32Array(mode==='model'?n*18:0);let at=0;
    const half=(model.nozzleDiameter||0.4)/2;
    for(let i=0;i<n;i++){
      const p=model.positions.slice(i*6,i*6+6);const [x,y,z,a,b,c]=p;
      lines.set([x,z,-y,a,c,-b],i*6);
      if(mode!=='model')continue;
      const dx=a-x,dy=b-y,len=Math.hypot(dx,dy)||1,nx=-dy/len*half,ny=dx/len*half;
      const A=[x+nx,z,-y-ny],B=[a+nx,c,-b-ny],C=[a-nx,c,-b+ny],D=[x-nx,z,-y+ny];
      for(const v of [A,B,C,A,C,D]){surface.set(v,at);at+=3;}
    }
    const create=(array:Float32Array)=>{const base=new THREE.BufferAttribute(array,3);return Array.from({length:3},()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',base);g.computeBoundingSphere();return g;});};
    const line=create(lines),mesh=create(surface);const bounds=new THREE.Box3().setFromBufferAttribute(line[0].getAttribute('position') as THREE.BufferAttribute);
    return {line,mesh,bounds};
  },[model,mode]);
  useEffect(()=>()=>{geometry.line.forEach(g=>g.dispose());geometry.mesh.forEach(g=>g.dispose());},[geometry]);
  useEffect(()=>{
    const before=model.layers.findIndex(l=>l>=current),after=model.layers.findIndex(l=>l>current),total=model.layers.length;
    const p=current<=0?0:before<0?total:before,a=current<=0?0:after<0?total:after;
    for(const [geos,factor] of [[geometry.line,2],[geometry.mesh,6]] as const){geos[0].setDrawRange(0,p*factor);geos[1].setDrawRange(p*factor,(a-p)*factor);geos[2].setDrawRange(a*factor,(future||current===0?total-a:0)*factor);}
    invalidate();
  },[current,model,geometry,invalidate,future]);
  useEffect(()=>{
    const centre=geometry.bounds.getCenter(new THREE.Vector3()),extent=geometry.bounds.getSize(new THREE.Vector3());
    const distance=Math.max(extent.x,extent.y,extent.z,15)*1.7/Math.min(1,size.width/Math.max(1,size.height));
    const direction=fit&&controls.current?camera.position.clone().sub(controls.current.target).normalize():new THREE.Vector3(1,0.8,1).normalize();
    camera.position.copy(centre).addScaledVector(direction,distance);camera.near=Math.max(0.1,distance/1000);camera.far=Math.max(2000,distance*10);(camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    controls.current?.target.copy(centre);controls.current?.update();invalidate();
  },[geometry,fit,reset,camera,invalidate,size.width,size.height]);
  const bed=bedBounds(model);
  return <><gridHelper args={[1,22,'#34404b','#18212b']} scale={[bed[2]-bed[0],1,bed[3]-bed[1]]} position={[(bed[0]+bed[2])/2,-0.03,-(bed[1]+bed[3])/2]}/>{['#47a6ff','#f7b955','#a9b8c5'].map((color,i)=>mode==='model'?<mesh key={i} geometry={geometry.mesh[i]} frustumCulled={false}><meshBasicMaterial color={color} side={THREE.DoubleSide} transparent={i===2} opacity={i===2?0.08:1} depthWrite={i!==2}/></mesh>:<lineSegments key={i} geometry={geometry.line[i]} frustumCulled={false}><lineBasicMaterial color={color} transparent={i===2} opacity={i===2?0.08:1} depthWrite={i!==2}/></lineSegments>)}<OrbitControls ref={controls} makeDefault enableDamping={false} minDistance={2} maxDistance={2000}/></>;
}
export default function ToolpathViewer({model,state,stale}:{model:ModelData|null;state:Telemetry;stale:boolean}){
  const[mode,setMode]=useState('toolpath'),[fit,setFit]=useState(0),[reset,setReset]=useState(0),[webgl,setWebgl]=useState<boolean|null>(null),[future,setFuture]=useState(false);
  useEffect(()=>{try{const context=document.createElement('canvas').getContext('webgl2');setWebgl(!!context);context?.getExtension('WEBGL_lose_context')?.loseContext();}catch{setWebgl(false);}},[]);
  const {current,source}=model?layerAlignment(model,state):{current:0,source:'Layer alignment unavailable'};
  return <div className="visual-wrap viewer-wrap"><div className="viewer-toolbar">{['model','toolpath'].map(v=><button key={v} disabled={!model} className={'btn small '+(mode===v?'primary':'')} onClick={()=>setMode(v)}>{v==='model'?'Model':'Toolpath'}</button>)}<button className="btn small" disabled={!model} onClick={()=>setFit(v=>v+1)}>Fit</button><button className="btn small" disabled={!model} onClick={()=>{setFit(0);setReset(v=>v+1);}}>Reset</button><button className={'btn small '+(future?'primary':'')} disabled={!model} aria-pressed={future} onClick={()=>setFuture(v=>!v)}>Future layers</button></div>{model&&webgl===false?<ToolpathFallback model={model} current={current} mode={mode} fit={fit} reset={reset} future={future}/>:model&&webgl?<ViewerBoundary key={model.id}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{fov:40,position:[200,180,200]}} aria-label="Actual sliced G-code model; drag to rotate and pinch or scroll to zoom"><Geometry model={model} current={current} mode={mode} fit={fit} reset={reset} future={future}/></Canvas></ViewerBoundary>:<div className="empty-view"><span className="empty-symbol">◇</span><strong>No matching sliced file</strong><span>The bridge will load the current print from your G-code folder.</span></div>}<div className="viewer-note">{model?`${stale?'Last known · ':''}${source} · drag to rotate · scroll / pinch to zoom`:'Actual G-code geometry appears here'}</div><div className="viewer-legend"><span><i className="legend-swatch" style={{background:'#47a6ff'}}/>Printed</span><span><i className="legend-swatch" style={{background:'#f7b955'}}/>Active</span><span><i className="legend-swatch" style={{background:'#a9b8c5'}}/>Future</span></div></div>;
}
