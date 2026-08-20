import assert from "node:assert/strict";
import test from "node:test";

const siteTitle = /<title>Pelmeniicc Personal Wiki<\/title>/i;
const siteDescription = /<meta(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["']Personal technical wiki and BMW E91 ownership system\.["'])[^>]*>/i;

test("renders the retained wiki shell and production metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, siteTitle);
  assert.match(html, siteDescription);
  assert.match(html, /pelmeniicc-personal-wiki\.html/);

  const vehicleResponse = await worker.fetch(new Request("http://localhost/api/bmw/vehicle"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(vehicleResponse.status, 200);
  const { vehicle } = await vehicleResponse.json();
  assert.equal(vehicle.vin, "WBAVU31090KY01909");
  assert.equal(vehicle.exactProductionDate, "2005-10-06");
  assert.ok(vehicle.factoryOptionCodes.includes("S522"));
  assert.ok(vehicle.factoryOptionCodes.includes("S200"));

  const partsResponse = await worker.fetch(new Request("http://localhost/api/bmw/parts?limit=100"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(partsResponse.status, 200);
  const { parts } = await partsResponse.json();
  assert.equal(parts.length, 20);
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").compatibility, "Confirmed");
  assert.equal(parts.find((part) => part.id === "rear-model-badge").compatibility, "Not Compatible");
  assert.equal(parts.find((part) => part.id === "rear-shock-m-sport").saEvaluation.matched[0], "S226");
  assert.equal(parts.find((part) => part.id === "headlight-washer-cover-right-m-sport").compatibility, "Not Compatible");
});
