"use client";

const assemblies = [
  {
    title: "Front axle · S226",
    path: "3D front axle → sports strut and wheel location",
    items: [
      ["Left S226 strut", "front-s226-strut-left", "31_0735 · 01"],
      ["Right S226 strut", "front-s226-strut-right", "31_0735 · 01"],
      ["VIN spring selection", "front-spring-selection-s226", "31_0716 · spring table"],
      ["Guide support", "front-s226-top-mount", "31_0716 · 01"],
      ["Bump stop", "front-s226-bump-stop", "31_0716 · 10"],
      ["Left tension strut", "front-tension-strut-left", "31_0715 · 09"],
      ["Left wishbone", "front-wishbone-left", "31_0715 · 14"],
      ["S226 anti-roll bar", "front-stabilizer-s226", "31_0728 · 01"],
    ],
  },
  {
    title: "Rear axle · S226/S402",
    path: "3D rear axle → Touring spring, damper and multi-link",
    items: [
      ["S226 rear damper", "rear-shock-m-sport", "33_1283 · 02"],
      ["VIN spring selection", "rear-spring-selection-s226", "33_1283 · spring table"],
      ["Shock mounts", "rear-shock-upper-mount", "33_1283 · 07"],
      ["Trailing arm kit", "rear-trailing-arm-kit", "33_1230 · 11"],
      ["Track-control arm kit", "rear-track-control-arm-kit", "33_1230 · 14"],
      ["Wishbone kit", "rear-wishbone-kit", "33_1230 · 18"],
      ["14 mm anti-roll bar", "rear-stabilizer-s226-s402", "33_1280 · 01"],
      ["14 mm mounting", "rear-stabilizer-bushing-14mm", "33_1280 · 02"],
    ],
  },
  {
    title: "Shared VU31 chassis",
    path: "Carrier → side-specific arms → wheel carrier",
    items: [
      ["Front axle support", "front-axle-support", "31_0715 · 01"],
      ["Left tension strut", "front-tension-strut-left", "31_0715 · 09"],
      ["Right tension strut", "front-tension-strut-right", "31_0715 · 09"],
      ["Left wishbone", "front-wishbone-left", "31_0715 · 14"],
      ["Right wishbone", "front-wishbone-right", "31_0715 · 14"],
      ["Rear axle carrier", "rear-axle-carrier", "33_1229 · 01 · VIN check"],
      ["Left wheel carrier", "rear-wheel-carrier-left", "33_1230 · 01"],
      ["Right wheel carrier", "rear-wheel-carrier-right", "33_1230 · 01"],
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
