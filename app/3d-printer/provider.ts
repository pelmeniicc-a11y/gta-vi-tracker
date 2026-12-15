import type { Command,DashboardSnapshot,ModelData,Sample,JobRecord } from '../../bridge/src/shared/types';
export class LivePrinterProvider {
  async request(path:string,options:RequestInit={}){
    const r=await fetch('/api/printer/'+path,{...options,credentials:'same-origin',cache:'no-store',headers:{'X-Printer-Request':'1',...options.headers},signal:options.signal||AbortSignal.timeout(8000)});
    if(!r.ok){let message='Remote backend unavailable';try{message=(await r.json() as {error?:string}).error||message;}catch{}throw new Error(message);}
    return r;
  }
  async state():Promise<DashboardSnapshot>{return (await this.request('state')).json();}
  async archive():Promise<{samples:Sample[];history:JobRecord[]}>{return (await this.request('archive')).json();}
  async model(id:string):Promise<ModelData>{const m=await(await this.request('model?id='+encodeURIComponent(id),{signal:AbortSignal.timeout(20000)})).json() as ModelData;if(m.version!==1||!Array.isArray(m.positions)||m.positions.length>12000000||!Array.isArray(m.layers)||m.positions.length!==m.layers.length*6||m.id!==id||m.positions.some((x:unknown)=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>10000))throw new Error('Invalid model data');return m;}
  async command(command:Command){return(await this.request('command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)})).json();}
  async pair(code:string,replace:boolean){return(await this.request('pair/approve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,replace})})).json();}
  async revoke(){return(await this.request('pair/revoke',{method:'POST'})).json();}
}
