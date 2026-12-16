# GTA VI Completionist Tracker

[Open the tracker](https://gta-vi-tracker.pelmeniicc.chatgpt.site/) · [Classic view](https://gta-vi-tracker.pelmeniicc.chatgpt.site/classic) · [Map companion](https://gta-vi-tracker.pelmeniicc.chatgpt.site/route)

A fan-made playthrough planner, individual checklist and interactive atlas for Leonida. The root chooses the desktop companion or the smaller-screen classic layout. Legacy GTA paths redirect to their standalone equivalents.

## Development

Use Node 22.13+ and npm, Bash and GNU timeout (on macOS, add GNU coreutils gnubin to PATH). Run `npm ci`, `npm run dev`, `npm test`, `npx tsc --noEmit` and `npm run validate:artifact`. The test command builds the Worker before exercising server rendering, migrations, save isolation and planner rules.

- React 19, Vinext, Vite and TypeScript serve the App Router pages. Shared UI, Leaflet/MarkerCluster, IndexedDB and planning logic live in app/gta-vi.
- worker/index.ts dispatches /api/gta-vi/progress to lib/gta/progress.ts. Hosting provides the trusted authenticated user header. Never accept client-provided identity headers on a self-hosted proxy.
- db/schema.ts and drizzle define the D1 table. Generate new schema changes with `npm run db:generate`. After building, initialize an empty local database with `npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_gta_progress.sql`. Apply subsequent migrations in order once.
- Sites provides DB and sign-in. No application secrets or extra environment variables are required. No R2 bucket is used.

## Saves and migration

Guests use IndexedDB on one origin and browser. Signed-in edits queue locally in pelmeniicc.gta.v1.[scope] and sync per account and profile. Each field has a revision. Resolve conflicts in Classic and wait for pending writes before exporting. A single-profile backup can preserve local values while offline. Retain the source browser until all conflicts are resolved.

On the [old tracker](https://pelmeniicc-wiki.pelmeniicc.chatgpt.site/gta-vi/classic), select Progress and Export all playthroughs. Repeat separately for any guest browsers and accounts. Keep these private files outside Git. On this site, sign in first for cloud storage, then open Classic → Progress → Recover tracker backup. Version 1 pelmeniicc-gta-vi files also work. Imports create new IDs, select the active copy and read back every field. Repeated imports create additional copies. Check sync status, reload and verify each profile before retiring the old save. Site identities differ across origins.

## Data and publishing

Keep public/gta-data/manifest.json and its versioned assets together. Preserve stable IDs and migration aliases. scripts/gta contains offline research and map tools, docs/gta contains calibration and licensed snapshots. Set GTA_RESEARCH_DIR and GTA_REPORT_DIR for external research inputs and output. Never put personal saves in the catalog. Review provenance and run tests before changing datasets. See [asset and license notices](public/gta-data/NOTICE.txt), vendor license files and docs/gta/sources/shipmind/LICENSE. Preserve Open GTA 6 Map attribution and CC BY-SA terms on adapted requirements.

Publish a clean main commit only to the project in .openai/hosting.json. Fast-forward the dedicated Sites source, run npm run build and npm run validate:artifact, package dist with the Sites helper and publish the verified SHA via Sites. Hosting applies D1 migrations. Verify the deployment, root, /classic, /route and guest isolation. A GitHub push alone does not publish.
