"use client";

const hotspots = [
  { n: "1", label: "Exhaust manifold", catalogue: "11_3329 · 01", x: 70, y: 116, part: "exhaust-manifold" },
  { n: "2", label: "Manifold metal gasket", catalogue: "11_3329 · 02", x: 40, y: 116, part: "exhaust-manifold-gasket-metal" },
  { n: "3", label: "EGR take-off gasket", catalogue: "11_3329 · 05", x: 115, y: 78, part: "egr-manifold-gasket" },
  { n: "4", label: "EGR cooler", catalogue: "11_3597 · 01", x: 172, y: 62, part: "egr-cooler" },
  { n: "5", label: "EGR cooler pipe", catalogue: "11_3597 · 06", x: 207, y: 42, part: "egr-cooler-pipe" },
  { n: "6", label: "Cooler mounting bolt", catalogue: "11_3597 · 04", x: 158, y: 32, part: "egr-cooler-mounting-bolt" },
  { n: "7", label: "Cooler-pipe O-ring", catalogue: "11_3597 · 10", x: 229, y: 54, part: "coolant-o-ring-19x2-5" },
  { n: "8", label: "EGR thermostat", catalogue: "11_3597 · 08", x: 208, y: 92, part: "egr-thermostat" },
  { n: "9", label: "EGR valve · S200", catalogue: "11_3327 · 14", x: 273, y: 72, part: "egr-valve-s200" },
  { n: "10", label: "Intake throttle · S200", catalogue: "11_3327 · 16", x: 318, y: 72, part: "intake-throttle-s200" },
  { n: "11", label: "Throttle O-ring", catalogue: "11_3327 · 17", x: 346, y: 72, part: "intake-throttle-o-ring" },
  { n: "12", label: "Intake vacuum actuator", catalogue: "11_3327 · 09", x: 285, y: 30, part: "intake-vacuum-actuator" },
  { n: "13", label: "Vacuum converter", catalogue: "11_3327 · 11", x: 332, y: 28, part: "egr-vacuum-converter" },
  { n: "14", label: "White vacuum hose", catalogue: "11_3327 · 10", x: 366, y: 42, part: "vacuum-hose-white" },
  { n: "15", label: "Turbo/DPF inlet clamp", catalogue: "18_0591 · 02", x: 182, y: 154, part: "dpf-vband-clamp" },
  { n: "16", label: "DPF assembly · S200", catalogue: "18_0591 · 01", x: 290, y: 174, part: "dpf-assembly" },
  { n: "17", label: "Outlet clamp", catalogue: "18_0591 · 04", x: 377, y: 174, part: "dpf-outlet-clamp" },
  { n: "18", label: "DPF mounting brace", catalogue: "18_0591 · 07", x: 291, y: 220, part: "dpf-mounting-brace" },
  { n: "19", label: "Exhaust-temperature sensor", catalogue: "18_0785 · 01", x: 250, y: 139, part: "exhaust-temperature-sensor" },
  { n: "20", label: "Oxygen sensor 380 mm", catalogue: "18_0785 · 03", x: 328, y: 142, part: "dpf-oxygen-sensor" },
  { n: "21", label: "Differential-pressure sensor", catalogue: "18_0785 · 05", x: 470, y: 91, part: "dpf-pressure-sensor" },
  { n: "22", label: "Pressure hose · LHD", catalogue: "18_0785 · 07", x: 426, y: 135, part: "dpf-pressure-hose" },
];

export function ExplodedEmissionsDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card emissions-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>M47N2 EGR · vacuum · S200 DPF</h3></div>
        <span className="status-badge">{hotspots.length} linked component IDs</span>
      </div>
      <svg viewBox="0 0 540 260" role="img" aria-label="Simplified EGR and diesel particulate filter system diagram">
        <path d="M38 92 h64 l22 24 -22 24 H38 z" className="diagram-part" />
        <path d="M104 104 C132 100 130 63 151 63" className="diagram-hose" />
        <rect x="146" y="46" width="76" height="36" rx="13" className="diagram-part" />
        <path d="M221 63 C238 63 247 71 257 72" className="diagram-hose" />
        <rect x="257" y="51" width="40" height="42" rx="11" className="diagram-part" />
        <rect x="299" y="51" width="46" height="42" rx="11" className="diagram-part" />
        <circle cx="284" cy="27" r="13" className="diagram-part" />
        <rect x="322" y="16" width="30" height="23" rx="6" className="diagram-part" />
        <path d="M296 27 C307 22 312 22 322 25 M352 27 C371 32 374 49 347 58" className="diagram-hose" />
        <path d="M104 132 C130 146 148 150 170 160" className="diagram-hose" />
        <circle cx="181" cy="160" r="20" className="diagram-part" />
        <path d="M201 160 H224" className="diagram-hose" />
        <path d="M225 145 q0 -15 15 -15 h96 q18 0 25 16 l16 38 q6 16 -12 22 H244 q-19 0 -19 -18 z" className="diagram-part" />
        <path d="M378 174 H432" className="diagram-hose" />
        <path d="M270 206 l-12 35 h70 l-12 -35" className="diagram-part" />
        <path d="M250 139 l-9 -29 M329 141 l10 -31" className="diagram-hose" />
        <path d="M276 131 l-4 -20 M341 134 l5 -22" className="diagram-part" />
        <rect x="447" y="68" width="48" height="37" rx="8" className="diagram-part" />
        <path d="M255 150 C365 110 394 93 447 88 M309 151 C376 145 399 126 447 96" className="diagram-hose" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="11" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
