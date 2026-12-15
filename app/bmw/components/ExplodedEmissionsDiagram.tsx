"use client";

const hotspots = [
  { n: "1", label: "Exhaust manifold", catalogue: "11_3329 · 01", x: 64, y: 132, part: "exhaust-manifold" },
  { n: "2", label: "Manifold metal gasket · qty 2", catalogue: "11_3329 · 02", x: 34, y: 132, part: "exhaust-manifold-gasket-metal" },
  { n: "3", label: "Turbo/manifold gasket", catalogue: "11_3329/11_3667 · 05/02", x: 107, y: 132, part: "egr-manifold-gasket" },
  { n: "4", label: "EGR cooler", catalogue: "11_3597 · 01", x: 158, y: 64, part: "egr-cooler" },
  { n: "5", label: "EGR cooler pipe", catalogue: "11_3597 · 06", x: 201, y: 43, part: "egr-cooler-pipe" },
  { n: "6", label: "Cooler mounting bolt", catalogue: "11_3597 · 04", x: 146, y: 34, part: "egr-cooler-mounting-bolt" },
  { n: "7", label: "Cooler-pipe O-ring", catalogue: "11_3597 · 10", x: 222, y: 58, part: "coolant-o-ring-19x2-5" },
  { n: "8", label: "EGR thermostat", catalogue: "11_3597 · 08", x: 197, y: 94, part: "egr-thermostat" },
  { n: "9", label: "EGR valve · S200", catalogue: "11_3327 · 14", x: 260, y: 74, part: "egr-valve-s200" },
  { n: "10", label: "Intake throttle · S200", catalogue: "11_3327 · 16", x: 305, y: 74, part: "intake-throttle-s200" },
  { n: "11", label: "Throttle O-ring", catalogue: "11_3327 · 17", x: 335, y: 74, part: "intake-throttle-o-ring" },
  { n: "12", label: "Intake vacuum actuator", catalogue: "11_3327 · 09", x: 270, y: 31, part: "intake-vacuum-actuator" },
  { n: "13", label: "Intake-flap electric vacuum valve", catalogue: "11_3327 · 11", x: 318, y: 28, part: "egr-vacuum-converter" },
  { n: "14", label: "White vacuum hose", catalogue: "11_3327 · 10", x: 352, y: 43, part: "vacuum-hose-white" },
  { n: "15", label: "Turbo/DPF inlet clamp", catalogue: "18_0591 · 02", x: 174, y: 190, part: "dpf-vband-clamp" },
  { n: "16", label: "DPF assembly · S200", catalogue: "18_0591 · 01", x: 294, y: 210, part: "dpf-assembly" },
  { n: "17", label: "S200 outlet clamp · 66.6 mm", catalogue: "18_0591 · 04", x: 391, y: 210, part: "dpf-outlet-clamp" },
  { n: "18", label: "DPF mounting brace", catalogue: "18_0591 · 07", x: 314, y: 262, part: "dpf-mounting-brace" },
  { n: "19", label: "Exhaust-temperature sensor", catalogue: "18_0785 · 01", x: 249, y: 175, part: "exhaust-temperature-sensor" },
  { n: "20", label: "Oxygen sensor 380 mm", catalogue: "18_0785 · 03", x: 336, y: 177, part: "dpf-oxygen-sensor" },
  { n: "21", label: "Differential-pressure sensor", catalogue: "18_0785 · 05", x: 507, y: 165, part: "dpf-pressure-sensor" },
  { n: "22", label: "Pressure hose · LHD", catalogue: "18_0785 · 07", x: 448, y: 188, part: "dpf-pressure-hose" },
  { n: "23", label: "EGR pressure converter", catalogue: "11_3659 · 01", x: 466, y: 46, part: "egr-pressure-converter" },
  { n: "24", label: "Converter holder", catalogue: "11_3659 · 02", x: 491, y: 68, part: "egr-pressure-converter-holder" },
  { n: "25", label: "Converter nut · qty 2", catalogue: "11_3659 · 03", x: 519, y: 48, part: "egr-pressure-converter-nut" },
  { n: "26", label: "Converter bolt · qty 2", catalogue: "11_3659 · 04", x: 542, y: 73, part: "egr-pressure-converter-bolt" },
  { n: "27", label: "Black vacuum hose", catalogue: "11_3659 · 05", x: 424, y: 75, part: "egr-vacuum-hose-black" },
  { n: "28", label: "Blue vacuum hose", catalogue: "11_3659 · 06", x: 443, y: 107, part: "egr-vacuum-hose-blue" },
  { n: "29", label: "Vacuum caps · qty 2", catalogue: "11_3659 · 07", x: 520, y: 112, part: "egr-vacuum-cap" },
  { n: "30", label: "M47N2 turbocharger", catalogue: "11_3667 · 01", x: 131, y: 178, part: "turbocharger-m47n2" },
  { n: "31", label: "Integral electronic turbo actuator", catalogue: "11_3667 · 01 integral", x: 105, y: 205, part: "turbo-actuator-integral" },
  { n: "32", label: "Turbo support bracket", catalogue: "11_3667 · 04", x: 132, y: 224, part: "turbo-support" },
  { n: "33", label: "Turbo mounting screws · qty 3", catalogue: "11_3667 · 03", x: 94, y: 156, part: "turbo-mounting-screw" },
  { n: "34", label: "Turbo-area heat shield", catalogue: "51_5857 · 02", x: 72, y: 215, part: "turbo-area-heat-shield" },
  { n: "35", label: "Second EGT sensor · L=110", catalogue: "18_0785 · 08", x: 280, y: 178, part: "dpf-temperature-sensor-110" },
  { n: "36", label: "Sensor heat-protection plate", catalogue: "18_0785 · 09", x: 370, y: 166, part: "dpf-sensor-heat-shield" },
  { n: "37", label: "Turbo-to-DPF inlet gasket", catalogue: "18_0591 · with 02", x: 195, y: 190, part: "dpf-inlet-gasket" },
  { n: "38", label: "DPF front holder", catalogue: "18_0591 · 05", x: 273, y: 262, part: "dpf-front-holder" },
  { n: "39", label: "DPF holder nuts · qty 2", catalogue: "18_0591 · 06", x: 293, y: 286, part: "dpf-holder-nut" },
  { n: "40", label: "DPF brace bolt", catalogue: "18_0591 · 08", x: 337, y: 287, part: "dpf-brace-bolt" },
];

export function ExplodedEmissionsDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card emissions-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>M47N2 EGR · vacuum · turbo · S200 DPF</h3></div>
        <span className="status-badge">{hotspots.length} linked component IDs</span>
      </div>
      <svg viewBox="0 0 580 320" role="img" aria-label="Simplified EGR, turbocharger and S200 diesel particulate-filter system diagram">
        <path d="M31 108 h66 l21 24 -21 24 H31 z" className="diagram-part" />
        <path d="M105 120 C128 105 124 65 143 65" className="diagram-hose" />
        <rect x="139" y="48" width="78" height="36" rx="13" className="diagram-part" />
        <path d="M217 65 C235 65 242 73 247 74" className="diagram-hose" />
        <rect x="247" y="53" width="38" height="42" rx="11" className="diagram-part" />
        <rect x="287" y="53" width="47" height="42" rx="11" className="diagram-part" />
        <circle cx="270" cy="29" r="13" className="diagram-part" />
        <rect x="307" y="16" width="29" height="23" rx="6" className="diagram-part" />
        <path d="M283 29 C297 23 301 23 307 26 M336 27 C357 33 359 48 337 58" className="diagram-hose" />
        <rect x="450" y="31" width="44" height="34" rx="8" className="diagram-part" />
        <path d="M336 35 C381 39 401 52 450 48 M336 54 C385 72 404 83 450 54" className="diagram-hose" />
        <path d="M450 58 C432 82 429 97 447 112 M493 54 C518 66 527 87 519 110" className="diagram-hose" />
        <path d="M101 143 C108 158 113 164 119 169" className="diagram-hose" />
        <circle cx="132" cy="180" r="25" className="diagram-part" />
        <circle cx="106" cy="204" r="13" className="diagram-part" />
        <path d="M157 180 H219" className="diagram-hose" />
        <path d="M220 180 q0 -15 16 -15 h116 q18 0 26 18 l16 42 q6 18 -13 22 H240 q-20 0 -20 -20 z" className="diagram-part" />
        <path d="M394 210 H455" className="diagram-hose" />
        <path d="M273 246 l-14 46 h91 l-15 -46" className="diagram-part" />
        <path d="M249 175 l-8 -30 M281 177 l-4 -31 M336 177 l10 -31" className="diagram-hose" />
        <rect x="358" y="151" width="28" height="19" rx="4" className="diagram-part" />
        <rect x="487" y="145" width="45" height="36" rx="8" className="diagram-part" />
        <path d="M259 188 C371 137 431 142 487 158 M326 187 C406 184 446 170 487 167" className="diagram-hose" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="10" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
