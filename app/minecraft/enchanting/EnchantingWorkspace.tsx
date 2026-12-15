"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { acquisition, armourSet, BY_ID, conflictWith, ENCHANTMENTS, enchantability, enchantLabel, FAMILIES, familyOf, iconFor, ITEM_BY_ID, ITEMS, presetsFor, roman, RULES, SOURCE, supported, tableMax, VERIFIED_ON, VERSION, type Enchantment, type EnchantMap } from "./catalogue";
import { MAX_BOOKS, penaltyAfter, scratchBooks, validateEnchantments, type AnvilPlan, type BookInput, type PlanResult, type Slot } from "./anvil-optimizer.mjs";

type History = { history: string; exact: number };
type OwnedBook = History & { id: string; enchants: EnchantMap; quantity: number };
type Preferences = {
  item: string; desired: EnchantMap; existing: boolean; current: EnchantMap; history: string; exact: number;
  bookMode: "scratch" | "inventory"; books: OwnedBook[]; creative: boolean;
  tab: "builder" | "armour" | "database" | "table";
  armour: { style: string; water: string; soul: boolean; thorns: boolean; material: string };
};
const STORAGE_KEY = "pelmeniicc-enchanting-java-26.2-v1";
const INITIAL: Preferences = {
  item: "diamond_pickaxe", desired: { efficiency: 5, unbreaking: 3, fortune: 3, mending: 1 },
  existing: false, current: {}, history: "0", exact: 0, bookMode: "scratch", books: [], creative: false, tab: "builder",
  armour: { style: "general", water: "depth", soul: false, thorns: false, material: "diamond" },
};
const historyCost = (value: History) => value.history === "unknown" ? 0 : value.history === "exact" ? value.exact : penaltyAfter(Number(value.history));
const listEntries = (values: EnchantMap) => Object.entries(values).sort(([a], [b]) => (BY_ID[a]?.name || a).localeCompare(BY_ID[b]?.name || b));
const numeric = (text: string, maximum: number, minimum = 0) => Math.min(maximum, Math.max(minimum, Math.floor(Number(text) || 0)));
let bookSequence = 0;
const newBookId = () => `book-${Date.now().toString(36)}-${++bookSequence}`;

function ItemIcon({ id, large = false }: { id: string; large?: boolean }) {
  const url = iconFor(id);
  return <span className={`eg-item-icon ${large ? "large" : ""}`} aria-hidden="true">{url ?
    // Native 16px sprites are intentionally rendered without resampling.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} width="32" height="32" alt="" /> : <span className="eg-item-fallback">{id === "shield" ? "SH" : familyOf(id) === "heads" ? "HD" : "AR"}</span>}</span>;
}
function EnchantList({ values, onDetails }: { values: EnchantMap; onDetails?: (id: string) => void }) {
  return <ul className="eg-enchant-list">{listEntries(values).map(([id, level]) => <li key={id}>{onDetails ? <button onClick={() => onDetails(id)}>{enchantLabel(id, level)}</button> : enchantLabel(id, level)}</li>)}</ul>;
}
function HistoryInput({ value, onChange, label = "Previous anvil work" }: { value: History; onChange: (value: History) => void; label?: string }) {
  return <div className="eg-history"><label>{label}<select aria-label={label} value={value.history} onChange={(e) => onChange({ ...value, history: e.target.value })}>
    <option value="0">0 · fresh (penalty 0)</option>{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} · penalty {penaltyAfter(n)}</option>)}
    <option value="unknown">Unknown</option><option value="exact">Enter exact prior-work penalty</option>
  </select></label>{value.history === "exact" && <label>Prior-work penalty<input type="number" min="0" max="2147483647" value={value.exact} onChange={(e) => onChange({ ...value, exact: numeric(e.target.value, 2147483647) })} /></label>}</div>;
}

export default function EnchantingWorkspace() {
  const [prefs, setPrefs] = useState<Preferences>(INITIAL);
  const [restored, setRestored] = useState(false);
  const [storageNote, setStorageNote] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [details, setDetails] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<PlanResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [alternative, setAlternative] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [copyStatus, setCopyStatus] = useState("");
  const workerRef = useRef<Worker | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);
  const item = ITEM_BY_ID[prefs.item] || ITEM_BY_ID.diamond_pickaxe;
  const current = prefs.existing ? prefs.current : {};
  const available = useMemo(() => supported(prefs.item), [prefs.item]);
  const presets = useMemo(() => presetsFor(prefs.item), [prefs.item]);
  const unknown = (prefs.existing && prefs.history === "unknown") || (prefs.bookMode === "inventory" && prefs.books.some((b) => b.history === "unknown"));
  const expandedBooks: BookInput[] = prefs.books.flatMap((b, index) => Array.from({ length: b.quantity }, (_, copy) => ({ enchantments: b.enchants, penalty: historyCost(b), label: `Owned book ${index + 1}${b.quantity > 1 ? ` · copy ${copy + 1}` : ""}` })));
  const neededBooks = scratchBooks(prefs.desired, current, RULES);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const bookOkay = Array.isArray(saved.books) && saved.books.length <= MAX_BOOKS && saved.books.every((b: OwnedBook) => b && typeof b.id === "string" && Number.isInteger(b.quantity) && b.quantity > 0 && b.quantity <= MAX_BOOKS && !validateEnchantments(b.enchants, RULES) && Number.isFinite(historyCost(b)));
        if (ITEM_BY_ID[saved.item] && !validateEnchantments(saved.desired, RULES, saved.item) && !validateEnchantments(saved.current, RULES, saved.item) && bookOkay) {
          // Restore external browser state only after hydration.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setPrefs({ ...INITIAL, ...saved, armour: { ...INITIAL.armour, ...saved.armour }, tab: ["builder", "armour", "database", "table"].includes(saved.tab) ? saved.tab : "builder" });
        }
      }
    } catch { setStorageNote("Saved choices could not be restored. The planner still works for this visit."); }
    setRestored(true);
    return () => workerRef.current?.terminate();
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); }
    catch {
      // Report a failure from this external storage operation to the user.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStorageNote("Browser storage is unavailable; choices will last for this visit only.");
    }
  }, [prefs, restored]);

  function update(patch: Partial<Preferences>, affectsPlan = true) {
    if (affectsPlan) { workerRef.current?.terminate(); workerRef.current = null; setCalculating(false); setResult(null); setDone([]); setCopyStatus(""); }
    setPrefs((old) => ({ ...old, ...patch }));
    setNotice("");
  }
  function chooseItem(id: string, desired?: EnchantMap) {
    update({ item: id, desired: desired || presetsFor(id)[0]?.enchants || {}, current: {}, existing: false, history: "0", exact: 0, tab: "builder" });
    setItemSearch("");
    if (window.innerWidth <= 740) requestAnimationFrame(() => document.getElementById("eg-builder-equipment")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function choosePreset(index: number) {
    const preset = presets[index];
    if (!preset) return;
    const desired = { ...preset.enchants };
    for (const [id, level] of Object.entries(current)) desired[id] = Math.max(desired[id] || 0, level);
    const invalid = validateEnchantments(desired, RULES, prefs.item);
    if (invalid) { setNotice("This preset conflicts with an enchantment already on your item. An anvil cannot replace that enchantment."); return; }
    update({ desired }); setNotice(preset.note);
  }
  function changeCurrent(id: string, level: number) {
    const next = { ...prefs.current };
    if (level) next[id] = level; else delete next[id];
    const desired = { ...prefs.desired };
    if (level) { for (const other of BY_ID[id].conflicts) delete desired[other]; desired[id] = Math.max(desired[id] || 0, level); }
    update({ current: next, desired });
  }
  function toggleExisting() {
    if (prefs.existing) { update({ existing: false }); return; }
    const desired = { ...prefs.desired };
    for (const [id, level] of Object.entries(prefs.current)) {
      for (const other of BY_ID[id].conflicts) delete desired[other];
      desired[id] = Math.max(desired[id] || 0, level);
    }
    update({ existing: true, desired });
  }
  function toggleDesired(id: string) {
    if (current[id]) return;
    const desired = { ...prefs.desired };
    if (desired[id]) delete desired[id]; else desired[id] = BY_ID[id].maxLevel;
    update({ desired });
  }
  function setBook(index: number, patch: Partial<OwnedBook>) { update({ books: prefs.books.map((b, i) => i === index ? { ...b, ...patch } : b) }); }
  function fillBooks() {
    const grouped: OwnedBook[] = [];
    for (const b of neededBooks) {
      const same = grouped.find((g) => JSON.stringify(g.enchants) === JSON.stringify(b.enchantments));
      if (same) same.quantity++;
      else grouped.push({ id: newBookId(), enchants: b.enchantments, quantity: 1, history: "0", exact: 0 });
    }
    update({ books: grouped });
  }
  function calculate() {
    workerRef.current?.terminate();
    setResult(null); setCalculating(true); setProgress(0); setAlternative(0); setDone([]); setCopyStatus("");
    try {
      const worker = new Worker(new URL("./anvil.worker.ts", import.meta.url), { type: "module" });
      workerRef.current = worker;
      worker.onmessage = (event) => {
        if (event.data.progress !== undefined) setProgress(event.data.progress);
        if (event.data.result) {
          setResult(event.data.result); setCalculating(false); worker.terminate(); workerRef.current = null;
          requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
      };
      worker.onerror = () => { setResult({ status: "error", message: "The calculation could not start. Reload the page and try again.", plans: [] }); setCalculating(false); worker.terminate(); workerRef.current = null; };
      worker.postMessage({ rules: RULES, itemId: prefs.item, target: prefs.desired, current, penalty: prefs.existing ? historyCost(prefs) : 0, creative: prefs.creative, ...(prefs.bookMode === "inventory" ? { books: expandedBooks } : {}) });
    } catch { setCalculating(false); setResult({ status: "error", message: "Your browser could not start the background calculator.", plans: [] }); }
  }
  async function copyPlan(plan: AnvilPlan) {
    const slotName = (slot: Slot) => slot.leafIndex === 0 ? item.name : slot.step ? slot.label : slot.label.startsWith("Owned") ? slot.label : `Starting book ${slot.leafIndex}`;
    const text = [`${item.name} · Minecraft Java ${VERSION}`, ...listEntries(plan.enchantments).map(([id, n]) => enchantLabel(id, n)), "", ...plan.steps.map((s) => `${s.step}. LEFT: ${slotName(s.left)} [${listEntries(s.left.enchantments).map(([id, n]) => enchantLabel(id, n)).join(", ") || "unenchanted"}] + RIGHT: ${slotName(s.right)} [${listEntries(s.right.enchantments).map(([id, n]) => enchantLabel(id, n)).join(", ")}] → ${s.output.label}; ${s.cost} levels; resulting prior-work penalty ${s.output.penalty}`), "", `Total: ${plan.totalCost} levels (sum of charges, not XP points). Peak: ${plan.peakCost}. Operations: ${plan.operations}. Final penalty: ${plan.penalty}.`, unknown ? "Unknown prior work: this is a zero-penalty baseline; confirm each cost in-game." : "", prefs.creative ? "Creative spends no XP; costs shown are theoretical anvil display costs." : "Survival: every operation must be below 40 levels."].filter(Boolean).join("\n");
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const field = document.createElement("textarea");
        field.value = text; field.setAttribute("readonly", "");
        field.style.position = "fixed"; field.style.left = "-9999px";
        document.body.appendChild(field); field.select();
        const copied = document.execCommand("copy"); field.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      setCopyStatus("Plan copied");
    } catch { setCopyStatus("Clipboard unavailable. You can select and copy the displayed steps."); }
  }

  const familyMatches = FAMILIES.filter((f) => !itemSearch.trim() || ITEMS.some((i) => i.family === f.id && `${i.name} ${f.name}`.toLowerCase().includes(itemSearch.trim().toLowerCase())));
  return <main className="minecraft-shell enchanting-shell">
    <header className="minecraft-header">
      <Link className="minecraft-brand" href="/" aria-label="Back to Pelmeniicc Wiki"><span>P</span><strong>Pelmeniicc Wiki</strong></Link>
      <nav aria-label="Main navigation"><Link href="/">Home</Link><Link href="/bmw">BMW</Link><Link className="active" href="/minecraft">Minecraft</Link></nav>
      <div className="world-badge"><span>Java {VERSION}</span><code>Vanilla enchanting</code></div>
    </header>
    <div className="eg-container">
      <nav className="minecraft-section-nav" aria-label="Minecraft navigation"><Link href="/minecraft">World map</Link><Link href="/minecraft/enchanting" className="active" aria-current="page">Enchanting Guide</Link></nav>
      <section className="eg-heading"><div><p className="eg-eyebrow">Minecraft workbench</p><h1>Enchanting Guide</h1><p>Choose your gear. Build your enchantments. Get the cheapest anvil order.</p></div><div className="eg-release"><span className="eg-status-dot" />Java {VERSION}<span>43 enchantments · vanilla rules</span></div></section>
      <div className="eg-tabs" role="tablist" aria-label="Enchanting tools">{([['builder', 'Item builder'], ['armour', 'Armour set'], ['database', 'Enchantment database'], ['table', 'Table & books']] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={prefs.tab === id} aria-controls={`eg-${id}`} id={`eg-tab-${id}`} onClick={() => update({ tab: id }, false)}>{label}{id === "database" && <span>43</span>}</button>)}</div>
      {storageNote && <p className="eg-warning" role="status">{storageNote}</p>}

      {prefs.tab === "builder" && <div id="eg-builder" role="tabpanel" aria-labelledby="eg-tab-builder" className="eg-workbench">
        <aside className="eg-panel eg-picker">
          <div className="eg-panel-heading"><span className="eg-step-number">1</span><h2>Choose an item</h2></div>
          <label className="eg-search"><span className="eg-sr-only">Search items</span><input type="search" placeholder="Search items…" value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} /></label>
          <div className="eg-item-grid">{familyMatches.map((f) => {
            const exactMatch = ITEMS.find((i) => i.family === f.id && i.name.toLowerCase().includes(itemSearch.trim().toLowerCase()));
            const representative = itemSearch.trim() && exactMatch ? exactMatch.id : f.representative;
            return <button key={f.id} className={item.family === f.id ? "selected" : ""} onClick={() => chooseItem(representative)} aria-pressed={item.family === f.id} title={f.group}><ItemIcon id={representative} /><span>{f.name}</span></button>;
          })}</div>
          {!familyMatches.length && <p className="eg-muted">No enchantable item matches that name.</p>}
          <p className="eg-picker-note">Copper gear and spears included. Heads, pumpkins and compasses support curses only.</p>
        </aside>

        <div className="eg-build-column">
          <section className="eg-panel eg-builder-panel" id="eg-builder-equipment">
            <div className="eg-selected-item"><ItemIcon id={prefs.item} large /><div><p className="eg-eyebrow">Your equipment</p><h2>{item.name}</h2><span>{available.length} applicable enchantments</span></div>
              {ITEMS.filter((i) => i.family === item.family).length > 1 && <label className="eg-variant">Item variant<select aria-label="Item variant" value={prefs.item} onChange={(e) => { const id = e.target.value; update({ item: id }); }}>
                {ITEMS.filter((i) => i.family === item.family).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select></label>}
            </div>
            <div className="eg-preset-row"><span>Quick builds</span>{presets.map((p, i) => <button key={p.name} className={JSON.stringify(listEntries(prefs.desired)) === JSON.stringify(listEntries(p.enchants)) ? "active" : ""} onClick={() => choosePreset(i)}>{p.name}</button>)}{!presets.length && <span className="eg-muted">Choose enchantments below.</span>}</div>
            {notice && <p className="eg-inline-note" role="status">{notice}</p>}
            <details className="eg-existing" open={prefs.existing}><summary onClick={(event) => { event.preventDefault(); toggleExisting(); }}>My item already has enchantments <span>{prefs.existing ? "Editing current item −" : "Set current item +"}</span></summary>
              <div className="eg-existing-content"><p>Enter what is on the item now. Existing enchantments stay on the final item; an anvil can upgrade them but cannot remove them.</p>
                <div className="eg-current-grid">{available.map((e) => <label key={e.id}>{e.name}<select aria-label={`Current ${e.name}`} value={prefs.current[e.id] || 0} onChange={(event) => changeCurrent(e.id, Number(event.target.value))}>
                  <option value="0">Not on item</option>{Array.from({ length: e.maxLevel }, (_, n) => <option key={n} value={n + 1} disabled={conflictWith(e.id, prefs.current).length > 0}>{roman(n + 1)}</option>)}
                </select></label>)}</div>
                <HistoryInput value={prefs} onChange={(h) => update(h)} />
                <p className="eg-small">The count is the item’s work depth: 0, 1, 3, 7, 15… penalty. A previously combined donor can raise it further than your direct operation count. Use the exact penalty if known; “Unknown” calculates a zero-penalty baseline.</p>
              </div>
            </details>
            <div className="eg-panel-heading eg-enchant-heading"><span className="eg-step-number">2</span><h2>Build your enchantments</h2><button className="eg-text-button" onClick={() => update({ desired: { ...current } })}>Clear additions</button></div>
            <p className="eg-builder-instruction">Tick an enchantment to add it. Open <span className="eg-info-demo">i</span> for effects, acquisition and conflicts.</p>
            <div className="eg-enchantment-grid">{available.map((e) => {
              const selected = !!prefs.desired[e.id];
              const blocked = conflictWith(e.id, prefs.desired);
              const table = tableMax(e, prefs.item);
              return <article key={e.id} className={`eg-enchantment ${selected ? "chosen" : ""} ${blocked.length ? "blocked" : ""} ${e.curse ? "curse" : ""}`}>
                <div className="eg-enchantment-top"><label><input type="checkbox" checked={selected} disabled={!!blocked.length || !!current[e.id]} onChange={() => toggleDesired(e.id)} aria-label={`Add ${e.name}`} /><strong>{e.name}</strong></label><button className="eg-info" onClick={() => setDetails(e.id)} aria-label={`Details for ${e.name}`}>i</button></div>
                <p>{e.summary}</p>
                {blocked.length ? <p className="eg-conflict">Unavailable: conflicts with {blocked.map((id) => BY_ID[id].name).join(" and ")}.</p> : <div className="eg-enchantment-bottom"><div className="eg-tags"><span>Max {roman(e.maxLevel)}</span>{e.treasure ? <span className="treasure">Treasure</span> : <span>{table ? `Table ≤ ${roman(table)}` : "Book / anvil"}</span>}{current[e.id] && <span className="existing">On item {roman(current[e.id])}</span>}</div>{selected && e.maxLevel > 1 && <select aria-label={`${e.name} level`} value={prefs.desired[e.id]} onChange={(event) => update({ desired: { ...prefs.desired, [e.id]: Number(event.target.value) } })}>{Array.from({ length: e.maxLevel }, (_, n) => <option value={n + 1} key={n} disabled={n + 1 < (current[e.id] || 0)}>{roman(n + 1)}</option>)}</select>}</div>}
              </article>;
            })}</div>
          </section>

          <section className="eg-panel eg-book-panel">
            <div className="eg-panel-heading"><ItemIcon id="book" /><h2>Your starting books</h2></div>
            <div className="eg-segmented" aria-label="Book input mode"><button aria-pressed={prefs.bookMode === "scratch"} onClick={() => update({ bookMode: "scratch" })}>Plan from scratch</button><button aria-pressed={prefs.bookMode === "inventory"} onClick={() => update({ bookMode: "inventory" })}>I already have these books</button></div>
            {prefs.bookMode === "scratch" ? <div className="eg-scratch-books"><p>Assume fresh books at the requested level. Wind Burst starts from level I loot books. Existing enchantments are taken into account.</p><div className="eg-book-chips">{neededBooks.map((b, i) => <span key={i}>{listEntries(b.enchantments).map(([id, n]) => enchantLabel(id, n)).join(" + ")}</span>)}{!neededBooks.length && <span>No additional books needed.</span>}</div><p className="eg-small">Book acquisition and table enchanting are separate from anvil cost. A book you previously combined is not fresh: use inventory mode and enter its work history.</p></div> : <div className="eg-owned-books">
              <div className="eg-owned-tools"><p>{expandedBooks.length} / {MAX_BOOKS} books for exact search</p><button className="eg-text-button" onClick={fillBooks}>Fill with required books</button></div>
              {prefs.books.map((b, index) => <div className="eg-owned-book" key={b.id}><div className="eg-book-header"><strong>Owned book {index + 1}</strong><label>Quantity<input aria-label={`Book ${index + 1} quantity`} type="number" min="1" max="12" value={b.quantity} onChange={(e) => setBook(index, { quantity: numeric(e.target.value, 12, 1) })} /></label><button className="eg-text-button" onClick={() => update({ books: prefs.books.filter((_, i) => i !== index) })} aria-label={`Remove book ${index + 1}`}>Remove</button></div>
                {listEntries(b.enchants).map(([id, level]) => <div className="eg-book-enchantment" key={id}><select aria-label={`Book ${index + 1} enchantment ${BY_ID[id].name}`} value={id} onChange={(e) => { const enchants = { ...b.enchants }; delete enchants[id]; enchants[e.target.value] = Math.min(level, BY_ID[e.target.value].maxLevel); setBook(index, { enchants }); }}>{ENCHANTMENTS.map((e) => <option key={e.id} value={e.id} disabled={e.id !== id && (!!b.enchants[e.id] || conflictWith(e.id, b.enchants).filter((other) => other !== id).length > 0)}>{e.name}</option>)}</select>
                  <select aria-label={`Book ${index + 1} ${BY_ID[id].name} level`} value={level} onChange={(e) => setBook(index, { enchants: { ...b.enchants, [id]: Number(e.target.value) } })}>{Array.from({ length: BY_ID[id].maxLevel }, (_, n) => <option key={n} value={n + 1}>{roman(n + 1)}</option>)}</select><button className="eg-remove-enchant" aria-label={`Remove ${BY_ID[id].name} from book ${index + 1}`} onClick={() => { const enchants = { ...b.enchants }; delete enchants[id]; setBook(index, { enchants }); }}>×</button>
                </div>)}
                <label className="eg-add-book-enchant">Add another enchantment to this book<select aria-label={`Add enchantment to book ${index + 1}`} value="" onChange={(e) => { if (e.target.value) setBook(index, { enchants: { ...b.enchants, [e.target.value]: 1 } }); }}><option value="">Choose enchantment…</option>{ENCHANTMENTS.filter((e) => !b.enchants[e.id] && !conflictWith(e.id, b.enchants).length).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
                <HistoryInput value={b} onChange={(h) => setBook(index, h)} label={`Book ${index + 1} work history`} />
              </div>)}
              <button className="eg-secondary" disabled={prefs.books.length >= MAX_BOOKS} onClick={() => update({ books: [...prefs.books, { id: newBookId(), enchants: { [neededBooks[0] ? Object.keys(neededBooks[0].enchantments)[0] : available[0]?.id || "mending"]: 1 }, quantity: 1, history: "0", exact: 0 }] })}>+ Add owned book</button>
              <p className="eg-small">Enter the books exactly as they are. The optimiser may leave extras unused. Compatible extra enchantments on a mixed book must be included in your desired item; incompatible ones can be discarded by the anvil with the normal surcharge.</p>
            </div>}
          </section>
        </div>

        <aside className="eg-plan-column"><section className="eg-panel eg-final-card"><p className="eg-eyebrow">Final item</p><div className="eg-final-title"><ItemIcon id={prefs.item} large /><h2>{item.name}</h2></div><EnchantList values={prefs.desired} onDetails={setDetails} />{!Object.keys(prefs.desired).length && <p className="eg-muted">Select enchantments to build your item.</p>}
          <div className="eg-final-meta"><span>Enchantment count</span><strong>{Object.keys(prefs.desired).length}</strong><span>Starting books</span><strong>{prefs.bookMode === "scratch" ? neededBooks.length : expandedBooks.length}</strong><span>Initial item penalty</span><strong>{prefs.existing ? prefs.history === "unknown" ? "Unknown" : historyCost(prefs) : 0}</strong></div>
          <label className="eg-mode">Game mode<select value={prefs.creative ? "creative" : "survival"} onChange={(e) => update({ creative: e.target.value === "creative" })}><option value="survival">Survival · each step under 40</option><option value="creative">Creative · no cost limit</option></select></label>
          {unknown && <p className="eg-warning">Unknown prior work: the calculation assumes penalty 0 for unknown inputs. Costs are a lower-bound estimate; an in-game step can still be Too Expensive.</p>}
          <button className="eg-primary eg-calculate" onClick={calculate} disabled={calculating}><span className="eg-step-number">3</span>{calculating ? `Calculating… ${progress}%` : "Calculate best order"}<span aria-hidden="true">→</span></button>
          {calculating && <button className="eg-text-button" onClick={() => { workerRef.current?.terminate(); workerRef.current = null; setCalculating(false); }}>Cancel calculation</button>}
          <p className="eg-small">Minimises the sum of anvil level charges across all book groupings and slot orders. Exact search, up to {MAX_BOOKS} books.</p>
          <details className="eg-how"><summary>What the calculation includes</summary><p>Enchantment levels and book multipliers, both inputs’ prior-work penalties, equal-level upgrades, compatibility and the Survival 40-level limit. Books can be combined before or between item operations.</p><p>It does not include renaming, durability repairs or sacrificial equipment. Keep the same name during each step. Creative spends no XP; displayed costs are theoretical. Custom datapacks and command-only levels are outside this guide.</p><p>Levels are summed charges, not XP points or the level you need to reach before starting. Replenishing only to each step’s requirement is generally more XP-efficient than banking many levels.</p></details>
        </section></aside>

        {(result || calculating) && <section className="eg-panel eg-results" ref={resultRef} aria-live="polite"><div className="eg-panel-heading"><span className="eg-step-number">✓</span><h2>Recommended combination order</h2></div>{calculating ? <p>Comparing book trees and slot orders… {progress}%</p> : result?.status !== "ok" ? <div className="eg-no-result"><h3>{result?.status === "impossible" ? "This item cannot be finished with these inputs" : "Check the planning inputs"}</h3><p>{result?.message}</p>{!prefs.creative && result?.status === "impossible" && <p>If every book is present, check its prior-work penalty. Creative mode can reveal an order that exceeds Survival’s limit, but it cannot make that order usable in Survival.</p>}</div> : result && <>
          <div className="eg-alternatives">{result.plans.map((p, i) => <button key={i} aria-pressed={alternative === i} onClick={() => { setAlternative(i); setDone([]); setCopyStatus(""); }}>{i === 0 ? "Best order" : `Alternative ${i + 1}`}<span>{p.totalCost} levels</span></button>)}</div>
          <PlanOutput plan={result.plans[alternative] || result.plans[0]} itemName={item.name} itemId={prefs.item} creative={prefs.creative} unknown={unknown} done={done} toggleDone={(step) => setDone((old) => old.includes(step) ? old.filter((n) => n !== step) : [...old, step])} onDetails={setDetails} />
          <div className="eg-result-footer"><button className="eg-secondary" onClick={() => copyPlan(result.plans[alternative] || result.plans[0])}>Copy full plan</button><span role="status">{copyStatus}</span><span>{result.searchedStates?.toLocaleString()} distinct states compared</span></div>
        </>}</section>}
      </div>}

      {prefs.tab === "armour" && <ArmourBuilder settings={prefs.armour} onChange={(armour) => update({ armour }, false)} onPlan={(id, desired) => { chooseItem(id, desired); update({ bookMode: "scratch" }, false); }} onDetails={setDetails} />}
      {prefs.tab === "database" && <EnchantmentDatabase itemId={prefs.item} desired={prefs.desired} onDetails={setDetails} />}
      {prefs.tab === "table" && <TableGuide onDetails={setDetails} />}

      {prefs.tab === "builder" && result?.status !== "ok" && <div className="eg-mobile-action"><div><strong>{item.name}</strong><span>{Object.keys(prefs.desired).length} enchantments selected</span></div><button className="eg-primary" onClick={calculate} disabled={calculating}>{calculating ? "Calculating…" : "Calculate best order"}<span aria-hidden="true">→</span></button></div>}

      <footer className="eg-footer"><p>Java {VERSION} · normal vanilla rules · checked {VERIFIED_ON}<span>Choices are saved in this browser.</span></p><details><summary>Data sources & version notes</summary><p>All 43 enchantments, supported-item tags, exclusivity sets, maximum levels, treasure flags, table pools and default trade tags were extracted from the <a href={SOURCE.manifest} target="_blank" rel="noreferrer">official Java 26.2 release manifest</a> and its SHA-1-verified game archive. Effects come from the same enchantment definitions. Costs were checked against <code>AnvilMenu</code>; bookshelf and table rules against <code>EnchantmentMenu</code>, <code>EnchantmentHelper</code> and <code>EnchantingTableBlock</code>.</p><p><a href="https://www.minecraft.net/en-us/article/minecraft-java-edition-26-2" target="_blank" rel="noreferrer">Official 26.2 release notes</a> · <a href="https://minecraft.wiki/w/Enchanting" target="_blank" rel="noreferrer">Minecraft Wiki: enchanting</a> · <a href="https://minecraft.wiki/w/Anvil_mechanics" target="_blank" rel="noreferrer">Minecraft Wiki: anvil mechanics</a>. Wiki access was unavailable during verification, so the actual 26.2 release data and executable rules are the authority here. Earlier Lunge descriptions mention six food points; 26.2’s effect predicate requires seven. Enchantment power now accepts replaceable gap blocks, so the bookshelf guide uses the safe clear-air layout.</p><p>The optional Villager Trade Rebalance experiment is excluded. A server datapack, mod or experiment may change these rules. Item sprites © Mojang; used as factual item illustrations. This fan guide is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.</p></details></footer>
    </div>
    {details && BY_ID[details] && <EnchantmentDetails enchantment={BY_ID[details]} itemId={prefs.item} onClose={() => setDetails(null)} onSelect={setDetails} />}
  </main>;
}

function PlanOutput({ plan, itemName, itemId, creative, unknown, done, toggleDone, onDetails }: { plan: AnvilPlan; itemName: string; itemId: string; creative: boolean; unknown: boolean; done: number[]; toggleDone: (step: number) => void; onDetails: (id: string) => void }) {
  const slotTitle = (slot: Slot) => slot.leafIndex === 0 ? itemName : slot.step ? slot.label : slot.label.startsWith("Owned") ? slot.label : `Starting book ${slot.leafIndex}`;
  return <><div className="eg-result-metrics"><div><strong>{plan.totalCost}</strong><span>{unknown ? "Baseline total levels" : "Total anvil levels"}</span></div><div><strong>{plan.operations}</strong><span>Anvil operations</span></div><div><strong>{plan.peakCost}</strong><span>Highest single step</span></div><div><strong>{plan.penalty}</strong><span>Final prior-work penalty</span></div></div>
    <div className={`eg-risk ${unknown ? "uncertain" : ""}`}><strong>{unknown ? "Too Expensive risk: unknown" : creative ? "Creative: no level limit or XP payment" : "Too Expensive risk: none for these inputs"}</strong><span>{unknown ? "Unknown inputs use penalty 0. Confirm each cost at the anvil before following the next step." : creative ? "Costs shown are theoretical anvil charges. Survival blocks a step at 40 levels or more." : "Every step costs fewer than 40 levels. Use the specified inputs and slot order."}</span></div>
    {plan.unusedBooks.length > 0 && <p className="eg-inline-note">Unused: {plan.unusedBookLabels.join(", ")}. Keep them for another item.</p>}
    {!plan.steps.length && <p className="eg-complete-message">Your item already has the requested enchantments. No anvil work is needed.</p>}
    <ol className="eg-anvil-steps">{plan.steps.map((step) => <li key={step.step} className={done.includes(step.step) ? "completed" : ""}><div className="eg-anvil-step-top"><label><input type="checkbox" checked={done.includes(step.step)} onChange={() => toggleDone(step.step)} aria-label={`Complete step ${step.step}`} /><strong>Step {step.step}</strong></label><span>{step.cost} levels</span></div><div className="eg-anvil-slots"><div className="eg-slot"><span className="eg-slot-label">LEFT · keep this</span><div className="eg-slot-title"><ItemIcon id={step.left.kind === "item" ? itemId : "book"} /><strong>{slotTitle(step.left)}</strong></div><EnchantList values={step.left.enchantments} /><small>Prior-work penalty {step.left.penalty}</small></div><span className="eg-anvil-symbol" aria-hidden="true">+</span><div className="eg-slot"><span className="eg-slot-label">RIGHT · consumed</span><div className="eg-slot-title"><ItemIcon id="book" /><strong>{slotTitle(step.right)}</strong></div><EnchantList values={step.right.enchantments} /><small>Prior-work penalty {step.right.penalty}</small></div><span className="eg-anvil-symbol" aria-hidden="true">→</span><div className="eg-slot eg-slot-output"><span className="eg-slot-label">RESULT</span><div className="eg-slot-title"><ItemIcon id={step.output.kind === "item" ? itemId : "book"} /><strong>{step.output.label}</strong></div><EnchantList values={step.output.enchantments} /><small>New prior-work penalty {step.output.penalty}</small></div></div><p className="eg-cost-breakdown">{step.enchantmentCost} enchantment cost + {step.priorWorkCost} prior work{step.conflictCost ? ` + ${step.conflictCost} conflict surcharge` : ""} = <strong>{step.cost} levels</strong>{step.dropped.length > 0 && <span> · Discarded: {step.dropped.map((id) => BY_ID[id].name).join(", ")}</span>}</p></li>)}</ol>
    <div className="eg-finished-item"><ItemIcon id={itemId} large /><div><h3>Finished {itemName}</h3><EnchantList values={plan.enchantments} onDetails={onDetails} /></div></div>
    <p className="eg-small">Total levels are the sum spent across operations, not raw XP points or a required starting player level. A higher-level input may leave an enchantment above your requested minimum; the finished item above shows the actual result.</p>
  </>;
}

function ArmourBuilder({ settings, onChange, onPlan, onDetails }: { settings: Preferences["armour"]; onChange: (settings: Preferences["armour"]) => void; onPlan: (id: string, desired: EnchantMap) => void; onDetails: (id: string) => void }) {
  const pieces = armourSet(settings.style, settings.water, settings.soul, settings.thorns, settings.material);
  const specialist = settings.style !== "general";
  return <section id="eg-armour" role="tabpanel" aria-labelledby="eg-tab-armour" className="eg-panel eg-armour"><div className="eg-section-intro"><p className="eg-eyebrow">Four pieces, one plan</p><h2>Build your armour set</h2><p>Coordinate protection across the set, then send each piece to the anvil planner.</p></div><div className="eg-armour-controls"><label>Protection strategy<select value={settings.style} onChange={(e) => onChange({ ...settings, style: e.target.value })}><option value="general">General survival</option><option value="fire">Nether / fire defence</option><option value="blast">Explosion defence</option><option value="projectile">Projectile defence</option></select></label><label>Material<select value={settings.material} onChange={(e) => onChange({ ...settings, material: e.target.value })}>{["netherite", "diamond", "iron", "copper", "golden", "chainmail", "leather"].map((m) => <option key={m} value={m}>{m === "golden" ? "Gold" : m[0].toUpperCase() + m.slice(1)}</option>)}</select></label><label>Boot movement<select value={settings.water} onChange={(e) => onChange({ ...settings, water: e.target.value })}><option value="depth">Depth Strider · swimming</option><option value="frost">Frost Walker · walking over water</option></select></label><label className="eg-check"><input type="checkbox" checked={settings.soul} onChange={(e) => onChange({ ...settings, soul: e.target.checked })} />Soul Speed boots</label><label className="eg-check"><input type="checkbox" checked={settings.thorns} onChange={(e) => onChange({ ...settings, thorns: e.target.checked })} />Thorns on all four pieces</label></div>
    <div className="eg-armour-summary"><div><strong>{specialist ? "80%" : "64%"}</strong><span>{specialist ? `${settings.style === "blast" ? "Explosion" : settings.style === "fire" ? "Fire" : "Projectile"} damage reduction` : "General enchantment reduction"}</span></div><p>{specialist ? `Three Protection IV pieces give 12 points. One ${BY_ID[`${settings.style}_protection`].name} IV chestplate adds 8 against that damage type, reaching the 20-point cap. Other eligible damage gets 12 points (48%).` : "Four Protection IV pieces give 16 protection points. Each point reduces remaining eligible damage by 4%; the cap is 20 points (80%)."} Material armour defence is calculated separately.</p></div>
    <div className="eg-armour-pieces">{pieces.map((p) => <article key={p.item}><ItemIcon id={p.item} large /><h3>{ITEM_BY_ID[p.item].name}</h3><EnchantList values={p.enchants} onDetails={onDetails} /><button className="eg-secondary" onClick={() => onPlan(p.item, p.enchants)}>Customise & plan this piece →</button></article>)}</div><div className="eg-armour-notes"><p><strong>Fall defence:</strong> Feather Falling IV adds 12 fall points, alongside Protection on the other pieces. Every set above reaches the shared fall-protection cap of 20 points.</p><p><strong>Special enchants:</strong> Swift Sneak belongs on leggings. Depth Strider and Frost Walker conflict; either works with Soul Speed. Thorns is optional because it adds wear, anvil cost and retaliation that can disrupt farms.</p><p><strong>Keep the set complete:</strong> Elytra replaces the chestplate and contributes no Protection. The percentages above assume all four shown pieces are equipped. Nether travel still calls for Fire Resistance and an appropriate gold armour piece near piglins.</p></div></section>;
}

function EnchantmentDatabase({ itemId, desired, onDetails }: { itemId: string; desired: EnchantMap; onDetails: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [filterItem, setFilterItem] = useState("");
  const [treasure, setTreasure] = useState(false);
  const [table, setTable] = useState(false);
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const [inspect, setInspect] = useState("fortune");
  const pool = filterItem ? supported(filterItem) : ENCHANTMENTS;
  const rows = pool.filter((e) => `${e.name} ${e.summary}`.toLowerCase().includes(search.toLowerCase()) && (!treasure || e.treasure) && (!table || (filterItem ? tableMax(e, filterItem) > 0 : e.table)) && (!compatibleOnly || !conflictWith(e.id, desired).length));
  const focused = BY_ID[inspect];
  const shared = (other: Enchantment) => focused.supportedItems.some((id) => other.supportedItems.includes(id));
  return <section id="eg-database" role="tabpanel" aria-labelledby="eg-tab-database" className="eg-database"><div className="eg-panel eg-compatibility"><div><p className="eg-eyebrow">Compatibility explorer</p><h2>What works together?</h2><label>Choose an enchantment<select value={inspect} onChange={(e) => setInspect(e.target.value)}>{ENCHANTMENTS.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label><button className="eg-text-button" onClick={() => onDetails(inspect)}>Read {focused.name} details →</button></div><div><h3>Works with</h3><p className="eg-small">Enchantments that share at least one supported item.</p><div className="eg-compat-chips">{ENCHANTMENTS.filter((e) => e.id !== inspect && shared(e) && !focused.conflicts.includes(e.id)).map((e) => <button key={e.id} onClick={() => onDetails(e.id)}>{e.name}</button>)}</div></div><div><h3>Cannot combine with</h3><div className="eg-compat-chips conflicts">{focused.conflicts.map((id) => <button key={id} onClick={() => onDetails(id)}>{BY_ID[id].name}</button>)}{!focused.conflicts.length && <span>No enchantment conflicts.</span>}</div><p className="eg-small">A legal pair still needs an item that supports both. Some global damage exclusions involve enchantments for different weapons.</p></div></div>
    <section className="eg-panel eg-database-panel"><div className="eg-panel-heading"><h2>All enchantments</h2><span>{rows.length} / 43</span></div><div className="eg-db-filters"><label>Search enchantments<input type="search" placeholder="Name or effect…" value={search} onChange={(e) => setSearch(e.target.value)} /></label><label>Item filter<select value={filterItem} onChange={(e) => setFilterItem(e.target.value)}><option value="">All items</option>{ITEMS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label><label className="eg-check"><input type="checkbox" checked={treasure} onChange={(e) => setTreasure(e.target.checked)} />Treasure only</label><label className="eg-check"><input type="checkbox" checked={table} onChange={(e) => setTable(e.target.checked)} />Table available</label><label className="eg-check"><input type="checkbox" checked={compatibleOnly} onChange={(e) => setCompatibleOnly(e.target.checked)} />Compatible with my build</label></div><p className="eg-small">Build compatibility uses your selected {ITEM_BY_ID[itemId].name}. Apply the item filter as well to restrict supported equipment. “Book” means available as an enchanted book; open a row for the exact acquisition route.</p><div className="eg-table-scroll"><table><thead><tr><th>Enchantment</th><th>Max</th><th>Items</th><th>Table</th><th>Book</th><th>Treasure</th><th>Conflicts</th></tr></thead><tbody>{rows.map((e) => <tr key={e.id} onClick={() => onDetails(e.id)}><td><button onClick={(event) => { event.stopPropagation(); onDetails(e.id); }}>{e.name}</button><small>{e.summary}</small></td><td>{roman(e.maxLevel)}</td><td>{[...new Set(e.supportedItems.map(familyOf))].map((f) => FAMILIES.find((family) => family.id === f)?.name || f).join(", ")}</td><td>{filterItem ? tableMax(e, filterItem) ? `≤ ${roman(tableMax(e, filterItem))}` : "No" : e.table ? "Yes*" : "No"}</td><td>Yes</td><td>{e.treasure ? "Yes" : "No"}</td><td>{e.conflicts.map((id) => BY_ID[id].name).join(", ") || "None"}</td></tr>)}</tbody></table></div>{!rows.length && <p className="eg-empty">No enchantments match these filters. Try clearing one of the filters.</p>}<p className="eg-small">* Table availability depends on primary item eligibility and enchanting power. Maximum anvil level can be higher than the level obtainable directly at a table.</p></section>
  </section>;
}

function TableGuide({ onDetails }: { onDetails: (id: string) => void }) {
  return <section id="eg-table" role="tabpanel" aria-labelledby="eg-tab-table" className="eg-table-guide"><div className="eg-panel eg-bookshelf-card"><div><p className="eg-eyebrow">The level 30 setup</p><h2>15 bookshelves. One clear gap.</h2><p>Use ordinary bookshelves two blocks from the table, at the table’s height or one block higher. Leave the intervening space clear. More than 15 shelves adds no enchanting power; chiseled bookshelves do not count.</p><p className="eg-small">In Java 26.2, blocks in the replaceable tag can transmit enchanting power. Plain air is the simplest reliable gap. This top-down layout puts all 15 shelves at table height.</p></div><figure className="eg-bookshelf-figure"><div className="eg-bookshelf-grid" role="img" aria-label="Top-down 5 by 5 layout. Fifteen bookshelves form the outer ring with an entrance at bottom centre; air surrounds the table in the centre.">{Array.from({ length: 25 }, (_, index) => { const x = index % 5; const z = Math.floor(index / 5); const shelf = (x === 0 || x === 4 || z === 0 || z === 4) && index !== 22; return <span key={index} className={index === 12 ? "table" : shelf ? "shelf" : "air"}>{index === 12 ? "T" : shelf ? "B" : "·"}</span>; })}</div><figcaption><span>B · bookshelf</span><span>T · table</span><span>· · clear gap</span></figcaption></figure></div>
    <div className="eg-reference-grid"><article className="eg-panel"><h3>Pay 3 levels, not 30</h3><p>The third option needs player level 30 with 15 valid bookshelves. It spends <strong>3 levels and 3 lapis</strong>. The first and second options spend 1/2 levels and lapis, but you must still meet their displayed level requirements.</p></article><article className="eg-panel"><h3>One clue, possible extras</h3><p>The displayed enchantment is one guaranteed clue from the result. Additional compatible enchantments can be hidden. Level 30 offers use more enchanting power and are the usual starting point for high-level gear; they do not guarantee a perfect item.</p></article><article className="eg-panel"><h3>Reset unwanted offers</h3><p>Enchant a cheap book or spare item to advance your enchanting seed. Merely closing the table or swapping the item does not reroll that seed. A grindstone removes non-curse enchantments and resets prior work to 0 on uncursed gear. One remaining curse leaves penalty 1; two leave 3. Grinding does not reroll the table’s offers.</p></article><article className="eg-panel"><h3>Material matters</h3><p>Higher enchantability improves the modified power and chances of useful combinations. Gold tools have 22, diamond tools 10 and netherite tools 15. A diamond pickaxe normally tops out at Efficiency IV from the table; an anvil can reach V.</p></article><article className="eg-panel"><h3>Some items need books</h3><p>Elytra, shields, shears, brushes, flint and steel, and the two riding sticks have anvil enchantments but cannot be enchanted directly at a table. Curses are the only options for compasses, heads and carved pumpkins.</p></article><article className="eg-panel"><h3>Prior work grows quickly</h3><p>Anvil penalty follows <code>0 → 1 → 3 → 7 → 15 → 31 → 63</code>. A merge charges both inputs’ penalties, then sets the result to twice the larger penalty plus one. Survival rejects any ordinary operation costing 40 or more. Table enchanting adds no anvil prior work.</p></article></div>
    <section className="eg-panel eg-acquisition-guide"><p className="eg-eyebrow">Finding the books</p><h2>Normal librarians, plus three exceptions</h2><p>In default Java 26.2, librarians can offer every enchantment here except Soul Speed, Swift Sneak and Wind Burst. That includes Mending, Frost Walker and both curses. Their normal enchanted-book trades are not restricted by villager biome.</p><div className="eg-acquisition-cards">{["mending", "soul_speed", "swift_sneak", "wind_burst"].map((id) => <button key={id} onClick={() => onDetails(id)}><ItemIcon id="book" /><strong>{BY_ID[id].name}</strong><span>{id === "mending" ? "Librarians, eligible loot and treasure fishing. Not at the table." : acquisition(BY_ID[id])}</span><small>View details →</small></button>)}</div><p className="eg-inline-note"><strong>Optional experiment:</strong> Villager Trade Rebalance changes trade rules and is not the default. These recommendations assume that experiment and custom server datapacks are off.</p><p className="eg-small">An untraded librarian can be rerolled by changing its job site when it can work; trading locks its offers. Check the book and price before locking a useful villager. Treasure fishing needs an open-water location.</p></section>
  </section>;
}

function EnchantmentDetails({ enchantment: e, itemId, onClose, onSelect }: { enchantment: Enchantment; itemId: string; onClose: () => void; onSelect: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  useEffect(() => { dialog.current?.scrollTo({ top: 0 }); }, [e.id]);
  const levelAtTable = tableMax(e, itemId);
  return <dialog ref={dialog} aria-labelledby="eg-enchantment-detail-title" className="eg-detail-dialog" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="eg-detail-content"><div className="eg-detail-top"><div><p className="eg-eyebrow">Java {VERSION} enchantment</p><h2 id="eg-enchantment-detail-title">{e.name}</h2></div><button className="eg-close" onClick={onClose} aria-label="Close enchantment details">×</button></div><div className="eg-tags"><span>Max {roman(e.maxLevel)}</span><span className={e.treasure ? "treasure" : ""}>{e.treasure ? "Treasure enchantment" : "Non-treasure"}</span>{e.curse && <span>Curse</span>}</div><p className="eg-detail-summary">{e.summary}</p><p>{e.detail}</p><ul className="eg-level-effects">{e.levels.map((line) => <li key={line}>{line}</li>)}</ul><div className="eg-tip"><strong>When it is useful</strong><p>{e.tip}</p></div><h3>Acquisition & anvil</h3><dl className="eg-facts"><dt>Enchanting-table pool</dt><dd>{e.table ? "Yes, on primary items / books" : "No"}</dd><dt>On selected {ITEM_BY_ID[itemId].name}</dt><dd>{levelAtTable ? `Table up to ${roman(levelAtTable)} (not guaranteed)` : e.supportedItems.includes(itemId) || itemId === "book" ? "Book / anvil only for this item" : "Not supported"}</dd><dt>Librarian book</dt><dd>{e.villager ? "Yes · normal vanilla trades" : "No"}</dd><dt>Anvil application</dt><dd>Yes · on supported items, within compatibility and cost limits</dd><dt>Book sacrifice cost</dt><dd>{e.anvilBookMultiplier} × resulting enchantment level</dd><dt>Equipment sacrifice cost</dt><dd>{e.anvilItemMultiplier} × resulting enchantment level, plus other operation costs</dd><dt>Current item enchantability</dt><dd>{enchantability(itemId) || "Not directly table-enchantable"}</dd></dl><p>{acquisition(e)}</p><h3>Cannot combine with</h3><div className="eg-compat-chips conflicts">{e.conflicts.map((id) => <button key={id} onClick={() => onSelect(id)}>{BY_ID[id].name}</button>)}{!e.conflicts.length && <span>No enchantment conflicts.</span>}</div><h3>Works with</h3><p className="eg-small">Compatible enchantments that share at least one supported item. Your chosen item must support both.</p><div className="eg-compat-chips">{ENCHANTMENTS.filter((other) => other.id !== e.id && !e.conflicts.includes(other.id) && e.supportedItems.some((id) => other.supportedItems.includes(id))).map((other) => <button key={other.id} onClick={() => onSelect(other.id)}>{other.name}</button>)}</div><h3>Supported equipment</h3><p className="eg-small">All supported vanilla item variants are listed. Enchanted books can store this enchantment as well.</p><div className="eg-supported-items">{e.supportedItems.map((id) => <span key={id}>{ITEM_BY_ID[id]?.name || id}</span>)}</div><details className="eg-source-path"><summary>Exact-version source</summary><p>Verified {VERIFIED_ON} from the official Java 26.2 archive, SHA-1 <code>{SOURCE.sha1}</code>.</p><code>{e.sourcePath}</code><p>Supported-item tags, exclusive sets, default enchantment availability tags, and the current AnvilMenu cost rules supply the displayed values.</p><a href={SOURCE.manifest} target="_blank" rel="noreferrer">Official release manifest ↗</a></details></div></dialog>;
}
