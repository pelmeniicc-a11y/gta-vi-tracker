import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGcode} from '../src/services/gcode.ts';
import {gzipSync,gunzipSync} from 'node:zlib';
test('a model above the old 500,000-segment limit retains every layer and extrusion',()=>{
 const parts=['M83'];for(let layer=1;layer<=700;layer++){parts.push('; CHANGE_LAYER');for(let i=0;i<730;i++)parts.push(`G0 X${i%200} Y0 Z${layer*.2}`,`G1 Y10 E1`);}
 const m=parseGcode(parts.join('\n'),'large.gcode');assert.equal(m.layers.length,511000);assert.equal(m.totalLayers,700);assert.equal(m.sampled,false);assert.equal(m.layers[0],1);assert.equal(m.layers.at(-1),700);
 const json=JSON.stringify(m),compressed=gzipSync(json);assert.ok(compressed.length<40000000);assert.equal(gunzipSync(compressed).toString(),json);
});
