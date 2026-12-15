// A searchable index of the same deterministic, sampled predictions as the map.
// The seed is deliberately text, including in every index header.
export const BIOME_INDEX_WORLD = {
  seed: "-764520313751052375",
  edition: "Java Edition",
  version: "26.2",
};

export const BIOME_COVERAGE = {
  overworld: { minX: -12288, minZ: -12288, step: 16, width: 1536, height: 1536 },
  nether: { minX: -4096, minZ: -4096, step: 8, width: 1024, height: 1024 },
  end: { minX: -8192, minZ: -8192, step: 16, width: 1024, height: 1024 },
};

/** @typedef {keyof typeof BIOME_COVERAGE} BiomeDimension */
/** @typedef {{minX:number,minZ:number,step:number,width:number,height:number}} BiomeCoverage */
/** @typedef {{coverage:BiomeCoverage, dimension:BiomeDimension, runs:Uint8Array}} BiomeIndex */
/** @typedef {{biomeId:number,x:number,z:number,distance:number}} NearestBiome */

/**
 * Row-bounded run encoding: UTF-8 JSON header + newline, then repeating
 * [biome ID: u8, sample count: u16 little endian]. No run crosses a row.
 * @param {Uint8Array} bytes
 * @param {BiomeDimension} dimension
 * @returns {BiomeIndex}
 */
export function decodeBiomeIndex(bytes, dimension) {
  const newline = bytes.indexOf(10);
  if (newline < 0 || newline > 4096) throw new Error("Invalid biome index header.");
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(0, newline)));
  const coverage = BIOME_COVERAGE[dimension];
  if (!coverage || header.format !== "minecraft-biomes-rle-v1" || header.dimension !== dimension
    || header.seed !== BIOME_INDEX_WORLD.seed || header.edition !== BIOME_INDEX_WORLD.edition
    || header.version !== BIOME_INDEX_WORLD.version
    || Object.entries(coverage).some(([key, value]) => header[key] !== value)) {
    throw new Error("Biome index does not match this world and dimension.");
  }
  const runs = bytes.subarray(newline + 1);
  if (runs.length % 3 !== 0) throw new Error("Truncated biome index.");
  let col = 0;
  let row = 0;
  for (let offset = 0; offset < runs.length; offset += 3) {
    const count = runs[offset + 1] | (runs[offset + 2] << 8);
    if (count === 0 || col + count > coverage.width || row >= coverage.height) {
      throw new Error("Invalid biome index run.");
    }
    col += count;
    if (col === coverage.width) { col = 0; row++; }
  }
  if (col !== 0 || row !== coverage.height) throw new Error("Incomplete biome index.");
  return { coverage, dimension, runs };
}

/**
 * Finds the true Euclidean minimum among the indexed sample points for EVERY
 * biome in one pass. An entire horizontal run needs only its nearest column,
 * so picking more biomes does not trigger more scans or block map panning.
 * This is not a claim about an exact biome boundary between samples.
 * @param {BiomeIndex} index
 * @param {{x:number,z:number}} origin
 * @returns {NearestBiome[]}
 */
export function findNearestBiomes(index, origin) {
  if (!Number.isFinite(origin.x) || !Number.isFinite(origin.z)) return [];
  const { minX, minZ, width, step } = index.coverage;
  const bestDistanceSquared = new Float64Array(256).fill(Infinity);
  const bestX = new Int32Array(256);
  const bestZ = new Int32Array(256);
  const nearestColumn = Math.round((origin.x - minX) / step);
  let col = 0;
  let row = 0;
  for (let offset = 0; offset < index.runs.length; offset += 3) {
    const biomeId = index.runs[offset];
    const count = index.runs[offset + 1] | (index.runs[offset + 2] << 8);
    const x = minX + Math.min(col + count - 1, Math.max(col, nearestColumn)) * step;
    const z = minZ + row * step;
    const distanceSquared = (x - origin.x) ** 2 + (z - origin.z) ** 2;
    if (distanceSquared < bestDistanceSquared[biomeId]) {
      bestDistanceSquared[biomeId] = distanceSquared;
      bestX[biomeId] = x;
      bestZ[biomeId] = z;
    }
    col += count;
    if (col === width) { col = 0; row++; }
  }
  return Array.from(bestDistanceSquared, (value, biomeId) => ({
    biomeId, x: bestX[biomeId], z: bestZ[biomeId], distance: Math.sqrt(value),
  })).filter((result) => Number.isFinite(result.distance)).sort((a, b) => a.distance - b.distance || a.biomeId - b.biomeId);
}

/**
 * Results beyond this radius may have a closer match outside the mapped area.
 * @param {BiomeCoverage} coverage
 * @param {{x:number,z:number}} origin
 */
export function distanceToCoverageEdge(coverage, origin) {
  return Math.max(0, Math.min(origin.x - coverage.minX, origin.z - coverage.minZ,
    coverage.minX + (coverage.width - 1) * coverage.step - origin.x,
    coverage.minZ + (coverage.height - 1) * coverage.step - origin.z));
}
