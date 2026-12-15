// Retain Orca's actual sliced bytes without changing its upload or print commands.
import {copyFile,mkdir,rename} from 'node:fs/promises';
import {basename,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
process.loadEnvFile(resolve(root,'.env'));
const args=process.argv.slice(2);
const flashforge3mf=args.includes('--flashforge-3mf');
const source=args.filter(arg=>arg!=='--flashforge-3mf').at(-1);
if(!source)throw new Error('OrcaSlicer must append its generated G-code filename');
const output=process.env.SLIC3R_PP_OUTPUT_NAME;
if(!output)throw new Error('Orca did not provide SLIC3R_PP_OUTPUT_NAME; export the sliced file into GCODE_DIR instead');
const name=basename(output.replaceAll('\\','/'));
if(!/\.(gcode|g|gx|3mf)$/i.test(name))throw new Error('Unsupported sliced-file name');
const dir=resolve(root,process.env.GCODE_DIR||'gcode');await mkdir(dir,{recursive:true});
const names=[name];
// FlashForge may wrap the processed G-code in a .gcode.3mf upload. The second
// local copy contains the same real toolpaths, not a newly manufactured archive.
// The bridge detects plain text versus ZIP by content, independently of suffix.
if(flashforge3mf&&/\.gcode$/i.test(name))names.push(name+'.3mf');
for(const retained of names){
  const destination=resolve(dir,retained);
  if(resolve(source)!==destination){
    const temporary=destination+'.'+process.pid+'.copying';
    await copyFile(source,temporary);await rename(temporary,destination);
  }
  console.log('Dashboard copy retained: '+retained);
}
