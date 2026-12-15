// Input: raw one-byte biome IDs from generate-minecraft-layers.c.
// Reproducible data conversion; does not parse or generate a seed as a Number.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { BIOME_COVERAGE, BIOME_INDEX_WORLD, decodeBiomeIndex } from "../app/minecraft/biome-search.mjs";

const inputDirectory = process.argv[2];
if (!inputDirectory) throw new Error("Pass the directory containing overworld.bin, nether.bin and end.bin.");
const provenance = {
  ...BIOME_INDEX_WORLD,
  source: "Cubiomes",
  sourceUrl: "https://github.com/Cubitect/cubiomes/tree/e61f90580cbdd883214a8054670dacae655e59c0",
  generationBaseline: "MC_1_21_WD (predates Java 26.2)",
  generatedOn: new Date().toISOString().slice(0, 10),
  accuracy: "Nearest sampled biome point, not an exact boundary or a 26.2 world export. Overworld uses mapApproxHeight surface biomes; Nether and End use Y 64. Underground biomes are not comprehensively searched.",
  dimensions: {},
};
for (const dimension of Object.keys(BIOME_COVERAGE)) {
  const coverage = BIOME_COVERAGE[dimension];
  const raw = await readFile(join(inputDirectory, `${dimension}.bin`));
  if (raw.length !== coverage.width * coverage.height) throw new Error(`Wrong ${dimension} grid size.`);
  const runs = [];
  for (let row = 0; row < coverage.height; row++) {
    for (let col = 0; col < coverage.width;) {
      const id = raw[row * coverage.width + col];
      let count = 1;
      while (col + count < coverage.width && raw[row * coverage.width + col + count] === id) count++;
      runs.push(id, count & 255, count >> 8);
      col += count;
    }
  }
  const header = { format: "minecraft-biomes-rle-v1", ...BIOME_INDEX_WORLD, dimension, ...coverage };
  const packed = Buffer.concat([Buffer.from(`${JSON.stringify(header)}\n`), Buffer.from(runs)]);
  decodeBiomeIndex(packed, dimension);
  await writeFile(new URL(`../public/minecraft-layers/${dimension}-biome-index.bin`, import.meta.url), packed);
  provenance.dimensions[dimension] = {
    ...coverage, samples: raw.length, bytes: packed.length,
    sha256: createHash("sha256").update(packed).digest("hex"),
    biomeIds: [...new Set(raw)].sort((a, b) => a - b),
  };
  console.log(`${dimension}: ${raw.length} samples, ${runs.length / 3} runs, ${packed.length} bytes`);
}
await writeFile(new URL("../public/minecraft-layers/biome-index-source.json", import.meta.url), `${JSON.stringify(provenance, null, 2)}\n`);
