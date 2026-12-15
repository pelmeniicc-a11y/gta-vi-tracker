# GTA VI tracker — 14 December 2026

The wiki links to /gta-vi. Its original Vinext Worker, public audience, sign-in, D1 and R2 bindings are retained. The tracker loads a versioned catalog, official mappings and a coverage report through public/gta-data/manifest.json. Personal records are separate. D1 migration 0003 adds one table and a unique index. Existing tables are untouched. Guest saves use IndexedDB. Signed-in edits are keyed by user, playthrough and field. Revisions detect concurrent edits and preserve manual corrections, including undone completions. The Chapter 1 seed is server-side and owner-only. Backups restore as separate profiles.

## Sources and coverage

The dated manifest records source commits, hashes, upstream checks and alias mappings. The published NOTICE documents terms and modifications. A local MIT mission snapshot is in docs/gta/sources/shipmind. GTA6Help contributed 10,675 source records across 106 categories; their sum agrees with the record count. Service points and sightings have distinct roles. VI Mapper tabulates 497 encounter pins; the primary file contains 501, including eight destinations. Current output tracks 60 encounter entries and 843 further community sightings. Multiple occurrences of the same family share completion. Observations do not inflate official totals.

The dataset contains 91 main-story anchors, 4,512 trackable entries, 35 official requirements, and 6,088 distinct mapped positions, including community leads. See the fingerprinted coverage JSON for each measured category and gaps. Four unresolved personal observations have editable provenance. Some keyed stunts have only generic upstream labels; use their region and position. Unknown access is shown separately from an assigned stage. No known complete encounter census, every-branch guide or independent retail survey is available in this release.

## Coordinates

The provider's live 3/3,15,17.webp returned a 1024-pixel WebP. Its native pattern is zoom/zoom,row,column. Open GTA 6 Map stores x,y in a 1024-unit square. GTA6Help stores whole game metres. The client converts once at the Leaflet boundary. The local tile pyramid is rendered from the licensed geographic trace with a custom palette. Native raster zoom ends at 3; higher zoom magnifies the trace. Routes display straight-line distances between selected objectives.

Shared-source conversion tests on 393 records produced at most 0.57 metres of rounding difference. Cross-provider placements with matching names can diverge by kilometres. See docs/gta/map-calibration.json. A matching name is insufficient to adopt a different position. Location confidence is visible in the detail panel.

## Maintenance

Set GTA_RESEARCH_DIR to the local research cache and optionally GTA_REPORT_DIR to the report output. Keep the dated source bundles and SQLite database outside the Site. scripts/gta contains the build, reconciliation and calibration scripts. Required inputs include the map JSON snapshots, LeonidaPedia bundles/SQLite, Shipmind chapter JSON, GTA Atlas completion JSON and the guide cache. Acquisition helpers for the mission and collectible guide pages use the cached source index. Copy mission-summaries.txt and official-requirements.json from scripts/gta to the cache as inputs. Run compile-missions.py after updating guide inputs, then catalog.py and finalize.py in that order. Run calibrate.py for control-point measurements. To update geometry use build-map.py and node scripts/gta/build-tiles.mjs from the checkout. Retain the previous published snapshots while old clients may still have the prior manifest. Review aliases and factual conflicts before deployment. Never derive progress from the current array order.

## Validation and release

The production Worker build and the complete 28-test regression suite passed. Tests cover retained wiki pages, Minecraft and printer behavior, tracker data integrity, stage eligibility, the manual import, per-account save reads and writes, conflict handling and additive migrations. Build with the locked Vinext CLI, validate with scripts/validate-artifact.sh, and run node --loader ./scripts/cloudflare-node-loader.mjs --test tests/*.test.mjs. Desktop Chromium and mobile-size WebKit exercise the same interface as production. The workspace release report records final browser and deployment results. A physical console, physical iPhone and the owner's active two-device session remain untested. Site deploys through its existing source and archive workflow.

## Research still open

The official denominators exceed the import for flamingos, base vehicle models and standard weapons. Some optional requirements need manual totals. Individual dive item coordinates, some mission locations, timestamps, character gates, equipment requirements and rewards remain unknown. Chapter 3 and Chapter 5 boundaries remain disputed. The home safehouse transition carries reported banking differences. Consult the guide and the game's own transaction display before advancing. Tracker data updates preserve existing saved IDs.
