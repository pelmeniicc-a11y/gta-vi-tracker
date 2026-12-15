import { resolve } from 'node:path';
import { isIP } from 'node:net';
export function config() {
  const ip=process.env.PRINTER_IP||'';
  if(!isIP(ip) || !(/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))) throw new Error('PRINTER_IP must be a private home-LAN IPv4 address');
  const wiki=new URL(process.env.WIKI_URL||'');
  if(wiki.protocol!=='https:' || wiki.username || wiki.password || wiki.pathname!=='/' || wiki.search || wiki.hash) throw new Error('WIKI_URL must be an HTTPS origin');
  if(!process.env.FLASHFORGE_SERIAL || !process.env.FLASHFORGE_CHECK_CODE) throw new Error('Enter the printer serial number and CheckCode in the local .env file');
  return {ip,wiki:wiki.origin,serial:process.env.FLASHFORGE_SERIAL,checkCode:process.env.FLASHFORGE_CHECK_CODE,gcodeDir:resolve(process.env.GCODE_DIR||'gcode'),dataDir:resolve(process.env.DATA_DIR||'data'),nozzle:Number(process.env.NOZZLE_DIAMETER)||0.4,tcp:process.env.ENABLE_TCP==='true',motion:process.env.ENABLE_MOTION==='true',camera:process.env.CAMERA_ENABLED!=='false'};
}
export type Config=ReturnType<typeof config>;
