"use client";

const hotspots = [
  { n: "1", label: "Radiator", x: 88, y: 120, part: null },
  { n: "2", label: "Expansion tank", x: 290, y: 54, part: null },
  { n: "3", label: "Main thermostat", x: 245, y: 164, part: "main-thermostat" },
  { n: "4", label: "EGR thermostat", x: 352, y: 116, part: "egr-thermostat" },
  { n: "5", label: "Water pump", x: 210, y: 98, part: null },
  { n: "6", label: "Upper hose", x: 155, y: 68, part: null },
];

export function ExplodedCoolingDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card">
      <div className="diagram-heading"><div><span className="eyebrow">Original technical schematic</span><h3>Cooling circuit overview</h3></div><span className="status-badge">Connected to component IDs</span></div>
      <svg viewBox="0 0 440 230" role="img" aria-label="Simplified cooling-system exploded diagram">
        <rect x="35" y="52" width="94" height="130" rx="10" className="diagram-part" />
        <path d="M129 78 C174 58 192 68 213 92 M129 158 C170 180 212 180 245 164 M253 100 C290 86 316 88 349 110" className="diagram-hose" />
        <circle cx="213" cy="98" r="28" className="diagram-part" />
        <path d="M225 146 h54 v34 h-54 z" className="diagram-part" />
        <path d="M329 92 h56 v44 h-56 z" className="diagram-part" />
        <path d="M276 35 h48 v54 h-48 z" className="diagram-part" />
        {hotspots.map((spot) => (
          <g key={spot.n} className={spot.part ? "diagram-hotspot clickable" : "diagram-hotspot"} onClick={() => spot.part && onPart(spot.part)} role={spot.part ? "button" : undefined} tabIndex={spot.part ? 0 : undefined}>
            <circle cx={spot.x} cy={spot.y} r="13" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.n} disabled={!spot.part} onClick={() => spot.part && onPart(spot.part)}><strong>{spot.n}</strong>{spot.label}</button>)}</div>
    </div>
  );
}

