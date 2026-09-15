import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("End Ships preserve SeedLander's ship flags and city approach coordinates", () => {
  const record = JSON.parse(fs.readFileSync(new URL("../docs/end-ships-source.json", import.meta.url), "utf8"));
  const data = fs.readFileSync(new URL("../app/minecraft/end-ships.ts", import.meta.url), "utf8");
  const points = JSON.parse(data.match(/= (\[.*\]);/)[1]);
  assert.equal(record.seed, "-764520313751052375");
  assert.equal(record.edition, "java");
  assert.equal(record.version, "26.2");
  assert.equal(points.length, 19);
  assert.equal(new Set(points.map(String)).size, 19);
  assert.deepEqual(points, record.results.filter(r => r.hasShip).map(r => {
    assert.deepEqual(r.final, r.reported);
    return [r.final.x, r.final.z];
  }));
  assert(points.some(([x,z]) => x === 88 && z === 1032));
  assert(!points.some(([x,z]) => x === 1944 && z === 1000));
});
