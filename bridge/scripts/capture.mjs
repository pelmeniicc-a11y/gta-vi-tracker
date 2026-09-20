// OrcaSlicer post-processing hook: retain the exact sliced G-code before upload.
import {copyFile,mkdir,rename,readFile} from 'node:fs/promises';
import {basename,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
process.loadEnvFile(resolve(root,'.env'));
const source=process.argv.at(-1);
if(!source||source===fileURLToPath(import.meta.url))throw new Error('OrcaSlicer must append its generated G-code filename');
const name=basename(process.env.SLIC3R_PP_OUTPUT_NAME||source).replace(/\.tmp$/i,'');
if(!/\.(gcode|g|gx)$/i.test(name))throw new Error('Export plain .gcode for automatic model capture');
const dir=resolve(root,process.env.GCODE_DIR||'gcode');await mkdir(dir,{recursive:true});
const destination=resolve(dir,name);if(resolve(source)!==destination){await copyFile(source,destination+'.copying');await rename(destination+'.copying',destination);}
console.log('Dashboard copy retained: '+name);
