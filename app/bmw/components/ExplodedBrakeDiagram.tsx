"use client";

const hotspots = [
  { n: "1L", label: "Front caliper · left", catalogue: "34_2249 · 01", x: 58, y: 78, part: "front-brake-caliper-left" },
  { n: "1R", label: "Front caliper · right", catalogue: "34_2249 · 01", x: 171, y: 78, part: "front-brake-caliper-right" },
  { n: "2", label: "Front disc · 300 × 24", catalogue: "34_2249 · 02", x: 114, y: 109, part: "front-brake-disc-300x24" },
  { n: "3", label: "Front carrier", catalogue: "34_2249 · 03", x: 114, y: 57, part: "front-brake-carrier" },
  { n: "4", label: "Front pad kit", catalogue: "34_2249 · 04", x: 82, y: 136, part: "front-brake-pad-kit" },
  { n: "8", label: "Front guide bolt", catalogue: "34_2249 · 08", x: 146, y: 137, part: "front-brake-guide-bolt" },
  { n: "12", label: "Front caliper clip", catalogue: "34_2249 · 12", x: 55, y: 156, part: "front-brake-anti-rattle-clip" },
  { n: "14", label: "Front wear sensor", catalogue: "34_2249 · 14", x: 177, y: 157, part: "front-brake-pad-wear-sensor" },
  { n: "H", label: "Front hose selection", catalogue: "34_1486 · 05", x: 114, y: 192, part: "front-brake-hose-selection" },
  { n: "1L", label: "Rear caliper · left", catalogue: "34_1476 · 01", x: 329, y: 78, part: "rear-brake-caliper-left" },
  { n: "1R", label: "Rear caliper · right", catalogue: "34_1476 · 01", x: 442, y: 78, part: "rear-brake-caliper-right" },
  { n: "7", label: "Rear disc · 300 × 20 branch", catalogue: "34_1478 · 07", x: 385, y: 109, part: "rear-brake-disc-300x20-selection" },
  { n: "2", label: "Rear carrier", catalogue: "34_1476 · 02", x: 385, y: 57, part: "rear-brake-carrier" },
  { n: "11", label: "Rear pad kit", catalogue: "34_1476 · 11", x: 353, y: 136, part: "rear-brake-pad-kit" },
  { n: "12", label: "Rear wear sensor", catalogue: "34_1476 · 12", x: 417, y: 137, part: "rear-brake-pad-wear-sensor" },
  { n: "10", label: "Rear caliper seal kit", catalogue: "34_1476 · 10", x: 327, y: 158, part: "rear-brake-caliper-repair-kit" },
  { n: "7H", label: "Rear inner hose · LHD", catalogue: "34_1808 · 07", x: 384, y: 191, part: "rear-brake-hose-inner-lhd" },
  { n: "11H", label: "Rear caliper hose · LHD", catalogue: "34_1808 · 11", x: 446, y: 158, part: "rear-brake-hose-caliper-lhd" },
  { n: "P5", label: "Parking-brake shoes", catalogue: "34_1485 · 05", x: 520, y: 87, part: "parking-brake-shoe-kit" },
  { n: "P4", label: "Parking-brake springs", catalogue: "34_1485 · 04", x: 520, y: 129, part: "parking-brake-spring-kit" },
  { n: "P2", label: "Parking-brake expander", catalogue: "34_1485 · 02", x: 497, y: 166, part: "parking-brake-expanding-lock" },
  { n: "P3", label: "Parking-brake adjuster", catalogue: "34_1485 · 03", x: 543, y: 166, part: "parking-brake-adjusting-screw" },
  { n: "P1", label: "Parking-brake cables", catalogue: "34_1485 · 01", x: 520, y: 207, part: "parking-brake-bowden-cable" },
] as const;

export function ExplodedBrakeDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card brake-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · front, rear and parking brakes</h3></div>
        <span className="status-badge">{hotspots.length} catalogue hotspots</span>
      </div>
      <svg viewBox="0 0 570 245" role="img" aria-label="Simplified BMW VU31 brake-system exploded diagram">
        <text x="18" y="22" className="diagram-label">FRONT · 34_2249</text>
        <text x="292" y="22" className="diagram-label">REAR · 34_1476 / 34_1478</text>
        <text x="474" y="22" className="diagram-label">PARKING</text>
        <circle cx="114" cy="108" r="55" className="diagram-brake-disc" /><circle cx="114" cy="108" r="16" className="diagram-brake-hub" />
        <rect x="45" y="62" width="32" height="75" rx="10" className="diagram-caliper" /><rect x="151" y="62" width="32" height="75" rx="10" className="diagram-caliper" />
        <path d="M56 159 C74 182 89 190 114 192 C141 190 156 183 175 159" className="diagram-brake-line" />
        <circle cx="385" cy="108" r="55" className="diagram-brake-disc" /><circle cx="385" cy="108" r="16" className="diagram-brake-hub" />
        <rect x="316" y="62" width="32" height="75" rx="10" className="diagram-caliper" /><rect x="422" y="62" width="32" height="75" rx="10" className="diagram-caliper" />
        <path d="M327 159 C346 182 361 190 385 192 C411 190 428 183 446 159" className="diagram-brake-line" />
        <circle cx="520" cy="108" r="42" className="diagram-parking-ring" /><path d="M497 107 Q520 78 543 107 M497 110 Q520 139 543 110" className="diagram-parking-shoe" />
        <path d="M520 150 V211" className="diagram-brake-line" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="10" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <p className="microcopy">The 300 × 20 rear-disc record remains size-verification required because the VU31 disc board also exposes a 336 × 22 branch. Caliper, pad, sensor and LHD hose records retain their exact board positions.</p>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
