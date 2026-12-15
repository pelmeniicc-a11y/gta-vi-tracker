"use client";

const hotspots = [
  { n: "1M", label: "Manual propeller shaft · 1516 mm", catalogue: "26_0216 · 01", x: 254, y: 108, part: "manual-propeller-shaft-1516" },
  { n: "1F", label: "Front flex-disc selection", catalogue: "26_0218 · 01 · verify", x: 111, y: 108, part: "front-flex-disc-selection" },
  { n: "2", label: "Front centering-sleeve selection", catalogue: "26_0218 · 02 · verify", x: 135, y: 108, part: "front-centering-sleeve-selection" },
  { n: "7", label: "Aluminium centre mount", catalogue: "26_0218 · 07", x: 251, y: 62, part: "propeller-shaft-center-mount" },
  { n: "8", label: "Centre bearing · 55×30", catalogue: "26_0218 · 08", x: 251, y: 108, part: "propeller-shaft-center-bearing" },
  { n: "10", label: "Rear flex disc · 96 mm/M10", catalogue: "26_0218 · 10", x: 368, y: 108, part: "rear-differential-flex-disc" },
  { n: "11", label: "Rear hard centering sleeve", catalogue: "26_0218 · 11", x: 390, y: 108, part: "rear-flex-disc-centering-sleeve" },
  { n: "D1", label: "Differential · I=3.15 candidate", catalogue: "33_1294 · 01 · verify", x: 451, y: 108, part: "differential-assembly-i315-selection" },
  { n: "4", label: "Vibration-absorber bracket", catalogue: "33_1294 · 04", x: 452, y: 55, part: "differential-mount-bracket" },
  { n: "12", label: "Output drive flange · pair", catalogue: "33_1294 · 12", x: 499, y: 108, part: "differential-output-flange" },
  { n: "11S", label: "Output shaft seal · 45×75×10", catalogue: "33_1294 · 11", x: 522, y: 108, part: "differential-output-shaft-seal" },
  { n: "15", label: "Type-188 seal/lock-ring set", catalogue: "33_1294 · 15", x: 545, y: 108, part: "differential-output-seal-lockring-set" },
] as const;

export function ExplodedDrivetrainDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card drivetrain-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · manual propeller shaft and rear final drive</h3></div>
        <span className="status-badge">{hotspots.length} catalogue hotspots</span>
      </div>
      <svg viewBox="0 0 600 210" role="img" aria-label="Simplified VU31 manual propeller-shaft and differential exploded diagram">
        <text x="18" y="22" className="diagram-label">MANUAL GEARBOX → 26_0216 / 26_0218 → 33_1294 → REAR AXLES</text>
        <path d="M32 108 H88" className="diagram-steering-shaft" />
        <path d="M39 72 L88 88 V128 L39 144 Z" className="diagram-steering-rack" />
        <circle cx="111" cy="108" r="21" className="diagram-parking-ring" />
        <circle cx="135" cy="108" r="8" className="diagram-steering-joint" />
        <path d="M145 108 H240 M263 108 H356" className="diagram-tie-rod" />
        <path d="M155 103 H235 M268 113 H350" strokeDasharray="7 5" className="diagram-steering-shaft" />
        <rect x="228" y="42" width="46" height="23" rx="8" className="diagram-steering-rack" />
        <circle cx="251" cy="108" r="22" className="diagram-brake-hub" />
        <circle cx="368" cy="108" r="21" className="diagram-parking-ring" />
        <circle cx="390" cy="108" r="8" className="diagram-steering-joint" />
        <path d="M398 108 H423" className="diagram-steering-shaft" />
        <path d="M417 108 L442 76 L482 78 L491 108 L482 139 L442 141 Z" className="diagram-steering-rack" />
        <rect x="430" y="37" width="44" height="22" rx="7" className="diagram-brake-caliper" />
        <path d="M489 108 H575" className="diagram-tie-rod" />
        <circle cx="499" cy="108" r="18" className="diagram-brake-hub" />
        <circle cx="522" cy="108" r="21" fill="none" className="diagram-brake-disc" />
        <circle cx="545" cy="108" r="24" fill="none" className="diagram-parking-ring" />
        <path d="M454 140 V174 M454 174 H548" className="diagram-steering-shaft" />
        <text x="302" y="192" textAnchor="middle" className="diagram-label">Candidate numbers stay blocked from supplier matching until the installed variant is verified</text>
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="11" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <p className="microcopy">The 1,516 mm manual shaft is confirmed and the 1,481 mm automatic shaft is explicitly rejected. The I=3.15 differential is retained as a catalogue candidate—not a VIN-confirmed purchase number—until the installed label or a BMW VIN lookup resolves the ratio.</p>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
