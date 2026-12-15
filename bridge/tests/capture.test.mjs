import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,copyFile,writeFile,readFile,utimes,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {JobFiles} from '../src/services/files.ts';
const contents='G90\nM82\nG1 X10 Y10 Z0.2\nG92 E0\nG1 X20 E1\nG1 Y20 E2\n';
for(const name of ['cat.gcode','cat.gcode.3mf'])test('Orca capture matches FlashForge job '+name,async()=>{
  const root=await mkdtemp(join(tmpdir(),'orca-capture-'));
  try{
    await mkdir(join(root,'scripts'));
    await copyFile(new URL('../scripts/capture.mjs',import.meta.url),join(root,'scripts/capture.mjs'));
    await writeFile(join(root,'.env'),'GCODE_DIR=./gcode\n');
    const source=join(root,'plate.gcode.pp');await writeFile(source,contents);
    execFileSync(process.execPath,[join(root,'scripts/capture.mjs'),'--flashforge-3mf',source],{env:{...process.env,SLIC3R_PP_OUTPUT_NAME:name,GCODE_DIR:'./gcode'}});
    const retained=join(root,'gcode','cat.gcode.3mf');
    assert.equal(await readFile(retained,'utf8'),contents);
    assert.equal(await readFile(source,'utf8'),contents);
    const earlier=new Date(Date.now()-5000);await utimes(retained,earlier,earlier);
    const model=await new JobFiles(join(root,'gcode')).current('cat.gcode.3mf');
    assert.equal(model.filename,'cat.gcode.3mf');assert.equal(model.layers.length,2);
  }finally{await rm(root,{recursive:true,force:true});}
});
