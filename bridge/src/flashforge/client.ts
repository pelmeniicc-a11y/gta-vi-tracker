import type { Config } from '../config.ts';
import type { Command, Telemetry } from '../shared/types.ts';
import { emptyTelemetry } from '../shared/types.ts';
import { normalize, controlPayload } from './protocol.ts';
import { TcpSession } from './tcp.ts';
import { validateCommand } from '../shared/safety.ts';
export class FlashForgeClient {
  config:Config;raw:Record<string,unknown>={};product:Record<string,unknown>={};state=emptyTelemetry();homed=false;
  private productAt=0;private positionAt=0;private tcpAvailable=false;private httpReachable=false;private cameraKnown=false;
  constructor(config:Config){this.config=config;}
  async request(path:string,payload?:unknown){
    const r=await fetch(`http://${this.config.ip}:8898${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({serialNumber:this.config.serial,checkCode:this.config.checkCode,...(payload?{payload}:{})}),signal:AbortSignal.timeout(3500),redirect:'error'});
    this.httpReachable=true;
    if(!r.ok)throw new Error('Printer API returned HTTP '+r.status);
    const raw=await r.text();if(raw.length>150000)throw new Error('Oversized printer response');
    let data;try{data=JSON.parse(raw);}catch{throw new Error('Malformed printer response');}
    if(![0,200].includes(data.code))throw new Error('Printer rejected API request; check LAN mode and local credentials');
    return data;
  }
  async poll(withPosition=true):Promise<Telemetry>{
    const start=Date.now();this.httpReachable=false;
    try{
      const data=await this.request('/detail');this.raw=data.detail;
      if(!this.raw||typeof this.raw!=='object')throw new Error('Malformed detail response');
      if(Date.now()-this.productAt>60000){this.productAt=Date.now();try{this.product=(await this.request('/product')).product||{};}catch{this.product={};}}
      const s=normalize(this.raw,this.product,Date.now(),this.config.nozzle);if(s.capabilities.includes('camera'))this.cameraKnown=true;if(this.cameraKnown&&!s.capabilities.includes('camera'))s.capabilities.push('camera');s.health.latency=Date.now()-start;
      if(s.printer.state!=='idle')this.homed=false;
      if(this.config.tcp && withPosition && Date.now()-this.positionAt>4500){
        this.positionAt=Date.now();let tcp:TcpSession|undefined;
        try{tcp=await TcpSession.connect(this.config.ip);s.position=await tcp.position();s.positionAt=Date.now();this.tcpAvailable=true;}catch{this.tcpAvailable=false;this.homed=false;}finally{await tcp?.close();}
      }else if(this.tcpAvailable){s.position=this.state.position;s.positionAt=this.state.positionAt;}
      s.health.tcp=this.tcpAvailable;
      if(this.tcpAvailable){s.capabilities.push('nozzle','bed');if(this.config.motion)s.capabilities.push('home','jog');}
      s.homed=this.homed;s.camera=this.state.camera;s.model=this.state.model;s.job.id=this.state.job.id;
      this.state=s;return s;
    }catch(e){
      this.homed=false;this.tcpAvailable=false;
      this.state={...this.state,printer:{...this.state.printer,state:'offline',error:null},health:{printer:this.httpReachable,api:false,tcp:false,latency:null},capabilities:[],homed:false};
      // Keep the last sample timestamp; failed polls never make old readings look fresh.
      return this.state;
    }
  }
  async execute(input:Command,deadline=Number.POSITIVE_INFINITY):Promise<string>{
    const expectedJob=this.state.job.id;
    const previousFile=this.state.job.filename;
    const previousElapsed=this.state.job.elapsed;
    const s=await this.poll(true);
    if(s.job.filename!==previousFile || (s.job.elapsed!==null&&previousElapsed!==null&&s.job.elapsed<previousElapsed-5))s.job.id=null;
    else s.job.id=expectedJob;
    const c=validateCommand(input,s);
    const freshDeadline=()=>{if(Date.now()>=deadline)throw new Error('Command expired before execution');};freshDeadline();
    if(['nozzle','bed','home','jog'].includes(c.kind)){
      let tcp:TcpSession|undefined;
      try{
        tcp=await TcpSession.connect(this.config.ip);
        // Acquiring the TCP channel must not be allowed to bypass a changed job state.
        const fresh=await this.request('/detail');const guard=normalize(fresh.detail,this.product,Date.now(),this.config.nozzle);
        if(['home','jog'].includes(c.kind)&&guard.printer.state!=='idle')throw new Error('Printer became busy; motion blocked');
        freshDeadline();
        if(c.kind==='nozzle')await tcp.send(`~M104 S${c.value}`);
        if(c.kind==='bed')await tcp.send(`~M140 S${c.value}`);
        if(c.kind==='home'){await tcp.send('~G28',60000);this.homed=true;}
        if(c.kind==='jog'){
          const pos=await tcp.position();const v=pos[c.axis!];
          if(v===null||v+c.distance!<0||v+c.distance!>220)throw new Error('Position is unavailable or outside safe travel');
          freshDeadline();await tcp.send('~G90');freshDeadline();await tcp.send(`~G1 ${c.axis!.toUpperCase()}${(v+c.distance!).toFixed(3)} F${c.axis==='z'?300:1200}`);
        }
        return 'Acknowledged by printer';
      }catch(e){if(c.kind==='home'||c.kind==='jog')this.homed=false;throw e;}finally{await tcp?.close();}
    }
    freshDeadline();const payload=controlPayload(c.kind,c.value,this.raw);await this.request('/control',payload);
    if(c.kind==='camera'&&c.value===false)this.state.camera={state:'disabled',frameAt:null};
    if(c.kind==='camera'&&c.value===true)this.state.camera={state:'loading',frameAt:null};
    return 'Acknowledged by printer';
  }
}
