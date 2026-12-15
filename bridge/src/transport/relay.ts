import { readJson } from '../services/store.ts';
import type { Command } from '../shared/types.ts';
import type { Config } from '../config.ts';
export class Relay {
  origin:string;token:string;private retryAt=0;
  constructor(origin:string,token:string){this.origin=origin;this.token=token;}
  static async load(c:Config){const credentials=await readJson<{token:string}|null>(c.dataDir,'credentials.json',null);if(!credentials?.token)throw new Error('Pair this laptop first: npm run pair');return new Relay(c.wiki,credentials.token);}
  async request(path:string,method='GET',data?:unknown,headers:Record<string,string>={}):Promise<{paired?:boolean;viewerActive?:boolean;commands?:{id:string;command:Command;ttlMs:number}[]}>{
    if(Date.now()<this.retryAt)throw new Error('Relay cooling down after HTTP 429; retrying automatically');
    const binary=data instanceof Uint8Array;
    const response=await fetch(`${this.origin}/api/printer/${path}`,{method,headers:{Authorization:`Bearer ${this.token}`,...(data&&!binary?{'Content-Type':'application/json'}:{}),...headers},...(data!==undefined?{body:binary?data as BodyInit:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(path.includes('model')?45000:8000),redirect:'error'});
    if(!response.ok){
      if(response.status===429){
        const header=response.headers.get('Retry-After');
        const seconds=header!==null&&/^\d+(?:\.\d+)?$/.test(header)?Number(header):null;
        const delay=seconds!==null?seconds*1000:header?Date.parse(header)-Date.now():5000;
        this.retryAt=Math.max(this.retryAt,Date.now()+Math.max(1000,Number.isFinite(delay)?delay:5000));
      }
      // Only expose known relay messages, never echo arbitrary upstream HTML or credentials.
      let detail='';try{const b=await response.json() as {error?:string};if(b.error==='Slow down')detail='; updates arrived too close together';}catch{}
      throw new Error(response.status===401?'Bridge authorization expired; run npm run pair again':`Relay ${path}: HTTP ${response.status}${detail}`);
    }
    return response.json();
  }
}
