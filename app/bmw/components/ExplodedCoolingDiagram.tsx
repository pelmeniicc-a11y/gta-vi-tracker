"use client";

const hotspots = [
  { n: "1", label: "Radiator", catalogue: "17_0318 · 01", x: 70, y: 120, part: "radiator-main" },
  { n: "2", label: "Cooling fan 600 W", catalogue: "17_0317 · 01", x: 118, y: 120, part: "cooling-fan-600w" },
  { n: "3", label: "Upper radiator hose", catalogue: "17_0347 · 04", x: 162, y: 64, part: "upper-radiator-hose" },
  { n: "4", label: "Lower radiator hose", catalogue: "17_0347 · 01", x: 160, y: 178, part: "lower-radiator-hose" },
  { n: "5", label: "Mechanical water pump", catalogue: "11_3465 · 01", x: 210, y: 100, part: "water-pump-mechanical" },
  { n: "6", label: "Main thermostat", catalogue: "11_3465 · 04", x: 245, y: 160, part: "main-thermostat" },
  { n: "7", label: "Expansion tank", catalogue: "17_0347 · 12", x: 300, y: 52, part: "expansion-tank" },
  { n: "8", label: "Coolant level switch", catalogue: "17_0347 · 13", x: 300, y: 89, part: "coolant-level-switch" },
  { n: "9", label: "Expansion-tank return", catalogue: "17_0347 · 06", x: 282, y: 187, part: "expansion-tank-return-hose" },
  { n: "10", label: "EGR thermostat", catalogue: "11_3597 · 08", x: 370, y: 116, part: "egr-thermostat" },
  { n: "11", label: "Water-pump gasket", catalogue: "11_3465 · 02", x: 213, y: 128, part: "water-pump-steel-gasket" },
];

export function ExplodedCoolingDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card">
      <div className="diagram-heading"><div><span className="eyebrow">Original VIN-connected schematic</span><h3>M47N2 cooling circuit</h3></div><span className="status-badge">{hotspots.length} component IDs</span></div>
      <svg viewBox="0 0 440 230" role="img" aria-label="Simplified cooling-system exploded diagram">
        <rect x="35" y="52" width="62" height="130" rx="10" className="diagram-part" />
        <circle cx="118" cy="120" r="34" className="diagram-part" />
        <path d="M96 76 C145 52 185 59 213 92 M96 164 C147 190 208 189 245 164 M253 100 C296 84 330 88 363 109 M275 164 C289 146 301 116 301 82" className="diagram-hose" />
        <circle cx="213" cy="98" r="28" className="diagram-part" />
        <path d="M225 146 h54 v34 h-54 z" className="diagram-part" />
        <path d="M329 92 h56 v44 h-56 z" className="diagram-part" />
        <path d="M276 35 h48 v54 h-48 z" className="diagram-part" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="13" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
