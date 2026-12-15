import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
"""Reconcile named encounter families, source pins, and separately loggable community leads."""
def import_encounters(add, idx, data, places, open_points, slug, field_url):
    from collections import defaultdict
    from math import hypot
    from hashlib import sha256
    url = 'https://vimapper.com/map/random-encounters'
    map_url = 'https://github.com/fbritoferreira/gta6'
    scoop = 'https://gtascoop.com/guides/gta-6-random-encounters/'
    groups = defaultdict(list)
    for pin in places:
        if pin['category'] == 'random-events' and pin['verification'] == 'game_files':
            groups[pin['name']].append(pin)
    accepted = []
    for name,pins in sorted(groups.items()):
        if 'Destination' in name:
            continue
        coords = list(dict.fromkeys((p['x'],p['y']) for p in pins))
        areas = list(dict.fromkeys(p['near'] for p in pins if p['near']))
        row=add('encounter-'+slug(name),name,'Random encounters','Documented encounters',
                [url, pins[0]['mapUrl']],coordinates=dict(zip(('x','y'),coords[0])),
                additionalLocations=[dict(zip(('x','y'),c)) for c in coords[1:]],region=areas[0] if areas else None,
                regions=areas,sourcePins=[p['key'] for p in pins],upstreamId=pins[0]['key'],
                trigger='Watch for this event near a documented location. Mark it after witnessing or participating in it.',
                positionEvidence='Documented sites for this encounter family. The game may choose a different site on another occasion.',
                description='Record the first encounter with this event. Exact timing, repeatability and chapter restrictions are unverified.')
        accepted.append(row)
        for pin in pins:
            ref=idx['place-'+slug(pin['key'])];ref['redirect']=row['id']
    # Preserve the source ID for every unmerged observation, including different stages and unconfirmed equivalents.
    leads=0
    for p in open_points:
        if p['kind']!='event':continue
        point={'x':round(p['x']*32-16384,2),'y':round(16384-p['y']*32,2)}
        hit=next((r for r in accepted if slug(r['name'])==slug(p['name']) and any(hypot(q['x']-point['x'],q['y']-point['y'])<24 for q in [r['coordinates'],*r['additionalLocations']])),None)
        if hit:
            hit.setdefault('communityIds',[]).append(p['id'])
            continue
        row=add('lead-'+slug(p['id']),p['name'],'Encounter leads','Community sightings',
                [map_url],trackable=False,observation=True,coordinates=point,locationConfidence='approximate',
                region=p.get('area') or p.get('region'),upstreamId=p['id'],
                positionEvidence='Community sighting from Open GTA 6 Map.',
                description='An additional sighting to investigate. This may be another location or stage of an encounter already listed. Log your observation separately.')
        row['verification']='unverified';leads+=1
    for name,region,chapter,prereq in [('Pet Gary at the yard sale','Near Shirley’s house, Key Lento',1,['mission-island-dreams']),('Meet the merman at his photo shoot','Shoeless Keys',1,[])]:
        row=add('encounter-'+slug(name),name,'Random encounters','Field reports',[scoop],region=region,prerequisites=prereq,chapter=chapter,trigger='Visit the reported area and confirm the character is present.')
        accepted.append(row)
    for r in accepted:
        if r['id']=='encounter-pet-gary-at-the-yard-sale':
            r['trigger']='Visit the yard sale in daylight after Island Dreams.';r['recommendedStage']='mission-coming-home'
    return dict(namedFamilies=len(groups),sourcePins=sum(map(len,groups.values())),documentedChecklist=len(accepted),communityLeads=leads,openMapRecords=sum(p['kind']=='event' for p in open_points),destinationPins=sum(len(v) for k,v in groups.items() if 'Destination' in k),externalFamilyCount=59,externalPinCount=497)
