import { randomUUID } from 'node:crypto';
import { readJson,writeJson } from './store.ts';
import type { JobRecord,ModelData,Telemetry } from '../shared/types.ts';
type Active={id:string;filename:string;startedAt:number;elapsed:number|null;startEstimated:boolean;lastSeen:number;cancelRequested:boolean;material:string|null;metres:number|null;grams:number|null};
export class History {
  dir:string;records:JobRecord[]=[];active:Active|null=null;private savedAt=0;
  constructor(dir:string){this.dir=dir;}
  async load(){const s=await readJson<{records:JobRecord[];active:Active|null}>(this.dir,'history.json',{records:[],active:null});this.records=s.records;this.active=s.active;}
  async save(){await writeJson(this.dir,'history.json',{records:this.records,active:this.active});this.savedAt=Date.now();}
  async cancelled(){if(this.active){this.active.cancelRequested=true;await this.save();}}
  async update(s:Telemetry,model:ModelData|null=null){
    if(!s.health.api)return;
    const now=Date.now(),running=['printing','paused','pausing','heating'].includes(s.printer.state);
    if(running&&s.job.filename){
      const changed=this.active&&(this.active.filename!==s.job.filename||(s.job.elapsed!==null&&this.active.elapsed!==null&&s.job.elapsed<this.active.elapsed-5));
      if(changed)await this.finish('unknown',now,'A different print started; the previous result was not observed');
      if(!this.active){this.active={id:randomUUID(),filename:s.job.filename,startedAt:now-(s.job.elapsed||0)*1000,elapsed:s.job.elapsed,startEstimated:true,lastSeen:now,cancelRequested:false,material:s.job.material,metres:null,grams:null};await this.save();}
      this.active!.lastSeen=now;this.active!.elapsed=s.job.elapsed;this.active!.material=s.job.material;
      if(model){const changed=this.active!.metres!==model.filamentMetres||this.active!.grams!==model.filamentGrams;this.active!.metres=model.filamentMetres;this.active!.grams=model.filamentGrams;if(changed)await this.save();}
      s.job.id=this.active!.id;if(now-this.savedAt>15000)await this.save();
    }else if(this.active){
      const gap=now-this.active.lastSeen>20000;
      const result=s.printer.state==='completed'?'completed':s.printer.state==='cancelled'||this.active.cancelRequested?'cancelled':s.printer.state==='error'?'failed':s.printer.state==='idle'?'unknown':null;
      if(result)await this.finish(result,now,result==='unknown'||gap?'Final transition was not continuously observed; end time is when the bridge detected it':null);
      s.job.id=null;
    }
  }
  private async finish(result:JobRecord['result'],endedAt:number,note:string|null){const a=this.active!;this.records.unshift({id:a.id,filename:a.filename,startedAt:a.startedAt,endedAt,duration:a.elapsed,result,material:a.material,filamentMetres:a.metres,filamentGrams:a.grams,startEstimated:a.startEstimated,note});this.records=this.records.slice(0,1000);this.active=null;await this.save();}
}
