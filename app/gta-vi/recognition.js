import cues from './recognition-cues.json';
const cache = new WeakMap();
export function recognition(row) {
  if (!cache.has(row)) cache.set(row, describe(row));
  return cache.get(row);
}
function describe(r) {
  if (r.record) return 'Catch a '+r.species+' that beats Cal’s record at '+r.region+'.';
  if (cues[r.id]) return cues[r.id];
  const where = r.region ? ' near '+r.region.replaceAll(' > ', ', ') : '';
  const group = r.subcategory || '';
  if (r.cardSet) return 'Find '+r.name+' for the '+r.cardSet+' set'+where+'.';
  if (r.parentId?.startsWith('wreck-')) return 'Dive at '+r.region+' and use the detector to recover the '+r.name+'.';
  if (r.thresholdGrams) return r.walkthrough.split(/(?<=\.)\s/).slice(0,2).join(' ');
  if (r.id.startsWith('family-savings-')) return 'Build your BuckMe Family Savings balance to '+r.name.split('— ').pop()+'.';
  if (r.walkthrough && r.walkthrough!==r.trigger && !/^(Watch for the in-game|The game starts this stage|Complete this house project)/.test(r.walkthrough)) {
    const sentences=r.walkthrough.split(/(?<=[.!?])\s+(?=[A-Z])/);
    return sentences.slice(0,2).filter(s=>!/(influences the ending|separate save|decide .*fate)/i.test(s)).join(' ') || sentences[0];
  }
  if (r.category==='Random encounters'||r.observation) return 'Look out for '+r.name+where+'.';
  if (r.id.startsWith('menu-animals-')) return 'Study the '+r.name+(r.region?' in its '+r.region.toLowerCase()+' habitat':'')+'.';
  if (r.id.startsWith('menu-vehicles-')) return 'Scan the '+r.name+where+'.';
  if (r.id.startsWith('menu-weapons-')) return 'Discover the '+r.name+where+'.';
  const actions={'Stunt jumps':'Land the stunt jump','Under the bridges':'Fly under the bridge','Knife flights':'Complete the knife flight','BASE jumps':'Make the BASE jump','Cocaine flamingos':'Destroy the cocaine flamingo','Basketball hoops':'Score at the basketball hoop'};
  if(actions[group])return actions[group]+where+(r.coordinates?' ('+r.coordinates.x+', '+r.coordinates.y+')':'')+'.';
  if (r.description && !/^(A copy at Jason|Player-reported|Imported summary|Documented outcome|Complete this house project)/.test(r.description))return r.description;
  if (r.category==='Collectibles')return 'Find '+r.name+where+'.';
  if (r.category==='Main Story'||r.category==='Side Missions')return r.requirementsNote||r.trigger||('Gameplay details unverified'+where+'.');
  return r.name+where;
}
