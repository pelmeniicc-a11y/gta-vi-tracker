import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {encodeVideo,decodeVideo} from '../src/shared/video.ts';
import {CameraReader} from '../src/flashforge/camera.ts';
const jpeg=(i=0)=>new Uint8Array([255,216,i,255,217]);
test('camera batches preserve original JPEG bytes and capture timing',()=>{
 const frames=Array.from({length:24},(_,i)=>({at:1700000000000+i*67,bytes:jpeg(i)}));
 const decoded=decodeVideo(encodeVideo(frames));assert.deepEqual(decoded,frames);
 assert.equal(decoded.length,24);assert.equal(decoded[23].at-decoded[0].at,1541);
});
test('camera batches reject truncation, oversized counts, invalid JPEGs and backwards timing',()=>{
 const bytes=encodeVideo([{at:100,bytes:jpeg()},{at:167,bytes:jpeg(1)}]);
 assert.throws(()=>decodeVideo(bytes.subarray(0,bytes.length-1)));
 const count=bytes.slice();new DataView(count.buffer).setUint32(4,1000000);assert.throws(()=>decodeVideo(count));
 assert.throws(()=>encodeVideo([{at:100,bytes:new Uint8Array([0,0,0,0])}]));
 assert.throws(()=>encodeVideo([{at:200,bytes:jpeg()},{at:100,bytes:jpeg()}]));
});
test('MJPEG reader preserves split markers and retains multiple frames for smooth playback',async()=>{
 const original=globalThis.fetch;let timer,closed=false;
 globalThis.fetch=async(url,options)=>{
   assert.equal(url,'http://127.0.0.1:8080/?action=stream');
   return new Response(new ReadableStream({start(controller){let i=0;timer=setInterval(()=>{if(closed)return;const bytes=jpeg(i++);controller.enqueue(new Uint8Array([13,10,255]));controller.enqueue(bytes.subarray(1,4));controller.enqueue(bytes.subarray(4));},75);options.signal.addEventListener('abort',()=>{if(!closed){closed=true;clearInterval(timer);controller.error(new DOMException('Stopped','AbortError'));}},{once:true});},cancel(){closed=true;clearInterval(timer);}}));
 };
 const camera=new CameraReader();
 try{camera.start('127.0.0.1');for(let i=0;i<30&&camera.recentFrames().length<4;i++)await wait(50);assert.ok(camera.recentFrames().length>=4);assert.equal(camera.frame[0],255);assert.equal(camera.frame.at(-1),217);assert.ok(decodeVideo(encodeVideo(camera.recentFrames())).length>=4);}finally{camera.stop();clearInterval(timer);globalThis.fetch=original;}
 assert.equal(camera.running,false);assert.equal(camera.recentFrames().length,0);
});
