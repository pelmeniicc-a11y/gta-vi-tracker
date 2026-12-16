import assert from 'node:assert/strict';
import test from 'node:test';
import {readTransfer} from '../lib/gta/save.mjs';

test('standalone routes, redirects and removed applications',async()=>{
  const {default:worker}=await import('../dist/server/index.js');
  const get=path=>worker.fetch(new Request('https://tracker.test'+path,{headers:{accept:'text/html'}}),
    {ASSETS:{fetch:async()=>new Response(null,{status:404})}},{waitUntil(){}});
  for(const path of ['/','/classic','/route']){
    const response=await get(path);
    assert.equal(response.status,200);
    assert.match(await response.text(),/GTA VI Completionist Tracker/);
  }
  assert.equal((await get('/gta-vi/classic')).headers.get('location'),'https://tracker.test/classic');
  for(const path of ['/bmw','/minecraft','/3d-printer','/api/printer/status'])
    assert.equal((await get(path)).status,404);
});

test('legacy saves and all-profile transfers preserve decisions under fresh IDs',()=>{
  const fields={name:'Guest',chapter:2,'done.example':{source:'Player',at:'2026-01-01'},'defer.a':true,'count.b':4,stops:['a'],spoilers:false};
  const profile={format:'pelmeniicc-gta-vi',version:1,fields};
  const transfer={format:'gta-vi-playthroughs',version:1,profiles:[profile,profile],active:1,theme:'dark'};
  const result=readTransfer(transfer,{});
  assert.equal(result.active,1);
  assert.notEqual(result.copies[0].id,result.copies[1].id);
  assert.deepEqual(result.copies[1].fields,fields);
  assert.deepEqual(readTransfer(profile,{}).copies[0].fields,fields);
  assert.throws(()=>readTransfer({...transfer,profiles:[profile,{}]},{}));
});
