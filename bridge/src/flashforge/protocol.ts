import { emptyTelemetry } from '../shared/types.ts';
import type { Telemetry, CommandKind } from '../shared/types.ts';
export const number = (v:unknown):number|null => typeof v==='number' && Number.isFinite(v) ? v : null;
const text=(v:unknown)=>typeof v==='string'&&v.trim()?v.slice(0,200):null;
const toggle=(v:unknown):boolean|null=>v==='open'?true:v==='close'?false:null;
export function normalize(d:Record<string,unknown>,p:Record<string,unknown>,now=Date.now(),configuredNozzle=0.4):Telemetry {
  if(typeof d.status!=='string') throw new Error('Malformed printer response: status missing');
  const s=emptyTelemetry(); s.sampledAt=now;
  const statusMap:Record<string,Telemetry['printer']['state']>={ready:'idle',printing:'printing',heating:'heating',paused:'paused',pause:'paused',pausing:'pausing',completed:'completed',cancel:'cancelled',error:'error',busy:'busy',calibrate_doing:'busy',downloading:'busy'};
  s.printer={state:statusMap[d.status.toLowerCase()]||'unknown',error:!['0','',undefined,null,0].includes(d.errorCode as string)?'Printer error '+String(d.errorCode).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40):null,firmware:text(d.firmwareVersion),tvoc:number(d.tvoc),light:toggle(d.lightStatus)};
  const prog=number(d.printProgress);
  s.job.filename=text(d.printFileName);s.job.progress=prog!==null&&prog>=0&&prog<=1?prog*100:null;
  s.job.layer={current:number(d.printLayer),total:number(d.targetPrintLayer)};
  s.job.elapsed=number(d.printDuration);s.job.remaining=number(d.estimatedTime);
  if(s.job.remaining!==null&&(s.job.remaining<0||(s.job.remaining===0&&['printing','heating','paused','pausing'].includes(s.printer.state))))s.job.remaining=null;
  s.job.eta=s.printer.state==='printing'&&s.job.remaining!==null?now+s.job.remaining*1000:null;
  s.job.material=text(d.rightFilamentType);
  const nozzle = typeof d.nozzleModel==='string'?parseFloat(d.nozzleModel):number(d.nozzleModel);
  s.job.nozzleDiameter=nozzle&&nozzle>0&&nozzle<=2?nozzle:configuredNozzle;
  s.job.sources={remaining:s.job.remaining===null?'unavailable':'printer estimate',layers:s.job.layer.total===null?'unavailable':'printer',material:s.job.material?'printer':'unavailable',nozzle:nozzle?'printer':'configured'};
  s.temperature={nozzle:{current:number(d.rightTemp),target:number(d.rightTargetTemp)},bed:{current:number(d.platTemp),target:number(d.platTargetTemp)}};
  s.fans={cooling:number(d.coolingFanSpeed),internal:toggle(d.internalFanStatus),exhaust:toggle(d.externalFanStatus)};
  s.speedOverride=number(d.printSpeedAdjust);s.health={printer:true,api:true,tcp:false,latency:null};
  const caps:CommandKind[]=['pause','resume','cancel'];
  if(p.lightCtrlState===1)caps.push('light');
  if(p.internalFanCtrlState===1&&p.externalFanCtrlState===1)caps.push('filtration');
  if(d.camera===1||text(d.cameraStreamUrl))caps.push('camera');
  // printerCtl_cmd writes all these settings together: never fill omitted values with defaults.
  if(['zAxisCompensation','printSpeedAdjust','chamberFanSpeed','coolingFanSpeed'].every(k=>number(d[k])!==null))caps.push('speed','cooling');
  s.capabilities=caps;return s;
}
export function controlPayload(kind:string,value:unknown,d:Record<string,unknown>) {
  if(['pause','resume','cancel'].includes(kind)) return {cmd:'jobCtl_cmd',args:{jobID:'',action:kind==='resume'?'continue':kind}};
  if(kind==='light')return {cmd:'lightControl_cmd',args:{status:value?'open':'close'}};
  if(kind==='camera')return {cmd:'streamCtrl_cmd',args:{action:value?'open':'close'}};
  if(kind==='filtration')return {cmd:'circulateCtl_cmd',args:{internal:value==='internal'?'open':'close',external:value==='exhaust'?'open':'close'}};
  if(kind==='speed'||kind==='cooling') {
    for(const k of ['zAxisCompensation','printSpeedAdjust','chamberFanSpeed','coolingFanSpeed']) if(number(d[k])===null)throw new Error('Cannot preserve the other print settings');
    return {cmd:'printerCtl_cmd',args:{zAxisCompensation:d.zAxisCompensation,speed:kind==='speed'?value:d.printSpeedAdjust,chamberFan:d.chamberFanSpeed,coolingFan:kind==='cooling'?value:d.coolingFanSpeed,coolingLeftFan:0}};
  }
  throw new Error('Unsupported HTTP command');
}
