import { createConnection, type Socket } from 'node:net';
export class TcpSession {
  private socket:Socket;
  private buffer='';
  constructor(socket:Socket){this.socket=socket;socket.on('error',()=>{});}
  static async connect(ip:string) {
    const socket=createConnection({host:ip,port:8899});
    await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>{socket.destroy();reject(new Error('TCP timeout'));},2500);socket.once('connect',()=>{clearTimeout(timer);resolve();});socket.once('error',()=>{clearTimeout(timer);reject(new Error('TCP unavailable'));});});
    const session=new TcpSession(socket);
    try{await session.send('~M601 S1');return session;}catch(e){socket.destroy();throw e;}
  }
  send(command:string,timeout=4000):Promise<string> {
    return new Promise((resolve,reject)=>{
      let done=false;this.buffer='';
      const finish=(err?:Error)=>{if(done)return;done=true;clearTimeout(timer);this.socket.off('data',data);this.socket.off('error',error);this.socket.off('close',error);if(err){this.socket.destroy();reject(err);}else resolve(this.buffer);};
      const error=()=>finish(new Error('TCP connection lost; command outcome may be unknown'));
      const data=(chunk:Buffer)=>{this.buffer+=chunk.toString('utf8');if(this.buffer.length>32000)return finish(new Error('Oversized TCP response'));if(/error|failed|denied/i.test(this.buffer))return finish(new Error('Printer rejected the command'));if(/(?:^|\r?\n)ok\s*(?:\r?\n|$)/i.test(this.buffer))finish();};
      const timer=setTimeout(()=>finish(new Error('TCP reply timed out; command outcome may be unknown')),timeout);
      this.socket.on('data',data);this.socket.once('error',error);this.socket.once('close',error);this.socket.write(command+'\r\n');
    });
  }
  async close(){try{if(!this.socket.destroyed)await this.send('~M602',1000);}catch{}this.socket.destroy();}
  async position(){const s=await this.send('~M114');const read=(axis:string)=>{const m=s.match(new RegExp('\\b'+axis+':\\s*(-?\\d+(?:\\.\\d+)?)','i'));return m?Number(m[1]):null;};return {x:read('X'),y:read('Y'),z:read('Z')};}
}
