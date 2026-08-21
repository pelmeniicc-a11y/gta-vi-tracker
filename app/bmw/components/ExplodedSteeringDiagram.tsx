"use client";

const hotspots = [
  ["1", "LHD hydraulic rack", "32_1509 · 01", 210, 125, "steering-rack-zf-lhd"], ["2", "Rack mounting bolt", "32_1509 · 02", 210, 158, "steering-rack-mounting-bolt"], ["4", "Rack heat shield", "32_1509 · 04", 210, 91, "steering-rack-heat-shield"],
  ["4L", "Left tie rod", "32_1510 · 04", 112, 125, "tie-rod-left-zf"], ["4R", "Right tie rod", "32_1510 · 04", 308, 125, "tie-rod-right-zf"], ["5L", "Left track-rod end", "32_1510 · 05", 51, 125, "outer-tie-rod-end-left"], ["5R", "Right track-rod end", "32_1510 · 05", 369, 125, "outer-tie-rod-end-right"],
  ["B", "Rack bellows selection", "32_1510 · 01", 151, 94, "steering-rack-bellows-selection"], ["C", "Bellows clamp", "32_1510 · 02", 269, 94, "steering-bellows-small-clamp"], ["S1", "Lower LHD shaft", "32_1516 · 01", 224, 54, "lower-steering-shaft-lhd"], ["S4", "Shaft Torx bolt", "32_1516 · 04", 259, 41, "lower-steering-shaft-torx-bolt"], ["U", "Upper column candidate", "32_1515 · 01", 203, 22, "upper-steering-column-lhd"],
  ["P1", "Hydraulic pump", "32_1512 · 01", 451, 63, "power-steering-pump"], ["R1", "CHF 11.S reservoir", "32_1514 · 01", 511, 40, "power-steering-reservoir"], ["H3", "LHD expansion hose", "32_1576 · 03", 469, 117, "power-steering-expansion-hose-lhd"], ["H9", "Return-line selection", "32_1576 · 09", 509, 155, "power-steering-return-line-selection"], ["17", "Steering cooler loop", "32_1576 · 17", 459, 202, "power-steering-cooler-loop"],
] as const;

export function ExplodedSteeringDiagram({ onPart }: { onPart: (id: string) => void }) {
  return <div className="diagram-card steering-diagram">
    <div className="diagram-heading"><div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · LHD hydraulic steering</h3></div><span className="status-badge">{hotspots.length} catalogue hotspots</span></div>
    <svg viewBox="0 0 570 235" role="img" aria-label="Simplified BMW VU31 hydraulic steering system diagram">
      <text x="18" y="22" className="diagram-label">COLUMN · 32_1515 / 32_1516</text><text x="18" y="220" className="diagram-label">LINKAGE · 32_1509 / 32_1510</text><text x="418" y="220" className="diagram-label">HYDRAULICS · 32_1576</text>
      <path d="M203 28 L224 58 L210 104" className="diagram-steering-shaft" /><circle cx="224" cy="58" r="8" className="diagram-steering-joint" /><rect x="154" y="105" width="112" height="40" rx="15" className="diagram-steering-rack" /><path d="M51 125 H369" className="diagram-tie-rod" /><path d="M127 108 q12 17 24 0 q12 17 24 0 M245 108 q12 17 24 0 q12 17 24 0" className="diagram-bellows" />
      <circle cx="451" cy="63" r="25" className="diagram-pump" /><rect x="492" y="20" width="38" height="45" rx="9" className="diagram-reservoir" /><path d="M476 63 C507 79 511 102 469 117 C431 132 458 153 509 155 C540 159 532 191 459 202" className="diagram-hydraulic-line" /><path d="M430 202 Q459 220 488 202" className="diagram-cooler" />
      {hotspots.map(([n, , , x, y, part]) => <g key={part} className="diagram-hotspot clickable" onClick={() => onPart(part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(part)}><circle cx={x} cy={y} r="10" /><text x={x} y={y + 4} textAnchor="middle">{n}</text></g>)}
    </svg>
    <p className="microcopy">The exact VU31 LHD hydraulic branch is selected. Upper-column, rack-bellows and return-line revisions remain visibly verification-required where the checked catalogue evidence does not resolve the installed revision.</p>
    <div className="diagram-legend">{hotspots.map(([n, label, catalogue, , , part]) => <button key={part} onClick={() => onPart(part)} title={catalogue}><strong>{n}</strong><span>{label}<small>{catalogue}</small></span></button>)}</div>
  </div>;
}
