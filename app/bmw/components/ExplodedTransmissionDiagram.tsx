"use client";

const hotspots = [
  { n: "F1", label: "Dual-mass flywheel", catalogue: "11_3533 · 01", x: 78, y: 112, part: "dual-mass-flywheel" },
  { n: "C1", label: "240 mm BMW clutch set", catalogue: "21_0234 · 01", x: 135, y: 112, part: "clutch-kit-240mm" },
  { n: "R3", label: "Release module", catalogue: "21_0234 · 03", x: 185, y: 112, part: "clutch-release-module" },
  { n: "H15", label: "Slave cylinder · 22.20 mm", catalogue: "21_0208 · 15", x: 225, y: 63, part: "clutch-slave-cylinder" },
  { n: "G1", label: "GS6-37DZ-THES gearbox", catalogue: "23_0918 · 01", x: 286, y: 112, part: "manual-gearbox-gs6-37dz-thes" },
  { n: "S3", label: "Input seal · 35×64×9", catalogue: "23_1053 · 03", x: 235, y: 112, part: "gearbox-input-shaft-seal" },
  { n: "M3", label: "Gearbox rubber mount · pair", catalogue: "22_0104 · 03", x: 337, y: 158, part: "gearbox-mount-rubber" },
  { n: "A1", label: "Reinforced shift carrier", catalogue: "25_0387 · 01", x: 365, y: 63, part: "gearshift-carrier-arm" },
  { n: "L6", label: "Gear lever chain", catalogue: "25_0387 · 06", x: 429, y: 42, part: "manual-shift-lever" },
  { n: "S9", label: "Selector rod with joint", catalogue: "25_0387 · 09", x: 420, y: 91, part: "selector-rod-with-joint" },
] as const;

export function ExplodedTransmissionDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card drivetrain-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · clutch, GS6-37DZ and gearshift linkage</h3></div>
        <span className="status-badge">{hotspots.length} catalogue hotspots</span>
      </div>
      <svg viewBox="0 0 600 210" role="img" aria-label="Simplified VU31 clutch, manual gearbox and gearshift exploded diagram">
        <text x="18" y="22" className="diagram-label">M47N2 → 11_3533 → 21_0234 → GS6-37DZ-THES → 25_0387</text>
        <circle cx="78" cy="112" r="31" className="diagram-brake-disc" />
        <circle cx="135" cy="112" r="26" className="diagram-parking-ring" />
        <circle cx="185" cy="112" r="16" className="diagram-brake-hub" />
        <path d="M203 112 H238" className="diagram-steering-shaft" />
        <path d="M238 78 L326 88 L348 112 L326 136 L238 146 Z" className="diagram-steering-rack" />
        <path d="M218 70 L225 63 L259 81" className="diagram-tie-rod" />
        <path d="M320 145 V164 H352" className="diagram-steering-shaft" />
        <path d="M334 94 L392 66 H429 V95 L366 111" className="diagram-tie-rod" />
        <path d="M429 42 V91" className="diagram-steering-shaft" />
        <path d="M348 112 H566" className="diagram-steering-shaft" />
        <text x="454" y="132" className="diagram-label">TO PROPELLER SHAFT</text>
        <text x="300" y="192" textAnchor="middle" className="diagram-label">Exact early-production branch · later 2006/03 and 2007/03 variants are kept out</text>
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="11" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <p className="microcopy">BMW supplies the 240 mm friction disc and pressure plate as one matched set on this board. The 2005-10 production date selects the GS6-37DZ-THES and pre-2006/03 shift-linkage branches; records with no standalone BMW number cannot be supplier matched.</p>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
