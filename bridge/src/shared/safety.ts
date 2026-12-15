import type { Command, Telemetry } from './types.ts';
export const STALE_MS = 8000;
const active = ['printing','heating','paused','pausing'];
export function validateCommand(input: unknown, state: Telemetry, now = Date.now()): Command {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid command');
  const c = input as Command;
  const keys = new Set(['kind','value','axis','distance','confirmed','jobId']);
  if (Object.keys(c).some(k=>!keys.has(k))) throw new Error('Unknown command field');
  if (!state.health.api || !state.sampledAt || now-state.sampledAt>STALE_MS || state.sampledAt>now+5000) throw new Error('Fresh printer telemetry is required');
  if (!state.capabilities.includes(c.kind)) throw new Error('This control is unavailable on the connected printer');
  if (state.printer.error || state.printer.state==='error') throw new Error('Resolve the printer error locally first');
  const s=state.printer.state;
  if (!['idle','printing','heating','paused','pausing','completed','cancelled'].includes(s)) throw new Error('Printer is not in a known safe state');
  if (['pause','resume','cancel','speed','cooling'].includes(c.kind) && (!c.jobId || c.jobId!==state.job.id)) throw new Error('The print has changed; refresh before sending a command');
  if(c.kind==='pause' && !['printing','heating'].includes(s)) throw new Error('Pause requires an active print');
  if(c.kind==='resume' && s!=='paused') throw new Error('Resume requires a paused print');
  if(c.kind==='cancel' && (!active.includes(s) || c.confirmed!==true)) throw new Error('Confirm cancellation of the current print');
  const bounds: Partial<Record<Command['kind'],number[]>>={nozzle:[0,280],bed:[0,110],cooling:[0,100],speed:[50,150]};
  if(bounds[c.kind]) { const [lo,hi]=bounds[c.kind]!; if(typeof c.value!=='number'||!Number.isInteger(c.value)||c.value<lo||c.value>hi) throw new Error(`Use a whole number between ${lo} and ${hi}`); }
  if(['speed','cooling'].includes(c.kind) && s!=='printing') throw new Error('This adjustment requires printing');
  if(c.kind==='cooling' && Number(c.value)>0 && (state.job.layer.current===null || state.job.layer.current<2)) throw new Error('Cooling is locked during the initial layers');
  if(['light','camera'].includes(c.kind) && typeof c.value!=='boolean') throw new Error('Use on or off');
  if(c.kind==='filtration' && !['off','internal','exhaust'].includes(String(c.value))) throw new Error('Unknown filtration mode');
  if(['home','jog'].includes(c.kind)) {
    if(s!=='idle') throw new Error('Motion is allowed only when the printer reports ready');
    if(c.kind==='home' && c.confirmed!==true) throw new Error('Confirm that the bed and axes are clear');
    if(c.kind==='jog') {
      if(!state.homed || !state.positionAt || now-state.positionAt>5000) throw new Error('Home first and wait for fresh position data');
      if(!['x','y','z'].includes(c.axis!) || ![0.1,1,10,-0.1,-1,-10].includes(c.distance!)) throw new Error('Invalid jog');
      const p=state.position[c.axis!]; if(p===null || p+c.distance!<0 || p+c.distance!>220) throw new Error('Move would exceed the 220 mm build volume');
    }
  }
  return c;
}
