import { readJson } from '../services/store.ts';
import type { Command } from '../shared/types.ts';
import type { Config } from '../config.ts';
export class Relay {
  origin:string;token:string;
  constructor(origin:string,token:string){this.origin=origin;this.token=token;}
  static async load(c:Config){const credentials=await readJson<{token:string}|null>(c.dataDir,'credentials.json',null);if(!credentials?.token)throw new Error('Pair this laptop first: npm run pair');return new Relay(c.wiki,credentials.token);}
  async request(path:string,method='GET',data?:unknown,headers:Record<string,string>={}):Promise<{paired?:boolean;viewerActive?:boolean;commands?:{id:string;command:Command;ttlMs:number}[]}>{
    const binary=data instanceof Uint8Array;
    const response=await fetch(`${this.origin}/api/printer/${path}`,{method,headers:{Authorization:`Bearer ${this.token}`,...(data&&!binary?{'Content-Type':'application/json'}:{}),...headers},...(data!==undefined?{body:binary?data as BodyInit:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(path.includes('model')?45000:8000),redirect:'error'});
    if(!response.ok)throw new Error(response.status===401?'Bridge authorization expired; run npm run pair again':`Relay unavailable (HTTP ${response.status})`);
    return response.json();
  }
}
