import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { BIOME_COVERAGE, BIOME_INDEX_WORLD, decodeBiomeIndex, distanceToCoverageEdge, findNearestBiomes } from "../app/minecraft/biome-search.mjs";
import { BIOMES, matchBiomes } from "../app/minecraft/biome-catalogue.ts";

function expand(index) {
  const raw = new Uint8Array(index.coverage.width * index.coverage.height);
  let position = 0;
  for (let i = 0; i < index.runs.length; i += 3) {
    const count = index.runs[i + 1] | index.runs[i + 2] << 8;
    raw.fill(index.runs[i], position, position + count);
    position += count;
  }
  return raw;
}

function bruteForce(raw, coverage, origin) {
  const minimums = new Float64Array(256).fill(Infinity);
  for (let i = 0; i < raw.length; i++) {
    const x = coverage.minX + (i % coverage.width) * coverage.step;
    const z = coverage.minZ + Math.floor(i / coverage.width) * coverage.step;
    minimums[raw[i]] = Math.min(minimums[raw[i]], (x - origin.x) ** 2 + (z - origin.z) ** 2);
  }
  return minimums;
}

test("seed stays text; biome aliases resolve to distinct, dimension-specific IDs", () => {
  assert.equal(BIOME_INDEX_WORLD.seed, "-764520313751052375");
  assert.equal(typeof BIOME_INDEX_WORLD.seed, "string");
  assert.equal(BigInt(BIOME_INDEX_WORLD.seed).toString(), BIOME_INDEX_WORLD.seed);
  assert.equal(new Set(BIOMES.map((biome) => `${biome.dimension}:${biome.id}`)).size, BIOMES.length);
  assert.deepEqual(matchBiomes("overworld", "dark oak").map((biome) => biome.id), [29]);
  assert.deepEqual(matchBiomes("overworld", " pale ").map((biome) => biome.id), [186]);
  assert.deepEqual(matchBiomes("overworld", "FLOWER FOREST").map((biome) => biome.id), [132]);
  assert.equal(matchBiomes("nether", "forest").length, 2);
  assert.equal(matchBiomes("end", "forest").length, 0);
  assert.equal(matchBiomes("overworld", "not-a-biome").length, 0);
});

for (const dimension of Object.keys(BIOME_COVERAGE)) {
  test(`${dimension}: all nearest results agree with a full sample scan, including negative and out-of-range origins`, async () => {
    const bytes = await readFile(new URL(`../public/minecraft-layers/${dimension}-biome-index.bin`, import.meta.url));
    const index = decodeBiomeIndex(bytes, dimension);
    const raw = expand(index);
    const provenance = JSON.parse(await readFile(new URL("../public/minecraft-layers/biome-index-source.json", import.meta.url), "utf8"));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), provenance.dimensions[dimension].sha256);
    assert.deepEqual([...new Set(raw)].sort((a, b) => a - b), BIOMES.filter((biome) => biome.dimension === dimension).map((biome) => biome.id).sort((a, b) => a - b));
    for (const origin of [{ x: -1932, z: -244 }, { x: 1471.5, z: -937.25 }, { x: 0, z: 0 }, { x: 25000, z: -25000 }]) {
      const results = findNearestBiomes(index, origin);
      const minimums = bruteForce(raw, index.coverage, origin);
      assert.equal(results.length, new Set(raw).size);
      for (const [i, result] of results.entries()) {
        const col = (result.x - index.coverage.minX) / index.coverage.step;
        const row = (result.z - index.coverage.minZ) / index.coverage.step;
        assert.ok(Number.isInteger(col) && col >= 0 && col < index.coverage.width);
        assert.ok(Number.isInteger(row) && row >= 0 && row < index.coverage.height);
        assert.equal(raw[row * index.coverage.width + col], result.biomeId);
        assert.equal(result.distance, Math.sqrt(minimums[result.biomeId]));
        if (i > 0) assert.ok(results[i - 1].distance <= result.distance);
      }
    }
    const firstId = raw[0];
    const atSample = findNearestBiomes(index, { x: index.coverage.minX, z: index.coverage.minZ });
    assert.equal(atSample.find((result) => result.biomeId === firstId).distance, 0);
    assert.equal(distanceToCoverageEdge(index.coverage, { x: 25000, z: -25000 }), 0);
    assert.ok(distanceToCoverageEdge(index.coverage, { x: 0, z: 0 }) > 0);
    assert.deepEqual(findNearestBiomes(index, { x: NaN, z: 0 }), []);
    assert.throws(() => decodeBiomeIndex(bytes.subarray(0, bytes.length - 1), dimension), /Truncated|Incomplete/);
    const otherDimension = dimension === "overworld" ? "nether" : "overworld";
    assert.throws(() => decodeBiomeIndex(bytes, otherDimension), /does not match/);
    const headerEnd = bytes.indexOf(10);
    const header = JSON.parse(bytes.subarray(0, headerEnd).toString());
    for (const patch of [{ seed: "-764520313751052400" }, { edition: "Bedrock Edition" }, { version: "1.21" }, { width: 1 }]) {
      const wrong = Buffer.concat([Buffer.from(JSON.stringify({ ...header, ...patch }) + "\n"), bytes.subarray(headerEnd + 1)]);
      assert.throws(() => decodeBiomeIndex(wrong, dimension), /does not match/);
    }
    const zeroRun = Buffer.from(bytes);
    zeroRun[headerEnd + 2] = 0;
    zeroRun[headerEnd + 3] = 0;
    assert.throws(() => decodeBiomeIndex(zeroRun, dimension), /Invalid biome index run/);
  });
}
