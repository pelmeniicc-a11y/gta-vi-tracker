export const policyKey=name=>'category.'+Array.from(name.toLowerCase(),c=>c.codePointAt(0).toString(36)).join('-');
export function categories(r){
 return [...new Set([r.category,r.subcategory,r.cardSet&&'Collectible cards',r.id.startsWith('collect-excon')&&'WAiNK scans',r.batch&&'Kenton treasures',r.record&&'Fishing challenges'].filter(Boolean))];
}
export function deferralPolicy(rows,fields,order,done,requirements){
 const idx=new Map(rows.map(r=>[r.id,r]));
 const protectedBy=new Map(),safe=new Set();
 // The official checklist is attainable after the story. A partial target does
 // not establish post-story availability for a particular member of the pool.
 for(const req of requirements){
  const ids=req.mapping?.ids||[];
  if(req.total===req.target&&ids.length===req.target)for(const id of ids)safe.add(id);
 }
 const risk=r=>Boolean(r.latestSafeMission||r.missable||r.inMission);
 for(const r of rows){
  if(r.batch||r.subcategory==='Kenton deliveries'||r.id.startsWith('game-'))safe.add(r.id);
  if(!risk(r)||done(r.id))continue;
  const stack=[...(r.prerequisites||[])],seen=new Set();
  while(stack.length){const id=stack.pop();if(seen.has(id))continue;seen.add(id);protectedBy.set(id,r);stack.push(...(idx.get(id)?.prerequisites||[]));}
 }
 const optional=r=>r.trackable!==false&&!order.has(r.id)&&r.category!=='Main Story'&&!r.pnr&&!r.pointOfNoReturn&&!r.advanceWarning;
 const policies=r=>categories(r).filter(c=>fields[policyKey(c)]);
 const state=(r,stage)=>{
  if(done(r.id)||!optional(r)||protectedBy.has(r.id))return false;
  const manual=fields['defer.'+r.id],ack=fields['risk.'+r.id];
  if(risk(r))return Boolean(manual&&ack&&r.latestSafeMission&&order.has(stage)&&order.get(r.latestSafeMission)>order.get(stage)&&!r.inMission);
  if(!safe.has(r.id)||r.verification==='unverified')return Boolean(manual&&ack);
  return Boolean(manual||(!fields['active.'+r.id]&&policies(r).length));
 };
 return {optional,safe,protectedBy,risk,policies,state};
}
