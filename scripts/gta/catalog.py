import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
"""Build the tracker from dated local research inputs. Never seeds user progress."""
import json,re,html,unicodedata,collections,sqlite3,pathlib,zipfile,hashlib
R=CACHE; W=SITE_ROOT; OUT=R
DB='https://leonidapedia.wiki/downloads/game-data'; MP='https://gta6help.com/map/data/'
def slug(t):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',str(t)).encode('ascii','ignore').decode().lower()).strip('-')
def clean(s):return ' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
def guide(s):return 'https://www.powerpyx.com/gta-6-'+s+'/'
def article(s):return (R/'guides'/('gta-6-'+s+'.html')).read_text().split('class="entry-content"')[-1].split('class="entry-footer"')[0].split('<div class="sharedaddy"')[0]
def menu(n):return [json.loads(x) for x in next(zipfile.ZipFile(f).read(n+'.jsonl') for f in R.glob('*.zip') if n+'.jsonl' in zipfile.ZipFile(f).namelist()).splitlines()]
data=json.loads((R/'missions.json').read_text()); idx={i['id']:i for i in data}
def add(id,name,category,group='',sources=None,**kw):
 if id in idx:return idx[id]
 row=dict(id=id,name=name,category=category,subcategory=group,sources=sources or [DB],verification='verified',**kw);idx[id]=row;data.append(row);return row
c=sqlite3.connect(R/'gta6.sqlite');c.row_factory=sqlite3.Row
def coord(row,x,y):
 pt={'x':x,'y':y}
 if not row.get('coordinates'):row['coordinates']=pt
 elif pt!=row['coordinates'] and pt not in row.setdefault('additionalLocations',[]):row['additionalLocations'].append(pt)
for r in data:
 game=r.get('gameId')
 if not game:continue
 hits=list(c.execute("select distinct x,y,name from map_activities where mission_keys=? and verified_position='true' and position_source='mission_dom_trigger' and lower(name)=?",(json.dumps([game.upper()]),'mission script: '+r['name'].lower())))
 for h in hits:coord(r,h['x'],h['y'])
 if hits:r['positionEvidence']='Position of the mission script trigger in game files. Other steps can take place elsewhere.'
for dataset,cat,kind,g in [('menu_vehicles','Unique Items','Vehicles','all-vehicles-cars'),('menu_weapons','Unique Items','Weapons','all-weapons'),('menu_animals','Discoveries','Animals','all-animals'),('gang_operations','Activities','Gang operations','all-illegal-gang-operations-locations'),('challenges','Activities','Challenges','all-challenges-guide'),('equipment','Unique Items','Equipment','all-equipment'),('trophies','Trophies','PS5 trophies','grand-theft-auto-vi-trophy-guide-roadmap')]:
 for e in menu(dataset):
  a=add(slug(dataset)+'-'+slug(e['id']),e['name'],cat,kind+' · '+str(e.get('grade') or e.get('filter') or e.get('class') or 'General'),[DB,guide(g)])
  a['upstreamId']=e['id']
  if dataset=='menu_vehicles':a['standout']=bool(e.get('standout'))
  if dataset=='menu_weapons':a['uniqueVariant']=bool(e.get('unique_variant'))
  if e.get('where'):a['region']=e['where']
  if dataset=='menu_animals':
   for k in e.get('counters',[]):
    if k.get('label')=='Key Habitats':a['region']=k.get('content')
    if k.get('label')=='Recommended Weapon':a['equipment']=k.get('content')
  if dataset=='challenges':a['walkthrough']=e['description']
  if dataset=='trophies':a['description']=e.get('condition_text') or e.get('description');a['hidden']=bool(e.get('hidden'))
  if e.get('unlock_id') in {x.get('gameId') for x in data if x.get('gameId')}:
   a['prerequisites']=[next(x['id'] for x in data if x.get('gameId')==e['unlock_id'])]
for e in menu('unique_items'):
 if not e.get('id') or not e.get('name') or e['kind']=='note' or any(prefix+slug(e['id']) in idx for prefix in ('menu-weapons-','menu-vehicles-','equipment-')):continue
 add('item-'+slug(e['id']),e['name'],'Unique Items',e['kind'].replace('_',' ').title(),region=e.get('where'),upstreamId=e['id'])
for e in menu('collectibles'):
 if e['group'] in ['Exploration','Ahol Street Art']:continue # these menu rows are counters
 name=e['name'];group=e['set'] or e['group']
 if e['group']=='Collectible Cards':
  variant=re.search(r'(standard|orange|blue|red|purple|bronze|silver|gold|rainbow|green|base|foil|holo)$',e['id'],re.I)
  if not variant:variant=re.search(r'(bronze|silver|gold|standard|orange|blue|red|purple|green|black|white|pink|rainbow|foil|holographic)',e.get('description',''),re.I)
  name+=' · '+(variant.group(1).title() if variant else e['id'].replace('collectiblecards',''))
 src=guide({'Collectible Cards':'all-collectible-card-sets-locations',"Kenton's Treasures":'all-kenton-sets-locations-search-the-dive-sites','1010 Murals':'all-1010-mural-locations'}.get(e['group'],'all-waink-scan-locations'))
 add('collect-'+slug(e['id']),name,'Collectibles',group,[DB,src],upstreamId=e['id'])
# Use only game-file positions, and do not promote service locations to required objectives.
byname=collections.defaultdict(list)
for a in data:byname[slug(a['name'])].append(a)
markers=json.loads((R/'map/places-source.json').read_text())['items']
guides={'stunt-jumps':'all-stunt-jump-locations','base-jumps':'all-base-jump-locations','under-the-bridge':'all-under-the-bridges-locations','knife-flights':'all-knife-flight-locations','basketball':'all-basketball-hoop-locations','cocaine-flamingos':'all-cocaine-flamingo-locations','underwater':'all-underwater-discoveries-locations','races':'all-unique-race-locations-racing-activities','luxury-watches':'all-luxury-watches-locations','fishing':'all-fish-fishing','waink-scans':'all-waink-scan-locations','ahol-street-art':'all-ahol-chair-scan-locations'}
for e in markers:
 if e['source']!='gtavimap' or e['verification']!='game_files':continue
 k=e['category'];name=e['name']; sub=e['categoryName'];reg=e['near'] or e['area']; src=e['mapUrl']
 key=slug(name.split(': ',1)[-1]) if k in ['waink-scans','illegal-operations'] else slug(name)
 matches=byname[key]
 if k.startswith('cards-'): matches=[x for x in matches if slug(x.get('subcategory',''))==slug(sub)]
 elif k=='waink-scans':matches=[x for x in matches if slug(x.get('subcategory',''))==slug(name.split(': ')[0])]
 elif k=='illegal-operations':matches=[x for x in matches if x['id'].startswith('gang-operations-') and slug(name.split(': ')[0])==slug(x['subcategory'].split(' · ')[-1])]
 elif k=='standout-vehicles':matches=[x for x in matches if x.get('standout') and x.get('region') and slug(reg or '') in slug(x['region'])]
 else:matches=[]
 if len(matches)==1:a=matches[0]
 else:
  ispoi=k not in guides and k not in ['safes','meteorites','scoop-containers','doubloons','towable-atms','easter-eggs','style-magazines','payday-loans','smash-n-grabs','kitty-litter-labs','playlists','reading']
  if k.startswith('cards-') or k in ['waink-scans','illegal-operations','standout-vehicles']:ispoi=True
  cat='Map locations' if ispoi else 'Collectibles' if e['group'] in ['Collectibles','Collectible cards'] else 'Activities'
  a=add('place-'+slug(e['key']),name,cat,sub,[src]+([guide(guides[k])] if k in guides and k!='ahol-street-art' else []),trackable=not ispoi,region=reg)
  if k in ['reading','style-magazines'] and (k,key) in byname:
   data.remove(a);del idx[a['id']];a=byname[(k,key)]
  elif k in ['reading','style-magazines']:byname[(k,key)]=a
 a.setdefault('upstreamId',e['key'])
 coord(a,e['x'],e['y'])
 if not a.get('region'):a['region']=reg
 if src not in a['sources']:a['sources'].append(src)
 a['positionEvidence']='Game-file position via GTAVIMap and GTA6Help, rounded to whole game metres.'
# Individual range medals and drone trials, including each site's actual progression condition.
def sections(s):return [(clean(h),b) for h,b in re.findall(r'<h[234][^>]*>(.*?)</h[234]>(.*?)(?=<h[234]|$)',article(s),re.S)]
def items(b):return [clean(i) for i in re.findall(r'<li[^>]*>(.*?)</li>',b,re.S)]
s='all-shooting-range-gold-medal-challenges';site=''
for h,b in sections(s):
 if 'Shooting Range' in h:site=h;continue
 for line in items(b):
  diff=line.split(' –')[0].strip()
  if diff not in ['Beginner','Intermediate','Advanced','Master']:continue
  add('range-'+slug(h+' '+diff),h+' · '+diff+' gold','Activities',site,[guide(s)],region=site,official=True,walkthrough='Earn gold on '+diff.lower()+' at the '+h+'.')
s='all-top-fun-drone-race-time-trial-locations'
for h,b in sections(s):
 region=h.split('–')[-1].strip();prior=[]
 for line in items(b):
  if 'Par Time:' not in line:continue
  name,t=re.split(r'\s*[–-]\s*Par Time:\s*',line,maxsplit=1);a=add('drone-'+slug(region+' '+name),name,'Activities','Top Fun Drones · '+region,[guide(s)],region=region,official=True,prerequisites=prior.copy(),walkthrough='Beat '+t+' to register the qualifying time.' if len(prior)<2 else 'Finish the third time trial. Its par time is '+t+'.');prior.append(a['id'])
  hits=[x for x in data if x.get('subcategory')=='Top Fun Drones' and slug(x['name'])==slug(name) and x.get('coordinates')]
  for i in hits:coord(a,**i['coordinates']);i['redirect']=a['id'];a['sources']+=i['sources']
s='all-pool-opponent-locations'
for n,name in re.findall(r'#(\d+)\s*[–-]\s*([^<\n]+)',html.unescape(article(s))):
 name=clean(name)
 if len(name)<65:add('pool-'+slug(name),'Beat the opponent at '+name,'Activities','Pool opponents',[guide(s)],region=name)
fish=[('Stoplight Parrotfish','2 lb','Small Saltwater Lure','Gambit Bay'),('Atlantic Spadefish','6 lb','Medium Saltwater Lure','Leonida Straits lighthouse'),('Channel Catfish','6 lb 2 oz','Medium Freshwater Lure','Buckskin Swamp ford'),('Permit','20 lb 2 oz','Large Saltwater Lure','Southern Catalan Key'),('Cobia','21 lb 1 oz','Large Saltwater Lure','Off Ocean Beach')]
for n,(fishname,weight,bait,spot) in enumerate(fish):
 id='mission-catch-a-bigger-fish' if n==0 else 'cal-'+slug(fishname)
 a=idx.get(id) or add(id,fishname+' · Cal’s record','Activities','Cal’s fishing challenges')
 a.update(subcategory='Cal’s fishing challenges',character='Jason',equipment=bait,region=spot,prerequisites=[prev] if n else ['mission-feng-shui'],trigger='Open the fishing area in Cal’s latest text.',walkthrough=f'Catch a {fishname} heavier than {weight} with the {bait} in the marked water at {spot}. Send Cal the photo before releasing the fish.');prev=id
 a['sources']+=['https://gta-6-map.org/cal-fishing-challenges/','https://www.youtube.com/watch?v=35-e7VZ0JPE']
# Add equipment milestones without assuming ownership or collection.
a=add('cal-collect-phoenix','Collect Cal’s Blazin’ Phoenix','Unique Items','Cal’s fishing challenges',['https://gta-6-map.org/cal-fishing-challenges/'],prerequisites=[prev],region='Coastal Auto Care, Key Lento',walkthrough='Speak to Joey, then collect the car in the yard.')
# Personal observations with unresolved identity stay outside the verified catalog.
names=['Gun Collector’s House','Kingfishers gang operations','Repair Jason’s front staircase','Repair Jason’s roof','Repair and paint the bedroom wall','Repair the balcony railing','Install the punching bag','Collect the tool shed reading item','Collect the first living room reading item','Collect the second living room reading item','Collect the bedroom reading item','Collect the balcony reading item','Investigate the parrot','Collect the parrot’s hidden $2,500']
for n in names:
 a=add('import-'+slug(n),n,'Playthrough notes','Imported observations');a.update(verification='unverified',sources=[],personal=True,description='Player-reported completion. The individual catalog match has not been established.')
 if n=='Kingfishers gang operations':a['description']='Imported summary. It does not mark any individual gang operation complete.'
confirmed=['mission-hey-arnold','mission-island-dreams','mission-steal-the-scooter',next(a['id'] for a in data if a['name']=='Kingfishers Laird 350'),next(a['id'] for a in data if a['name']=='Marabunta Grande Hobo')]+['import-'+slug(n) for n in names[:2]]+['mission-feng-shui','mission-pick-up-groceries-drop-off-groceries--buy-groceries','mission-pick-up-groceries-drop-off-groceries--deliver-groceries-to-jasons-kitchen','mission-buy-flowers','mission-buy-lucia-a-necklace','mission-get-the-chop','mission-get-lucias-clothes--collect-lucias-clothes-from-andy','mission-get-lucias-clothes--store-lucias-clothes-in-jasons-vehicle']
historical=['import-'+slug(n) for n in names[2:]]+['mission-get-shirleys-rum','collect-collectiblecardsnarcosrooksilver']
assert len(confirmed)==15 and len(historical)==14 and all(i in idx for i in confirmed+historical)
fields=dict(name='Chapter 1 · BuckMe playthrough',chapter=1,character='Jason',lastMission='mission-feng-shui',currentMission='',target='mission-buck-me',spoilers=True)
for ids,label in [(confirmed,'Confirmed import'),(historical,'Historical import')]:
 for id in ids:fields['done.'+id]={'source':label,'at':''}
backup=dict(format='pelmeniicc-gta-vi',version=1,fields=fields)
dump(W/'lib/gta/owner-import.json',backup);dump((REPORTS/'GTA-VI-Chapter-1.json'),backup)
data=[r for r in data if not r.get('redirect')]
dump(OUT/'catalog.json',data);dump(OUT/'official.json',json.loads((R/'official-requirements.json').read_text()))
print('records',len(data),'tracked',sum(r.get('trackable',True) for r in data),'coordinates',sum(1+len(r.get('additionalLocations',[])) for r in data if r.get('coordinates')));print(collections.Counter(a['category'] for a in data))
