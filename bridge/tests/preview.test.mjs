import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGcode} from '../src/services/gcode.ts';
import {normalize} from '../src/flashforge/protocol.ts';
import {bedBounds,layerAlignment,jobTiming} from '../src/shared/presentation.ts';
const sliced='; printable_area = -110x-110,110x-110,110x110,-110x110\n; estimated printing time (normal mode) = 1h 19m\nG90\nM83\nG1 X-100 Y-100 Z.3\nG1 X100 E1\n; CHANGE_LAYER\n; Z_HEIGHT: .2\nG0 X-10 Y-10 Z.2\nG1 X10 E1\nG1 Y10 E1\n; CHANGE_LAYER\n; Z_HEIGHT: .4\nG0 X-10 Y-10 Z.4\nG1 X10 E1\nG1 Y10 E1';
test('Orca layer markers exclude startup purge and align with live printer layers',()=>{
 const m=parseGcode(sliced,'cat.gcode.3mf');assert.equal(m.totalLayers,2);assert.deepEqual(m.layers,[1,1,2,2]);assert.deepEqual(m.layerZ,[.2,.4]);assert.ok(m.positions.every(v=>Math.abs(v)<=10));
 const state=normalize({status:'printing',printLayer:2,targetPrintLayer:2},{});assert.deepEqual(layerAlignment(m,state),{current:2,source:'Printer-reported layer'});
 assert.deepEqual(bedBounds(m),[-110,-110,110,110]);delete m.bedBounds;assert.deepEqual(bedBounds(m),[-110,-110,110,110]);
});
test('continuous dense paths retain bends and endpoints without sampling or travel connections',()=>{
 const code=['M83','G0 X0 Y0 Z.2',...Array.from({length:20000},(_,i)=>`G1 X${(i+1)/1000} E.01`),'G1 Y10 E1','G0 X50 Y50','G1 X60 E1'].join('\n');
 const m=parseGcode(code,'dense.gcode');assert.equal(m.sampled,false);assert.ok(m.layers.length<20);assert.equal(m.positions[0],0);assert.deepEqual(m.positions.slice(-6),[50,50,.2,60,50,.2]);assert.ok(m.positions.includes(20));
 for(let i=0;i<m.positions.length;i+=6)assert.ok(Math.hypot(m.positions[i+3]-m.positions[i],m.positions[i+4]-m.positions[i+1])<=20);
});
test('zero firmware remaining time falls back to labelled slicer estimate, not ETA now',()=>{
 const m=parseGcode(sliced,'cat.gcode.3mf');const s=normalize({status:'printing',printDuration:120,estimatedTime:0}, {},100000);
 assert.equal(s.job.remaining,null);assert.equal(s.job.eta,null);assert.deepEqual(jobTiming(s,m,100000),{remaining:4620,source:'local G-code estimate',eta:4720000});
 assert.deepEqual(jobTiming(s,null),{remaining:null,source:'unavailable',eta:null});
 s.job.remaining=500;s.job.sources.remaining='printer estimate';assert.equal(jobTiming(s,m).remaining,500);
 s.printer.state='paused';assert.equal(jobTiming(s,m).eta,null);
 s.job.remaining=null;s.job.elapsed=5000;assert.equal(jobTiming(s,m).remaining,null);
});
