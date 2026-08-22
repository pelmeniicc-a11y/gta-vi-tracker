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

  const bmwPageResponse = await worker.fetch(new Request("http://localhost/bmw", { headers: { accept: "text/html" } }), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(bmwPageResponse.status, 200);
  const bmwHtml = await bmwPageResponse.text();
  assert.match(bmwHtml, /BMW catalogue groups/);
  assert.match(bmwHtml, /Technical assembly navigator/);
  assert.match(bmwHtml, /<strong>230<\/strong>/);
  assert.match(bmwHtml, /real component records/);
  assert.match(bmwHtml, /VU31 · S226 front and rear chassis/);
  assert.match(bmwHtml, /VU31 · front, rear and parking brakes/);
  assert.match(bmwHtml, /VU31 · LHD hydraulic steering/);
  assert.match(bmwHtml, /VU31 · wheel hubs and bearings/);
  assert.match(bmwHtml, /VU31 · manual propeller shaft and rear final drive/);
  assert.match(bmwHtml, /Hub &amp; bearing/);
  assert.match(bmwHtml, /Front steering/);
  assert.match(bmwHtml, /Drivetrain path/);
  assert.match(bmwHtml, /Clutch &amp; gearbox/);
  assert.match(bmwHtml, /VU31 · clutch, GS6-37DZ and gearshift linkage/);
  assert.match(bmwHtml, /Technical views/);
  assert.match(bmwHtml, /EGR \+ vacuum control/);
  assert.match(bmwHtml, /Turbo exhaust side/);
  assert.match(bmwHtml, /S200 DPF \+ sensors/);
  assert.match(bmwHtml, /Manual propeller shaft/);
  assert.match(bmwHtml, /Rear final drive/);
  assert.match(bmwHtml, /Clutch &amp; flywheel/);
  assert.match(bmwHtml, /GS6-37DZ &amp; shift linkage/);
  assert.match(bmwHtml, /LHD clutch hydraulics/);

  const vehicleResponse = await worker.fetch(new Request("http://localhost/api/bmw/vehicle"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(vehicleResponse.status, 200);
  const { vehicle } = await vehicleResponse.json();
  assert.equal(vehicle.vin, "WBAVU31090KY01909");
  assert.equal(vehicle.exactProductionDate, "2005-10-06");
  assert.ok(vehicle.factoryOptionCodes.includes("S522"));
  assert.ok(vehicle.factoryOptionCodes.includes("S200"));

  const partsResponse = await worker.fetch(new Request("http://localhost/api/bmw/parts?limit=200"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(partsResponse.status, 200);
  const { parts } = await partsResponse.json();
  assert.equal(parts.length, 230);
  assert.equal(new Set(parts.map((part) => part.id)).size, parts.length);
  const componentIds = new Set(parts.map((part) => part.id));
  for (const part of parts) {
    for (const relatedId of part.relatedPartIds) assert.ok(componentIds.has(relatedId), `${part.id} links missing component ${relatedId}`);
  }
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").compatibility, "Confirmed");
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").catalogue[0].groupCode, "18");
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").catalogue[0].diagramId, "18_0785");
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").catalogue[0].position, "5");
  assert.equal(parts.find((part) => part.id === "dpf-pressure-sensor").mesh.regionId, "dpf-pressure-sensor");
  assert.deepEqual(parts.find((part) => part.id === "dpf-pressure-sensor").oem.map((number) => number.number), ["13627789219", "13627805152"]);
  assert.equal(parts.find((part) => part.id === "dpf-assembly").oem.find((number) => number.role === "current").number, "18307798307");
  assert.equal(parts.find((part) => part.id === "dpf-assembly").catalogue[0].diagramId, "18_0591");
  assert.equal(parts.find((part) => part.id === "dpf-assembly").catalogue[0].position, "1");
  assert.deepEqual(parts.find((part) => part.id === "dpf-assembly").saEvaluation.matched, ["S200"]);
  assert.equal(parts.find((part) => part.id === "dpf-assembly").mesh.regionId, "dpf-filter");
  assert.equal(parts.find((part) => part.id === "egr-valve-s200").oem.find((number) => number.role === "previous").number, "11717793484");
  assert.equal(parts.find((part) => part.id === "egr-valve-s200").oem.find((number) => number.role === "current").number, "11717804382");
  assert.deepEqual(parts.find((part) => part.id === "egr-valve-s200").saEvaluation.matched, ["S200"]);
  assert.deepEqual(parts.find((part) => part.id === "egr-valve-s200").saEvaluation.excludedPresent, []);
  assert.equal(parts.find((part) => part.id === "egr-cooler").catalogue[0].diagramId, "11_3597");
  assert.equal(parts.find((part) => part.id === "egr-cooler").mesh.regionId, "egr-cooler");
  assert.equal(parts.find((part) => part.id === "exhaust-manifold").catalogue[0].position, "1");
  assert.equal(parts.find((part) => part.id === "exhaust-manifold-gasket-metal").quantity, 2);
  assert.equal(parts.find((part) => part.id === "egr-manifold-gasket").name, "Turbo-to-exhaust-manifold asbestos-free gasket");
  assert.equal(parts.find((part) => part.id === "exhaust-temperature-sensor").oem.find((number) => number.role === "current").number, "13627809152");
  const egrPressureConverter = parts.find((part) => part.id === "egr-pressure-converter");
  assert.deepEqual(egrPressureConverter.oem.map((number) => number.number), ["11742247906", "11747796634"]);
  assert.equal(egrPressureConverter.catalogue[0].diagramId, "11_3659");
  assert.equal(egrPressureConverter.catalogue[0].position, "1");
  assert.equal(egrPressureConverter.mesh.regionId, "egr-vacuum-control");
  const turbocharger = parts.find((part) => part.id === "turbocharger-m47n2");
  assert.equal(turbocharger.oem.find((number) => number.role === "current").number, "11652432660");
  assert.equal(turbocharger.catalogue[0].diagramId, "11_3667");
  assert.equal(turbocharger.catalogue[0].position, "1");
  assert.equal(turbocharger.mesh.regionId, "turbocharger");
  assert.match(parts.find((part) => part.id === "turbo-actuator-integral").technical["Standalone BMW service number"], /Not published/);
  assert.equal(parts.find((part) => part.id === "turbo-actuator-integral").compatibility, "VIN / Option Verification Required");
  assert.deepEqual(parts.find((part) => part.id === "turbo-mounting-screw").oem.map((number) => number.number), ["11652243402", "07145B5ABD4"]);
  const secondTemperatureSensor = parts.find((part) => part.id === "dpf-temperature-sensor-110");
  assert.deepEqual(secondTemperatureSensor.oem.map((number) => number.number), ["13627798486", "13627809157"]);
  assert.equal(secondTemperatureSensor.catalogue[0].position, "8");
  assert.deepEqual(secondTemperatureSensor.saEvaluation.matched, ["S200"]);
  const dpfOutletClamp = parts.find((part) => part.id === "dpf-outlet-clamp");
  assert.equal(dpfOutletClamp.oem[0].number, "18308506992");
  assert.equal(dpfOutletClamp.technical["Catalogue dimensions"], "66.6 × 31.8 mm");
  assert.equal(parts.find((part) => part.id === "dpf-inlet-gasket").oem[0].number, "18308518970");
  assert.equal(parts.find((part) => part.id === "dpf-front-holder").oem[0].number, "18207793211");
  assert.equal(parts.find((part) => part.id === "dpf-mounting-brace").mesh.regionId, "dpf-mounting");
  assert.equal(parts.find((part) => part.id === "intercooler-spring-clip").mesh.regionId, "charge-air-system");
  assert.equal(parts.find((part) => part.id === "front-wheel-speed-sensor").catalogue[0].position, "7");
  const frontDisc = parts.find((part) => part.id === "front-brake-disc-300x24");
  assert.equal(frontDisc.compatibility, "Confirmed");
  assert.equal(frontDisc.oem.find((number) => number.role === "current").number, "34116854998");
  assert.equal(frontDisc.catalogue[0].diagramId, "34_2249");
  assert.equal(frontDisc.catalogue[0].position, "2");
  assert.equal(frontDisc.technical.Diameter, "300 mm");
  assert.equal(frontDisc.mesh.regionId, "front-brake-disc");
  const frontWearSensor = parts.find((part) => part.id === "front-brake-pad-wear-sensor");
  assert.deepEqual(frontWearSensor.oem.map((number) => number.number), ["34356789439", "34356792559"]);
  assert.equal(frontWearSensor.catalogue[0].position, "14");
  const rearPads = parts.find((part) => part.id === "rear-brake-pad-kit");
  assert.deepEqual(rearPads.oem.map((number) => number.number), ["34216774692", "34216790761"]);
  assert.equal(rearPads.catalogue[0].diagramId, "34_1476");
  assert.equal(rearPads.catalogue[0].position, "11");
  const rearDisc = parts.find((part) => part.id === "rear-brake-disc-300x20-selection");
  assert.equal(rearDisc.compatibility, "VIN / Option Verification Required");
  assert.equal(rearDisc.technical["Minimum thickness"], "18.4 mm");
  assert.equal(rearDisc.catalogue[0].diagramId, "34_1478");
  const rearHose = parts.find((part) => part.id === "rear-brake-hose-caliper-lhd");
  assert.equal(rearHose.compatibility, "Confirmed");
  assert.equal(rearHose.oem[0].number, "34306792253");
  assert.equal(rearHose.catalogue[0].position, "11");
  const parkingShoes = parts.find((part) => part.id === "parking-brake-shoe-kit");
  assert.equal(parkingShoes.oem[0].number, "34416761292");
  assert.equal(parkingShoes.catalogue[0].diagramId, "34_1485");
  assert.equal(parkingShoes.catalogue[0].position, "5");
  assert.equal(parts.find((part) => part.id === "intake-throttle-gasket-without-dpf").compatibility, "Not Compatible");
  assert.deepEqual(parts.find((part) => part.id === "intake-throttle-gasket-without-dpf").saEvaluation.excludedPresent, ["S200"]);
  assert.equal(parts.find((part) => part.id === "rear-model-badge").compatibility, "Not Compatible");
  assert.equal(parts.find((part) => part.id === "rear-shock-m-sport").saEvaluation.matched[0], "S226");
  assert.equal(parts.find((part) => part.id === "headlight-washer-cover-right-m-sport").compatibility, "Not Compatible");
  assert.equal(parts.find((part) => part.id === "radiator-main").oem.find((number) => number.role === "current").number, "17117790297");
  assert.equal(parts.find((part) => part.id === "radiator-main").catalogue[0].diagramId, "17_0318");
  assert.equal(parts.find((part) => part.id === "radiator-main").catalogue[0].position, "1");
  assert.deepEqual(parts.find((part) => part.id === "radiator-main").saEvaluation.matched.sort(), ["S200", "S534"]);
  assert.equal(parts.find((part) => part.id === "cooling-fan-600w").oem.find((number) => number.role === "current").number, "17425A3F108");
  assert.equal(parts.find((part) => part.id === "cooling-fan-600w").mesh.regionId, "cooling-fan");
  assert.equal(parts.find((part) => part.id === "expansion-tank").catalogue[0].diagramId, "17_0347");
  assert.equal(parts.find((part) => part.id === "expansion-tank").catalogue[0].position, "12");
  assert.equal(parts.find((part) => part.id === "water-pump-mechanical").catalogue[0].position, "1");
  assert.equal(parts.find((part) => part.id === "lower-radiator-hose").oem[0].number, "17127789721");
  const frontStrutLeft = parts.find((part) => part.id === "front-s226-strut-left");
  assert.equal(frontStrutLeft.compatibility, "Confirmed");
  assert.deepEqual(frontStrutLeft.saEvaluation.matched, ["S226"]);
  assert.deepEqual(frontStrutLeft.oem.map((number) => number.number), ["31316768223", "31316772923", "31316786015"]);
  assert.equal(frontStrutLeft.catalogue[0].diagramId, "31_0735");
  assert.equal(frontStrutLeft.catalogue[0].position, "1");
  assert.equal(frontStrutLeft.mesh.regionId, "front-strut-left");
  const frontStabilizer = parts.find((part) => part.id === "front-stabilizer-s226");
  assert.equal(frontStabilizer.compatibility, "Confirmed");
  assert.deepEqual(frontStabilizer.oem.map((number) => number.number), ["31356766288", "31356793312"]);
  assert.deepEqual(frontStabilizer.saEvaluation.matched, ["S226"]);
  assert.deepEqual(frontStabilizer.saEvaluation.excludedPresent, []);
  assert.equal(frontStabilizer.catalogue[0].diagramId, "31_0728");
  const rearStabilizer = parts.find((part) => part.id === "rear-stabilizer-s226-s402");
  assert.equal(rearStabilizer.compatibility, "Confirmed");
  assert.deepEqual(rearStabilizer.saEvaluation.matched.sort(), ["S226", "S402"]);
  assert.equal(rearStabilizer.technical.Diameter, "14 mm");
  assert.equal(rearStabilizer.catalogue[0].diagramId, "33_1280");
  assert.equal(rearStabilizer.catalogue[0].position, "1");
  assert.equal(rearStabilizer.mesh.regionId, "rear-stabilizer");
  const frontSpringSelection = parts.find((part) => part.id === "front-spring-selection-s226");
  assert.equal(frontSpringSelection.oem.length, 0);
  assert.equal(frontSpringSelection.compatibility, "VIN / Option Verification Required");
  assert.equal(frontSpringSelection.catalogue[0].position, "Spring table");
  const rearBumpStop = parts.find((part) => part.id === "rear-bump-stop");
  assert.equal(rearBumpStop.compatibility, "Very Likely");
  assert.deepEqual(rearBumpStop.saEvaluation.matched, ["S226"]);
  const steeringRack = parts.find((part) => part.id === "steering-rack-zf-lhd");
  assert.equal(steeringRack.compatibility, "Confirmed");
  assert.deepEqual(steeringRack.oem.map((number) => number.number), ["32106777463", "32105A38E98"]);
  assert.equal(steeringRack.catalogue[0].diagramId, "32_1509");
  assert.equal(steeringRack.catalogue[0].position, "1");
  assert.equal(steeringRack.mesh.regionId, "steering-rack-housing");
  assert.equal(parts.find((part) => part.id === "tie-rod-left-zf").oem[0].number, "32106765235");
  assert.equal(parts.find((part) => part.id === "tie-rod-right-zf").oem[0].number, "32106765236");
  assert.equal(parts.find((part) => part.id === "lower-steering-shaft-lhd").oem[0].number, "32306769157");
  assert.equal(parts.find((part) => part.id === "power-steering-pump").catalogue[0].diagramId, "32_1512");
  assert.equal(parts.find((part) => part.id === "power-steering-reservoir").technical.Fluid, "CHF 11.S");
  assert.equal(parts.find((part) => part.id === "power-steering-expansion-hose-lhd").mesh.regionId, "power-steering-pressure-hose");
  assert.equal(parts.find((part) => part.id === "power-steering-cooler-loop").oem[0].number, "17117522050");
  assert.equal(parts.find((part) => part.id === "upper-steering-column-lhd").compatibility, "VIN / Option Verification Required");
  const lhdReturnPipe = parts.find((part) => part.id === "power-steering-return-line-selection");
  assert.equal(lhdReturnPipe.compatibility, "Confirmed");
  assert.deepEqual(lhdReturnPipe.oem.map((number) => number.number), ["32416796350"]);
  assert.doesNotMatch(JSON.stringify(lhdReturnPipe.oem), /32416796352/);
  assert.equal(lhdReturnPipe.catalogue[0].position, "9");
  assert.equal(parts.find((part) => part.id === "steering-column-asa-bolt").oem.find((number) => number.role === "current").number, "32306783165");
  assert.equal(parts.find((part) => part.id === "power-steering-banjo-check-bolt").technical.Thread, "M14×1.5");
  assert.equal(parts.find((part) => part.id === "power-steering-pump-pulley").technical.Diameter, "138.3 mm");
  const frontHubBearing = parts.find((part) => part.id === "front-wheel-hub-bearing");
  assert.equal(frontHubBearing.compatibility, "Confirmed");
  assert.equal(frontHubBearing.oem[0].number, "31216765157");
  assert.equal(frontHubBearing.catalogue[0].diagramId, "31_0735");
  assert.equal(frontHubBearing.catalogue[0].position, "5");
  assert.equal(frontHubBearing.mesh.regionId, "front-wheel-bearing-left");
  assert.equal(parts.find((part) => part.id === "front-steering-knuckle-left").oem[0].number, "31216793923");
  assert.equal(parts.find((part) => part.id === "front-steering-knuckle-right").oem[0].number, "31216793924");
  assert.equal(parts.find((part) => part.id === "front-wheel-speed-sensor").catalogue[0].diagramId, "31_0735");
  const rearBearing = parts.find((part) => part.id === "rear-wheel-bearing-record");
  assert.equal(rearBearing.oem[0].number, "33416775842");
  assert.equal(rearBearing.catalogue[0].diagramId, "33_1231");
  assert.equal(rearBearing.catalogue[0].position, "2");
  assert.equal(rearBearing.technical.Dimensions, "45×85×41 mm");
  assert.equal(parts.find((part) => part.id === "rear-drive-flange-hub").oem[0].number, "33416760058");
  assert.equal(parts.find((part) => part.id === "rear-wheel-bearing-lock-ring").catalogue[0].position, "3");
  assert.equal(parts.find((part) => part.id === "rear-axle-collar-nut").technical.Thread, "M27×1.5");
  const manualPropellerShaft = parts.find((part) => part.id === "manual-propeller-shaft-1516");
  assert.equal(manualPropellerShaft.compatibility, "Confirmed");
  assert.equal(manualPropellerShaft.oem[0].number, "26107527342");
  assert.equal(manualPropellerShaft.technical.Length, "1516 mm");
  assert.equal(manualPropellerShaft.catalogue[0].diagramId, "26_0216");
  assert.equal(manualPropellerShaft.catalogue[0].position, "1");
  assert.equal(manualPropellerShaft.mesh.regionId, "propeller-shaft");
  const automaticPropellerShaft = parts.find((part) => part.id === "automatic-propeller-shaft-excluded");
  assert.equal(automaticPropellerShaft.compatibility, "Not Compatible");
  assert.equal(automaticPropellerShaft.oem[0].number, "26107527339");
  assert.equal(automaticPropellerShaft.technical.Length, "1481 mm");
  const centreBearing = parts.find((part) => part.id === "propeller-shaft-center-bearing");
  assert.equal(centreBearing.oem[0].number, "26121225071");
  assert.equal(centreBearing.catalogue[0].position, "8");
  assert.equal(centreBearing.technical["Outer diameter"], "55 mm");
  const rearFlexDisc = parts.find((part) => part.id === "rear-differential-flex-disc");
  assert.equal(rearFlexDisc.oem[0].number, "26117527392");
  assert.equal(rearFlexDisc.catalogue[0].position, "10");
  assert.equal(rearFlexDisc.mesh.regionId, "differential-input-coupling");
  const differentialCandidate = parts.find((part) => part.id === "differential-assembly-i315-selection");
  assert.equal(differentialCandidate.compatibility, "VIN / Option Verification Required");
  assert.equal(differentialCandidate.oem[0].role, "alternative");
  assert.equal(differentialCandidate.oem[0].number, "33107591022");
  assert.equal(differentialCandidate.technical["Catalogue ratio candidate"], "3.15");
  assert.equal(differentialCandidate.catalogue[0].diagramId, "33_1294");
  assert.equal(differentialCandidate.catalogue[0].position, "1");
  const differentialOutput = parts.find((part) => part.id === "differential-output-flange");
  assert.equal(differentialOutput.oem[0].number, "33131428124");
  assert.equal(differentialOutput.quantity, 2);
  assert.equal(differentialOutput.catalogue[0].position, "12");
  assert.equal(parts.find((part) => part.id === "differential-output-shaft-seal").technical.Dimensions, "45×75×10 mm");
  assert.equal(parts.find((part) => part.id === "differential-input-flange-selection").oem.length, 0);
  assert.match(parts.find((part) => part.id === "differential-plugs-breather-selection").technical["Supplier matching"], /Disabled/);

  const clutchKit = parts.find((part) => part.id === "clutch-kit-240mm");
  assert.equal(clutchKit.compatibility, "Confirmed");
  assert.equal(clutchKit.oem[0].number, "21207626561");
  assert.equal(clutchKit.technical.Diameter, "240 mm");
  assert.equal(clutchKit.catalogue[0].diagramId, "21_0234");
  assert.equal(clutchKit.catalogue[0].position, "1");
  assert.equal(clutchKit.mesh.regionId, "clutch-assembly");
  assert.equal(parts.find((part) => part.id === "clutch-disc-integral").oem.length, 0);
  assert.match(parts.find((part) => part.id === "clutch-disc-integral").technical["Supplier matching"], /set number/);
  const dmf = parts.find((part) => part.id === "dual-mass-flywheel");
  assert.equal(dmf.oem[0].number, "21207565745");
  assert.equal(dmf.catalogue[0].diagramId, "11_3533");
  assert.equal(dmf.catalogue[0].position, "1");
  assert.equal(parts.find((part) => part.id === "flywheel-pilot-bearing").technical.Dimensions, "15×24×26 mm");
  const clutchMaster = parts.find((part) => part.id === "clutch-master-cylinder-lhd");
  assert.deepEqual(clutchMaster.oem.map((number) => number.number), ["21526773670", "21526879477"]);
  assert.equal(clutchMaster.catalogue[0].position, "1");
  const clutchLine = parts.find((part) => part.id === "clutch-hydraulic-line-lhd");
  assert.equal(clutchLine.oem[0].number, "21526864475");
  assert.doesNotMatch(JSON.stringify(clutchLine.oem), /21526864476/);
  assert.equal(clutchLine.catalogue[0].position, "10");
  assert.equal(parts.find((part) => part.id === "clutch-slave-cylinder").technical.Bore, "22.20 mm");
  const gearbox = parts.find((part) => part.id === "manual-gearbox-gs6-37dz-thes");
  assert.equal(gearbox.oem[0].number, "23007562730");
  assert.equal(gearbox.technical.Family, "GS6-37DZ");
  assert.equal(gearbox.technical.Variant, "THES");
  assert.equal(gearbox.catalogue[0].diagramId, "23_0918");
  assert.equal(gearbox.catalogue[0].position, "1");
  assert.doesNotMatch(JSON.stringify(gearbox.oem), /23007565194/);
  assert.equal(parts.find((part) => part.id === "gearbox-input-shaft-seal").technical.Dimensions, "35×64×9 mm");
  assert.equal(parts.find((part) => part.id === "gearbox-reversing-light-switch").technical.Thread, "M12×1.5");
  assert.equal(parts.find((part) => part.id === "gearbox-mount-rubber").oem[0].number, "22316799331");
  const shiftLever = parts.find((part) => part.id === "manual-shift-lever");
  assert.deepEqual(shiftLever.oem.map((number) => number.number), ["25117542200", "25117551645", "25117560914"]);
  assert.equal(shiftLever.catalogue[0].diagramId, "25_0387");
  assert.equal(shiftLever.catalogue[0].position, "6");
  assert.equal(parts.find((part) => part.id === "selector-rod-with-joint").catalogue[0].position, "9");
  assert.equal(parts.find((part) => part.id === "gearshift-rubber-boot").compatibility, "VIN / Option Verification Required");

  const catalogueSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=34_2249&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(catalogueSearch.status, 200);
  const catalogueParts = (await catalogueSearch.json()).parts;
  assert.ok(catalogueParts.some((part) => part.id === "front-brake-pad-wear-sensor"));

  const brakeSupersessionSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=34356789445&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(brakeSupersessionSearch.status, 200);
  const brakeSupersessionParts = (await brakeSupersessionSearch.json()).parts;
  assert.ok(brakeSupersessionParts.some((part) => part.id === "rear-brake-pad-wear-sensor"));

  const rackSupersessionSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=32106777463&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(rackSupersessionSearch.status, 200);
  const rackSupersessionParts = (await rackSupersessionSearch.json()).parts;
  assert.ok(rackSupersessionParts.some((part) => part.id === "steering-rack-zf-lhd"));

  const manualShaftSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=26107527342&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(manualShaftSearch.status, 200);
  assert.ok((await manualShaftSearch.json()).parts.some((part) => part.id === "manual-propeller-shaft-1516"));

  const hardSleeveSupersessionSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=26117526806&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(hardSleeveSupersessionSearch.status, 200);
  assert.ok((await hardSleeveSupersessionSearch.json()).parts.some((part) => part.id === "rear-flex-disc-centering-sleeve"));

  const supersessionSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=11517789014&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(supersessionSearch.status, 200);
  const supersessionParts = (await supersessionSearch.json()).parts;
  assert.ok(supersessionParts.some((part) => part.id === "main-thermostat"));

  const expansionTankSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=17137800291&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(expansionTankSearch.status, 200);
  const expansionTankParts = (await expansionTankSearch.json()).parts;
  assert.ok(expansionTankParts.some((part) => part.id === "expansion-tank"));

  const dpfHoseSupersessionSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=13627800380&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(dpfHoseSupersessionSearch.status, 200);
  const dpfHoseParts = (await dpfHoseSupersessionSearch.json()).parts;
  assert.ok(dpfHoseParts.some((part) => part.id === "dpf-pressure-hose"));

  const egrValveSearch = await worker.fetch(new Request("http://localhost/api/bmw/parts?q=11717793484&limit=20"), {}, { waitUntil() {}, passThroughOnException() {} });
  assert.equal(egrValveSearch.status, 200);
  const egrValveParts = (await egrValveSearch.json()).parts;
  assert.ok(egrValveParts.some((part) => part.id === "egr-valve-s200"));
});
