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
      ["EGR thermostat", "egr-thermostat", "11_3597 · 08"],
    ],
  },
  {
    title: "EGR & vacuum · VU31",
    path: "Engine bay → Exhaust feed → EGR air control",
    items: [
      ["Exhaust manifold", "exhaust-manifold", "11_3329 · 01"],
      ["EGR take-off gasket", "egr-manifold-gasket", "11_3329 · 05"],
      ["EGR cooler", "egr-cooler", "11_3597 · 01"],
      ["EGR cooler pipe", "egr-cooler-pipe", "11_3597 · 06"],
      ["EGR thermostat", "egr-thermostat", "11_3597 · 08"],
      ["EGR valve", "egr-valve-s200", "11_3327 · 14 · S200"],
      ["Intake throttle", "intake-throttle-s200", "11_3327 · 16 · S200"],
      ["Vacuum actuator", "intake-vacuum-actuator", "11_3327 · 09"],
      ["Vacuum converter", "egr-vacuum-converter", "11_3327 · 11"],
    ],
  },
  {
    title: "DPF & sensors · S200",
    path: "Turbo outlet → DPF → downstream exhaust",
    items: [
      ["Turbo/DPF inlet clamp", "dpf-vband-clamp", "18_0591 · 02"],
      ["DPF assembly", "dpf-assembly", "18_0591 · 01 · S200"],
      ["Outlet clamp", "dpf-outlet-clamp", "18_0591 · 04"],
      ["Mounting brace", "dpf-mounting-brace", "18_0591 · 07"],
      ["Temperature sensor", "exhaust-temperature-sensor", "18_0785 · 01"],
      ["Oxygen sensor", "dpf-oxygen-sensor", "18_0785 · 03"],
      ["Pressure sensor", "dpf-pressure-sensor", "18_0785 · 05"],
      ["Pressure hose", "dpf-pressure-hose", "18_0785 · 07 · LHD"],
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
