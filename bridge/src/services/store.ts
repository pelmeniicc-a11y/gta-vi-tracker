import { mkdir,readFile,writeFile,rename } from 'node:fs/promises';
import { join } from 'node:path';
export async function readJson<T>(dir:string,name:string,fallback:T):Promise<T>{try{return JSON.parse(await readFile(join(dir,name),'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return fallback;throw new Error('Cannot read local '+name+'; restore its backup before continuing');}}
export async function writeJson(dir:string,name:string,value:unknown){await mkdir(dir,{recursive:true});const path=join(dir,name);await writeFile(path+'.tmp',JSON.stringify(value),{mode:0o600});await rename(path+'.tmp',path);}
