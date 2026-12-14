import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
import json,pathlib,shutil,html,collections
m=(CACHE/'map');out=(SITE_ROOT/'public/gta-data/map');out.mkdir(parents=True,exist_ok=True)
shutil.copytree(m/'public/vendor',out/'vendor',dirs_exist_ok=True)
def load(n):return json.loads((m/('open-'+n+'.json')).read_text())
def path(ring):return 'M'+' '.join(f'{x:g},{y:g}' for x,y in ring)
layers=[]
def fill(paths,color):layers.append('<path fill="'+color+'" fill-rule="evenodd" d="'+' '.join(paths)+'"/>')
for p in load('land'):fill([path(r)+'Z' for r in p],'#253d42')
colors={'shallow':'#16343e','park':'#2b4d48','urban':'#344551','sand':'#54545a','paved':'#41505a','building':'#4b5964'}
for f in load('surface')['features']:fill([path(r)+'Z' for r in f['geometry']['coordinates']],colors[f['properties']['layer']])
for dataset in ['rails','roads']:
 groups=collections.defaultdict(list)
 for f in load(dataset)['features']:groups[f['properties'].get('kind','rail')].append(path(f['geometry']['coordinates']))
 for k,p in sorted(groups.items(),key=lambda i:i[0]=='highway'):
  color,w={'rail':('#a28784',.11),'highway':('#cfa97e',.31),'main':('#9ea9ad',.23),'street':('#839099',.14)}.get(k,('#6c7f87',.09));layers.append(f'<path fill="none" stroke="{color}" stroke-width="{w}" d="'+' '.join(p)+'"/>')
svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="8192" height="8192"><rect width="1024" height="1024" fill="#12252f"/>'+''.join(layers)+'</svg>'; (out/'leonida.svg').write_text(svg)
(out/'labels.json').write_text(json.dumps(load('labels')))
