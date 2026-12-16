export const idOK = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_.-]{0,179}$/i.test(id);
export function validField(key, v) {
  if (typeof key !== 'string') return false;
  if (key.startsWith('count.')) return idOK(key.slice(6)) && (v === null || Number.isFinite(v) && v >= 0 && v <= 1e12);
  if (key.startsWith('active.') || key.startsWith('risk.') || key.startsWith('category.') || key.startsWith('defer.') || key.startsWith('observed.') || key.startsWith('trigger.')) return idOK(key.slice(key.indexOf('.')+1)) && typeof v === 'boolean';
  if (key.startsWith('stage.')) return idOK(key.slice(6)) && (v === '' || idOK(v));
  if (key === 'pace') return ['Story-focused','Balanced','Thorough'].includes(v);
  if (key === 'edition') return ['Standard','Ultimate','Unknown'].includes(v);
  if (key === 'units') return ['lb','kg'].includes(v);
  if (key === 'patch') return typeof v === 'string' && (v === '' || /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(v));
  if (key === 'importVersion') return v === 1;
  if (key.startsWith('done.')) return idOK(key.slice(5)) && (v === null || (v && ['Player','Confirmed import','Historical import','Prerequisite inference'].includes(v.source) && typeof v.at === 'string' && v.at.length <= 32 && (v.at === '' || Number.isFinite(Date.parse(v.at)))));
  if (key === 'name') return typeof v === 'string' && v.trim().length > 0 && v.length <= 80;
  if (key === 'chapter') return Number.isInteger(v) && v >= 1 && v <= 12;
  if (key === 'location') return v === null || (Number.isFinite(v?.x) && Number.isFinite(v?.y) && Math.abs(v.x) <= 16384 && Math.abs(v.y) <= 16384);
  if (key === 'official') return v === null || (Number.isFinite(v) && v >= 0 && v <= 100);
  if (key === 'spoilers') return typeof v === 'boolean';
  if (['lastMission','currentMission','target'].includes(key)) return v === '' || idOK(v);
  if (key === 'stops') return Array.isArray(v) && v.length <= 100 && v.every(idOK);
  if (['character','region','equipment','priority'].includes(key)) return typeof v === 'string' && v.length <= 400;
  return false;
}
export function readBackup(obj) {
  if (obj?.format !== 'pelmeniicc-gta-vi' || obj.version !== 1 || !obj.fields || Array.isArray(obj.fields) || !validField('name',obj.fields.name)) throw Error('This file is not a version 1 tracker profile.');
  const fields = Object.entries(obj.fields);
  if (fields.length > 20000 || !fields.every(([k,v])=>validField(k,v))) throw Error('The profile contains an invalid entry. Your current save is unchanged.');
  return obj.fields;
}

export function migrateBackup(fields, aliases) {
  const result={...fields};
  for(const [key,value] of Object.entries(fields)){
    const pos=key.indexOf('.');
    if(pos<0)continue;
    const target=aliases[key.slice(pos+1)];
    if(!target)continue;
    const next=key.slice(0,pos+1)+target;
    if(!Object.hasOwn(result,next))result[next]=value;
  }
  return result;
}

export function readTransfer(data, aliases) {
  const bundle = data?.format === 'gta-vi-playthroughs';
  const profiles = bundle ? data.profiles : [data];
  if (!Array.isArray(profiles) || !profiles.length || (bundle && data.version !== 1))
    throw Error('Unsupported playthrough backup.');
  const active = bundle ? data.active : 0;
  if (!Number.isInteger(active) || active < 0 || active >= profiles.length)
    throw Error('Invalid active playthrough.');
  return {
    active,
    theme: bundle && ['dark','light'].includes(data.theme) ? data.theme : null,
    copies: profiles.map(profile => ({
      id: crypto.randomUUID(),
      fields: migrateBackup(readBackup(profile), aliases)
    }))
  };
}
