import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
"""Finalize verified catalog snapshots. Run after catalog.py in the project workspace."""
from pathlib import Path
import collections,json,hashlib,html,re,zipfile,math,unicodedata,shutil
R=CACHE;W=SITE_ROOT;P=W/'public/gta-data';G='https://vifieldguide.com/guides/100-percent-route/';SM='https://github.com/shipmindlabs/gta6-companion';LP='https://leonidapedia.wiki/downloads/game-data'
def read(p):return json.loads(Path(p).read_text())
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def slug(x):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',str(x)).encode('ascii','ignore').decode().lower()).strip('-')
def g(s):return 'https://www.powerpyx.com/gta-6-'+s+'/'
def lines(s):
 h=(R/'guides'/('gta-6-'+s+'.html')).read_text().split('class="entry-content"')[-1].split('class="entry-footer"')[0];return [' '.join(l.split()) for l in html.unescape(re.sub('<[^>]+>',' ',h)).splitlines() if l.strip()]
def compact(v):return json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':'))
data=read(R/'catalog.json');idx={r['id']:r for r in data};base=read(W/'lib/gta/owner-import.json');fields=base['fields'];aliases={}
def add(id,name,category,group,sources,**kw):
 if id in idx:return idx[id]
 row=dict(id=id,name=name,category=category,subcategory=group,sources=sources,verification='verified',**kw);idx[id]=row;data.append(row);return row
def layer(src,r):
 if src not in r['sources']:r['sources'].append(src)
anchors=[]
for chapter in range(1,6):
 for up in sorted(read(R/f'shipmind-ch{chapter}.json'),key=lambda r:r['order']):
  key='mission-'+up['id'].split('-',1)[1]
  if key=='mission-steal-the-zorrusso-for-randy':key='mission-clonin-keys-makin-gs'
  r=idx[key];r.update(anchorChapter=chapter,anchorOrder=len(anchors)+1,upstreamMission=up['id']);layer(SM,r);anchors.append(r)
# Check only the main story graph for earlier mandatory missions.
def infer(id):
 for pre in idx[id].get('prerequisites',[]):
  if pre not in {r['id'] for r in anchors}:continue
  if 'done.'+pre not in fields:fields['done.'+pre]={'at':'','source':'Prerequisite inference'}
  infer(pre)
infer('mission-feng-shui')
for k in ['mission-recalibration','mission-tourist-trap','mission-sunset','mission-protective-custody']:
 r=idx[k];r['pnr']= k!='mission-recalibration'
idx['mission-recalibration']['advanceWarning']='A separate save here gives you a return point before the chapter transition. The documented free-roam cutoff is Tourist Trap.'
idx['mission-tourist-trap']['advanceWarning']='Create a manual save. Tourist Trap leads through Home Sweet Home and Discharge Time without ordinary free roam. Review Chapter 1 jobs, the safehouse and your in-game bank balances first.'
for k in ['mission-sunset','mission-protective-custody']:
 idx[k]['advanceWarning']='Reported transition boundary. Its exact cutoff is disputed. Keep a separate manual save before continuing.'
def rowsWith(s):return [r for r in data if r['id'].startswith(s)]
def dataset(group,name):
 z=zipfile.ZipFile(next(R.glob(group+'-*.zip')));return [json.loads(l) for l in z.read(name+'.jsonl').splitlines()]
# Do not display internal card suffixes as in-game names.
rawcards=[r for r in dataset('collectibles','collectibles') if r['group']=='Collectible Cards']
mp=read(R/'map/places-source.json');pl=mp['items']
for e in rawcards:
 a=idx['collect-'+slug(e['id'])];raw=e['id'].lower();pins=[p for p in pl if p['source']=='gtavimap' and p['category'].startswith('cards-') and slug(p['categoryName'])==slug(e['set']) and p['name'].split(' - ')[0].casefold()==e['name'].casefold()]
 def toname(p):return slug(p['name'].split(' - ')[-1]).replace('-','')
 matches=[p for p in pins if raw.endswith(toname(p)) or (raw.endswith('reg') and toname(p)=='standard')]
 if len(matches)==1:
  p=matches[0];a['name']=p['name'];a['coordinates']={'x':p['x'],'y':p['y']};a['region']=p['near'];layer(p['mapUrl'],a);a['positionEvidence']='Matched card name, variant and game-file map category.';ref=idx.get('place-'+slug(p['key']))
  if ref and ref is not a and ref.get('trackable')==False:ref['redirect']=a['id']
 elif raw.endswith('reg'):a['name']=e['name']+' · Standard'
 else:
  color=re.search(r'(dustypink|navyblue|deepred|brightpink|lightblue|limegreen|silver|gold|bronze|orange|purple|red|blue|pink|teal|green|black|white|yellow)$',raw)
  a['name']=e['name']+' · '+(color.group(1).title() if color else 'Variant '+e['texture'].split('_')[-1])
 a['cardSet']=e['set']
# Explicit alias map for the five handoff observations.
books=[('tool-shed','Off the Hook'),('first-living-room','Lethal By Design'),('second-living-room','Orca: A Whole Different Animal'),('bedroom','Ashes of Glory'),('balcony','Body Copy')]
for term,title in books:
 old=next(r for r in rowsWith('import-collect') if term in r['id'])
 candidates=[r for r in rowsWith('place-game-reading') if r['name'].split(' (')[0].casefold()==title.casefold()]
 a=next((r for r in candidates if r['name']==title),candidates[0]);a['name']=title
 for r in candidates:
  if r is a:continue
  for pt in [r.get('coordinates')]+r.get('additionalLocations',[]):
   if pt and pt!=a['coordinates'] and pt not in a.setdefault('additionalLocations',[]):a['additionalLocations'].append(pt)
  r['redirect']=a['id'];aliases[r['id']]=a['id']
 a['description']='A copy at Jason’s Chapter 1 home was reported read. Other documented copies can satisfy the same reading entry.';layer(G,a);old['redirect']=a['id'];aliases[old['id']]=a['id'];fields['done.'+a['id']]=fields.pop('done.'+old['id'])
for a in rowsWith('import-repair')+rowsWith('import-install'):
 a.update(personal=False,category='Activities',subcategory='Jason’s house',chapter=1,prerequisites=['mission-gone-fishing'],latestSafeMission='mission-tourist-trap',deadlineEvent='start',verification='verified',description='Complete this house project during Chapter 1.',region='Jason’s house, Key Lento',sources=[G]);a['sources']=[G,'https://vifieldguide.com/walkthrough/chapter-1/']
for a in data:
 if a['id'].startswith('cal-') or a['id']=='mission-catch-a-bigger-fish':
  m=re.search(r'heavier than (\d+) lb(?: (\d+) oz)?',a.get('walkthrough',''))
  if m:a['thresholdGrams']=round((int(m[1])+int(m[2] or 0)/16)*453.592,4);a['recommendedStage']='mission-coming-home' if a['id']=='mission-catch-a-bigger-fish' else None

for slugname,group,prefix in [('all-bank-jobs-locations-bank-vaults','Bank jobs','bank'),('all-payday-loans-jobs-locations','Payday loan jobs','loan'),('all-smash-n-grabs-locations','Smash ’n’ grabs','smash'),('all-race-challenge-locations-gold-medals','Race challenge gold medals','racegold'),('all-golf-course-locations','Golf venues','golf'),('all-video-game-locations','Video games played','game')]:
 for l in lines(slugname):
  match=re.match(r'^#(\d+)\s*–\s*(.+)',l)
  if not match:continue
  n=int(match[1]);title=match[2].split(' ($')[0].strip();title=title.split(' – ')[0] if prefix=='golf' else title
  if len(title)>105:continue
  branch=(' · guide #'+str(n)) if prefix=='bank' and any(r['id'].startswith('bank-') and r.get('sourceTitle')==title for r in data) else ''
  titleKey=title+branch
  a=add(prefix+'-'+slug(titleKey),titleKey,'Activities',group,[g(slugname)]);a['guideNumber']=n;a['sourceTitle']=title
  if prefix=='bank':
   a['prerequisites']=['mission-credit-check'] if n<=14 else ['mission-thats-where-the-money-is'];a['walkthrough']='Complete the bank job at this branch and verify the result in the game’s robbery log.'
   if n>14:add('vault-'+slug(titleKey),'Hit the vault · '+titleKey,'Activities','Vaults',[g(slugname)],region=title)
  if prefix=='game' and n<=3:a.update(prerequisites=['mission-feng-shui'],availabilityEvidence=G,walkthrough='Launch the game on the home console. This records play only.',region='Jason’s home in Chapter 1; check the guide for later locations.');layer(G,a)
  if prefix=='smash' and 'mission-yasmanis-jewelry-jobs' in idx:a['prerequisites']=['mission-yasmanis-jewelry-jobs']
  if prefix=='golf' and n<=3:a['subcategory']='Mini-golf locations'
# Expose course-specific locations where venue/course and independent catalog agree.
for r in rowsWith('drone-'):
 matches=[p for p in pl if p['category']=='drone-races' and slug(p['name'])==slug(r['name'])]
 if len(matches)==1:
  p=matches[0];r['coordinates']={'x':p['x'],'y':p['y']};layer(p['mapUrl'],r);r['positionEvidence']='Mapped Top Fun course start.';q=idx.get('place-'+slug(p['key']))
  if q and not q.get('trackable',True):q['redirect']=r['id']
for a in rowsWith('place-game-meditations'):
 if a['name'] in ['Learn to Meditate Together',"Meditation (Jason's House)"]:continue
 for character in (['Jason'] if 'Ascent' in a['name'] else ['Jason','Lucia']):
  b=add(a['id']+'-'+character.lower(),a['name']+' · '+character,'Activities','Meditations',a['sources']+[g('all-meditation-spot-locations')],character=character,coordinates=a['coordinates'],region=a.get('region'))
  if 'Ascent' in a['name']:b.pop('character',None);b['name']='Ascent Mountain meditation';b['trigger']='Complete the other required meditations and wait for the peak marker.'
  else:b['prerequisites']=['mission-coffee-break']
m=next(r for r in data if r['name']=='Learn to Meditate Together')
m.update(trackable=True,category='Activities',subcategory='Meditations',chapter=1,prerequisites=['mission-down-to-earth'],latestSafeMission='mission-tourist-trap',deadlineEvent='start',trigger='Listen for Lucia to suggest meditating at the house in the morning.',character='Jason');layer(g('all-meditation-spot-locations'),m)
# Put event-specific cutoff evidence on the item, with disputed start-versus-midmission windows described explicitly.
guide1='https://vifieldguide.com/walkthrough/chapter-1/';miss='https://vifieldguide.com/guides/missables/'
for key,title,mission,inst in [('yacht-glasses','Lucia’s yacht sunglasses','day-release','Look for the optional sunglasses on the yacht during Day Release.'),('andys-jacket','Andy’s jacket','home-sweet-home','Call Andy and reach her car unseen during the escape.'),('donnie-aviators','Donnie’s aviators','don-gone','Check beside the sink during Don Gone.'),('donnie-revolver',"Donnie's H&L .38",'don-gone','Open the trunk before disposing of Donnie’s car.')]:
 a=next((r for r in data if r['name']==title),None) or add('missable-'+key,title,'Unique Items','Mission-exclusive items',[guide1,miss])
 a.update(chapter=1,inMission='mission-'+mission,latestSafeMission='mission-'+mission,deadlineEvent='complete',missable=True,walkthrough=inst);layer(guide1,a)
a=add('mission-ring-the-bell','Ring the Bell!','Side Missions','Cal',[guide1,'https://www.gtabase.com/gta-6/missions/ring-the-bell'],chapter=1,trigger='Watch for Cal’s invitation on the drive to meet Brian. Check the Rusty Anchor before proceeding.',latestSafeMission='mission-swamped',deadlineEvent='complete',missable=True,recommendedStage='mission-swamped',character='Jason')
for item in ['White Rusty Anchor T-shirt','Rusty Anchor cap']:
 add('merch-'+slug(item),item,'Unique Items','Rusty Anchor',[guide1,'https://www.gtabase.com/gta-6/missions/ring-the-bell'],chapter=1,prerequisites=[a['id']],trigger='Check Cal’s follow-up message about the merchandise before meeting Brian.',latestSafeMission='mission-swamped',deadlineEvent='complete',region='Rusty Anchor')
patch='https://support.rockstargames.com/articles/2Xfk96a8GyQSMKFrogTzNL/gtavi-title-update-930-087-001-notes-ps5-xbox-series-x-or-s'
for k,bug in [('mission-fully-catered','A duplicated mission marker can block completion. Restart after updating.'),('mission-power-play','Objective photos or the whiteboard can fail to register.')]:
 if k in idx:idx[k].update(knownBug=bug,fixedInVersion='01.003.001');layer(patch,idx[k])
# Build parent set rollups and keep distinct from the underwater discovery at the same wreck.
treasures={e['name']+'|'+e['set']:e for e in dataset('collectibles','collectibles') if e['group']=="Kenton's Treasures"}
sets=collections.defaultdict(list)
for e in treasures.values():
 r=idx['collect-'+slug(e['id'])];sets[e['set']].append(r);r['equipment']='Scuba gear, metal detector';r['region']=e['set']
for name,members in sets.items():
 parent=add('wreck-'+slug(name),name,'Collectibles','Kenton wrecks',[g('all-kenton-sets-locations-search-the-dive-sites')],trackable=False)
 for r in members:r['parentId']=parent['id'];r['trigger']='Confirm this wreck is marked by Kenton.';r['prerequisites']=['mission-island-dreams'];r['walkthrough']='Dive at the marked wreck, use the detector, and recover this item. Finding the wreck alone does not collect it.'
 dest=next((r for r in rowsWith('place-game-underwater') if slug(r['name'])==slug(name)),None)
 if dest:
  for r in [parent,*members]:r['locationReferenceId']=dest['id'] # wreck only; do not pretend its centre is the item position
 add('deliver-'+slug(name),'Deliver the '+name+' set','Activities','Kenton deliveries',[g('all-kenton-sets-locations-search-the-dive-sites')],prerequisites=[r['id'] for r in members],trigger='Check Kenton’s current dialogue and delivery option.')
# Wreck groups follow the guide's numbered headings; wait for the real call at each gate.
wreckguide='all-kenton-sets-locations-search-the-dive-sites'
wreckorder={slug(hit[2]):int(hit[1]) for l in lines(wreckguide) if (hit:=re.match(r'^#(\d+)\s*–\s*(.+)$',l))}
for name, members in sets.items():
 n=wreckorder[slug(name)]
 gate='mission-island-dreams' if n<=2 else 'mission-check-in-with-kenton' if n<=5 else 'mission-maritime-dispute'
 for r in [idx['wreck-'+slug(name)],*members]:
  r['prerequisites']=[gate];r['trigger']='Confirm the new wreck icon after Kenton contacts Jason.'
  if n>5:r['chapter']=3
idx['mission-check-in-with-kenton']['trigger']='Sell the available treasures and wait for Kenton to call. The guide reports both two and three sites for this trigger.'
idx['mission-ring-the-bell']['requirementsNote']='Sources differ on the cutoff at Swamped. Check the invitation before reaching Brian’s mission marker.'
patchRows={'mission-gellhorns-missing-tourists':'Character switching could remain blocked after finishing the mission.','mission-its-a-date':'The mission marker could disappear.','mission-the-cartel-heist':'Explosive bags could disappear after a death.'}
for key,bug in patchRows.items():
 if key in idx:idx[key].update(knownBug=bug,fixedInVersion='01.003.001' if key.endswith('heist') else None);layer(patch,idx[key])
decks='all-brets-target-decks-locations-brets-hunts'
previous='mission-veteran-hunted';idx['mission-brets-target-decks']['trackable']=False
for l in lines(decks):
 hit=re.fullmatch(r'Target Deck #(\d+): (.+)',l)
 if hit:
  row=add('bret-deck-'+hit[1],hit[2],'Activities','Bret’s target decks',[g(decks)],chapter=2,character='Jason',prerequisites=[previous],parentId='mission-brets-target-decks',trigger='Play solo as Jason and wait for Bret to issue this deck.')
  previous=row['id']
for r in rowsWith('place-game-playlists')+rowsWith('place-game-payday-loans')+rowsWith('place-game-smash-n-grabs'):
 r.update(trackable=False,category='Map locations')
playguide=g('all-unique-playlist-collectible-locations');playsets=[]
for title,venues in [('The Sniper of La Perle',['Aunt Zola’s Soul Food','TWA Ponya Tattoo','Drip Drops','Jack of Hearts']),('The Vault Radio',['The Vault Nightclub'])]:
 parent=add('playlist-'+slug(title),title,'Collectibles','Unique playlists',[playguide],trackable=False)
 parts=[add('poster-'+slug(v),'Scan the poster at '+v,'Collectibles','Playlist posters',[playguide],region=v,parentId=parent['id'])['id'] for v in venues]
 playsets.append(parts)
openrepo='https://github.com/fbritoferreira/gta6'
points=read(R/'map/open-locations.json')
for r in rowsWith('range-'):
 course=slug(r['name'].split(' · ')[0]);venue=r['region'].split(' ')[0].lower()
 candidates=[p for p in points if p['kind']=='range' and slug(p['name']).startswith(venue) and slug(p['name']).endswith(course)]
 if len(candidates)==1:
  p=candidates[0];r['coordinates']={'x':round(p['x']*32-16384,2),'y':round(16384-p['y']*32,2)};r['locationConfidence']='approximate';r['positionEvidence']='Community course position from Open GTA 6 Map, matched by venue and course.';layer(openrepo,r)
for r in rowsWith('game-'):
 if r['id']!='game-bang-for-your-buck':r['unavailableChapters']=[2]
from encounters import import_encounters
encounterStats=import_encounters(add,idx,data,pl,points,slug,G)
# Match race series, track title and source category. Venue pins remain independently searchable.
raceGuide=g('all-unique-race-locations-racing-activities')
def racekey(s):return slug(s).replace('ambrosia-raceway-park','ambrosia-raceway')
raceids=[]
for p in points:
 if p['kind']!='race' or ' - ' not in p['name']:continue
 series,course=p['name'].split(' - ',1)
 if series not in ['Animal Crackers','Thrillbilly Mud Club','Ambrosia Raceway','Gellhorn Raceway',"Hit 'N' Run VC",'Boone Speedway'] or any(w in course for w in ['Trial','Stunt Run','Introduction']) or course=='Grayson':continue
 hits=[r for r in rowsWith('place-game-races') if racekey(r['name'])==racekey(p['name'])]
 if len(hits)==1:r=hits[0]
 else:
  r=add('race-'+p['id'],p['name'],'Activities','Races',[raceGuide,openrepo],coordinates={'x':round(p['x']*32-16384,2),'y':round(16384-p['y']*32,2)},region=p.get('area') or series,locationConfidence='approximate',upstreamId=p['id'],positionEvidence='Community race start; exact trigger unconfirmed.')
 if series=="Hit 'N' Run VC" and 'mission-dealers-choice' in idx:r['prerequisites']=['mission-dealers-choice'];r['chapter']=3
 raceids.append(r['id'])
for r in rowsWith('place-game-races'):
 if r['id'] not in raceids:r.update(trackable=False,category='Map locations')
# Use the original route as evidence of observed stage access; only match category + title.
# Shared labels such as meteorites can identify different nearby pickups, so leave unmatched.
route=(R/'field-route.html').read_text(); seen=set();last=anchors[0]
byname=collections.defaultdict(list)
for r in data:byname[slug(r['name'].split(' · ')[0])].append(r)
for line in route.splitlines():
 mm=re.search(r'data-track="mission:([^"]+)',line)
 if mm:
  rr=idx.get('mission-'+mm[1])
  if rr and rr.get('anchorOrder'):last=rr
 mm=re.search(r'data-track="col:([^:"]+):([^"]+)"',line)
 if not mm:continue
 named=re.search(r'aria-label="Mark (.*?) found"',line)
 if not named:continue
 matches=byname[slug(html.unescape(named[1]))];kind=mm[1]
 hits=[r for r in matches if r.get('coordinates') and ((kind=='underwater-discoveries' and r['id'].startswith('place-game-underwater')) or (kind=='magazines-books-comics' and r['id'].startswith('place-game-reading')) or (kind=='waink-locations' and r['id'].startswith('collect-excon')))]
 if len(hits)!=1 or hits[0]['id'] in seen:continue
 r=hits[0];seen.add(r['id']);r['availableAfterObserved']=last['id'];r['recommendedStage']=anchors[min(last['anchorOrder'],len(anchors)-1)]['id'];r['availabilityEvidence']=G;layer(G,r)
# Link alternative copies by their reading category and independently indexed title.
bookids=[];bookguide='all-magazines-books-comics-locations'
for l in lines(bookguide):
 hit=re.match(r'^#(\d+)\s*–\s*(.+?)\s*–',l)
 if not hit:continue
 title=hit[2];key=slug(title)
 candidates=[r for r in rowsWith('place-game-reading') if not r.get('redirect') and slug(r['name'].split(' (')[0])==key]
 if not candidates:continue
 row=next((r for r in candidates if r['name'].casefold()==title.casefold()),candidates[0])
 bookids.append(row['id']);layer(g(bookguide),row)
 for alt in candidates:
  if alt is row:continue
  for pt in [alt['coordinates'],*alt.get('additionalLocations',[])]:
   if pt!=row['coordinates'] and pt not in row.setdefault('additionalLocations',[]):row['additionalLocations'].append(pt)
  alt['redirect']=row['id']
for r in rowsWith('place-game-underwater'):
 if r['name'] in ['Sunken Fishing Vessel','Downed Private Jet'] and r.get('availableAfterObserved')=='mission-island-dreams':
  r['recommendedStage']='mission-coming-home';r['recommendationReason']='An early dive already documented after Island Dreams. Fit it around Cal’s first fishing trip.'
for pp in points:
 if pp.get('edition')!='ultimate':continue
 matches=[r for r in data if slug(r['name'])==slug(pp['name']) and r.get('coordinates') and math.hypot(r['coordinates']['x']-(pp['x']*32-16384),r['coordinates']['y']-(16384-32*pp['y']))<60]
 if len(matches)==1:r=matches[0]
 else:r=add('edition-'+pp['id'],pp['name'],'Map locations','Edition-specific locations',[openrepo],trackable=False,region=pp.get('area'),coordinates={'x':pp['x']*32-16384,'y':16384-pp['y']*32},locationConfidence='approximate',upstreamId=pp['id'])
 r['edition']='Ultimate';layer(openrepo,r)
idx['mission-steal-the-scooter']['unlockedReward']='Shirley’s Penumbra (handoff-reported unlock; collection unconfirmed).'
idx['mission-clock-out']['missable']=True
idx['mission-clock-out']['trigger']='Accept Lucia’s call, then reach the pickup before 16:00 on the same in-game day.'
# Assign stable card-set parents. All card completions remain on individual cards.
cardParents={}
for r in list(data):
 if not r.get('cardSet'):continue
 title=r['cardSet']
 parent=cardParents.setdefault(title,'card-set-'+slug(title))
 add(parent,title,'Collectibles','Collectible card sets',[LP,g('all-collectible-card-sets-locations')],trackable=False)
 r['parentId']=parent
# Spread regional sweeps across eligible stages, using game-metre distance and minutes of assigned work.
# A planning assignment does not assert an unknown unlock condition.
stageLoad=collections.Counter();chById={r['id']:r.get('chapter') for r in anchors}
for r in data:
 if r.get('trackable')==False or r.get('anchorOrder') or r.get('redirect'):continue
 duration=3 if r['category']=='Collectibles' else 5 if r['category']=='Discoveries' else 9
 if r.get('recommendedStage'):stageLoad[r['recommendedStage']]+=duration;continue
 if r.get('inMission') or r.get('latestSafeMission'):r['recommendedStage']=r.get('inMission') or r.get('latestSafeMission');continue
 minimum=max([0]+[idx.get(p,{}).get('anchorOrder',0) for p in r.get('prerequisites',[])])
 choices=[a for a in anchors if a['anchorOrder']>minimum and (not r.get('chapter') or a.get('chapter')==r.get('chapter'))]
 if r.get('storyOrder') and not r.get('coordinates'):choices=[a for a in choices if a.get('storyOrder',0)>=r['storyOrder']]
 if not choices:r['recommendedStage']='cleanup';continue
 def cost(a):
  d=6000
  if a.get('coordinates') and r.get('coordinates'):d=math.hypot(a['coordinates']['x']-r['coordinates']['x'],a['coordinates']['y']-r['coordinates']['y'])
  return d/130+stageLoad[a['id']]+(50 if a['anchorOrder']<7 else 0)
 dest=min(choices,key=cost);r['recommendedStage']=dest['id'];stageLoad[dest['id']]+=duration
for r in data:
 if r.get('redirect'):aliases[r['id']]=r['redirect']
data=[r for r in data if not r.get('redirect')];idx={r['id']:r for r in data}
fields['pace']='Thorough';fields['edition']='Unknown';fields['units']='lb'
for m in rowsWith('mission-'):
 if m.get('requirementsNote') and not m.get('trigger') and re.search(r'call|text|wait|reach|time|accept',m['requirementsNote'],re.I):m['trigger']=m['requirementsNote']
for r in data:
 if r.get('region') is not None and not isinstance(r['region'],str):r['region']=str(r['region'])
 if r.get('subcategory')=='Top Fun drone races' and r.get('trackable',True):r['trackable']=False
 if r.get('id','').startswith('place-game-random-events'):
  r.update(trackable=False,category='Map locations',trigger='Visit this possible encounter site. Defer it if the encounter has not appeared.')
 for k in ['knownBug','fixedInVersion','temporarilyUnavailable']:r.setdefault(k,None)
 source=r.get('sources',[]);r['verificationLevel']='unverified' if r.get('verification')=='unverified' else 'game-file-derived' if any(u==LP or 'gta6help.com/map/' in u for u in source) else 'corroborated' if len(source)>1 else 'single source'
 r.setdefault('locationConfidence','game-file-derived' if r.get('coordinates') else 'unverified')
 r['sourceVersion']='2026-12-13' if any('gta6help.com' in u for u in source) else '1.0.2.1' if LP in source else '2026-12-14'
 r['upstreamId']=r.get('upstreamId') or r.get('upstreamMission') or r.get('gameId') or r['id']
 r['importChecksum']=hashlib.sha256(compact(r).encode()).hexdigest()
# Individually mapped goals count once; limits and money remain independent.
reqs=read(R/'official-requirements.json');atlas=read(R/'atlas-completion.json')['rows']
assert len(atlas)==len(reqs)
def mapped(prefix):return [r['id'] for r in data if r['id'].startswith(prefix) and r.get('trackable',True)]
def group(key):return [r['id'] for r in data if r.get('subcategory')==key and r.get('trackable',True)]
def setlists(attr):
 groups=collections.defaultdict(list)
 for r in data:
  if r.get(attr):groups[r[attr]].append(r['id'])
 return list(groups.values())
maps={'story-completion':{'sets':[[r['id'] for r in anchors]]},'illegal-operations':{'ids':mapped('gang-operations-')},'bank-robberies':{'ids':mapped('bank-')},'payday-loan-jobs':{'ids':mapped('loan-')},'smash-n-grabs':{'ids':mapped('smash-')},'vaults-hit':{'ids':mapped('vault-')},'kenton-sets':{'sets':[[x['id'] for x in group] for group in sets.values()]},'collectible-card-sets':{'sets':setlists('cardSet')},'underwater-discoveries':{'ids':mapped('place-game-underwater')},'cocaine-flamingos-destroyed':{'ids':mapped('place-game-cocaine-flamingos')},'race-challenge-gold-medals':{'ids':mapped('racegold-')},'shooting-range-gold-medals':{'ids':mapped('range-')},'arcade-games-completed':{'ids':mapped('game-')},'pool-opponents-defeated':{'ids':mapped('pool-')},'golf-locations-played':{'ids':group('Mini-golf locations')},'basketball-hoops':{'ids':mapped('place-game-basketball')},'top-fun-drone-time-trials':{'ids':mapped('drone-')},'stunts':{'ids':sum([mapped('place-game-'+p) for p in ['stunt-jumps','under-the-bridge','knife-flights','base-jumps']],[])},'challenges':{'ids':mapped('challenges-')},'animals-discovered':{'ids':mapped('menu-animals-')},'meditation-spots':{'ids':group('Meditations')}}
maps.update({'magazines':{'ids':bookids},'brets-target-decks':{'ids':mapped('bret-deck-')},'unique-playlists':{'sets':playsets},'unique-races-won':{'ids':raceids},'vehicles-discovered':{'ids':[r['id'] for r in data if r.get('standout') is False]},'weapons-discovered':{'ids':[r['id'] for r in data if r.get('uniqueVariant') is False]},'waink-locations-scanned':{'ids':mapped('collect-excon')}})
for a,b in zip(reqs,atlas):
 expected=b['target_count'] or (int(re.search(r'[0-9,]+',b['target'])[0].replace(',','')) if a['unit']=='dollars' else 1)
 assert a['target']==expected,(a,b['slug'])
 a['weight']=b['weight_percent'];a['sources'].append('https://atlasgta.com/data/completion.json');a['mapping']=maps.get(b['slug'],{})
 for k in a['mapping'].get('ids',[])+sum(a['mapping'].get('sets',[]),[]):idx[k]['official']=True
 a['license']='CC BY-SA 4.0';a['atlasSlug']=b['slug']
for row in data:
 row.pop('importChecksum',None);row['dateAcquired']='2026-12-14'
 row['sourceIds']=sorted(set('gtavimap' if 'gta6help.com' in u else 'openmap' if 'fbritoferreira' in u else 'shipmind' if 'shipmind' in u else 'leonidapedia' if 'leonidapedia' in u else 'guide' for u in row['sources']))
 row['sourceUrl']=next(iter(row.get('sources',[])),None)
 row['gameVersion']='1.0.2.1' if LP in row['sources'] else None
 row['importChecksum']=hashlib.sha256(compact(row).encode()).hexdigest()
for row in data:
 stage=row.get('recommendedStage')
 if stage and stage!='cleanup' and stage not in chById:
  parent=idx[stage]
  row['recommendedStage']=next((a['id'] for a in anchors if a.get('chapter')==parent.get('chapter') and a.get('storyOrder',0)>=parent.get('storyOrder',0)),'cleanup')
  row.pop('importChecksum',None);row['importChecksum']=hashlib.sha256(compact(row).encode()).hexdigest()
# Preserve immutable exports unless their actual content changes.
cats=read(R/'map/help-categories.json')['items'];checks={}
for p in (R/'map').glob('help-*.json'):
 name=p.stem[5:]
 if name=='categories':continue
 d=read(p);expected=next(x['count'] for x in cats if x['slug']==name);actual=len(d['items']);assert actual==expected==sum(i['category']==name for i in pl);checks[name]={'expected':expected,'actual':actual}
summed=sum(r['count'] for r in cats);assert summed==len(pl)
dump(W/'lib/gta/owner-import.json',base);dump((REPORTS/'GTA-VI-Chapter-1.json'),base)
exp={'Stunt jumps':checks['stunt-jumps']['expected'],'Under the bridges':checks['under-the-bridge']['expected'],'Knife flights':checks['knife-flights']['expected'],'BASE jumps':checks['base-jumps']['expected'],'Trophies':55,'Discoveries':255,'Main story anchors':len(anchors),'Cal’s fishing challenges':5,'Kenton treasures':len(treasures),'Shooting range golds':42,'Drone time trials':42,'Collectible cards':len(rawcards),'Cocaine flamingos':125}
buckets={k:[r for r in data if r.get('category')==k] for k in sorted(set(r['category'] for r in data))}
buckets.update({'Main story anchors':anchors,'Cal’s fishing challenges':[r for r in data if r.get('thresholdGrams')],'Kenton treasures':sum(sets.values(),[]),'Shooting range golds':[idx[k] for k in mapped('range-')],'Drone time trials':[idx[k] for k in mapped('drone-')],'Collectible cards':[r for r in data if r.get('cardSet')],'Cocaine flamingos':[idx[k] for k in mapped('place-game-cocaine-flamingos')]})
for k in ['Stunt jumps','Under the bridges','Knife flights','BASE jumps']:buckets[k]=[r for r in data if r.get('subcategory')==k]
for title,slugkey in [('Bank jobs','bank-robberies'),('Payday loan jobs','payday-loan-jobs'),('Smash ’n’ grabs','smash-n-grabs'),('Vaults','vaults-hit'),('Gang operations','illegal-operations'),('Qualified race wins','unique-races-won'),('Race challenge golds','race-challenge-gold-medals'),('Bret’s decks','brets-target-decks'),('Video games','arcade-games-completed'),('Pool opponents','pool-opponents-defeated'),('Mini-golf venues','golf-locations-played'),('Basketball hoops','basketball-hoops'),('Challenges','challenges'),('Base vehicles','vehicles-discovered'),('Standard weapons','weapons-discovered'),('Underwater discoveries','underwater-discoveries'),('Meditations','meditation-spots')]:
 b=next(i for i in atlas if i['slug']==slugkey);a=next(i for i in reqs if i['atlasSlug']==slugkey);buckets[title]=[idx[k] for k in a['mapping']['ids']];exp[title]=a.get('total') or b.get('total_available') or a['target']
buckets['Fishing species']=[r for r in data if r.get('subcategory')=='Animals · Fishing'];exp['Fishing species']=35
buckets['Documented encounters']=[r for r in data if r.get('category')=='Random encounters'];coverage=[]
for k,v in buckets.items():
 v=[r for r in v if r.get('trackable',True)];coverage.append(dict(name=k,expected=exp.get(k),tracked=len(v),named=sum(r.get('verification')=='verified' and not re.fullmatch(r'(?:Stunt Jump|Under the Bridge|Knife Flight|BASE Jump|Cocaine Flamingo)(?: #?\d+)?',r['name'],re.I) for r in v),mapped=sum(bool(r.get('coordinates')) for r in v),prerequisites=sum(bool(r.get('requirementsKnown') or r.get('prerequisites')) for r in v),missing=max(0,exp[k]-len(v)) if k in exp else None))
coords={(p['x'],p['y']) for r in data for p in ([r['coordinates']]+r.get('additionalLocations',[]) if r.get('coordinates') else [])}
notes=['Random encounter checklists count documented event families. Community sightings have their own observation log. A spawn, destination or repeated sighting never earns another official requirement. GTA6Help and VI Mapper disagree on the number of encounter pins.','Unknown chapter access, local spawn conditions, edition availability and disappearing mission markers require in-game confirmation. The book guide lists fewer distinct titles than the official denominator.','The map uses a community trace of released-game geography. Faint trails and individual buildings may be absent. Coordinates come from source records; retail testing of every pin is outstanding.','Mapped fishing spots and fish species are separate. The primary file supplies '+str(checks['fishing']['actual'])+' spots. Some collectibles and missions still lack an exact position.','The official checklist uses the stated in-game thresholds. Manual counters cover unmapped requirements, including fencing totals. Optional tasks and story branches can diverge from the suggested order.','Chapter 3 and Chapter 5 cutoff evidence remains disputed. Alternative branches, optional conversations, items and undocumented discoveries are incomplete. Availability is shown as unverified when the source does not establish access.','The trackable scope includes individual discoveries and variants. Map-only service locations do not enter the expanded percentage. Alternate endings may require separate save branches.']
cov=dict(encounters=encounterStats,categories=coverage,notes=notes,records=len(data),objectives=sum(r.get('trackable',True) for r in data),verifiedObjectives=sum(r.get('trackable',True) and r.get('verification')=='verified' for r in data),mappedCoordinates=len(coords),anchorMissions=len(anchors),chapterCounts=dict(collections.Counter(r['anchorChapter'] for r in anchors)))
def publish(name,obj):
 h=hashlib.sha256(compact(obj).encode()).hexdigest()[:12];file=name+'-'+h+'.json';dump(P/file,obj);return file
sourceTerms={'gtavimap':{'attribution':'GTAVIMap by jeanropke; normalized by GTA6Help','license':mp['sources'][1]['licence'],'url':'https://gta6help.com/map/data/'},'openmap':{'attribution':'Open GTA 6 Map, fbritoferreira and contributors','license':'CC BY 4.0','url':openrepo},'shipmind':{'attribution':'Shipmind Labs','license':'MIT','url':SM},'leonidapedia':{'attribution':'LeonidaPedia retail data index','license':'See use-the-data; extracted factual fields','url':'https://leonidapedia.wiki/downloads/use-the-data'},'guide':{'attribution':'Publisher identified by individual source URL','license':'Factual reference; no article or image license assumed'},'requirements':{'attribution':'GTA Atlas, PowerPyx','license':'CC BY-SA 4.0 for the adapted Atlas numeric table'}}
manifest=dict(sourceTerms=sourceTerms,version='2026-12-14',catalog=publish('objectives',data),requirements=publish('requirements',reqs),coverage=publish('coverage',cov),aliases=aliases,sourceCounts=dict(categoryCount=len(cats),categorySum=summed,places=len(pl),difference=summed-len(pl),categoryChecks=checks),attribution='See NOTICE.txt',snapshots={p.name:sha(p) for p in [R/'map/places-source.json',R/'map/open-roads.json',R/'map/open-land.json',R/'map/open-surface.json',R/'map/open-rails.json',R/'atlas-completion.json',R/'missions.json',*R.glob('shipmind-ch*.json')]},shipmindCommit=read(R/'shipmind-version.json')['sha'],openMapCommit=read(R/'map/open-version.json')['sha'])
dump(P/'manifest.json',manifest);dump((REPORTS/'coverage.json'),cov);dump((REPORTS/'dataset-manifest.json'),manifest)
print({k:v for k,v in cov.items() if k not in ['categories','notes']})
