// Repackages actual JPEG frames from the stock MJPEG stream. No image transcoding.
export class CameraReader {
  frame:Buffer|null=null;frameAt=0;running=false;private abort:AbortController|null=null;
  start(ip:string){if(this.running)return;this.running=true;this.abort=new AbortController();void this.loop(ip,this.abort.signal);}
  stop(){this.running=false;this.abort?.abort();this.frame=null;this.frameAt=0;}
  private async loop(ip:string,stop:AbortSignal){
    while(!stop.aborted){
      try{
        const r=await fetch(`http://${ip}:8080/?action=stream`,{signal:AbortSignal.any([stop,AbortSignal.timeout(60000)]),redirect:'error'});
        if(!r.ok||!r.body)throw new Error('Camera unavailable');
        const reader=r.body.getReader();let buffer=Buffer.alloc(0);
        try{while(!stop.aborted){const {done,value}=await reader.read();if(done)break;buffer=Buffer.concat([buffer,Buffer.from(value)]);let start=buffer.indexOf(Buffer.from([255,216]));if(start<0){if(buffer.length>100000)buffer=Buffer.alloc(0);continue;}if(start>0)buffer=buffer.subarray(start);let end=buffer.indexOf(Buffer.from([255,217]),2);while(end>=0){const frame=buffer.subarray(0,end+2);if(frame.length<=1000000){this.frame=Buffer.from(frame);this.frameAt=Date.now();}buffer=buffer.subarray(end+2);start=buffer.indexOf(Buffer.from([255,216]));if(start>=0)buffer=buffer.subarray(start);end=start>=0?buffer.indexOf(Buffer.from([255,217]),2):-1;}if(buffer.length>2000000)throw new Error('Oversized camera frame');}}
        finally{await reader.cancel().catch(()=>{});}
      }catch{}
      if(!stop.aborted)await new Promise(r=>setTimeout(r,2500));
    }
  }
}
