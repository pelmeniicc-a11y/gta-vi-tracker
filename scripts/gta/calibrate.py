import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
"""Measure the projection with shared-ID and independently labelled game-file points."""
from pathlib import Path
import math, json, statistics, re
R=(CACHE/'map')
a={r['id']:r for r in json.loads((R/'open-locations.json').read_text())}
pins=json.loads((R/'places-source.json').read_text())['items']
controls=[]
for p in pins:
    if p['source']!='openmap':continue
    q=a.get(p['key'].partition(':')[2])
    if not q:continue
    error=math.hypot(p['x']-(32*q['x']-16384),p['y']-(16384-32*q['y']))
    controls.append({'id':q['id'],'place':p['name'],'x':p['x'],'y':p['y'],'errorMetres':round(error,3)})
def norm(t):return re.sub('[^a-z0-9]','',t.lower())
comparison=[]
for q in a.values():
    labels={'underwater':'underwater','meditation':'meditations','hoop':'basketball','fishing':'fishing','race':'races'}
    if q['kind'] not in labels:continue
    possible=[p for p in pins if p['source']=='gtavimap' and p['category']==labels[q['kind']] and norm(p['name'])==norm(q['name'])]
    if len(possible)!=1:continue
    p=possible[0];err=math.hypot(p['x']-(q['x']*32-16384),p['y']-(16384-q['y']*32))
    comparison.append({'id':q['id'],'place':p['name'],'gameFileKey':p['key'],'errorMetres':round(err,2)})
def stats(rows):
    v=sorted(r['errorMetres'] for r in rows);return {'n':len(v),'medianMetres':statistics.median(v),'p95Metres':v[int(.95*(len(v)-1))],'maxMetres':max(v)}
result={'units':'game metres','formula':'Leaflet [-(16384-y)/32,(x+16384)/32]','upstreamTile':'https://fbritoferreira.github.io/gta6/tiles/night/3/3,15,17.webp','tileResponse':'WebP 1024x1024','sharedIdResiduals':stats(controls),'sharedIdExtentMetres':[[min(c[k] for c in controls),max(c[k] for c in controls)] for k in ('x','y')],'boundaryControls':[min(controls,key=lambda r:r[c]*sgn) for c in ('x','y') for sgn in (1,-1)],'sameCategoryAndUniqueNameCrossProvider':stats(comparison),'crossProviderChecks':comparison,'interpretation':'Shared-ID residuals check conversion and rounding. Separate map sources sometimes choose different vantage points or share underlying evidence. These comparisons do not establish retail accuracy for all pins.'}
(REPORTS/'map-calibration.json').write_text(json.dumps(result,indent=2));print({k:v for k,v in result.items() if k.endswith('Residuals') or k.endswith('Provider')})
