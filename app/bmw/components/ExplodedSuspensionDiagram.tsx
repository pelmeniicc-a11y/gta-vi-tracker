"use client";

const hotspots = [
  { n: "1L", label: "S226 strut · left", catalogue: "31_0735 · 01", x: 74, y: 75, part: "front-s226-strut-left" },
  { n: "1R", label: "S226 strut · right", catalogue: "31_0735 · 01", x: 139, y: 75, part: "front-s226-strut-right" },
  { n: "S", label: "Front spring selection", catalogue: "31_0716 · spring table", x: 107, y: 43, part: "front-spring-selection-s226" },
  { n: "2", label: "Front guide support", catalogue: "31_0716 · 01", x: 107, y: 18, part: "front-s226-top-mount" },
  { n: "3", label: "Front bump stop", catalogue: "31_0716 · 10", x: 108, y: 104, part: "front-s226-bump-stop" },
  { n: "4", label: "Front axle support", catalogue: "31_0715 · 01", x: 190, y: 176, part: "front-axle-support" },
  { n: "5L", label: "Tension strut · left", catalogue: "31_0715 · 09", x: 62, y: 169, part: "front-tension-strut-left" },
  { n: "5R", label: "Tension strut · right", catalogue: "31_0715 · 09", x: 254, y: 169, part: "front-tension-strut-right" },
  { n: "6L", label: "Wishbone · left", catalogue: "31_0715 · 14", x: 86, y: 202, part: "front-wishbone-left" },
  { n: "6R", label: "Wishbone · right", catalogue: "31_0715 · 14", x: 229, y: 202, part: "front-wishbone-right" },
  { n: "7", label: "S226 front stabilizer", catalogue: "31_0728 · 01", x: 158, y: 235, part: "front-stabilizer-s226" },
  { n: "8L", label: "Front link · left", catalogue: "31_0728 · 05", x: 39, y: 129, part: "front-stabilizer-link-left" },
  { n: "8R", label: "Front link · right", catalogue: "31_0728 · 05", x: 275, y: 129, part: "front-stabilizer-link-right" },
  { n: "9", label: "S226 rear dampers", catalogue: "33_1283 · 02", x: 368, y: 71, part: "rear-shock-m-sport" },
  { n: "10", label: "Rear spring selection", catalogue: "33_1283 · spring table", x: 435, y: 72, part: "rear-spring-selection-s226" },
  { n: "11", label: "Rear bump stop", catalogue: "33_1283 · 03", x: 367, y: 26, part: "rear-bump-stop" },
  { n: "12", label: "Rear upper mount", catalogue: "33_1283 · 07", x: 337, y: 17, part: "rear-shock-upper-mount" },
  { n: "13", label: "Rear spring pads", catalogue: "33_1283 · 08/09", x: 466, y: 41, part: "rear-spring-pad-upper" },
  { n: "14", label: "Rear axle carrier", catalogue: "33_1229 · 01", x: 424, y: 171, part: "rear-axle-carrier" },
  { n: "15", label: "Trailing-arm kit", catalogue: "33_1230 · 11", x: 337, y: 174, part: "rear-trailing-arm-kit" },
  { n: "16", label: "Track-control-arm kit", catalogue: "33_1230 · 14", x: 510, y: 171, part: "rear-track-control-arm-kit" },
  { n: "17", label: "Rear wishbone kit", catalogue: "33_1230 · 18", x: 426, y: 212, part: "rear-wishbone-kit" },
  { n: "18L", label: "Wheel carrier · left", catalogue: "33_1230 · 01", x: 321, y: 130, part: "rear-wheel-carrier-left" },
  { n: "18R", label: "Wheel carrier · right", catalogue: "33_1230 · 01", x: 529, y: 130, part: "rear-wheel-carrier-right" },
  { n: "19", label: "Rear stabilizer · 14 mm", catalogue: "33_1280 · 01 · S226/S402", x: 425, y: 244, part: "rear-stabilizer-s226-s402" },
  { n: "20", label: "Rear stabilizer link", catalogue: "33_1280 · 05", x: 521, y: 223, part: "rear-stabilizer-link" },
] as const;

export function ExplodedSuspensionDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card suspension-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · S226 front and rear chassis</h3></div>
        <span className="status-badge">{hotspots.length} linked component IDs</span>
      </div>
      <svg viewBox="0 0 570 270" role="img" aria-label="Simplified S226 front and rear suspension exploded diagram">
        <text x="20" y="22" className="diagram-label">FRONT AXLE · S226</text>
        <text x="310" y="22" className="diagram-label">REAR AXLE · S226 + S402</text>
        <path d="M64 38 v92 M139 38 v92" className="diagram-strut" />
        <path d="M45 44 q28 10 0 20 q28 10 0 20 q28 10 0 20 M120 44 q28 10 0 20 q28 10 0 20 q28 10 0 20" className="diagram-spring" />
        <path d="M35 151 L190 166 L279 151 M48 185 L190 166 L266 185 M72 214 L190 176 L246 214" className="diagram-arm" />
        <rect x="151" y="148" width="78" height="42" rx="9" className="diagram-part" />
        <path d="M34 232 Q157 257 279 232" className="diagram-stabilizer" />
        <path d="M39 127 V222 M275 127 V222" className="diagram-stabilizer" />
        <path d="M363 35 v96 M434 38 v92" className="diagram-strut" />
        <path d="M422 42 q28 10 0 20 q28 10 0 20 q28 10 0 20" className="diagram-spring" />
        <rect x="383" y="147" width="84" height="47" rx="10" className="diagram-part" />
        <circle cx="327" cy="130" r="28" className="diagram-part" /><circle cx="523" cy="130" r="28" className="diagram-part" />
        <path d="M327 130 L398 166 M523 130 L453 166 M327 130 L426 213 M523 130 L426 213" className="diagram-arm" />
        <path d="M319 239 Q425 263 531 239" className="diagram-stabilizer" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="11" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <p className="microcopy">Spring IDs deliberately open VIN-selection records: no coil-spring OEM number is claimed until the BMW axle-load table or installed paint marks verify it.</p>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
