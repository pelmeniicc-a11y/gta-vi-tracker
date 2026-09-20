import type {ModelData,Telemetry} from './types.ts';
export function bedBounds(model:ModelData):[number,number,number,number]{
  if(model.bedBounds)return model.bedBounds;
  let negative=false;for(let i=0;i<model.positions.length;i+=3)if(model.positions[i]<-1||model.positions[i+1]<-1){negative=true;break;}
  return negative?[-110,-110,110,110]:[0,0,220,220];
}
export function layerAlignment(model:ModelData,state:Telemetry){
  if(state.printer.state==='completed')return {current:model.totalLayers+1,source:'Printer reported completion'};
  if(state.job.layer.current!==null&&state.job.layer.total===model.totalLayers)return {current:state.job.layer.current,source:'Printer-reported layer'};
  if(state.position.z!==null&&state.positionAt&&state.sampledAt&&state.sampledAt-state.positionAt<8000)return {current:model.layerZ.filter(z=>z>0&&z<=state.position.z!+.02).length,source:'Layer estimated from reported Z'};
  return {current:0,source:'Layer alignment unavailable'};
}
export function jobTiming(state:Telemetry,model:ModelData|null,now=Date.now()){
  const active=['printing','heating','paused','pausing'].includes(state.printer.state);
  let remaining=state.job.remaining,source=state.job.sources.remaining;
  if(remaining!==null&&(remaining<0||(remaining===0&&active)))remaining=null;
  if(remaining===null&&active&&model?.estimatedSeconds&&state.job.elapsed!==null){
    const estimate=model.estimatedSeconds-state.job.elapsed;
    if(estimate>0){remaining=estimate;source='local G-code estimate';}
  }
  if(remaining===null)source='unavailable';
  return {remaining,source,eta:state.printer.state==='printing'&&remaining!==null&&remaining>0?now+remaining*1000:null};
}
