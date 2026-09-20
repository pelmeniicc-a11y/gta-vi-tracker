import { randomBytes,createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { config } from './config.ts';
import { writeJson,readJson } from './services/store.ts';
import { Relay } from './transport/relay.ts';
async function main(){
  const c=config(),token=randomBytes(32).toString('hex'),code=randomBytes(6).toString('hex').toUpperCase();
  const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
  const response=await fetch(c.wiki+'/api/printer/pair/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tokenHash:hash(token),codeHash:hash(code)}),signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!response.ok)throw new Error('Pairing could not start (HTTP '+response.status+')');
  console.log(`Open ${c.wiki}/3d-printer, sign in, open Laptop setup, and enter:\n\n  ${code.match(/.{4}/g)!.join('-')}\n\nThis code expires in 10 minutes. Keep this window open.`);
  const relay=new Relay(c.wiki,token);
  for(let i=0;i<120;i++){await wait(5000);try{const result=await relay.request('pair/status');if(result.paired){await writeJson(c.dataDir,'credentials.json',{token});console.log('Paired. The access token was saved locally; run npm start.');return;}}catch{}}
  throw new Error('Pairing expired. Run npm run pair again.');
}
main().catch(e=>{console.error((e as Error).message);process.exitCode=1;});
