// Bounded binary batches of original JPEGs, shared by bridge, relay and browser.
export type CameraFrame={at:number;bytes:Uint8Array};
export const VIDEO_MAX_BYTES=8_000_000;
export const VIDEO_MAX_FRAMES=32;
export function decodeVideo(bytes:Uint8Array):CameraFrame[]{
  if(bytes.byteLength<16||bytes.byteLength>VIDEO_MAX_BYTES)throw new Error('Invalid camera batch size');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(0)!==0x46465631)throw new Error('Invalid camera batch format');
  const count=view.getUint32(4),first=view.getFloat64(8);
  if(count<1||count>VIDEO_MAX_FRAMES||!Number.isFinite(first)||first<=0)throw new Error('Invalid camera batch header');
  let offset=16,last=-1;const frames:CameraFrame[]=[];
  for(let i=0;i<count;i++){
    if(offset+8>bytes.length)throw new Error('Truncated camera batch');
    const time=view.getUint32(offset),size=view.getUint32(offset+4);offset+=8;
    if(time<last||time>3000||size<4||size>1_000_000||offset+size>bytes.length)throw new Error('Invalid camera frame');
    const frame=bytes.subarray(offset,offset+size);
    if(frame[0]!==255||frame[1]!==216||frame[size-2]!==255||frame[size-1]!==217)throw new Error('Invalid JPEG');
    frames.push({at:first+time,bytes:frame});offset+=size;last=time;
  }
  if(offset!==bytes.length)throw new Error('Unexpected camera batch data');
  return frames;
}
export function encodeVideo(frames:CameraFrame[]):Uint8Array{
  const length=16+frames.reduce((n,f)=>n+8+f.bytes.length,0);
  if(!frames.length||frames.length>VIDEO_MAX_FRAMES||length>VIDEO_MAX_BYTES)throw new Error('Camera batch too large');
  const bytes=new Uint8Array(length),view=new DataView(bytes.buffer);view.setUint32(0,0x46465631);view.setUint32(4,frames.length);view.setFloat64(8,frames[0].at);
  let offset=16;for(const f of frames){view.setUint32(offset,Math.round(f.at-frames[0].at));view.setUint32(offset+4,f.bytes.length);bytes.set(f.bytes,offset+8);offset+=8+f.bytes.length;}
  decodeVideo(bytes);return bytes;
}
