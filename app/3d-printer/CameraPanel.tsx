'use client';
import {useEffect,useRef,useState} from 'react';
import {decodeVideo,type CameraFrame} from '../../bridge/src/shared/video';
import type {Telemetry} from '../../bridge/src/shared/types';
import type {LivePrinterProvider} from './provider';
export default function Camera({provider,active,bridge,api,state}:{provider:LivePrinterProvider;active:boolean;bridge:boolean;api:boolean;state:Telemetry}){
  const [frame,setFrame]=useState<string|null>(null),[phase,setPhase]=useState('Loading'),[stamp,setStamp]=useState<number|null>(null),[fps,setFps]=useState<number|null>(null),[legacy,setLegacy]=useState(false);
  const imageRef=useRef<string|null>(null);
  useEffect(()=>{
    if(!active||!bridge||state.camera.state==='disabled'){setPhase(!bridge?'Bridge offline':state.camera.state==='disabled'?'Disabled':'Paused');return;}
    let stopped=false,networkTimer:ReturnType<typeof setTimeout>,playTimer:ReturnType<typeof setTimeout>,lastId='',lastSeen=0,playing=false,videoAvailable=false,count=0,countSince=performance.now();
    let queue:CameraFrame[]=[];
    const controller=new AbortController();
    const play=async()=>{
      if(stopped)return;
      const next=queue.shift();if(!next){playing=false;return;}
      playing=true;const began=performance.now();
      const url=URL.createObjectURL(new Blob([new Uint8Array(next.bytes)],{type:'image/jpeg'}));
      try{
        const loaded=new Image();loaded.src=url;await loaded.decode();
        if(stopped){URL.revokeObjectURL(url);return;}
        const old=imageRef.current;imageRef.current=url;setFrame(url);setStamp(next.at);setPhase('Live');if(old)URL.revokeObjectURL(old);
        count++;const elapsed=performance.now()-countSince;if(elapsed>=1000){setFps(Math.round(count*1000/elapsed));count=0;countSince=performance.now();}
      }catch{URL.revokeObjectURL(url);if(!stopped)setPhase('Camera unavailable');}
      if(!stopped){const delay=queue.length?Math.min(200,Math.max(20,queue[0].at-next.at)):66;playTimer=setTimeout(()=>void play(),Math.max(0,delay-(performance.now()-began)));}
    };
    const poll=async()=>{
      const began=performance.now();
      try{
        let frames:CameraFrame[]=[];
        try{
          const r=await provider.request('video?after='+encodeURIComponent(lastId),{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)])});
          if(r.status!==204){frames=decodeVideo(new Uint8Array(await r.arrayBuffer()));lastId=r.headers.get('X-Video-ID')||'';}
          if(!videoAvailable){lastSeen=0;queue=[];}videoAvailable=true;setLegacy(false);
        }catch(e){
          if(stopped)return;
          if(videoAvailable)throw e;
          // Existing bridges can still provide their single-frame endpoint.
          const r=await provider.request('camera',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)])});
          frames=[{at:Number(r.headers.get('X-Frame-At'))||Date.now(),bytes:new Uint8Array(await r.arrayBuffer())}];setLegacy(true);
        }
        if(stopped)return;
        const fresh=frames.filter(f=>f.at>lastSeen);
        if(fresh.length){lastSeen=fresh[fresh.length-1].at;queue=[...queue,...fresh].slice(-24);if(!playing)void play();}
      }catch{if(!stopped)setPhase(imageRef.current?'Reconnecting':'Camera unavailable');}
      finally{if(!stopped)networkTimer=setTimeout(()=>void poll(),Math.max(150,600-(performance.now()-began)));}
    };
    setPhase('Loading');setFps(null);void poll();
    return()=>{stopped=true;queue=[];clearTimeout(networkTimer);clearTimeout(playTimer);controller.abort();};
  },[provider,active,bridge,state.camera.state==='disabled']);
  useEffect(()=>()=>{if(imageRef.current)URL.revokeObjectURL(imageRef.current);},[]);
  const title=!bridge?'Bridge offline':state.camera.state==='disabled'?'Disabled':!active?'Paused':phase;
  return <div className="visual-wrap"><div className="camera-stage">{frame&&title==='Live'&&<img src={frame} alt="Live image from the Adventurer 5M Pro camera" className="camera-image" onError={()=>setPhase('Camera unavailable')}/>}<div className="camera-overlay"><span className="camera-label">AD5M PRO · {title}{title==='Live'&&fps!==null?` · ${fps} fps`:''}</span><span className="camera-label">{title==='Live'&&stamp?`${new Date(stamp).toLocaleTimeString()}${legacy?' · Update bridge for smoother video':''}`:'Waiting for frames'}</span></div>{title!=='Live'&&<div className="camera-state-cover show"><div><div className="camera-icon" aria-hidden="true">▣</div><strong>{title}</strong><span>{!bridge?'Start the paired bridge on your laptop.':state.camera.state==='disabled'?'Enable the camera to see the printer.':api?'Printer telemetry is independent of the camera feed.':'Waiting for the printer camera.'}</span></div></div>}</div></div>;
}
