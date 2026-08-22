"use client";

const hotspots = [
  { n: "2L", label: "Front carrier · left", catalogue: "31_0735 · 02", x: 58, y: 91, part: "front-steering-knuckle-left" },
  { n: "2R", label: "Front carrier · right", catalogue: "31_0735 · 02", x: 167, y: 91, part: "front-steering-knuckle-right" },
  { n: "5", label: "Integrated front hub/bearing", catalogue: "31_0735 · 05", x: 113, y: 126, part: "front-wheel-hub-bearing" },
  { n: "6", label: "Hub mounting bolt", catalogue: "31_0735 · 06", x: 74, y: 157, part: "front-wheel-hub-mounting-bolt" },
  { n: "7", label: "Front DSC pulse generator", catalogue: "31_0735 · 07", x: 154, y: 158, part: "front-wheel-speed-sensor" },
  { n: "1", label: "Rear drive-flange hub", catalogue: "33_1231 · 01", x: 355, y: 126, part: "rear-drive-flange-hub" },
  { n: "2", label: "Rear bearing · 45×85×41", catalogue: "33_1231 · 02", x: 405, y: 126, part: "rear-wheel-bearing-record" },
  { n: "3", label: "Rear lock ring · 85×3", catalogue: "33_1231 · 03", x: 455, y: 126, part: "rear-wheel-bearing-lock-ring" },
  { n: "4", label: "Rear axle nut · M27×1.5", catalogue: "33_1231 · 04", x: 305, y: 126, part: "rear-axle-collar-nut" },
  { n: "C-L", label: "Rear wheel carrier · left", catalogue: "33_1230 · 01", x: 380, y: 72, part: "rear-wheel-carrier-left" },
  { n: "C-R", label: "Rear wheel carrier · right", catalogue: "33_1230 · 01", x: 430, y: 72, part: "rear-wheel-carrier-right" },
] as const;

export function ExplodedHubDiagram({ onPart }: { onPart: (id: string) => void }) {
  return (
    <div className="diagram-card hub-diagram">
      <div className="diagram-heading">
        <div><span className="eyebrow">Original VIN-connected schematic</span><h3>VU31 · wheel hubs and bearings</h3></div>
        <span className="status-badge">{hotspots.length} catalogue hotspots</span>
      </div>
      <svg viewBox="0 0 570 225" role="img" aria-label="Simplified VU31 front and rear wheel-hub and bearing exploded diagram">
        <text x="18" y="22" className="diagram-label">FRONT · 31_0735 · INTEGRATED HUB/BEARING</text>
        <text x="292" y="22" className="diagram-label">REAR · 33_1230 / 33_1231 · PRESS-FIT BEARING</text>
        <path d="M58 61 V121 L113 146 L167 121 V61" fill="none" className="diagram-tie-rod" />
        <path d="M58 91 H167 M113 47 V126" className="diagram-steering-shaft" />
        <circle cx="113" cy="126" r="42" className="diagram-brake-disc" />
        <circle cx="113" cy="126" r="24" className="diagram-brake-hub" />
        <circle cx="113" cy="126" r="11" className="diagram-steering-joint" />
        <path d="M305 126 H475" className="diagram-tie-rod" />
        <rect x="366" y="48" width="78" height="50" rx="15" className="diagram-steering-rack" />
        <circle cx="305" cy="126" r="17" className="diagram-steering-joint" />
        <circle cx="355" cy="126" r="27" className="diagram-brake-hub" />
        <circle cx="405" cy="126" r="31" className="diagram-brake-disc" />
        <circle cx="455" cy="126" r="35" fill="none" className="diagram-parking-ring" />
        <path d="M323 126 H337 M383 126 H374 M436 126 H424" className="diagram-steering-shaft" />
        {hotspots.map((spot) => (
          <g key={spot.part} className="diagram-hotspot clickable" onClick={() => onPart(spot.part)} role="button" tabIndex={0} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onPart(spot.part)}>
            <circle cx={spot.x} cy={spot.y} r="11" /><text x={spot.x} y={spot.y + 4} textAnchor="middle">{spot.n}</text>
          </g>
        ))}
      </svg>
      <p className="microcopy">The front uses a bolt-on integrated hub/bearing unit. The driven rear uses a separate flange, press-fit 45×85×41 bearing, 85×3 retaining ring and M27×1.5 axle nut. All numbers shown here are tied to the exact VU31 catalogue boards.</p>
      <div className="diagram-legend">{hotspots.map((spot) => <button key={spot.part} onClick={() => onPart(spot.part)} title={spot.catalogue}><strong>{spot.n}</strong><span>{spot.label}<small>{spot.catalogue}</small></span></button>)}</div>
    </div>
  );
}
