import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { stdin,stdout } from 'node:process';
async function main(){
  try{await readFile('.env');console.log('.env already exists. Open it locally to change settings.');return;}catch{}
  const rl=createInterface({input:stdin,output:stdout});
  console.log('Enter printer details locally. They stay on this laptop.');
  const serial=(await rl.question('Printer serial number: ')).trim();
  const check=(await rl.question('LAN CheckCode (input is visible on this laptop): ')).trim();
  const folder=(await rl.question('Folder for exported G-code [./gcode]: ')).trim()||'./gcode';rl.close();
  if(!serial||!check||/[\r\n"#]/.test(serial+check+folder))throw new Error('Invalid configuration value');
  const template=await readFile('.env.example','utf8');
  await writeFile('.env',template.replace('FLASHFORGE_SERIAL=','FLASHFORGE_SERIAL='+serial).replace('FLASHFORGE_CHECK_CODE=','FLASHFORGE_CHECK_CODE='+check).replace('GCODE_DIR=./gcode','GCODE_DIR="'+folder+'"'),{mode:0o600});
  await mkdir(folder,{recursive:true});console.log('Configuration saved. Next: npm run doctor, then npm run pair.');
}
main().catch(e=>{console.error((e as Error).message);process.exitCode=1;});
