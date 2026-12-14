/// <reference types="@cloudflare/workers-types" />
import { idOK, validField } from './save.mjs';
import ownerImport from './owner-import.json';

type Binding = { DB:D1Database; PRINTER_OWNER_EMAIL?:string };
type Event = {profile:string; key:string; value:unknown; revision:string; base:string|null};
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const uuid = (x:unknown) => typeof x === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
export async function trackerProgress(req:Request,env:Binding) {
  const who = req.headers.get('oai-authenticated-user-id');
  if (!who) return json({error:'Sign in to sync playthroughs.'},401);
  const scope = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(who))),b=>b.toString(16).padStart(2,'0')).join('');
  if (req.method === 'GET') {
    const rows = await env.DB.prepare('SELECT profile,key,value,revision FROM gta_progress WHERE owner=?').bind(who).all();
    const email = req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
    const owner = Boolean(email && email === env.PRINTER_OWNER_EMAIL?.trim().toLowerCase());
    return json({scope,rows:rows.results,initial:owner ? ownerImport : null});
  }
  if (req.method !== 'POST') return json({error:'Method unavailable'},405);
  if (req.headers.get('Origin') !== new URL(req.url).origin || req.headers.get('X-Tracker-Request')!=='1' || req.headers.get('Sec-Fetch-Site')==='cross-site') return json({error:'Origin rejected'},403);
  if (req.headers.get('X-Tracker-Scope') !== scope) return json({error:'Account changed. Reload to continue.'},409);
  const text = await req.text();
  if (text.length>90000) return json({error:'Request too large'},413);
  let events:Event[];
  try {events=JSON.parse(text).events;} catch {return json({error:'Invalid JSON'},400);}
  if (!Array.isArray(events) || !events.length || events.length>50 || !events.every(e=>e && idOK(e.profile) && uuid(e.revision) && (e.base===null || uuid(e.base)) && validField(e.key,e.value))) return json({error:'Invalid edit'},400);
  const writes = events.map(e=>{
    const value=JSON.stringify(e.value);
    return e.base === null
      ? env.DB.prepare('INSERT OR IGNORE INTO gta_progress(owner,profile,key,value,revision) VALUES(?,?,?,?,?)').bind(who,e.profile,e.key,value,e.revision)
      : env.DB.prepare('UPDATE gta_progress SET value=?,revision=? WHERE owner=? AND profile=? AND key=? AND revision=?').bind(value,e.revision,who,e.profile,e.key,e.base);
  });
  const result=await env.DB.batch(writes);
  const conflicts=[];
  for (let i=0;i<events.length;i++) if (!result[i].meta.changes) {
    const e=events[i];
    const row=await env.DB.prepare('SELECT value,revision FROM gta_progress WHERE owner=? AND profile=? AND key=?').bind(who,e.profile,e.key).first();
    if (row?.revision!==e.revision) conflicts.push({profile:e.profile,key:e.key,sent:e.revision,row});
  }
  return json({scope,conflicts});
}
