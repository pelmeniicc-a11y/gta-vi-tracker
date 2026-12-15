"use client";

const assemblies = [
  {
    title: "EGR + vacuum control",
    path: "3D engine bay → EGR circuit → exact OEM record",
    items: [
      ["EGR valve · S200", "egr-valve-s200", "11_3327 · 14"],
      ["EGR cooler", "egr-cooler", "11_3597 · 01"],
      ["EGR cooler pipe", "egr-cooler-pipe", "11_3597 · 06"],
      ["EGR thermostat", "egr-thermostat", "11_3597 · 08"],
      ["EGR pressure converter", "egr-pressure-converter", "11_3659 · 01"],
      ["Black vacuum hose", "egr-vacuum-hose-black", "11_3659 · 05"],
      ["Blue vacuum hose", "egr-vacuum-hose-blue", "11_3659 · 06"],
      ["Vacuum caps", "egr-vacuum-cap", "11_3659 · 07"],
    ],
  },
  {
    title: "Turbo exhaust side",
    path: "Exhaust manifold → turbo/actuator → S200 DPF inlet",
    items: [
      ["Exhaust manifold", "exhaust-manifold", "11_3329 · 01"],
      ["Metal gaskets · qty 2", "exhaust-manifold-gasket-metal", "11_3329 · 02"],
      ["M47N2 turbocharger", "turbocharger-m47n2", "11_3667 · 01"],
      ["Integral electronic actuator", "turbo-actuator-integral", "11_3667 · 01 integral"],
      ["Turbo support", "turbo-support", "11_3667 · 04"],
      ["Turbo-area heat shield", "turbo-area-heat-shield", "51_5857 · 02"],
      ["DPF inlet clamp", "dpf-vband-clamp", "18_0591 · 02"],
      ["DPF inlet gasket", "dpf-inlet-gasket", "18_0591 · with 02"],
    ],
  },
  {
    title: "S200 DPF + sensors",
    path: "3D exhaust path → filter → sensors → mounts",
    items: [
      ["S200 DPF assembly", "dpf-assembly", "18_0591 · 01"],
      ["Pressure sensor", "dpf-pressure-sensor", "18_0785 · 05"],
      ["Pressure hose · LHD", "dpf-pressure-hose", "18_0785 · 07"],
      ["Temperature sensor", "exhaust-temperature-sensor", "18_0785 · 01"],
      ["Second EGT · L=110", "dpf-temperature-sensor-110", "18_0785 · 08"],
      ["Oxygen sensor", "dpf-oxygen-sensor", "18_0785 · 03"],
      ["S200 outlet clamp", "dpf-outlet-clamp", "18_0591 · 04"],
      ["Holder + brace", "dpf-front-holder", "18_0591 · 05–08"],
    ],
  },
  {
    title: "Front axle · S226",
    path: "3D front axle → sports strut and wheel location",
    items: [
      ["Left S226 strut", "front-s226-strut-left", "31_0735 · 01"],
      ["Right S226 strut", "front-s226-strut-right", "31_0735 · 01"],
      ["VIN spring selection", "front-spring-selection-s226", "31_0716 · spring table"],
      ["Guide support", "front-s226-top-mount", "31_0716 · 01"],
      ["Bump stop", "front-s226-bump-stop", "31_0716 · 10"],
      ["Left tension strut", "front-tension-strut-left", "31_0715 · 09"],
      ["Left wishbone", "front-wishbone-left", "31_0715 · 14"],
      ["S226 anti-roll bar", "front-stabilizer-s226", "31_0728 · 01"],
    ],
  },
  {
    title: "Rear axle · S226/S402",
    path: "3D rear axle → Touring spring, damper and multi-link",
    items: [
      ["S226 rear damper", "rear-shock-m-sport", "33_1283 · 02"],
      ["VIN spring selection", "rear-spring-selection-s226", "33_1283 · spring table"],
      ["Shock mounts", "rear-shock-upper-mount", "33_1283 · 07"],
      ["Trailing arm kit", "rear-trailing-arm-kit", "33_1230 · 11"],
      ["Track-control arm kit", "rear-track-control-arm-kit", "33_1230 · 14"],
      ["Wishbone kit", "rear-wishbone-kit", "33_1230 · 18"],
      ["14 mm anti-roll bar", "rear-stabilizer-s226-s402", "33_1280 · 01"],
      ["14 mm mounting", "rear-stabilizer-bushing-14mm", "33_1280 · 02"],
    ],
  },
  {
    title: "Shared VU31 chassis",
    path: "Carrier → side-specific arms → wheel carrier",
    items: [
      ["Front axle support", "front-axle-support", "31_0715 · 01"],
      ["Left tension strut", "front-tension-strut-left", "31_0715 · 09"],
      ["Right tension strut", "front-tension-strut-right", "31_0715 · 09"],
      ["Left wishbone", "front-wishbone-left", "31_0715 · 14"],
      ["Right wishbone", "front-wishbone-right", "31_0715 · 14"],
      ["Rear axle carrier", "rear-axle-carrier", "33_1229 · 01 · VIN check"],
      ["Left wheel carrier", "rear-wheel-carrier-left", "33_1230 · 01"],
      ["Right wheel carrier", "rear-wheel-carrier-right", "33_1230 · 01"],
    ],
  },
  {
    title: "LHD hydraulic steering",
    path: "3D front axle → column → rack → linkage → hydraulics",
    items: [
      ["Upper column selection", "upper-steering-column-lhd", "32_1515 · 01 · verify"],
      ["Lower steering shaft", "lower-steering-shaft-lhd", "32_1516 · 01"],
      ["Hydraulic steering rack", "steering-rack-zf-lhd", "32_1509 · 01"],
      ["Left tie rod", "tie-rod-left-zf", "32_1510 · 04"],
      ["Left track-rod end", "outer-tie-rod-end-left", "32_1510 · 05"],
      ["Hydraulic pump", "power-steering-pump", "32_1512 · 01"],
      ["CHF 11.S reservoir", "power-steering-reservoir", "32_1514 · 01"],
      ["LHD expansion hose", "power-steering-expansion-hose-lhd", "32_1576 · 03"],
      ["LHD return pipe", "power-steering-return-line-selection", "32_1576 · 09"],
    ],
  },
  {
    title: "Wheel hubs & bearings",
    path: "3D wheel → wheel removed → carrier → hub → bearing",
    items: [
      ["Front carrier · left", "front-steering-knuckle-left", "31_0735 · 02"],
      ["Front carrier · right", "front-steering-knuckle-right", "31_0735 · 02"],
      ["Front hub with bearing", "front-wheel-hub-bearing", "31_0735 · 05"],
      ["Front DSC sensor", "front-wheel-speed-sensor", "31_0735 · 07"],
      ["Rear drive flange", "rear-drive-flange-hub", "33_1231 · 01"],
      ["Rear bearing · 45×85×41", "rear-wheel-bearing-record", "33_1231 · 02"],
      ["Rear lock ring", "rear-wheel-bearing-lock-ring", "33_1231 · 03"],
      ["Rear axle nut", "rear-axle-collar-nut", "33_1231 · 04"],
    ],
  },
  {
    title: "Manual propeller shaft",
    path: "Manual gearbox → front coupling → centre support → rear coupling",
    items: [
      ["Manual shaft · 1516 mm", "manual-propeller-shaft-1516", "26_0216 · 01"],
      ["Front flex-disc selection", "front-flex-disc-selection", "26_0218 · 01 · verify"],
      ["Front centering selection", "front-centering-sleeve-selection", "26_0218 · 02 · verify"],
      ["Damper ring · 34/30", "propeller-shaft-damper-ring", "26_0218 · 05"],
      ["Aluminium centre mount", "propeller-shaft-center-mount", "26_0218 · 07"],
      ["Centre bearing · 55×30", "propeller-shaft-center-bearing", "26_0218 · 08"],
      ["Rear flex disc · 96/M10", "rear-differential-flex-disc", "26_0218 · 10"],
      ["Rear hard centering sleeve", "rear-flex-disc-centering-sleeve", "26_0218 · 11"],
    ],
  },
  {
    title: "Rear final drive",
    path: "Rear coupling → differential candidate → outputs → rear hubs",
    items: [
      ["I=3.15 differential candidate", "differential-assembly-i315-selection", "33_1294 · 01 · verify"],
      ["Damper bracket", "differential-mount-bracket", "33_1294 · 04"],
      ["M14 threaded bush", "differential-threaded-bush", "33_1294 · 05"],
      ["M14 collar screw", "differential-collar-screw", "33_1294 · 06"],
      ["Tuned absorber selection", "differential-vibration-absorber-selection", "33_1294 · 07 · verify"],
      ["Output shaft seal", "differential-output-shaft-seal", "33_1294 · 11"],
      ["Output drive flange · pair", "differential-output-flange", "33_1294 · 12"],
      ["Fill/drain/breather selection", "differential-plugs-breather-selection", "not separately shown"],
    ],
  },
  {
    title: "Clutch & flywheel",
    path: "M47N2 crankshaft → flywheel → matched clutch set → release module",
    items: [
      ["Dual-mass flywheel", "dual-mass-flywheel", "11_3533 · 01"],
      ["Pilot bearing · 15×24×26", "flywheel-pilot-bearing", "11_3533 · 02"],
      ["240 mm BMW clutch set", "clutch-kit-240mm", "21_0234 · 01"],
      ["Friction disc · set constituent", "clutch-disc-integral", "21_0234 · 01 integral"],
      ["Pressure plate · set constituent", "clutch-pressure-plate-integral", "21_0234 · 01 integral"],
      ["Release module", "clutch-release-module", "21_0234 · 03"],
      ["Release ball pin", "clutch-ball-pin", "21_0234 · 05"],
      ["Release spring clip", "clutch-spring-clip", "21_0234 · 06"],
    ],
  },
  {
    title: "GS6-37DZ & shift linkage",
    path: "Cabin gear lever → selector linkage → THES gearbox → propeller shaft",
    items: [
      ["Manual gear lever", "manual-shift-lever", "25_0387 · 06"],
      ["Lever bearing cup", "gearshift-lever-bearing", "25_0387 · 07"],
      ["Selector rod with joint", "selector-rod-with-joint", "25_0387 · 09"],
      ["Reinforced carrier arm", "gearshift-carrier-arm", "25_0387 · 01"],
      ["GS6-37DZ-THES gearbox", "manual-gearbox-gs6-37dz-thes", "23_0918 · 01"],
      ["Input guide tube", "gearbox-input-guide-tube", "23_1053 · 01"],
      ["Input seal · 35×64×9", "gearbox-input-shaft-seal", "23_1053 · 03"],
      ["Reverse-light switch", "gearbox-reversing-light-switch", "23_1053 · 12"],
    ],
  },
  {
    title: "LHD clutch hydraulics",
    path: "Clutch pedal → master cylinder → LHD line → slave cylinder",
    items: [
      ["LHD master cylinder", "clutch-master-cylinder-lhd", "21_0208 · 01"],
      ["LHD combined pressure line", "clutch-hydraulic-line-lhd", "21_0208 · 10"],
      ["Line bracket", "clutch-line-bracket", "21_0208 · 11"],
      ["Rigid clutch pipe", "clutch-line-pipe", "21_0208 · 14"],
      ["Slave cylinder · 22.20 mm", "clutch-slave-cylinder", "21_0208 · 15"],
      ["Connector repair set", "clutch-line-connector-kit", "21_0208 · 19"],
    ],
  },
  {
    title: "Power & engine management",
    path: "SB080 battery → fused distribution → starter/alternator → DDE and glow control",
    items: [
      ["Factory 80 Ah specification", "factory-battery-80ah", "61_1986 · 01 · SB080"],
      ["Rear power distribution", "rear-power-distribution-box", "61_1946 · 03"],
      ["Battery safety terminal", "battery-safety-terminal", "61_1946 · 04"],
      ["Starter motor", "starter-motor-m47n2", "12_1165 · 01"],
      ["Alternator branch", "alternator-selection-pre-2006-11", "12_1198 · 01 · verify"],
      ["DDE basic control unit", "dde-basic-control-unit", "13_0966 · 01"],
      ["Glow-plug controller", "glow-control-unit", "12_1166 · 02"],
    ],
  },
  {
    title: "S522 / S508 / S676 equipment",
    path: "Early lighting control → xenon → PDC → Professional/HiFi audio",
    items: [
      ["Early non-AHL footwell module", "early-footwell-module-non-ahl", "61_2094 · 01"],
      ["Left S522 ZKW headlamp", "xenon-headlamp-left", "63_0907 · 01"],
      ["D1 xenon bulb", "xenon-bulb-d1", "63_0918 · 01"],
      ["Xenon ballast", "xenon-ballast-control-unit", "63_0918 · 08"],
      ["A22 PDC sensors · eight", "pdc-sensor-a22", "66_0229 · 01"],
      ["S508 PDC module", "pdc-control-unit-s508", "66_0117 · 01"],
      ["S676 HiFi amplifier", "hifi-amplifier-s676", "65_1524 · 01"],
    ],
  },
  {
    title: "S534 automatic climate",
    path: "Compressor → condenser/drier → metering/evaporator → blower → early IHKA",
    items: [
      ["A/C compressor", "ac-compressor-s534", "64_1447 · 01"],
      ["Condenser with drier", "ac-condenser-with-drier", "64_1429 · 01"],
      ["Pressure sensor", "ac-pressure-sensor", "64_1431 · 11"],
      ["Expansion valve", "ac-expansion-valve", "64_1439 · 01"],
      ["Evaporator selection", "ac-evaporator-manufacturer-selection", "64_1439 · 03 · verify"],
      ["Blower unit", "blower-unit", "64_1454 · 01"],
      ["Final-stage regulator", "blower-final-stage-regulator", "64_1454 · 02"],
      ["Early IHKA control", "ihka-control-unit-early-s534", "64_1443 · 01"],
    ],
  },
  {
    title: "S522 automatic levelling",
    path: "Front/right + rear/left suspension inputs → early xenon aim control",
    items: [
      ["Front-right level sensor", "xenon-level-sensor-front-right", "31_0697 · 01"],
      ["Front regulating rod", "xenon-level-link-front-right", "31_0697 · 04"],
      ["Rear-left level sensor", "xenon-level-sensor-rear-left", "31_0697 · 06"],
      ["Early non-AHL control", "early-footwell-module-non-ahl", "61_2094 · 01"],
      ["Left xenon headlamp", "xenon-headlamp-left", "63_0907 · 01"],
    ],
  },
  {
    title: "S313 / S494 / S402 electrical",
    path: "Doors, seats and roof → option-filtered electrical service records",
    items: [
      ["Left folding mirror · LHD", "folding-mirror-left-s313", "51_5833 · 01"],
      ["Right folding mirror · LHD", "folding-mirror-right-s313", "51_5833 · 01"],
      ["LIN adjustment drives", "mirror-lin-drive", "51_5833 · 05"],
      ["Leather sport-seat heater", "heated-seat-element-selection-s494", "52_3712 · verify"],
      ["Panorama roof drive", "panorama-roof-drive-s402", "54_0354 · 13"],
      ["Roof switch colour", "panorama-roof-switch-selection", "61_1975 · 01 · verify"],
    ],
  },
  {
    title: "S534 sensing & air distribution",
    path: "Environmental inputs → IHKA → flap control → filtered cabin air",
    items: [
      ["AUC air-quality sensor", "auc-air-quality-sensor", "64_1433 · 01"],
      ["Solar sensor", "hvac-solar-sensor", "64_1434 · 01"],
      ["Condensation sensor", "windscreen-condensation-sensor", "64_1438 · 01"],
      ["Air-flap actuator", "hvac-air-flap-actuator", "64_1454 · 01"],
      ["Microfilter lower housing", "microfilter-housing-lower", "64_1428 · 02"],
      ["Microfilter upper housing", "microfilter-housing-upper", "64_1428 · 03"],
    ],
  },
  {
    title: "E91 Touring rear doors",
    path: "Transparent door → regulator → motor → exact side-specific service part",
    items: [
      ["Left rear regulator", "rear-window-lifter-left", "51_5731 · 01"],
      ["Left rear motor", "rear-window-motor-left", "51_5731 · 02"],
      ["Right rear regulator", "rear-window-lifter-right", "51_5731 · 01"],
      ["Right rear motor", "rear-window-motor-right", "51_5731 · 02"],
    ],
  },
  {
    title: "Touring tailgate closing",
    path: "Rear cutaway → exterior release → lock striker → emergency release",
    items: [
      ["Exterior pushbutton", "tailgate-pushbutton", "41_1689 · 01"],
      ["Lock striker", "tailgate-striker", "41_1689 · 03"],
      ["Emergency cable", "tailgate-emergency-bowden-cable", "41_1689 · 07"],
    ],
  },
  {
    title: "S402 panorama roof mechanical",
    path: "Roof cutaway → glass/seals → wind control → frame drainage",
    items: [
      ["Front glass cover", "panorama-roof-front-glass-s402", "54_0355 · 01"],
      ["Rear cover gasket", "panorama-roof-rear-cover-gasket", "54_0355 · 03"],
      ["Wind deflector", "panorama-roof-wind-deflector", "54_0355 · 05"],
      ["Frame seal · 4300 mm", "panorama-roof-frame-seal", "54_0354 · 01"],
      ["Drain valve", "panorama-roof-drain-valve", "54_0354 · 04"],
      ["Drain rubber boot", "panorama-roof-drain-rubber-boot", "54_0354 · 04"],
    ],
  },
] as const;

export function AssemblyNavigator({ onPart }: { onPart: (id: string) => void }) {
  return (
    <section className="assembly-navigator">
      <div className="section-title">
        <div><span className="eyebrow">Database-connected assembly paths</span><h3>Technical assembly navigator</h3></div>
        <span>Original schematics · no copied diagrams</span>
      </div>
      <div className="assembly-columns">
        {assemblies.map((assembly) => (
          <article key={assembly.title}>
            <header><strong>{assembly.title}</strong><span>{assembly.path}</span></header>
            <div className="assembly-flow">
              {assembly.items.map(([label, id, position], index) => (
                <div key={id}>
                  {index > 0 && <i aria-hidden="true">↓</i>}
                  <button onClick={() => onPart(id)}><strong>{label}</strong><span>{position}</span></button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
