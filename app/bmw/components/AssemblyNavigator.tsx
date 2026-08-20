"use client";

const assemblies = [
  {
    title: "Cooling",
    path: "Engine bay → Cooling circuit",
    items: [
      ["Main thermostat", "main-thermostat", "BMW pos. 4"],
      ["EGR thermostat", "egr-thermostat", "BMW pos. 8"],
      ["Coolant O-ring", "coolant-o-ring-19x2-5", "BMW pos. 10"],
    ],
  },
  {
    title: "Charge air & emissions",
    path: "Engine bay → Intake / DPF",
    items: [
      ["Intercooler spring clip", "intercooler-spring-clip", "BMW pos. 2"],
      ["DPF pressure sensor", "dpf-pressure-sensor", "S200 · BMW pos. 5"],
      ["Crankshaft sensor", "crankshaft-position-sensor", "BMW pos. 9"],
    ],
  },
  {
    title: "Brakes & chassis",
    path: "Axles → Brake / suspension",
    items: [
      ["Front wheel-speed sensor", "front-wheel-speed-sensor", "BMW pos. 7"],
      ["Front pad-wear sensor", "front-brake-pad-wear-sensor", "Diagram 34_2249"],
      ["Rear brake pads", "rear-brake-pad-kit", "Brake variant check"],
      ["S226 rear shock", "rear-shock-m-sport", "BMW pos. 2"],
    ],
  },
] as const;

export function AssemblyNavigator({ onPart }: { onPart: (id: string) => void }) {
  return (
    <section className="assembly-navigator">
      <div className="section-title">
        <div><span className="eyebrow">Database-connected assembly paths</span><h3>Technical assembly navigator</h3></div>
        <span>Original schematics · no copied diagrams</span>
      </div>
      <div className="assembly-columns">
        {assemblies.map((assembly) => (
          <article key={assembly.title}>
            <header><strong>{assembly.title}</strong><span>{assembly.path}</span></header>
            <div className="assembly-flow">
              {assembly.items.map(([label, id, position], index) => (
                <div key={id}>
                  {index > 0 && <i aria-hidden="true">↓</i>}
                  <button onClick={() => onPart(id)}><strong>{label}</strong><span>{position}</span></button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
