import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import type { ModelData } from '../shared/types.ts';
const MAX_BYTES=150_000_000, MAX_SEGMENTS=2_000_000;
export function extractGcode(buffer:Buffer):string {
  if(buffer.length>MAX_BYTES)throw new Error('G-code is larger than 150 MB');
  if(buffer.readUInt16LE(0)!==0x4b50)return buffer.toString('utf8');
  // Read a single sliced G-code member, never extract archive paths to disk.
  let eocd=-1;for(let p=buffer.length-22;p>=Math.max(0,buffer.length-65557);p--)if(buffer.readUInt32LE(p)===0x06054b50){eocd=p;break;}
  if(eocd<0)throw new Error('Invalid 3MF ZIP');
  const count=buffer.readUInt16LE(eocd+10);let offset=buffer.readUInt32LE(eocd+16);
  const entries:{offset:number;size:number;compressed:number;method:number;name:string}[]=[];
  for(let i=0;i<count;i++){
    if(offset+46>buffer.length||buffer.readUInt32LE(offset)!==0x02014b50)throw new Error('Invalid ZIP directory');
    const len=buffer.readUInt16LE(offset+28),extra=buffer.readUInt16LE(offset+30),comment=buffer.readUInt16LE(offset+32);
    const name=buffer.subarray(offset+46,offset+46+len).toString();
    if(/\.gcode$/i.test(name))entries.push({offset:buffer.readUInt32LE(offset+42),size:buffer.readUInt32LE(offset+24),compressed:buffer.readUInt32LE(offset+20),method:buffer.readUInt16LE(offset+10),name});
    offset+=46+len+extra+comment;
  }
  if(entries.length!==1)throw new Error(entries.length?'Multi-plate 3MF: export the active plate as .gcode':'This 3MF has no sliced G-code; export .gcode from OrcaSlicer');
  const e=entries[0];if(e.size>MAX_BYTES||e.offset+30>buffer.length)throw new Error('Oversized or invalid ZIP');
  const start=e.offset+30+buffer.readUInt16LE(e.offset+26)+buffer.readUInt16LE(e.offset+28);
  if(start+e.compressed>buffer.length)throw new Error('Truncated ZIP');
  const data=buffer.subarray(start,start+e.compressed);
  if(e.method===0)return data.toString('utf8');
  if(e.method===8)return inflateRawSync(data,{maxOutputLength:MAX_BYTES}).toString('utf8');
  throw new Error('Unsupported 3MF compression');
}
export function parseGcode(code:string,filename:string):ModelData {
  if(code.length>MAX_BYTES)throw new Error('G-code is larger than 150 MB');
  if(/\0/.test(code.slice(0,2048)))throw new Error('Binary G-code is unsupported; export text .gcode');
  const model:ModelData={version:1,id:createHash('sha256').update('toolpath-v3\0').update(code).digest('hex'),filename,positions:[],layers:[],layerZ:[],totalLayers:0,segmentCount:0,sampled:false,material:null,nozzleDiameter:null,filamentMetres:null,filamentGrams:null,estimatedSeconds:null,warning:null};
  let x=0,y=0,z=0,e=0,absolute=true,absE=true,units=1,ox=0,oy=0,oz=0;
  const positions:number[]=[],zs:number[]=[],segmentLayers:number[]=[];
  const explicitLayers=/^;\s*(?:CHANGE_LAYER|LAYER_CHANGE|LAYER:\s*\d+)\s*$/mi.test(code);
  let layer=0,total=0,chain:number[][]=[],chainLayer=0;
  const heights=new Map<number,number>();
  // Simplify only contiguous extrusion paths, never join across travel moves.
  // Keep endpoints and bends within 0.02 mm instead of dropping every nth line.
  const flush=()=>{
    if(chain.length<2){chain=[];return;}
    const keep=new Set([0,chain.length-1]),stack=[[0,chain.length-1]];
    while(stack.length){const [lo,hi]=stack.pop()!;const a=chain[lo],b=chain[hi],d=b.map((v,i)=>v-a[i]),len=d.reduce((v,n)=>v+n*n,0);let best=.02*.02,index=-1;
      for(let j=lo+1;j<hi;j++){const p=chain[j],t=len?Math.max(0,Math.min(1,p.reduce((v,n,i)=>v+(n-a[i])*d[i],0)/len)):0;const dist=p.reduce((v,n,i)=>v+(n-a[i]-t*d[i])**2,0);if(dist>best){best=dist;index=j;}}
      if(index>=0){keep.add(index);stack.push([lo,index],[index,hi]);}
    }
    const indices=[...keep].sort((a,b)=>a-b);
    for(let i=1;i<indices.length;i++){const a=chain[indices[i-1]],b=chain[indices[i]];positions.push(...a.map(v=>Math.round(v*1000)/1000),...b.map(v=>Math.round(v*1000)/1000));zs.push(Math.round(b[2]*1000)/1000);segmentLayers.push(chainLayer);}
    chain=[];
    if(zs.length>MAX_SEGMENTS)throw new Error('Toolpath exceeds the 2,000,000-segment preview limit after curve simplification');
  };
  const add=(a:number[],b:number[])=>{
    if(a.some(v=>!Number.isFinite(v))||b.some(v=>!Number.isFinite(v))||[...a,...b].some(v=>Math.abs(v)>10000))throw new Error('Invalid toolpath coordinate');
    if(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])<0.00000001)return;
    total++;
    if(explicitLayers&&layer===0)return; // startup purge is not a model layer
    if(explicitLayers&&!heights.has(layer))heights.set(layer,Math.round(b[2]*1000)/1000);
    const last=chain.at(-1);
    if(last&&(chainLayer!==layer||a.some((v,i)=>Math.abs(v-last[i])>.00001)||Math.abs(b[2]-last[2])>.001||chain.length>=4096))flush();
    if(!chain.length){chain=[a];chainLayer=layer;}
    chain.push(b);
  };
  for(const line of code.split(/\r?\n/)){
    if(line.trimStart().startsWith(';')){
      if(/^;\s*(?:CHANGE_LAYER|LAYER_CHANGE|LAYER:\s*\d+)\s*$/i.test(line.trim())){flush();layer++;}
      const bed=line.match(/;\s*(?:printable_area|bed_shape)\s*=\s*(.*)/i);
      if(bed){const points=[...bed[1].matchAll(/(-?[\d.]+)x(-?[\d.]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);if(points.length>=3&&points.every(p=>p.every(Number.isFinite))){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];if(bounds[2]-bounds[0]>10&&bounds[3]-bounds[1]>10&&bounds.every(v=>Math.abs(v)<1000))model.bedBounds=bounds as [number,number,number,number];}}

      const match=(pattern:RegExp)=>line.match(pattern);
      let m;
      if((m=match(/;\s*filament_type\s*=\s*([^;\r\n]+)/i)))model.material=m[1].replaceAll('"','').trim().slice(0,80);
      if((m=match(/;\s*nozzle_diameter\s*=\s*([\d.]+)/i)))model.nozzleDiameter=Number(m[1]);
      if((m=match(/;\s*filament used \[mm\]\s*=\s*([\d.]+)/i)))model.filamentMetres=Number(m[1])/1000;
      if((m=match(/;\s*filament used \[g\]\s*=\s*([\d.]+)/i)))model.filamentGrams=Number(m[1]);
      if((m=match(/;\s*TIME:\s*(\d+)/)))model.estimatedSeconds=Number(m[1]);
      if((m=match(/estimated printing time.*?=\s*(.*)/i))){let seconds=0;for(const t of m[1].matchAll(/([\d.]+)\s*([dhms])/g))seconds+=Number(t[1])*({d:86400,h:3600,m:60,s:1}[t[2]]||0);if(seconds)model.estimatedSeconds=seconds;}
      continue;
    }
    const cmd=line.split(';')[0].trim().replace(/^N\d+\s*/, '');if(!cmd)continue;
    const head=cmd.match(/^([GMT]\d+(?:\.\d+)?)/i)?.[1].toUpperCase();if(!head)continue;
    if(!['G0','G00','G1','G01','G2','G02','G3','G03'].includes(head))flush();
    if(head==='G20'){units=25.4;continue;}if(head==='G21'){units=1;continue;}
    if(head==='G90'){absolute=true;continue;}if(head==='G91'){absolute=false;continue;}
    if(head==='M82'){absE=true;continue;}if(head==='M83'){absE=false;continue;}
    if(['G18','G19','G90.1','G5'].includes(head))throw new Error('Unsupported toolpath mode; use planar XY G-code');
    const v:Record<string,number>={};for(const m of cmd.slice(head.length).matchAll(/([XYZEFIJR])\s*(-?(?:\d+(?:\.\d*)?|\.\d+))/gi))v[m[1].toUpperCase()]=Number(m[2])*units;
    if(head==='G92'){if(v.E!==undefined)e=v.E;if(v.X!==undefined)ox=x-v.X;if(v.Y!==undefined)oy=y-v.Y;if(v.Z!==undefined)oz=z-v.Z;continue;}
    if(!['G0','G00','G1','G01','G2','G02','G3','G03'].includes(head))continue;
    const nx=v.X===undefined?x:absolute?v.X+ox:x+v.X,ny=v.Y===undefined?y:absolute?v.Y+oy:y+v.Y,nz=v.Z===undefined?z:absolute?v.Z+oz:z+v.Z;
    const ne=v.E===undefined?e:absE?v.E:e+v.E,extrude=ne-e>0.00001;
    if(!extrude)flush();
    if(extrude){
      if(['G2','G02','G3','G03'].includes(head)){
        flush();
        if(v.I===undefined&&v.J===undefined)throw new Error('R-format arcs unsupported; disable arc fitting or use I/J arcs');
        const cx=x+(v.I||0),cy=y+(v.J||0),radius=Math.hypot(x-cx,y-cy);
        if(radius<0.001)throw new Error('Invalid arc');
        const start=Math.atan2(y-cy,x-cx),end=Math.atan2(ny-cy,nx-cx);let delta=end-start;const cw=head==='G2'||head==='G02';
        if(cw&&delta>=0)delta-=2*Math.PI;if(!cw&&delta<=0)delta+=2*Math.PI;
        const count=Math.min(5000,Math.max(2,Math.ceil(Math.abs(delta)*radius/0.4)));let prev=[x,y,z];
        for(let i=1;i<=count;i++){const t=i/count,a=start+delta*t;const next=i===count?[nx,ny,nz]:[cx+radius*Math.cos(a),cy+radius*Math.sin(a),z+(nz-z)*t];add(prev,next);prev=next;}
      }else add([x,y,z],[nx,ny,nz]);
    }
    x=nx;y=ny;z=nz;e=ne;
  }
  flush();
  if(!zs.length)throw new Error('No printable extrusion moves found');
  const layerZ=explicitLayers?Array.from({length:layer},(_,i)=>heights.get(i+1)??0):[...new Set(zs)].sort((a,b)=>a-b);
  if(layerZ.length>20000)throw new Error('Non-planar/spiral G-code has too many heights for reliable layer matching');
  const layersByZ=new Map(layerZ.map((z,i)=>[z,i+1]));
  const assigned=explicitLayers?segmentLayers:zs.map(z=>layersByZ.get(z)!);
  const order=zs.map((_,i)=>i).sort((a,b)=>assigned[a]-assigned[b]);
  for(const i of order){model.positions.push(...positions.slice(i*6,i*6+6));model.layers.push(assigned[i]);}
  model.layerZ=layerZ;model.totalLayers=layerZ.length;model.segmentCount=total;
  model.layerSource=explicitLayers?'slicer markers':'extrusion heights';
  return model;
}
