"use client";

const assemblies = [
  {
    title: "Cooling · VU31",
    path: "Engine bay → M47N2 cooling circuit",
    items: [
      ["Radiator", "radiator-main", "17_0318 · 01"],
      ["Cooling fan 600 W", "cooling-fan-600w", "17_0317 · 01 · S200/S534"],
      ["Upper radiator hose", "upper-radiator-hose", "17_0347 · 04"],
      ["Lower radiator hose", "lower-radiator-hose", "17_0347 · 01"],
      ["Mechanical water pump", "water-pump-mechanical", "11_3465 · 01"],
      ["Water-pump gasket", "water-pump-steel-gasket", "11_3465 · 02"],
      ["Main thermostat", "main-thermostat", "11_3465 · 04"],
      ["Expansion tank", "expansion-tank", "17_0347 · 12"],
      ["Coolant level switch", "coolant-level-switch", "17_0347 · 13"],
      ["Expansion-tank cap", "expansion-tank-cap", "17_0347 · 17"],
      ["EGR thermostat", "egr-thermostat", "BMW · 08"],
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
