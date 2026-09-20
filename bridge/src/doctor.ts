import { config } from './config.ts';
import { FlashForgeClient } from './flashforge/client.ts';
import { CameraReader } from './flashforge/camera.ts';
import { Relay } from './transport/relay.ts';
import { setTimeout as wait } from 'node:timers/promises';
async function main(){
  const c=config(),p=new FlashForgeClient(c),s=await p.poll();
  console.log('Printer API:',s.health.api?'ONLINE':'UNAVAILABLE — check LAN mode, IP, serial and CheckCode locally');
  console.log('TCP / coordinates:',s.health.tcp?'AVAILABLE':'UNAVAILABLE (another slicer may own the connection)');
  if(s.health.api){console.log('State:',s.printer.state);console.log('Nozzle:',s.temperature.nozzle.current,'°C /',s.temperature.nozzle.target,'°C target');console.log('Bed:',s.temperature.bed.current,'°C /',s.temperature.bed.target,'°C target');console.log('Advertised controls:',s.capabilities.join(', '));}
  const camera=new CameraReader();if(c.camera){camera.start(c.ip);for(let i=0;i<16&&!camera.frame;i++)await wait(500);console.log('Camera:',camera.frame?'JPEG FRAME RECEIVED':'UNAVAILABLE — enable the printer camera locally');camera.stop();}
  try{const relay=await Relay.load(c);console.log('Wiki pairing:',(await relay.request('pair/status')).paired?'PAIRED':'PENDING');}catch{console.log('Wiki pairing: run npm run pair');}
  if(!s.health.api)process.exitCode=1;
}
main().catch(e=>{console.error((e as Error).message);process.exitCode=1;});
