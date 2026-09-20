import {setTimeout as wait} from 'node:timers/promises';
import type {CameraFrame} from '../shared/video.ts';
// Reads the original MJPEG stream; never re-encodes its JPEG frames.
export class CameraReader {
  frame:Buffer|null=null;
  frameAt=0;
  running=false;
  private abort:AbortController|null=null;
  private frames:CameraFrame[]=[];
  private lastError='';
  recentFrames(){return this.frames.filter(f=>Date.now()-f.at<2200);}
  start(ip:string){if(this.running)return;this.running=true;this.abort=new AbortController();void this.loop(ip,this.abort.signal);}
  stop(){this.running=false;this.abort?.abort();this.frame=null;this.frameAt=0;this.frames=[];}
  private accept(frame:Buffer){
    this.frame=Buffer.from(frame);this.frameAt=Date.now();this.lastError='';
    if(this.frames.length&&this.frameAt-this.frames[this.frames.length-1].at<67)return;
    this.frames.push({at:this.frameAt,bytes:this.frame});
    this.frames=this.frames.filter(f=>this.frameAt-f.at<2200).slice(-32);
    let size=this.frames.reduce((n,f)=>n+f.bytes.length+8,16);
    while(size>7_900_000&&this.frames.length>1)size-=this.frames.shift()!.bytes.length+8;
  }
  private async loop(ip:string,stop:AbortSignal){
    while(!stop.aborted){
      const connection=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
      try{
        timer=setTimeout(()=>connection.abort(),8000);
        const response=await fetch(`http://${ip}:8080/?action=stream`,{signal:AbortSignal.any([stop,connection.signal]),redirect:'error'});
        clearTimeout(timer);
        if(!response.ok||!response.body)throw new Error('Camera returned HTTP '+response.status);
        const reader=response.body.getReader();let buffer=Buffer.alloc(0);
        try{
          while(!stop.aborted){
            timer=setTimeout(()=>connection.abort(),8000);
            const {done,value}=await reader.read();clearTimeout(timer);
            if(done||stop.aborted)break;
            buffer=Buffer.concat([buffer,Buffer.from(value)]);
            while(true){
              const start=buffer.indexOf(Buffer.from([255,216]));
              if(start<0){buffer=buffer.subarray(Math.max(0,buffer.length-1));break;}
              if(start>0)buffer=buffer.subarray(start);
              const end=buffer.indexOf(Buffer.from([255,217]),2);
              if(end<0)break;
              if(end+2>1_000_000)throw new Error('Camera JPEG exceeds 1 MB');
              this.accept(buffer.subarray(0,end+2));buffer=buffer.subarray(end+2);
            }
            if(buffer.length>1_000_000)throw new Error('Camera JPEG exceeds 1 MB');
          }
        }finally{await reader.cancel().catch(()=>{});}
      }catch(e){
        if(!stop.aborted){const error=e as Error & {cause?:{code?:string}};const message=[error.message,error.cause?.code].filter(Boolean).join(' ');if(message!==this.lastError){console.log('Camera reader: '+message);this.lastError=message;}}
      }finally{clearTimeout(timer);connection.abort();}
      if(!stop.aborted)await wait(2500,undefined,{signal:stop}).catch(()=>{});
    }
  }
}
