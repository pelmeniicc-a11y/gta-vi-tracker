import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
import re, json, zipfile, html, unicodedata
from pathlib import Path
from collections import Counter
ROOT = CACHE
P = ROOT / 'mission-evidence'
INDEX = 'https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/'
RECAP = 'https://leonidapedia.wiki/downloads/game-data'
PCG = 'https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/'
def plain(s): return ' '.join(html.unescape(re.sub('<[^>]+>','',s)).split())
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower().replace("'","")
    return re.sub('[^a-z0-9]+','-',s).strip('-')
def page(url):
    f=P/(url.rstrip('/').rsplit('/',1)[1]+'.html')
    return f.read_text().split('class="entry-content"',1)[-1].split('class="prevnextmd_wrapper"')[0].split('<div class="nc_')[0] if f.exists() else ''
def field(article,k):
    m=re.search(r'<li[^>]*>\s*<strong>\s*'+k+r'\s*:?</strong>\s*:?\s*(.*?)</li>',article,re.S|re.I)
    return m[1].strip() if m else ''
def lists(file):
    return [json.loads(t) for t in re.findall(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>',(P/file).read_text(),re.S)]
def key(s): return slug(s.replace('’',"'").replace('‘',"'").replace("'","").replace('Girls','girls'))
other={key(a['name']):a['url'] for o in lists('gtaent.html') if o['@type']=='CollectionPage' for a in o['mainEntity']['itemListElement']}
videos={a['url'].rsplit('/',1)[1]:a['item']['embedUrl'].replace('https://www.youtube-nocookie.com/embed/','https://www.youtube.com/watch?v=') for o in lists('videos.html') for a in o['itemListElement']}
videos['prologue']=videos['gta-6-prologue']
with zipfile.ZipFile(next(ROOT.glob('menus*zip'))) as z:
    recap={key(a['name']):a for a in map(json.loads,z.read('story_recap.jsonl').splitlines())}
pcg={key(plain(a)) for a in re.findall(r'<p>\d+\.\s*(.*?)</p>',(P/'pcg.html').read_text(),re.S)}
source=(ROOT/'pp-missions.html').read_text()
source=source[source.index('<h2>Prologue'):].split('class="prevnextmd_wrapper"')[0]
rows, links, requirements={}, {}, {}
chapter=1; side=False; strand=None; pos=0
for M in re.finditer(r'<(h2|p|li)\b[^>]*>(.*?)</\1>',source,re.S):
    typ,value=M.groups(); label=plain(value)
    if typ=='h2':
        if 'Chapter ' in label: chapter=int(label[-1])
        elif label.startswith('Strangers'): side=True
        continue
    if typ=='p':
        if side and re.fullmatch('Chapter [1-5]:',label): chapter=int(label[-2])
        elif side and label=='Any Chapter:': chapter=None
        elif side and label.endswith(':') and len(label)<180: strand=re.split(r' [–-] ',label)[0].split(' (')[0].strip(':')
        continue
    link=re.search(r'<a href="([^"]+)">(.*?)</a>',value,re.S)
    if not link: continue
    url=html.unescape(link[1])
    raw=plain(link[2]); name=re.sub(r'^Optional\s*[–-]\s*','',raw)
    name=re.sub(r'^\[[^]]*\]\s*','',name).split(' (')[0]
    if name=='Endings': continue
    if url in links:
        if side: rows[links[url]]['strand']=strand
        continue
    text=page(url)
    assert text, url
    article_ch=plain(field(text,'Chapter'))
    ch_match=re.fullmatch(r'(?:Chapter )?([1-5])(?: onward)?',article_ch,re.I)
    ch=int(ch_match[1]) if ch_match else chapter
    if name=='Pay Abe’s Fee': suffix=f'-ch{ch}'
    else: suffix=''
    rid='mission-'+key(name)+suffix
    assert rid not in rows,(rid,url)
    links[url]=rid
    idx=key(name)
    canonical={'clonin-keys-makin-gs':'steal-the-zorrusso-for-randy','take-out-kitty-litter':'kitty-litter-labs','girls-trip':'girls-trip'}.get(idx,idx)
    rec=recap.get(canonical)
    category='Side Missions' if side or raw.startswith('Optional') or name in ['Save for the Future','Yasmani’s Jewelry Jobs'] else 'Main Story'
    pos+=1
    row={'id':rid,'name':name,'category':category,'chapter':ch,'sources':[url], 'verification':'verified','prerequisites':[]}
    if rec: 
        row['gameId']=rec['id']
        row['sources'].append(RECAP)
        if key(rec['name'])==idx: row['name']=rec['name']
        if not ch: row['chapter']=int(rec['filter'].split()[-1])
    if idx in other: row['sources'].append('https://www.gtacorner.com/missions')
    if idx in pcg: row['sources'].append(PCG)
    if idx in videos: row['video']=videos[idx];row['sources'].append(videos[idx])
    if side: row['strand']=strand
    else: row['storyOrder']=pos
    if name=='Unfinished Business': row['category']='Side Missions'
    reg=plain(field(text,'Starting Location'))
    if reg and len(reg)<160 and not reg.lower().startswith(('automatic','none')): row['region']=reg
    who=plain(field(text,'Can Be Started By'))
    if re.fullmatch(r'Jason( only)?',who,re.I): row['character']='Jason'
    if re.fullmatch(r'Lucia( only)?( \(not available as Jason\))?',who,re.I): row['character']='Lucia'
    if re.search(r'\b(together|solo only|at night only|whoever)\b',who,re.I): row['characterNote']=who
    if 'NIGHT ONLY' in label: row['timeOfDay']='Night'
    reward=plain(field(text,'Reward')).removeprefix('Reward: ').strip()
    if reward and len(reward)<90: row['reward']=reward
    if 'Missable' in label or 'Time-Sensitive' in label: row['missable']=True
    requirements[rid]=field(text,'Requirement')
    rows[rid]=row
# Resolve actual linked prerequisites; deadlines and possible future quests are never inferred as prerequisites.
for rid, raw in requirements.items():
    before=re.split(r'\. This|\. Shirley|, while accumulating|prior to| on the way to |\bor\b',raw,1,flags=re.I)[0]
    refs=re.findall(r'<a href="([^"]+)"',before)
    deps=list(dict.fromkeys(links[u] for u in refs if u in links and links[u]!=rid))
    row=rows[rid]; row['prerequisites']=deps
    r=plain(raw)
    if not r: continue
    if 'via call' in r.lower() or re.search(r'phone|text|call',r,re.I): row['trigger']='Watch for the in-game call or message after meeting the requirements.'
    if r.lower().startswith(('automatically','starts immediately','directly after')): row['trigger']='The game starts this stage automatically.'
    if r=='None' or r.startswith('None, start the game'): row['requirementsKnown']=True
    elif deps and not re.search(r'\$|\ball other\b|\ball previous\b|pending|or |during|enough|weeks|days|at some point|day|few|long delay',r,re.I): row['requirementsKnown']=True
    if r.startswith(('Complete all','Finished all','Complete “Hidden Charges”','Complete Chapter 3 “Hidden Charges”','Finished “Fully Catered')): row['requirementsNote']='Other story or heist preparations must also be finished. Check the mission list in the game.'
def row(n): return rows['mission-'+key(n)]
def dep(n,*ns):
    row(n)['prerequisites']=[row(p)['id'] for p in ns]
def meta(n,**fields): row(n).update(fields)
def expire(n,at,when='start'):
    meta(n,missable=True,latestSafeMission=row(at)['id'],deadlineEvent=when)
dep('Get Shirley’s Rum','Gear Up','Lab Fees','Just a Scratch','Unwanted Attention')
dep('Steal the Scooter','Get Shirley’s Rum')
dep('Headliners')
dep('Encrypted Hard Drive')
meta('Encrypted Hard Drive',requirementsKnown=False,requirementsNote='Cal brings this to the Bayside Apartment. The exact preceding mission is unresolved.')
dep('Veteran Hunted','Coffee Break')
dep('Recalibration')
meta('Recalibration',requirementsKnown=False,requirementsNote='Lucia can call during or after the Donnie jobs. Return home after her call to begin the transition.')
meta('Help Kirk Find Mr. Mangrove',chapter=2,requirementsKnown=False,characterNote='The walkthrough gives conflicting starting-character instructions. Check Kirk’s text in your save.')
meta('Checking Out',requirementsNote='Finish the outstanding Chapter 2 story jobs and raise $15,000.')
meta('Buck Me',trigger='As Jason, watch for Lucia’s bank call roughly half an in-game day after Coming Home.',walkthrough='Meet Lucia at the Fleeca branch in Key Lento. Ask the teller about an account, then speak to the manager. Back at home, open BuckMe and transfer the $100 welcome credit from checking to Family Savings.',reward='BuckMe account and phone app')
meta('Coming Home',trigger='Wait for Lucia to confirm her release by phone.',walkthrough='Finish the homecoming errands before collecting Lucia. Bring her clothes in the vehicle, pick her up at Hamlet Correctional and take her to the Rusty Anchor. Spend time with the group and follow Lucia after the confrontation.')
meta('Hey Arnold!',walkthrough='Meet Brian at the pool bar in Key Lento. Join the search for Arnold and follow the chase to the radar station. Decide Arnold’s fate when the game presents the choice.')
meta('Island Dreams',walkthrough='Meet Kenton for the introductory dive. Follow the underwater objectives and return to Kenton. His separately marked treasure sets can be visited after this mission.')
meta('Feng Shui',walkthrough='Join Cal at Jason’s house, rearrange the furniture and play Tenebrae Lux and Street Trash III. The next morning starts the homecoming sequence.')
meta('Steal the Scooter',walkthrough='After Shirley asks for help, collect Peggy’s scooter from the driveway across the water. Return it to Shirley and park it inside her porch.')
meta('Get Shirley’s Rum',walkthrough='Speak with Shirley in Key Lento, visit Three Sheets Liquor and ask the clerk for the rum. Bring it back to Shirley.')
meta('Don Gone',walkthrough='Before dealing with Donnie’s vehicle, open the trunk for his unique H&L .38. Confirm collection separately in your inventory.')
for n in ('Recalibration','Tourist Trap'): meta(n,advanceWarning='Free roam closes as this sequence leads into the next chapter. Finish the Shirley errands and make a separate in-game save before the transition.')
meta('Checking Out',advanceWarning='Starting this mission permanently ends the stay at the Starlet Motel. Finish any motel-specific tasks before moving.')
meta('Sunset',advanceWarning='Starting at the front desk leads into Chapter 5 and restricts free roam for several missions.')
meta('Protective Custody',advanceWarning='Starting this mission commits you to the finale. Save in another slot first to explore different choices and outcomes.')
meta('Bad Driver!',requirementsKnown=True)
for n in ('Get Shirley’s Rum','Steal the Scooter'): expire(n,'Tourist Trap')
expire('Bad Driver!','Power Play','complete')
for n in ('Buy Flowers','Buy Lucia a Necklace','Get The Chop','Pick up Groceries & Drop Off Groceries','Get Lucia’s Clothes'): expire(n,'Coming Home')
for n in ('That’s Where The Money Is…',):
    for x in ('Steal the Gold Blammer','Yasmani’s Bank Jobs'): expire(x,n,'complete')
meta('Clock Out',missable=True,requirementsNote='Accept Lucia’s call and reach her before 16:00 that day.')
meta('This is a Free Call From…',missable=True,requirementsNote='Act on Shayna’s call promptly. Her precise expiry time is unknown.')
meta('Race Against Yago',missable=True,requirementsNote='Join Yago promptly when his message arrives. The invitation expires.')
meta('Yasmani’s ATM Jobs',missable=True,requirementsNote='The offer lasts one in-game day.')
meta('Brother To Brother',requirementsKnown=False,requirementsNote='Follow Yago’s strand and wait for his next text. The timed race may expire.')
meta('Get The Chop',aliases=['Get a haircut or beard trim'])
meta('Buy Flowers',aliases=['Order roses'])
meta('Buy Lucia a Necklace',aliases=['Order Lucia’s necklace'])
meta('Steal the Scooter',aliases=['Steal the Scooter for Shirley'])
for n,ancestors in {
    'Cooties':['Ride Or Die'],'Bricked Up':['Hidden Charges'],'South Leonida Real Estate':['Mami Knows Best'],
    'The Cartel Heist':['Hidden Charges'],'Child’s Play':['Fresh Evidence'],'That’s Where The Money Is…':['VCIA Takedown'],
    'Maritime Dispute':['Check in with Kenton'],'Steal the Gold Blammer':['Yasmani’s Payday Loan Jobs'],
    'Search the Dive Sites':['Island Dreams'],'Take Out Kitty Litter':['Here, Kitty Kitty'],
    'Bret’s Target Decks':['Veteran Hunted'],'Catching a Whale':['AudaCity Stunts'],
    'Deliver Packages':['Pete’s Deliveries: Southpoint Airfield','Pete’s Deliveries: Avery Allen & Co.'],
    'Third':[]
}.items():
    if n!='Third': dep(n,*ancestors)
dep('Check in with Kenton','Island Dreams')
meta('Check in with Kenton',requirementsKnown=False,requirementsNote='Clear three of Kenton’s marked wrecks and answer his call.')
meta('Maritime Dispute',requirementsKnown=False,requirementsNote='Clear at least three wrecks and check in with Kenton.')
meta('The Cartel Heist',requirementsKnown=False,requirementsNote='Finish the remaining Chapter 3 story jobs and heist preparations.')
meta('Bricked Up',requirementsKnown=False)
meta('Unfinished Business',category='Main Story')
for n, note in {
  'Check Out McKittrick Farm':'Read one of Kyle’s flyers.',
  'Search for the Skunk Ape':'Read a Skunk Ape flyer and call Kirk.',
  'Gellhorn’s Missing Tourists':'Inspect a missing-person poster.',
  'Find Cars for Wyman':'Requires the Ultimate Edition and collection of the Dominator Buggy.',
  'Yasmani’s Bank Jobs':'Purchase a bank tip from Yasmani in Chapter 4.',
  'Steal the Coquette D10':'Deliver requested vehicles to Randy. The exact count is unconfirmed.',
  'Spin on This':'Destroy Kitty Litter labs until Tyrone calls. The exact threshold is unconfirmed.',
  'Dunk’s Robbery Tips':'Wait for Dunk’s text late in Chapter 3.',
  'The Final Flush':'Scan a No Flusher poster.',
  'Bring Out the Chimp':'Give the protest group your contact details.',
  'Sisters of the Sea':'Give the protest group your contact details.',
  'Scarlet Sun':'Meet Scarlet first.',
}.items(): meta(n,requirementsKnown=False,requirementsNote=note)
meta('Catch a Bigger Fish',character='Jason',equipment='Fishing rod, small saltwater lure and a boat.',walkthrough='After Cal’s text, fish in his marked area in Gambit Bay. Send him a stoplight parrotfish weighing more than 2 lb.')
rows['mission-tyrone']={'id':'mission-tyrone','name':'Tyrone','gameId':'com_deal_intr','category':'Main Story','chapter':3,'character':'Jason','verification':'verified','region':'Vice City > La Perle','prerequisites':[],'storyOrder':row('Here, Kitty Kitty')['storyOrder']-.5,'walkthrough':'Visit Tyrone’s apartment to hear his offer. The meeting leads into Here, Kitty Kitty.','sources':[RECAP,'https://www.youtube.com/watch?v=8NsjKy0p3Bs','https://www.powerpyx.com/gta-6-all-kitty-litter-lab-locations/']}
row('Here, Kitty Kitty')['prerequisites']=['mission-tyrone']
def child(parent,name,**extra):
    base=row(parent)
    rid=extra.pop('id',base['id']+'--'+key(name))
    assert rid not in rows,rid
    fields={k:base[k] for k in ('chapter','character','region','missable','latestSafeMission','deadlineEvent','requirementsNote','storyOrder','strand') if k in base}
    fields.update(dict(id=rid,name=name,category='Activities',sources=base['sources'][:],verification='verified',parentId=base['id'],prerequisites=base['prerequisites'][:]))
    fields.update(extra);rows[rid]=fields
    base['trackable']=False
    return fields
for n,walk in [
    ('Buy groceries','Visit the grocery shop marked in Key Lento and buy the requested groceries.'),
    ('Deliver groceries to Jason’s kitchen','Carry the groceries home and set them down in the kitchen.'),
]: child('Pick up Groceries & Drop Off Groceries',n,walkthrough=walk,category='Side Missions')
for n,walk in [
    ('Collect Lucia’s clothes from Andy','Find Andy at Manatee’s Rest and follow her to her car for the bag.'),
    ('Store Lucia’s clothes in Jason’s vehicle','Place the bag in the trunk, close it and bring the vehicle to the prison.'),
]: child('Get Lucia’s Clothes',n,walkthrough=walk,category='Side Missions')
for v in [5000,10000,100000,500000,1000000,2000000]:
    child('Save for the Future',f'Family Savings — ${v:,}',id='family-savings-'+str(v),walkthrough=f'Track the actual Family Savings balance in BuckMe. Mark this milestone when it reaches ${v:,}. An automatic account-tier upgrade does not establish a deposit.')
for i in [1,2,3]:
    c=child('Climbing the Cellerichain','Climbing the Cellerichain '+str(i),category='Side Missions')
    if i>1: c['prerequisites']=[c['id'][:-1]+str(i-1)]
for n in ('Explore Capri together','Call Halifax about the statue'):
    c=child('Dubious Provenance',n,category='Activities',missable=True,latestSafeMission=row('Dubious Provenance')['id'],deadlineEvent='complete')
    row('Dubious Provenance')['trackable']=True
for n in ('Help Cal with his dating profile','Join Donnie in the bathroom','Speak to Andy at the Rusty Anchor'):
    c=child('Coming Home',n,category='Activities',missable=True,latestSafeMission=row('Coming Home')['id'],deadlineEvent='complete',region='Key Lento > Rusty Anchor',requirementsNote='During the party in Coming Home.',inMission='mission-coming-home')
    row('Coming Home')['trackable']=True
for n in ['Pay the $100 opening transfer']:
    child('Buck Me',n,category='Activities',requirementsNote='During the account setup at the end of Buck Me.',inMission='mission-buck-me',walkthrough='Transfer the welcome credit from checking to Family Savings using the phone app.')
    row('Buck Me')['trackable']=True
for n in ('Buy Flowers','Buy Lucia a Necklace','Get The Chop'):
    row(n)['walkthrough']={'Buy Flowers':'Visit the flower stand in southern Key Lento. Select the $25 roses or the $10 bouquet for delivery.',
                           'Buy Lucia a Necklace':'Buy the $425 necklace at The Siren’s Chest next to the salon.',
                           'Get The Chop':'Visit Barnacle Beauties beside the jewelry store and purchase a change of hairstyle.'}[n]
endings=[
 ('Bridge — both die attempting the swim, below the savings goal','Swim for It'),
 ('Bridge — both die attempting the swim, savings pass to family','Swim for It'),
 ('Bridge — Jason is arrested after Lucia jumps','Swim for It'),
 ('Bridge — the family reunites after Jason’s release','Swim for It'),
 ('Bridge — the couple refuses to surrender','No Surrender'),
 ('Bridge — the couple refuses to surrender with full family savings','No Surrender'),
 ('Penthouse — Lucia stays down after the breakup, with full savings','Stay Down'),
 ('Penthouse — Lucia defends Jason after the breakup','Defend Jason'),
 ('Penthouse — Lucia stays down after the breakup, below the savings goal','Stay Down'),
 ('Penthouse — Jason leaves with Rocco and Lucia starts over',''),
 ('Separation — both survive after rejecting Méndez’s deal',''),
 ('Swamp — Méndez betrays the couple',''),
]
es='https://www.powerpyx.com/gta-6-all-endings-guide/'
blocks=re.findall(r'<h3[^>]*>Ending (\d+):.*?</h3>.*?<ul>(.*?)</ul>',page(es),re.S)
assert len(blocks)==len(endings)
for (i,lv),(name,choice) in zip(blocks,endings):
    req=[plain(k) for k in re.findall(r'<li>(.*?)</li>',lv,re.S)]
    rid='ending-'+key(name)
    rows[rid]={'id':rid,'name':name,'category':'Endings','chapter':5,'verification':'verified','prerequisites':['mission-protective-custody'],'sources':[es],'description':'Documented outcome variant. These branches require separate saves.','requirementsNote':'Observed save conditions: '+'. '.join(req)+'.','walkthrough':('Choose “'+choice+'” in the finale.' if choice else 'Compare the encounter and credits to the linked ending guide.'),'exclusiveGroup':'finale-outcomes'}
def subgroup(n,children):
    for kid in children: child(n,kid,category='Side Missions')
subgroup('Yasmani’s Jewelry Jobs',['Hit Richardson Jewelry','Hit Donovan Banks & Co.','Hit Casa de Empeno','Sell jewelry to Yasmani'])
subgroup('Yasmani’s ATM Jobs',['Rob the Megamart ATM','Rob the Casino ATM','Rob the Xero Gas ATM'])
subgroup('Search for Tree Effigies',[f'Pelican Valley tree effigy {n}' for n in (1,2,3)])
subgroup('Find the Lost Drugs',['Search the recreation area','Search the burned houses','Search Pelican Valley','Search Thorpe Adventures'])
# The guide numbers these contracts within their own strands. Preserve numbered targets, never arbitrary map coordinates.
for n in ['Steal Vehicles for Moses','Find Cars for Wyman','Randy’s Wish List','Dunk’s Robbery Tips','AudaCity Stunts']:
    base=row(n);headings=[plain(x) for x in re.findall(r'<h2[^>]*>(.*?)</h2>',page(base['sources'][0]),re.S)]
    named=[re.sub(r'^#\d+\s*[–-]\s*','',h) for h in headings if h and not h.startswith('Starting Location')]
    for target in named:
        if n=='Randy’s Wish List' and target.endswith('Zorrusso'):
            r=row('Clonin’ Keys, Makin’ GS');r['parentId']=base['id'];r['aliases']=['Steal the Zorrusso for Randy'];r['sources'].append(base['sources'][0]);base['trackable']=False
            continue
        child(n,target+' — '+{'AudaCity Stunts':'AudaCity stunt','Dunk’s Robbery Tips':'Dunk tip','Find Cars for Wyman':'Wyman delivery','Steal Vehicles for Moses':'Moses delivery','Randy’s Wish List':'Randy delivery'}[n],category='Activities')
for r in rows.values():
    if r['id'].startswith('mission-dubious-provenance--'):r['inMission']='mission-dubious-provenance'
    if 'req' in r.get('description',''):pass
    if r.get('characterNote','').lower().startswith('lucia only or jason only'):r['characterNote']='Character eligibility is unresolved in the walkthrough.'
    if r.get('character') and not re.fullmatch('Jason|Lucia',r['character']):raise ValueError(r)
    if r.get('storyOrder') and not r.get('walkthrough') and not r.get('parentId'):
        if r.get('trigger'):r['walkthrough']=r['trigger']
    assert all(x in rows for x in r['prerequisites']),r
    if r.get('parentId'):assert r['parentId'] in rows
    if r.get('latestSafeMission'): assert r['latestSafeMission'] in rows
for line in (ROOT/'mission-summaries.txt').read_text().splitlines():
    name,text=line.split('|',1)
    row(name)['walkthrough']=text
for chapter,amount in [(4,'75,000'),(5,'150,000')]:
    rows['mission-pay-abes-fee-ch'+str(chapter)]['walkthrough']='Use the in-game payment request to send $'+amount+' to Lucretia Law Group.'
(ROOT/'missions.json').write_text(json.dumps(list(rows.values()),indent=2,ensure_ascii=False)+'\n')
print('Counts',Counter(r['category'] for r in rows.values()),'crosschecked',sum(len(r['sources'])>1 for r in rows.values()),'trackable',sum(r.get('trackable',True) for r in rows.values()),'recap IDs',sum('gameId' in r for r in rows.values()),'edges',sum(len(r['prerequisites']) for r in rows.values()))
