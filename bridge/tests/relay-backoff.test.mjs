import test from 'node:test';
import assert from 'node:assert/strict';
import {Relay} from '../src/transport/relay.ts';
test('rate-limit cooldown is shared by pulse, camera and model uploads and recovers',async()=>{
 const originalFetch=globalThis.fetch,originalNow=Date.now;let now=100000,calls=0;
 Date.now=()=>now;globalThis.fetch=async()=>{calls++;return calls===1?Response.json({error:'Slow down'},{status:429,headers:{'Retry-After':'3'}}):Response.json({viewerActive:true});};
 try{const relay=new Relay('https://example.test','test');await assert.rejects(relay.request('bridge/pulse','POST',{}),/updates arrived too close/);
 for(const path of ['bridge/video','bridge/model','bridge/pulse'])await assert.rejects(relay.request(path,'PUT',{}),/cooling down/);
 assert.equal(calls,1);now+=3001;assert.equal((await relay.request('bridge/pulse','POST',{})).viewerActive,true);assert.equal(calls,2);
 }finally{globalThis.fetch=originalFetch;Date.now=originalNow;}
});
