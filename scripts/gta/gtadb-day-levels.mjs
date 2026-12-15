import fs from 'node:fs/promises';
import path from 'node:path';

const root = 'public/gta-data';
const manifest = JSON.parse(await fs.readFile(path.join(root, 'manifest.json'), 'utf8'));
const rows = JSON.parse(await fs.readFile(path.join(root, manifest.catalog), 'utf8'));
const pts = rows.flatMap(r => r.coordinates ? [r.coordinates, ...(r.additionalLocations || [])] : []);
const xs = pts.map(p => (p.x + 16384) / 32);
const ys = pts.map(p => (16384 - p.y) / 32);

// small margin so edge POIs are included
const extent = [
  Math.floor(Math.min(...xs) - 60),
  Math.floor(Math.min(...ys) - 60),
  Math.ceil(Math.max(...xs) + 60),
  Math.ceil(Math.max(...ys) + 60),
];

const levels = [];
for (let z = 0; z <= 6; z++) {
  const unit = 256 / 2 ** z;
  const maxTile = 4 * 2 ** z - 1;
  levels.push([
    Math.max(0, Math.floor(extent[0] / unit)),
    Math.max(0, Math.floor(extent[1] / unit)),
    Math.min(maxTile, Math.floor(extent[2] / unit)),
    Math.min(maxTile, Math.floor(extent[3] / unit)),
  ]);
}

await fs.writeFile(path.join(root, 'map/tile-levels.json'), JSON.stringify(levels));
console.log(levels);