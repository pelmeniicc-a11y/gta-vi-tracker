import { readdir,readFile,stat } from 'node:fs/promises';
import { join,basename } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { ModelData } from '../shared/types.ts';
export class JobFiles {
  dir:string;private failedKey:string|null=null;private cached:{key:string;model:ModelData}|null=null;
  constructor(dir:string){this.dir=dir;}
  async current(filename:string):Promise<ModelData|null>{
    const name=basename(filename.replaceAll('\\','/'));
    const entries=await readdir(this.dir,{withFileTypes:true}).catch(()=>[]);
    // Exact filenames only. Ambiguous names never display an unrelated model.
    const entry=entries.find(e=>e.isFile()&&e.name===name);if(!entry)return null;
    const path=join(this.dir,entry.name),s=await stat(path);if(s.size>150_000_000)throw new Error('G-code exceeds 150 MB');
    if(Date.now()-s.mtimeMs<1500)return null; // wait for Orca/copy to finish
    const key=`${name}:${s.size}:${s.mtimeMs}`;if(this.cached?.key===key)return this.cached.model;
    if(this.failedKey===key)return null;
    const model=await new Promise<ModelData>((resolve,reject)=>{const worker=new Worker(new URL('./parse-worker.ts',import.meta.url),{workerData:{path,name},resourceLimits:{maxOldGenerationSizeMb:768}});worker.once('message',m=>m.error?reject(new Error(m.error)):resolve(m.model));worker.once('error',()=>reject(new Error('G-code parsing failed or exceeded the memory limit')));worker.once('exit',code=>{if(code!==0)reject(new Error('G-code parsing stopped'));});}).catch(error=>{this.failedKey=key;throw error;});
    this.failedKey=null;this.cached={key,model};return model;
  }
}
