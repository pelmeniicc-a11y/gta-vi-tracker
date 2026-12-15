import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
"""Read linked public mission metadata into workspace research cache."""
import concurrent.futures, html, pathlib, re, subprocess, time
root = CACHE
index = (root/'pp-missions.html').read_text().split('<h2>Prologue')[1].split('class="prevnextmd_wrapper"')[0]
pages = dict((html.unescape(url).strip('/').rsplit('/',1)[1], html.unescape(url)) for url in re.findall(r'<li>\s*<a href="(https://www\.powerpyx\.com/[^"]+)"',index))
pages.update({'trophies':'https://www.powerpyx.com/gta-6-grand-theft-auto-vi-trophy-guide-roadmap/','videos':'https://walkthroughmap.com/gta-6/videos','pcg':'https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/','gtaent':'https://www.gtacorner.com/missions','official-checklist':'https://www.powerpyx.com/gta-6-100-completion-checklist-guide/'})
out=root/'mission-evidence'
out.mkdir(exist_ok=True)
def fetch(item):
 key, url = item
 dest = out/(key+'.html')
 if dest.exists() and dest.stat().st_size>10000: return
 run=subprocess.run(['curl','-fsSL','--max-time','20','--user-agent','Mozilla/5.0 (compatible; citation-verification)','-o',str(dest),url],capture_output=True)
 if run.returncode: print(key,run.returncode, flush=True)
 time.sleep(.15)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 list(pool.map(fetch,pages.items()))
print('Fetched',len(list(out.glob('*.html'))),'of',len(pages))
