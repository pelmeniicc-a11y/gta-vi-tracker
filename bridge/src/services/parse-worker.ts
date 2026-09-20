import {parentPort,workerData} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {extractGcode,parseGcode} from './gcode.ts';
try{const model=parseGcode(extractGcode(await readFile(workerData.path)),workerData.name);parentPort!.postMessage({model});}catch(e){parentPort!.postMessage({error:(e as Error).message});}
