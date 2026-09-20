'use client';
import {useEffect,useRef} from 'react';
import {bedBounds} from '../../bridge/src/shared/presentation';
import type {ModelData} from '../../bridge/src/shared/types';
// A true 3D projection of the same extrusion coordinates, used only without WebGL.
export default function ToolpathFallback({model,current,mode,fit,reset,future}:{model:ModelData;current:number;mode:string;fit:number;reset:number;future:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null),view=useRef({yaw:.65,pitch:.62,zoom:1}),pointers=useRef(new Map<number,{x:number;y:number}>()),draw=useRef<()=>void>(()=>{});
  useEffect(()=>{view.current={yaw:.65,pitch:.62,zoom:1};draw.current();},[reset,model]);
  useEffect(()=>{view.current.zoom=1;draw.current();},[fit]);
  useEffect(()=>{
    const el=canvas.current!;let pending=0;
    const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<model.positions.length;i+=3)for(let j=0;j<3;j++){bounds[j]=Math.min(bounds[j],model.positions[i+j]);bounds[j+3]=Math.max(bounds[j+3],model.positions[i+j]);}
    const centre=[0,1,2].map(i=>(bounds[i]+bounds[i+3])/2),extent=Math.max(...[0,1,2].map(i=>bounds[i+3]-bounds[i]),5);
    const step=1;
    const render=()=>{
      pending=0;const ctx=el.getContext('2d');if(!ctx)return;const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);el.width=w*dpr;el.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
      const {yaw,pitch,zoom}=view.current,scale=Math.min(w,h)*.6/extent*zoom,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const project=(x:number,y:number,z:number)=>{const a=x-centre[0],b=z-centre[2],c=-(y-centre[1]);const rx=a*cy+c*sy,rz=-a*sy+c*cy,ry=b*cp-rz*sp,depth=b*sp+rz*cp;return [w/2+rx*scale,h/2-ry*scale,depth];};
      const bed=bedBounds(model);ctx.strokeStyle='#26323d';ctx.lineWidth=.6;for(let i=0;i<=22;i++){const x=bed[0]+(bed[2]-bed[0])*i/22,y=bed[1]+(bed[3]-bed[1])*i/22;for(const [a,b] of [[project(x,bed[1],0),project(x,bed[3],0)],[project(bed[0],y,0),project(bed[2],y,0)]]){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}}
      const segments:{a:number[];b:number[];layer:number;depth:number}[]=[];
      for(let i=0;i<model.layers.length;i+=step){if(current>0&&!future&&model.layers[i]>current)continue;const p=i*6,a=project(model.positions[p],model.positions[p+1],model.positions[p+2]),b=project(model.positions[p+3],model.positions[p+4],model.positions[p+5]);segments.push({a,b,layer:model.layers[i],depth:(a[2]+b[2])/2});}
      segments.sort((a,b)=>a.depth-b.depth);ctx.lineCap='round';
      for(const s of segments){const active=s.layer===current,printed=s.layer<current;ctx.strokeStyle=active?'#f7b955':printed?'#47a6ff':'rgba(169,184,197,.08)';ctx.lineWidth=active?Math.max(2,scale*(model.nozzleDiameter||.4)):mode==='model'?Math.max(.8,scale*(model.nozzleDiameter||.4)):1;ctx.beginPath();ctx.moveTo(s.a[0],s.a[1]);ctx.lineTo(s.b[0],s.b[1]);ctx.stroke();}
      ctx.font='12px system-ui';ctx.fillStyle='#8e9aaa';ctx.fillText('Compatibility rendering'+(step>1?' · sampled preview':''),14,h-78);
    };
    const schedule=()=>{if(!pending)pending=requestAnimationFrame(render);};draw.current=schedule;const resize=new ResizeObserver(schedule);resize.observe(el);schedule();
    const wheel=(e:WheelEvent)=>{e.preventDefault();view.current.zoom=Math.min(15,Math.max(.15,view.current.zoom*Math.exp(-e.deltaY*.0015)));schedule();};el.addEventListener('wheel',wheel,{passive:false});
    return()=>{resize.disconnect();el.removeEventListener('wheel',wheel);cancelAnimationFrame(pending);};
  },[model,current,mode,future]);
  return <canvas ref={canvas} style={{touchAction:'none',cursor:'grab'}} aria-label="Actual G-code model, compatibility rendering; drag to rotate, scroll or pinch to zoom" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});}} onPointerMove={e=>{const prev=pointers.current.get(e.pointerId);if(!prev)return;if(pointers.current.size===2){const other=[...pointers.current.entries()].find(([id])=>id!==e.pointerId)![1];const before=Math.hypot(prev.x-other.x,prev.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>1)view.current.zoom=Math.max(.15,Math.min(15,view.current.zoom*after/before));}else{view.current.yaw+=(e.clientX-prev.x)*.008;view.current.pitch=Math.max(-1.5,Math.min(1.5,view.current.pitch+(e.clientY-prev.y)*.008));}pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});draw.current();}} onPointerUp={e=>pointers.current.delete(e.pointerId)} onPointerCancel={e=>pointers.current.delete(e.pointerId)}/>;
}
