import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
const compressModel=promisify(gzip);
import { mkdir,open,unlink,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { config } from './config.ts';
import { FlashForgeClient } from './flashforge/client.ts';
import { jobTiming } from './shared/presentation.ts';
import { encodeVideo } from './shared/video.ts';
import { CameraReader } from './flashforge/camera.ts';
import { Relay } from './transport/relay.ts';
import { JobFiles } from './services/files.ts';
import { History } from './services/history.ts';
import { readJson,writeJson } from './services/store.ts';
import type { Sample,ModelData } from './shared/types.ts';
async function main(){
  const c=config();await mkdir(c.dataDir,{recursive:true});await mkdir(c.gcodeDir,{recursive:true});
  const lockPath=join(c.dataDir,'bridge.lock');
  try { const pid=Number(await readFile(lockPath,'utf8')); try {process.kill(pid,0);} catch(e) {if((e as NodeJS.ErrnoException).code==='ESRCH')await unlink(lockPath);} } catch(e) {if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  try {const lock=await open(lockPath,'wx',0o600);await lock.writeFile(String(process.pid));await lock.close();}catch{throw new Error('A bridge lock exists. Stop the other bridge, or remove data/bridge.lock after confirming it is not running.');}
  const camera=new CameraReader();let running=true;
  const stop=()=>{running=false;camera.stop();};process.on('SIGINT',stop);process.on('SIGTERM',stop);
  try{
    const printer=new FlashForgeClient(c),relay=await Relay.load(c),files=new JobFiles(c.gcodeDir),history=new History(c.dataDir);await history.load();
    let samples=await readJson<Sample[]>(c.dataDir,'temperatures.json',[]);
    let seen=await readJson<string[]>(c.dataDir,'commands.json',[]);
    let results:{id:string;status:string;message:string}[]=[],viewerUntil=0,lastCameraUpload=0,archiveAt=0,filesAt=0,modelUploaded='',connected:boolean|null=null,lastFile:string|null=null;
    const modelBox:{current:ModelData|null}={current:null};
    let relayRetryAt=0,relayFailures=0,filePending=false,uploadPending=false,modelRetryAt=0,lastJobId:string|null=null;
    let archiveTask:Promise<void>|null=null;
    console.log('Printer bridge started. Press Ctrl+C to stop.');
    let cameraRelayError='';
    const cameraTask=(async()=>{while(running){if(Date.now()<viewerUntil&&c.camera&&printer.state.camera.state!=='disabled'){
      camera.start(c.ip);
      if(camera.frame&&Date.now()-camera.frameAt<5000&&camera.frameAt>lastCameraUpload){
        const capturedAt=camera.frameAt,frames=camera.recentFrames();
        const uploads=await Promise.allSettled([
          relay.request('bridge/camera','PUT',camera.frame,{'Content-Type':'image/jpeg'}),
          ...(frames.length?[relay.request('bridge/video','PUT',encodeVideo(frames),{'Content-Type':'application/octet-stream'})]:[])
        ]);
        const failed=uploads.find(r=>r.status==='rejected');
        if(failed?.status==='rejected'){const message=String(failed.reason?.message||'Upload failed');if(message!==cameraRelayError){console.log('Camera relay: '+message);cameraRelayError=message;}}else{lastCameraUpload=capturedAt;cameraRelayError='';}
      }
    }else camera.stop();await wait(1100);}})();
    while(running){
      const started=Date.now();let state=await printer.poll();
      if(state.job.filename!==lastFile){modelBox.current=null;state.model=null;lastFile=state.job.filename;}
      if(state.health.api && state.job.filename && !modelBox.current && !filePending && Date.now()-filesAt>15000){
        filesAt=Date.now();filePending=true;const filename=state.job.filename;
        void files.current(filename).then(result=>{if(lastFile===filename){modelBox.current=result;if(result)console.log('Model preview ready: '+result.totalLayers+' layers, '+result.layers.length+' segments');}}).catch(e=>console.log('Model preview: '+(e as Error).message)).finally(()=>{filePending=false;});
      }
      if(modelBox.current && modelBox.current.filename===state.job.filename){
        if(!state.job.material&&modelBox.current.material){state.job.material=modelBox.current.material;state.job.sources.material='G-code';}
        if(!state.job.layer.total){state.job.layer.total=modelBox.current.totalLayers;state.job.sources.layers='G-code';}

      }
      const timing=jobTiming(state,modelBox.current);state.job.remaining=timing.remaining;state.job.eta=timing.eta;state.job.sources.remaining=timing.source;
      await history.update(state,modelBox.current);
      if(state.job.id&&lastJobId&&state.job.id!==lastJobId){modelBox.current=null;state.model=null;modelUploaded='';filesAt=0;}
      if(state.job.id)lastJobId=state.job.id;
      if(state.health.api&&state.sampledAt){samples.push({at:state.sampledAt,nozzle:state.temperature.nozzle.current,nozzleTarget:state.temperature.nozzle.target,bed:state.temperature.bed.current,bedTarget:state.temperature.bed.target});samples=samples.filter(x=>Date.now()-x.at<7200000).slice(-3600);}
      state.camera=c.camera?(state.camera.state==='disabled'?state.camera:{state:camera.frameAt&&Date.now()-camera.frameAt<8000?'live':camera.running?'reconnecting':'loading',frameAt:camera.frameAt||null}):{state:'disabled',frameAt:null};
      if(Date.now()>=relayRetryAt){
        try{
          if(modelBox.current&&modelBox.current.id!==modelUploaded&&!uploadPending&&Date.now()>=modelRetryAt){uploadPending=true;const uploading=modelBox.current;void compressModel(JSON.stringify(uploading)).then(bytes=>relay.request('bridge/model','PUT',bytes,{'X-Model-ID':uploading.id,'Content-Type':'application/gzip'})).then(()=>{modelUploaded=uploading.id;console.log('Model uploaded to dashboard.');}).catch(e=>{console.log('Model upload: '+(e as Error).message);modelRetryAt=Date.now()+30000;}).finally(()=>{uploadPending=false;});}
          state.model=modelBox.current&&modelBox.current.id===modelUploaded?{id:modelBox.current.id,filename:modelBox.current.filename,warning:modelBox.current.warning}:null;
          const sendAt=Date.now(),response=await relay.request('bridge/pulse','POST',{sentAt:sendAt,telemetry:state,results});results=[];
          if(connected!==true)console.log('Wiki relay connected.');connected=true;relayFailures=0;
          if(response.viewerActive)viewerUntil=Date.now()+12000;
          if(Date.now()-archiveAt>30000&&!archiveTask){archiveAt=Date.now();const savedSamples=[...samples];archiveTask=(async()=>{try{await relay.request('bridge/archive','PUT',{samples:savedSamples,history:history.records});await writeJson(c.dataDir,'temperatures.json',savedSamples);}catch{archiveAt=0;}finally{archiveTask=null;}})();}
          for(const entry of response.commands||[]){
            if(seen.includes(entry.id)){results.push({id:entry.id,status:'unknown',message:'Duplicate delivery suppressed; inspect the printer'});continue;}
            seen=[...seen,entry.id].slice(-1000);await writeJson(c.dataDir,'commands.json',seen);
            if(Date.now()-sendAt>=entry.ttlMs){results.push({id:entry.id,status:'rejected',message:'Command expired before execution'});continue;}
            try{const message=await printer.execute(entry.command,sendAt+entry.ttlMs);if(entry.command.kind==='cancel')await history.cancelled();results.push({id:entry.id,status:'acknowledged',message});}
            catch(e){results.push({id:entry.id,status:/timeout|timed out|lost|fetch failed/i.test((e as Error).message)?'unknown':'rejected',message:(e as Error).message.slice(0,180)});}
          }
        }catch(e){if(connected!==false)console.log((e as Error).message);connected=false;relayFailures++;relayRetryAt=Date.now()+Math.min(30000,2000*2**Math.min(relayFailures-1,4));}
      }
      await wait(Math.max(1100,2000-(Date.now()-started)));
    }
    camera.stop();await cameraTask;await archiveTask;await history.save();await writeJson(c.dataDir,'temperatures.json',samples);
  }finally{running=false;camera.stop();await unlink(lockPath).catch(()=>{});}
}
main().catch(e=>{console.error((e as Error).message);process.exitCode=1;});
