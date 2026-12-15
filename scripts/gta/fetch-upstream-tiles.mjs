import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = 'public/gta-data/map';
const levels = JSON.parse(await fs.readFile(path.join(root, 'tile-levels.json'), 'utf8'));
const style = process.env.GTA_TILES_STYLE || 'night';
const baseUrl = `https://gta6.fbritoferreira.com/tiles/${style}`;
const cacheDir = '.cache/upstream-tiles';
await fs.mkdir(cacheDir, { recursive: true });

async function fetchTile(z, x, y) {
  const cachePath = path.join(cacheDir, `${z}_${x}_${y}.webp`);
  try { return await fs.readFile(cachePath); } catch {}
  // upstream filename order is {zoom},{y},{x}
  const url = `${baseUrl}/${z}/${z},${y},${x}.webp`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`missing upstream tile ${url} (HTTP ${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(cachePath, buf);
  return buf;
}

async function saveBuffer(z, x, y, buf) {
  const dir = path.join(root, 'tiles', String(z), String(x));
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${y}.webp`), buf);
}

async function mapLimit(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

// z = 2..5: upstream zu = z - 2, each upstream tile is 4×4 of our 256px tiles.
for (let z = 2; z <= 5; z++) {
  const zu = z - 2;
  const [x0, y0, x1, y1] = levels[z];
  const ux0 = Math.floor(x0 / 4), ux1 = Math.floor(x1 / 4);
  const uy0 = Math.floor(y0 / 4), uy1 = Math.floor(y1 / 4);
  const jobs = [];
  for (let ux = ux0; ux <= ux1; ux++) for (let uy = uy0; uy <= uy1; uy++) jobs.push({ ux, uy });
  console.log(`z=${z} from upstream zu=${zu}: ${jobs.length} tiles`);
  let done = 0;
  await mapLimit(jobs, 4, async ({ ux, uy }) => {
    const buf = await fetchTile(zu, ux, uy);
    const meta = await sharp(buf).metadata();
    const tw = meta.width / 4, th = meta.height / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const x = ux * 4 + i;
        const y = uy * 4 + j;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        const sub = await sharp(buf)
          .extract({ left: Math.round(i * tw), top: Math.round(j * th), width: Math.round(tw), height: Math.round(th) })
          .resize(256, 256)
          .webp({ quality: 90 })
          .toBuffer();
        await saveBuffer(z, x, y, sub);
      }
    }
    done++;
    if (done % 20 === 0 || done === jobs.length) console.log(`  z=${z} ${done}/${jobs.length}`);
  });
}

// z = 0 and 1: build from upstream z0 tiles x=0..2, y=0..3 using actual tile dimensions
console.log('building z0 and z1 from upstream z0');
const baseTiles = [];
let tileW = 0, tileH = 0;
for (let y = 0; y <= 3; y++) for (let x = 0; x <= 2; x++) {
  const buf = await fetchTile(0, x, y);
  const meta = await sharp(buf).metadata();
  tileW = meta.width; tileH = meta.height;
  baseTiles.push({ x, y, buf });
}
const canvasW = 3 * tileW, canvasH = 4 * tileH;
console.log(`  upstream z0 tile size ${tileW}x${tileH}, canvas ${canvasW}x${canvasH}`);
const stitched = await sharp({
  create: { width: canvasW, height: canvasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
}).png().toBuffer();
const composited = await sharp(stitched)
  .composite(baseTiles.map(t => ({ input: t.buf, left: t.x * tileW, top: t.y * tileH })))
  .png().toBuffer();

async function writeFromScaled(z, scaledW, scaledH) {
  const img = await sharp(composited).resize(scaledW, scaledH).png().toBuffer();
  const [x0, y0, x1, y1] = levels[z];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      const sub = await sharp(img)
        .extract({ left: x * 256, top: y * 256, width: 256, height: 256 })
        .webp({ quality: 90 })
        .toBuffer();
      await saveBuffer(z, x, y, sub);
    }
  }
}
await writeFromScaled(0, 768, 1024);
await writeFromScaled(1, 1536, 2048);
console.log('done');