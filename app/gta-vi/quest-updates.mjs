import points from './dive-points.json' with {type:'json'};
const intro='mission-island-dreams', check='mission-check-in-with-kenton', maritime='mission-maritime-dispute';
export const quest='mission-search-the-dive-sites';
const ounces={'mission-catch-a-bigger-fish':32,'cal-atlantic-spadefish':96,'cal-channel-catfish':98,'cal-permit':322,'cal-cobia':337};
const mapSource='https://github.com/fbritoferreira/gta6';
export function weight(oz){
 const grams=oz*28.349523125;
 return {grams,metric:grams<1000?grams.toFixed(1)+' g':(grams/1000).toFixed(3)+' kg',original:Math.floor(oz/16)+' lb'+(oz%16?' '+oz%16+' oz':'')};
}
export function updateQuests(rows){
 return rows.map(r=>{
  if(r.id==='import-kingfishers-gang-operations')return {...r,legacyGroup:true,trackable:false};
  if(ounces[r.id])return {...r,record:weight(ounces[r.id]),reward:r.reward||(r.id==='cal-cobia'?'Unlocks the Phoenix pickup. Claim it separately.':'The next fishing dare follows by text. A separate item reward is unverified.'),thresholdGrams:weight(ounces[r.id]).grams,species:r.id==='mission-catch-a-bigger-fish'?'Stoplight Parrotfish':r.name.split(' · ')[0]};
  if(r.id===quest)return {...r,trackable:false,walkthrough:'Recover the treasures at all seven marked sites, then return them to Kenton. The introduction at Nuestra Señora del Ocio is a separate dive.'};
  if(r.id===maritime)return {...r,chapter:3,trigger:'Wait for Kenton to call Jason back.'};
  if(r.id===check)return {...r,trigger:'After clearing the initial sites and selling the treasures, watch for Kenton’s call. Confirm the call here when it arrives.',requirementsNote:'The introductory dive and two marked sets are three dive visits. Only the two marked sets count toward the seven sets.'};
  if(r.id.startsWith('deliver-')&&r.subcategory==='Kenton deliveries')return {...r,parentId:quest};
  const site=r.id.startsWith('wreck-'),item=r.parentId?.startsWith('wreck-');
  if(!site&&!item)return r;
  const point=points[r.id],gate=r.prerequisites?.[0],batch=gate===intro?1:gate===check?2:3;
  return {...r,...(point&&!r.coordinates?{coordinates:{x:point.x,y:point.y},locationConfidence:'approximate',positionEvidence:'Open GTA 6 Map · '+point.sourceId,sources:[...new Set([...r.sources,mapSource])]}:{}),
   ...(site?{parentId:quest,walkthrough:'Dig up each listed treasure at the purple chest. Sell the recovered set to Kenton and record delivery separately.'}:{}),
   batch, equipment:'Boat, scuba gear and yellow metal detector', region:r.region||r.name,
   verificationHint:'Hover over the purple chest for the treasure count. Check Progress → Contacts → Kenton Rees → Shipwrecks Cleared.'};
 });
}
export function searchMatch(r,q,title){
 const words=q.toLowerCase().trim().split(/\s+/).filter(w=>!['with','the','a','as'].includes(w));
 const aliases={'mission-island-dreams':'diving with guys bachelor party dobbs shark underwater treasure','mission-hey-arnold':'chasing arnold','mission-coming-home':'pick up lucia from prison'};
 const text=[title,r.name,r.walkthrough,r.subcategory,r.category,r.region,r.id,r.character,r.equipment,r.trigger,aliases[r.id],r.batch?'Kenton shipwreck diving treasure':'',r.record?'fishing with Cal':''].join(' ').toLowerCase();
 return words.every(w=>text.includes(w));
}

export function revisedCoverage(cov,rows){
 const groups=new Map();
 for(const r of rows){
   const names=[r.category];
   if(r.parentId?.startsWith('wreck-'))names.push('Kenton treasures');
   if(r.id.startsWith('wreck-'))names.push('Kenton sites');
   for(const name of names){if(!groups.has(name))groups.set(name,[]);groups.get(name).push(r);}
 }
 const categories=cov.categories.map(c=>{
   if(!groups.has(c.name))return c;
   const items=groups.get(c.name).filter(r=>r.trackable!==false);
   return {...c,tracked:items.length,mapped:items.filter(r=>r.coordinates).length,named:Math.min(c.named,items.length)};
 });
 return {...cov,categories};
}
