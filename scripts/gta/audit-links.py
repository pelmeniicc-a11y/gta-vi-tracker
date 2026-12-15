import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse,parse_qs
import json,re,subprocess
root=CACHE;p=(SITE_ROOT/'public/gta-data')
manifest=json.loads((p/'manifest.json').read_text());data=json.loads((p/manifest['catalog']).read_text());keys={r['key'] for r in json.loads((root/'map/places-source.json').read_text())['items']}
urls=set(u for r in data for u in r['sources'])
def check(url):
 parsed=urlparse(url);key=parse_qs(parsed.query).get('place')
 if parsed.hostname=='gta6help.com' and key:return 'key validated' if key[0] in keys else 'missing map key'
 slug=parsed.path.strip('/').split('/')[-1]
 if parsed.hostname=='www.powerpyx.com':
  if any(f.exists() and f.stat().st_size>10000 and slug in f.read_text(errors='ignore') for f in [root/'guides'/(slug+'.html'),root/'mission-evidence'/(slug+'.html')]):return 'cached article'
 proc=subprocess.run(['curl','-Ls','--max-time','10','-o','/dev/null','-w','%{http_code}',url],capture_output=True,text=True)
 return 'HTTP '+proc.stdout
with ThreadPoolExecutor(max_workers=5) as pool:rs=dict(zip(sorted(urls),pool.map(check,sorted(urls))))
from collections import Counter
out={'total':len(urls),'results':dict(Counter(rs.values())),'unresolved':{k:v for k,v in rs.items() if v not in ('key validated','cached article','HTTP 200','HTTP 204')},'scope':'Game-file map IDs validated against snapshot. Guide documents checked from local HTTP cache when available; other distinct URLs received a GET. HTTP success does not verify claims or video playback.'}
(REPORTS/'source-link-audit.json').write_text(json.dumps(out,indent=2));print(out['results'])
