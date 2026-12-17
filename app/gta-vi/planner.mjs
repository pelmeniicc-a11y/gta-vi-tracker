import {deferralPolicy} from './deferral.mjs';
export const fieldGuide='https://vifieldguide.com/guides/100-percent-route/';
export const digits=n=>Number(n||0).toLocaleString('en-US');
export const meters=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
export const track=r=>r.trackable!==false;

// Verified, permanently missable content in GTA 6 (research-backed).
// Challenges (Pool Streak, races, stunts, etc.) and the 100% checklist are NOT missable.
const MISSABLE_PATTERNS=[
  /donnie.*(revolver|h&l|\.38|aviator)/i,
  /h&l\s*\.38/i,
  /aviator sunglasses/i,
  /get shirley'?s rum|shirley'?s rum/i,
  /steal the scooter|shirley'?s scooter/i,
  /clock out/i,
  /tommy'?s necklace|buy lucia a necklace/i,
  /meditation.*(jason'?s house|key lento)|balcony meditation/i,
  /race against yago/i,
  /monty'?s 1922|monty.*pistol/i,
  /gil'?s karinga|karinga\s*\.50/i,
  /kz-59|pilot pete/i,
  /bad driver/i,
  /vanessa'?s growler/i,
  /vicki'?s.*(dance|performance)/i,
  /wyman.*(parking|encounter|car)/i,
  /boobie'?s bricks/i,
  /francisco'?s lmg-6|lmg-6/i,
  /this is a free call/i,
  /pilot pete'?s delivery/i,
  /dubious provenance/i,
  /1010.*(mural|snapmatic)|five murals/i,
  /passion b\.c\./i,
  /two pricks in the bush/i,
  /help me help me help me/i,
  /wizard wang/i,
  /vicki'?s collectible card|victor maravilla'?s collectible card/i,
  /jason'?s house magazines|ashes of glory|lethal by design|orca.*animal|off the hook|body copy/i,
  /macizo cigars/i,
  /lucia'?s sunglasses/i,
];

export const missable=r=>{
  if(r.missable===false)return false;
  if(r.missable===true&&r.verification==='verified')return true;
  const label=`${r.id||''} ${r.name||''} ${r.subcategory||''} ${r.description||''}`;
  return MISSABLE_PATTERNS.some(re=>re.test(label));
};

const norm=s=>String(s||'').toLowerCase().trim();
const regionGroup=s=>{
  const n=norm(s);
  if(/key|keys|hamlet|watson bay|gloriana|key lento/.test(n)) return 'keys';
  if(/vice city|vice beach|downtown|south beach|miami/.test(n)) return 'vice';
  if(/port gellhorn|ambrosia|waning sands|capri|gellhorn|grassrivers|grayson/.test(n)) return 'north';
  if(/everglades|swamp|buckskin|forest|mountain/.test(n)) return 'wild';
  return n;
};

export function createPlan(rows,fields,requirements=[]) {
  const idx=new Map(rows.map(r=>[r.id,r]));
  const story=rows.filter(r=>r.anchorOrder!=null || r.isStoryAnchor);
  if(!story.length)story.push(...rows.filter(r=>r.gameId&&r.category==='Main Story'));
  story.sort((a,b)=>(a.anchorOrder??a.storyOrder)-(b.anchorOrder??b.storyOrder));
  const order=new Map(story.map((r,i)=>[r.id,i]));
  const children=new Map();
  for(const r of rows)if(r.parentId){if(!children.has(r.parentId))children.set(r.parentId,[]);children.get(r.parentId).push(r);}
  const rawDone=id=>Boolean(fields['done.'+id]);
  const done=id=>children.has(id)&&!track(idx.get(id)||{})?children.get(id).every(c=>done(c.id)):rawDone(id);
  const needsReview=r=>rawDone(r.id)&&(r.legacyGroup?!fields['trigger.'+r.id]:children.has(r.id)&&!track(r)&&!done(r.id));
  const partial=r=>children.get(r.id)?.some(c=>done(c.id)||partial(c));
  const last=idx.get(fields.lastMission), current=idx.get(fields.currentMission);
  const known=id=>done(id)||last?.id===id;
  const chapter=fields.chapter||1;
  const chapterOf=r=>r?.anchorChapter||r?.chapter;
  const missed=r=>missable(r)&&r.latestSafeMission&&(known(r.latestSafeMission)||(r.deadlineEvent==='start'&&current?.id===r.latestSafeMission));
  const policy=deferralPolicy(rows,fields,order,done,requirements);
  let activeStage;
  function status(r) {
    if(r.observation&&fields['observed.'+r.id])return 'Observed';
    if(needsReview(r))return 'Needs verification';
    if(done(r.id))return 'Completed';
    if(missed(r))return 'Missed';
    if(policy.state(r,activeStage))return 'Deferred';
    if(r.verification==='unverified')return 'Unverified';
    if(r.unavailableChapters?.includes(chapter))return 'Temporarily unavailable';
    if(chapterOf(r)>chapter)return 'Available later';
    if((r.prerequisites||[]).some(id=>!known(id)))return 'Locked';
    if(r.inMission && r.inMission!==current?.id)return 'During mission';
    if(r.edition==='Ultimate' && fields.edition!=='Ultimate')return 'Edition restricted';
    if(r.character && fields.character && ['Jason','Lucia'].includes(r.character) && fields.character!==r.character)return 'Switch character';
    if(r.temporarilyUnavailable)return 'Temporarily unavailable';
    if(r.availableAfterObserved&&!known(r.availableAfterObserved)&&(order.get(last?.id)??-1)<(order.get(r.availableAfterObserved)??Infinity))return 'Availability unverified';
    if(r.trigger && !fields['trigger.'+r.id] && !(r.parentId?.startsWith('wreck-')&&fields['trigger.'+r.parentId]))return 'Waiting for trigger';
    if(!track(r)&&!order.has(r.id))return 'Map reference';
    if(r.id==='mission-prologue'||r.requirementsKnown||r.prerequisites?.length||r.availabilityEvidence||fields['trigger.'+r.id])return 'Available now';
    return 'Availability unverified';
  }
  const eligible=r=>status(r)==='Available now';
  const after=last?(order.get(last.id)??-1):-1;
  const target=idx.get(fields.target);
  const chain=new Set();
  function trace(id){if(!id||chain.has(id)||known(id))return;chain.add(id);for(const pre of idx.get(id)?.prerequisites||[])trace(pre);}
  if(target)trace(target.id);
  const storyCandidates=story.filter(r=>!known(r.id)&&chapterOf(r)<=chapter+1).sort((a,b)=>Number(order.get(a.id)<=after)-Number(order.get(b.id)<=after)||order.get(a.id)-order.get(b.id));
  const next=storyCandidates.find(r=>chain.has(r.id)&&['Available now','Waiting for trigger'].includes(status(r)))||
    storyCandidates.find(r=>['Available now','Waiting for trigger'].includes(status(r)));
  const stage=next?.id||'cleanup';
  activeStage=stage;
  const mandatory=next?rows.filter(r=>r.latestSafeMission===next.id&&!r.inMission&&track(r)&&!done(r.id)&&!missed(r)):[];
  const during=next?rows.filter(r=>r.inMission===next.id&&!done(r.id)):[];
  const budget=({'Story-focused':8,'Balanced':22,'Thorough':40})[fields.pace||'Thorough']||40;
  const scheduledFor=r=>fields['stage.'+r.id]||r.recommendedStage;
  const available=rows.filter(r=>track(r)&&!r.personal&&!order.has(r.id)&&eligible(r));

  // ── Chapter locality ────────────────────────────────────────────────────
  const pos=fields.location||last?.coordinates||next?.coordinates||current?.coordinates;
  const regs=new Set();
  const addReg=r=>{
    if(!r)return;
    if(r.region)regs.add(norm(r.region));
    if(Array.isArray(r.regions))r.regions.forEach(x=>regs.add(norm(x)));
  };
  story.filter(r=>(r.chapter??r.anchorChapter)===chapter).forEach(addReg);
  [next,current,last].filter(Boolean).forEach(addReg);
  const chapterGroups=new Set([...regs].map(regionGroup));
  const isLocal=r=>{
    if(!r)return false;
    if(next&&r.id===next.id)return true;
    if(current&&r.id===current.id)return true;
    if(mandatory.includes(r)||during.includes(r))return true;
    const rregs=[r.region,...(Array.isArray(r.regions)?r.regions:[])].filter(Boolean).map(norm);
    if(rregs.some(x=>regs.has(x)||chapterGroups.has(regionGroup(x))))return true;
    if(pos&&r.coordinates&&(!rregs.length||!regs.size))return meters(pos,r.coordinates)<=3500;
    return false;
  };

  const candidates=available.filter(r=>!mandatory.includes(r)&&(
    scheduledFor(r)===stage || (!scheduledFor(r)&&r.chapter===chapter&&r.storyOrder&&(!next||r.storyOrder<=next.storyOrder))
  )&&(isLocal(r)||missable(r)));

  const gear=(fields.equipment||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
  const rank=r=>
    (isLocal(r)?-500:0)+
    (r.equipment&&gear.some(g=>String(r.equipment).toLowerCase().includes(g))?-3:0)+
    (r.latestSafeMission===stage?-10000:missable(r)?-900:0)+
    (r.unlocksContent?-100:0)+
    (r.category==='Unique Items'?-20:r.category==='Side Missions'?-10:0);
  candidates.sort((a,b)=>rank(a)-rank(b)||meters(pos,a.coordinates)-meters(pos,b.coordinates)||a.id.localeCompare(b.id));

  const mode=fields.priority||'Recommended';let sorted=candidates;
  if(mode==='Missables')sorted=[...candidates.filter(missable),...candidates.filter(r=>!missable(r))];
  if(mode==='Nearest'&&pos)sorted=candidates.filter(r=>r.coordinates).sort((a,b)=>meters(pos,a.coordinates)-meters(pos,b.coordinates));
  if(mode==='Full completionist')sorted=[...candidates].sort((a,b)=>rank(a)-rank(b)||Number(Boolean(a.official))-Number(Boolean(b.official))||meters(pos,a.coordinates)-meters(pos,b.coordinates));
  if(mode==='This region'&&fields.region)sorted=candidates.filter(r=>r.region===fields.region);
  if(mode==='Official requirements')sorted=[...candidates.filter(r=>r.official),...candidates.filter(r=>!r.official)];

  const urgency=r=>r.latestSafeMission===stage?0:policy.protectedBy.has(r.id)?1:missable(r)?2:!policy.safe.has(r.id)?3:r.unlocksContent?4:5;
  const priority=(a,b)=>urgency(a)-urgency(b)||(urgency(a)===2?(order.get(a.latestSafeMission)??Infinity)-(order.get(b.latestSafeMission)??Infinity):0);
  sorted.sort(priority);

  const queue=candidates.filter(r=>urgency(r)<=2).sort((a,b)=>priority(a,b)||meters(pos,a.coordinates)-meters(pos,b.coordinates));
  const deposit=idx.get('mission-deposit-cash-into-buckme');
  const clearedSites=rows.filter(r=>r.id.startsWith('wreck-')&&done(r.id)).length;
  const checkIn=idx.get('mission-check-in-with-kenton');
  if(checkIn&&eligible(checkIn)&&clearedSites>=2)queue.push(checkIn);
  if(fields.target==='mission-buck-me'&&known('mission-buck-me')&&deposit&&eligible(deposit))queue.push(deposit);

  let minutes=0;
  // Budget the same assigned batch after edits, so a completed item does not replenish the queue.
  for(const r of rows)if(fields['done.'+r.id]?.source==='Player'&&scheduledFor(r)===stage)minutes+=r.estimatedMinutes||6;
  for(const r of sorted){if(minutes>=budget)break;if(!queue.some(x=>x.id===r.id)){queue.push(r);minutes+=r.estimatedMinutes||6;}}

  const waiting=rows.filter(r=>(last||stage!=='mission-prologue'||r.id===stage)&&status(r)==='Waiting for trigger'&&(scheduledFor(r)===stage||r.id===next?.id||mandatory.includes(r)));
  const firstFish=waiting.find(r=>r.id==='mission-catch-a-bigger-fish'&&stage==='mission-coming-home');
  const head=mandatory.find(eligible)||queue[0]||firstFish||waiting.find(r=>r.id!==next?.id)||next;
  const actionable=head&&['Available now','Waiting for trigger'].includes(status(head))?head:null;
  return {policy,urgency,idx,order,story,done,known,status,next,stage,queue,waiting,mandatory,during,head:actionable,last,current,chapter,scheduledFor,children,available,needsReview,partial,
    isLocal,localRegions:[...regs],chapterGroups,
    ready:!!next&&eligible(next)&&queue.length===0&&mandatory.length===0&&!firstFish,
    reason:r=>policy.protectedBy.has(r.id)?'Needed for '+policy.protectedBy.get(r.id).name+'.':missable(r)&&fields['defer.'+r.id]?'Returned for deadline review.':r.latestSafeMission===stage?'Its documented window closes at the next mission.':r.trigger&&!fields['trigger.'+r.id]?'Check for the in-game trigger before starting.':r.id===next?.id?'Next story step in this route.':fields['stage.'+r.id]?'Assigned to this stage in your playthrough.':r.recommendationReason||'Scheduled in this stage’s activity batch.'};
}
export function completion(fields,req,done){
  const mapping=req.mapping||{};const ids=new Set(mapping.ids||[]);let count=[...ids].filter(done).length;
  for(const members of mapping.sets||[])if(members.length&&members.every(done))count++;
  const reported=fields['count.'+req.id];return typeof reported==='number'?reported:count;
}
export function versionNotice(row,version){
 if(!row.knownBug)return '';
 if(!version||!row.fixedInVersion)return 'Check after updating. '+row.knownBug;
 const a=version.split('.').map(Number),b=row.fixedInVersion.split('.').map(Number);
 for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]||0)<(b[i]||0))return row.knownBug+' Fixed in '+row.fixedInVersion+'.';if((a[i]||0)>(b[i]||0))return '';}
 return '';
}
export function chapterView(rows,plan,selection,storyOnly){
  const chapterOf=r=>r?.anchorChapter||r?.chapter;
  const chapter=r=>chapterOf(r)||chapterOf(plan.idx.get(r.inMission))||chapterOf(plan.idx.get(plan.scheduledFor(r)));
  // Chapter of the mission that locks this missable (latestSafeMission)
  const deadlineChapter=r=>{
    // A timed call can expire without a story cutoff. Keep it in its own and later chapters.
    if(!r.latestSafeMission)return r.missable===true ? (chapterOf(r)??99) : 99;
    const m=plan.idx.get(r.latestSafeMission);
    return m?chapterOf(m):99;
  };
  const chapters=[...new Set(rows.map(chapter).filter(Boolean))].sort((a,b)=>a-b);
  const selected=selection==='current'?plan.chapter:selection;
  const focused=Boolean(selected||storyOnly);
  const story=r=>plan.order.has(r.id)||r.category==='Main Story';
  const review=new Map();
  function include(r,reason){
    if(!r||review.has(r.id)||plan.done(r.id)||plan.status(r)==='Missed')return;
    review.set(r.id,reason);
    for(const id of r.prerequisites||[])if(!plan.known(id))include(plan.idx.get(id),'Needed for '+r.name);
  }
  if(focused)for(const r of rows){
    if(!missable(r)&&!plan.policy.risk(r))continue;
    const urgent=[plan.next?.id,plan.current?.id].some(id=>id&&(id===r.latestSafeMission||id===r.inMission));
    const futureWindow=r.inMission&&plan.order.get(r.inMission)>plan.order.get(plan.stage);
    const dc=deadlineChapter(r);
    // When storyOnly + chapter selected: only show missables that expire at or before selected chapter
    const expiresInScope=!selected || dc<=selected;
    if(urgent||(!futureWindow&&expiresInScope))
      include(r,urgent?'Check this mission window':missable(r)?'Missable':'Review mission window');
  }
  if(storyOnly)for(const id of plan.next?.prerequisites||[])if(!plan.known(id))include(plan.idx.get(id),'Story prerequisite');
  const priority=r=>{
    if(plan.mandatory.includes(r)||plan.during.includes(r))return 0;
    if(review.has(r.id)&&(plan.status(r)==='Available now'||(r.missable===true&&r.trigger)))return 1;
    if(story(r))return 2;
    return review.has(r.id)?3:4;
  };
  const matches=r=>review.has(r.id)||((!selected||String(chapter(r))===String(selected))&&(!storyOnly||story(r)));
  return {chapters,focused,review,priority,matches,story};
}
