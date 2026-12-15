import os
from pathlib import Path as LocalPath
SITE_ROOT=LocalPath(__file__).resolve().parents[2]
CACHE=LocalPath(os.environ.get('GTA_RESEARCH_DIR',str(SITE_ROOT/'.sites-runtime/gta-research')))
REPORTS=LocalPath(os.environ.get('GTA_REPORT_DIR',str(CACHE/'reports')))
REPORTS.mkdir(exist_ok=True,parents=True)
import re, pathlib, html, concurrent.futures, subprocess
root=CACHE; dest=root/'guides'; dest.mkdir(exist_ok=True)
slugs=['all-stunt-jump-locations','all-under-the-bridges-locations','all-base-jump-locations','all-knife-flight-locations','all-cocaine-flamingo-locations','all-basketball-hoop-locations','all-unique-race-locations-racing-activities','all-magazines-books-comics-locations','all-book-swap-locations','all-meditation-spot-locations','all-underwater-discoveries-locations','all-unique-playlist-collectible-locations','all-pool-opponent-locations','all-brets-target-decks-locations-brets-hunts','all-kenton-sets-locations-search-the-dive-sites','all-shooting-range-gold-medal-challenges','all-top-fun-drone-race-time-trial-locations','all-illegal-gang-operations-locations','all-luxury-watches-locations','all-peewees-billboard-locations','all-bank-jobs-locations-bank-vaults','all-payday-loans-jobs-locations','all-smash-n-grabs-locations','all-fish-fishing','all-1010-mural-locations','100-completion-checklist-guide','all-weapons','all-vehicles-cars','grand-theft-auto-vi-trophy-guide-roadmap','all-challenges-guide','all-equipment','all-animals','all-collectible-card-sets-locations','all-landmark-scan-locations','all-curiosities-scan-locations','all-sculptures-scan-locations','all-race-challenge-locations-gold-medals','all-golf-course-locations','all-video-game-locations']
urls=re.findall(r'href="(https://www.powerpyx.com/gta-6-[^"#]+/)"',(root/'catalog-source.html').read_text()); allowed={u for u in urls if any('/gta-6-'+s+'/' in u for s in slugs) or '-collectible-card-set-locations/' in u or '-standout-vehicle-locations/' in u or '-scan-locations/' in u}
def get(url):
 slug=url.split('/')[-2]; out=dest/(slug+'.html'); ret=subprocess.run(['curl','-fsSL','--max-time','25','-o',str(out),url],capture_output=True); return slug,ret.returncode
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex: rs=list(ex.map(get, sorted(allowed))); print('Read',len(rs),'failures',[(s,r) for s,r in rs if r]);
