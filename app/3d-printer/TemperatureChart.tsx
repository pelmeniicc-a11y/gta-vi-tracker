'use client';
import { useEffect,useRef,useState } from 'react';
import type { Sample } from '../../bridge/src/shared/types';
export default function TemperatureChart({samples}:{samples:Sample[]}){
  const canvas=useRef<HTMLCanvasElement>(null),[range,setRange]=useState(300),[width,setWidth]=useState(0);
  useEffect(()=>{const el=canvas.current!;const observer=new ResizeObserver(()=>setWidth(el.clientWidth));observer.observe(el);return()=>observer.disconnect();},[]);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;const ctx=el.getContext('2d');if(!ctx)return;
    const dpr=Math.min(window.devicePixelRatio||1,2),w=el.clientWidth,h=el.clientHeight;el.width=w*dpr;el.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
    const latest=samples.at(-1)?.at||Date.now(),start=range?latest-range*1000:samples[0]?.at||latest-300000;
    const data=samples.filter(s=>s.at>=start);const left=40,right=w-14,top=20,bottom=h-32,max=Math.max(100,...data.flatMap(s=>[s.nozzle||0,s.nozzleTarget||0,s.bed||0,s.bedTarget||0]));const ceiling=Math.ceil(max/50)*50;
    ctx.font='12px system-ui';ctx.lineWidth=1;
    for(let t=0;t<=ceiling;t+=50){const y=bottom-(t/ceiling)*(bottom-top);ctx.strokeStyle='#26303a';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillStyle='#8e9aaa';ctx.fillText(String(t)+'°',2,y+4);}
    if(!data.length){ctx.fillStyle='#8e9aaa';ctx.textAlign='center';ctx.fillText('Temperature history appears when the bridge connects.',w/2,h/2);return;}
    const series=[['nozzle','#68baff',false],['nozzleTarget','#a7d7ff',true],['bed','#ffb35f',false],['bedTarget','#ffd3a0',true]] as const;
    for(const [key,color,dash] of series){ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.setLineDash(dash?[5,4]:[]);ctx.beginPath();let connected=false,prev=0;for(const s of data){const value=s[key];if(value===null){connected=false;continue;}const x=left+(s.at-start)/Math.max(1000,latest-start)*(right-left),y=bottom-value/ceiling*(bottom-top);if(!connected||s.at-prev>12000)ctx.moveTo(x,y);else ctx.lineTo(x,y);connected=true;prev=s.at;}ctx.stroke();}
    ctx.setLineDash([]);ctx.fillStyle='#8e9aaa';ctx.textAlign='left';ctx.fillText(new Date(start).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),left,h-8);ctx.textAlign='right';ctx.fillText(new Date(latest).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),right,h-8);
  },[samples,range,width]);
  return <article className="panel"><div className="panel-head"><div><div className="panel-title">Temperature</div><div className="panel-meta">Recorded on the laptop · up to 2 hours</div></div><div className="range-group">{[[300,'5 min'],[1800,'30 min'],[0,'Full']].map(([v,label])=><button className={'btn small '+(range===v?'active':'')} onClick={()=>setRange(Number(v))} key={v}>{label}</button>)}</div></div><div className="section-pad"><div className="chart-legend"><span className="nozzle-current">Nozzle current</span><span className="nozzle-target">Nozzle target</span><span className="bed-current">Bed current</span><span className="bed-target">Bed target</span></div><div className="chart-wrap"><canvas ref={canvas} aria-label="Measured nozzle and bed temperatures over time"/></div></div></article>;
}
