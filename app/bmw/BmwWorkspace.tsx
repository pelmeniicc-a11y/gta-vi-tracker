"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CameraPreset, VisibilityState } from "./components/Vehicle3D";
import { AssemblyNavigator } from "./components/AssemblyNavigator";
import { ExplodedCoolingDiagram } from "./components/ExplodedCoolingDiagram";
import { ExplodedEmissionsDiagram } from "./components/ExplodedEmissionsDiagram";
import { ExplodedSuspensionDiagram } from "./components/ExplodedSuspensionDiagram";
import { ExplodedBrakeDiagram } from "./components/ExplodedBrakeDiagram";
import { ExplodedSteeringDiagram } from "./components/ExplodedSteeringDiagram";
import { ExplodedHubDiagram } from "./components/ExplodedHubDiagram";
import { ExplodedDrivetrainDiagram } from "./components/ExplodedDrivetrainDiagram";
import { ExplodedTransmissionDiagram } from "./components/ExplodedTransmissionDiagram";
import type { PartComponent, ProviderOffer, ProviderResult, VehicleProfile } from "@/lib/bmw/types";
import { catalogueTree, systemTree } from "@/lib/bmw/seed";

const Vehicle3D = dynamic(() => import("./components/Vehicle3D"), { ssr: false, loading: () => <div className="vehicle-loading"><span></span>Loading the interactive vehicle…</div> });
type Tab = "overview" | "parts" | "maintenance" | "faults" | "shopping" | "specifications" | "data";

const tabs: Array<[Tab, string]> = [["overview", "3D Vehicle"], ["parts", "Parts"], ["maintenance", "Maintenance"], ["faults", "Faults"], ["shopping", "Shopping"], ["specifications", "Vehicle data"], ["data", "Data manager"]];

const regionSystems: Record<string, string[]> = {
  "engine-bay": ["Engine", "Cooling", "Intake", "Turbo / Charge Air", "Fuel", "Exhaust / Emissions"], "engine-electrical": ["Engine Electrical", "Electrical"],
  "cooling-system": ["Cooling"], radiator: ["Cooling"], "cooling-fan": ["Cooling"], "thermostat-housing": ["Cooling"], "water-pump": ["Cooling"], "expansion-tank": ["Cooling"], "coolant-hoses": ["Cooling"], "intake-system": ["Intake"], turbocharger: ["Turbo / Charge Air"], "turbo-actuator": ["Turbo / Charge Air"], "turbo-mount": ["Exhaust / Emissions"], "turbo-heat-shield": ["Exhaust / Emissions"], "charge-air-system": ["Turbo / Charge Air"], "egr-system": ["Cooling", "Exhaust / Emissions"], "egr-cooler": ["Cooling", "Exhaust / Emissions"], "egr-cooler-pipe": ["Cooling", "Exhaust / Emissions"], "egr-valve": ["Exhaust / Emissions"], "vacuum-components": ["Exhaust / Emissions"], "egr-vacuum-control": ["Exhaust / Emissions"], "exhaust-manifold": ["Exhaust / Emissions"], "turbo-outlet": ["Exhaust / Emissions"], "dpf-system": ["Exhaust / Emissions"], "dpf-filter": ["Exhaust / Emissions"], "dpf-pressure-sensor": ["Exhaust / Emissions"], "dpf-pressure-lines": ["Exhaust / Emissions"], "exhaust-temperature-sensor": ["Exhaust / Emissions"], "dpf-temperature-sensor-110": ["Exhaust / Emissions"], "dpf-sensor-heat-shield": ["Exhaust / Emissions"], "dpf-mounting": ["Exhaust / Emissions"], "oxygen-sensor": ["Exhaust / Emissions"], "dpf-clamps": ["Exhaust / Emissions"], "fuel-system": ["Fuel"], "engine-sensors": ["Engine Electrical", "Electrical"],
  "front-left": ["Front Suspension", "Brakes", "Wheels"], "front-right": ["Front Suspension", "Brakes", "Wheels"], "rear-left": ["Rear Suspension", "Brakes", "Wheels", "Drivetrain"], "rear-right": ["Rear Suspension", "Brakes", "Wheels", "Drivetrain"],
  "front-suspension": ["Front Suspension", "Steering"], "rear-suspension": ["Rear Suspension"], "front-brakes": ["Brakes"], "rear-brakes": ["Brakes"], "front-brake-disc": ["Brakes"], "rear-brake-disc": ["Brakes"], "front-brake-pads": ["Brakes"], "rear-brake-pads": ["Brakes"], "front-brake-caliper-left": ["Brakes"], "front-brake-caliper-right": ["Brakes"], "rear-brake-caliper-left": ["Brakes"], "rear-brake-caliper-right": ["Brakes"], "front-brake-carrier": ["Brakes"], "rear-brake-carrier": ["Brakes"], "front-brake-hose": ["Brakes"], "rear-brake-hose": ["Brakes"], "front-brake-wear-sensor": ["Brakes"], "rear-brake-wear-sensor": ["Brakes"], "parking-brake": ["Brakes"], "parking-brake-cables": ["Brakes"], wheels: ["Wheels"],
  "front-hub-left": ["Brakes", "Front Suspension", "Wheels"], "front-hub-right": ["Brakes", "Front Suspension", "Wheels"], "rear-hub-left": ["Brakes", "Rear Suspension", "Wheels"], "rear-hub-right": ["Brakes", "Rear Suspension", "Wheels"], "front-wheel-bearing-left": ["Brakes", "Front Suspension", "Wheels"], "front-wheel-bearing-right": ["Brakes", "Front Suspension", "Wheels"], "rear-wheel-bearing-left": ["Brakes", "Rear Suspension", "Wheels"], "rear-wheel-bearing-right": ["Brakes", "Rear Suspension", "Wheels"], "front-steering-knuckle-left": ["Front Suspension", "Steering", "Brakes", "Wheels"], "front-steering-knuckle-right": ["Front Suspension", "Steering", "Brakes", "Wheels"],
  "front-strut-left": ["Front Suspension"], "front-strut-right": ["Front Suspension"], "front-control-arms-left": ["Front Suspension"], "front-control-arms-right": ["Front Suspension"], "front-stabilizer": ["Front Suspension"], "front-stabilizer-left": ["Front Suspension"], "front-stabilizer-right": ["Front Suspension"], "front-subframe": ["Front Suspension"],
  "rear-shocks": ["Rear Suspension"], "rear-springs": ["Rear Suspension"], "rear-control-arms": ["Rear Suspension"], "rear-wheel-carrier-left": ["Rear Suspension", "Brakes", "Drivetrain"], "rear-wheel-carrier-right": ["Rear Suspension", "Brakes", "Drivetrain"], "rear-stabilizer": ["Rear Suspension"], "rear-subframe": ["Rear Suspension", "Drivetrain"],
  "front-axle": ["Front Suspension", "Brakes", "Steering"], "rear-axle": ["Rear Suspension", "Brakes", "Drivetrain"], "steering-rack": ["Steering"], "steering-rack-housing": ["Steering"], "steering-rack-mounts": ["Steering"], "steering-rack-bellows": ["Steering"], "tie-rod-left": ["Steering"], "tie-rod-right": ["Steering"], "outer-tie-rod-left": ["Steering"], "outer-tie-rod-right": ["Steering"], "steering-column": ["Steering"], "steering-lower-shaft": ["Steering"], "steering-column-joints": ["Steering"], "power-steering-pump": ["Steering"], "power-steering-reservoir": ["Steering"], "power-steering-pressure-hose": ["Steering"], "power-steering-return-line": ["Steering"], "power-steering-cooler": ["Steering"], clutch: ["Transmission"],
  exhaust: ["Exhaust / Emissions"], underbody: ["Fuel", "Exhaust / Emissions", "Transmission", "Drivetrain"], "fuel-tank": ["Fuel"], transmission: ["Transmission"], "manual-gearbox": ["Transmission"], "dual-mass-flywheel": ["Transmission"], "clutch-assembly": ["Transmission"], "clutch-disc": ["Transmission"], "clutch-pressure-plate": ["Transmission"], "clutch-release-bearing": ["Transmission"], "clutch-release-fork": ["Transmission"], bellhousing: ["Transmission"], "clutch-slave-cylinder": ["Transmission"], "clutch-master-cylinder": ["Transmission"], "clutch-hydraulic-line": ["Transmission"], "gearbox-mounts": ["Transmission"], "gearbox-crossmember": ["Transmission"], "shift-linkage": ["Transmission"], "selector-rod": ["Transmission"], "gear-lever": ["Transmission", "Interior"], "gearbox-output-flange": ["Transmission", "Drivetrain"], "gearbox-flex-disc": ["Drivetrain"], "gearbox-output-centering": ["Drivetrain"], differential: ["Drivetrain"], "differential-housing": ["Drivetrain"], "differential-input-coupling": ["Drivetrain"], "differential-input-flange": ["Drivetrain"], "differential-output-left": ["Drivetrain", "Rear Suspension"], "differential-output-right": ["Drivetrain", "Rear Suspension"], "differential-rear-mounts": ["Drivetrain", "Rear Suspension"], driveshaft: ["Drivetrain"], "propeller-shaft": ["Drivetrain"], "propeller-shaft-front": ["Drivetrain"], "propeller-shaft-rear": ["Drivetrain"], "propeller-shaft-joints": ["Drivetrain"], "center-support-bearing": ["Drivetrain"], "center-support-bracket": ["Drivetrain"], "rear-axle-shaft-left": ["Drivetrain", "Rear Suspension"], "rear-axle-shaft-right": ["Drivetrain", "Rear Suspension"],
  "front-bumper": ["Body", "Lighting", "PDC"], "rear-bumper": ["Body", "PDC"], "left-side-body": ["Body"], "right-side-body": ["Body"], tailgate: ["Body", "Washer / Wipers", "Electrical"],
  interior: ["Interior", "Safety"], dashboard: ["Interior", "HVAC / AC", "Electrical"], "exterior-electrical": ["Lighting", "Electrical"],
  headlights: ["Lighting"], "headlight-washers": ["Washer / Wipers"], "panorama-roof": ["Body", "Interior"], pdc: ["PDC"], mirrors: ["Body", "Electrical"],
  "front-level-sensor": ["Lighting", "Front Suspension", "Electrical"], "rear-level-sensor": ["Lighting", "Rear Suspension", "Electrical"], "mirror-left-electrical": ["Electrical", "Body"], "mirror-right-electrical": ["Electrical", "Body"], "heated-seat-left": ["Electrical", "Interior"], "heated-seat-right": ["Electrical", "Interior"], "panorama-roof-motor": ["Electrical", "Interior"], "panorama-roof-switch": ["Electrical", "Interior"],
  hvac: ["HVAC / AC"], "ac-compressor": ["HVAC / AC"], "blower-motor": ["HVAC / AC"], "hvac-condenser": ["HVAC / AC"], "hvac-lines": ["HVAC / AC"], "hvac-pressure-sensor": ["HVAC / AC"], "hvac-evaporator": ["HVAC / AC"], "hvac-heater-core": ["HVAC / AC"], "hvac-control": ["HVAC / AC"],
  "hvac-flap-motors": ["HVAC / AC"], "hvac-auc-sensor": ["HVAC / AC"], "hvac-solar-sensor": ["HVAC / AC"], "hvac-condensation-sensor": ["HVAC / AC"], "hvac-microfilter-housing": ["HVAC / AC"],
  audio: ["Electrical", "Interior"], battery: ["Electrical"], "rear-power-distribution": ["Electrical"], alternator: ["Engine Electrical"], starter: ["Engine Electrical"], dde: ["Engine Electrical", "Electrical"], "frm-jbe-cas": ["Electrical"], "cas-module": ["Electrical"], "jbe-module": ["Electrical"], "footwell-module": ["Electrical", "Lighting"], "xenon-modules": ["Lighting", "Electrical"], "pdc-module": ["PDC", "Electrical"], "professional-radio": ["Electrical", "Interior"], "hifi-amplifier": ["Electrical", "Interior"], "cd-changer": ["Electrical", "Interior"],
};

function fmtNumber(value: unknown) { const n = Number(value); return Number.isFinite(n) ? n.toLocaleString("en-GB") : "—"; }
function money(value: unknown) { const n = Number(value); return Number.isFinite(n) ? new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(n) : "—"; }
function camel(value: string) { return value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }

function CompatibilityBadge({ value }: { value: string }) {
  const kind = value === "Confirmed" || value.includes("Verified") ? "confirmed" : value === "Very Likely" ? "likely" : value === "Not Compatible" ? "incompatible" : value.includes("Required") ? "verify" : "generic";
  return <span className={`compatibility ${kind}`}>{value}</span>;
}

function PartActions({ part, onShow3D, onChanged }: { part: PartComponent; onShow3D: () => void; onChanged: () => void }) {
  const action = async (kind: "shopping" | "states", body: Record<string, unknown>) => {
    const response = await fetch(`/api/bmw/records?kind=${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error((await response.json()).error ?? "Action failed");
    onChanged();
  };
  const [message, setMessage] = useState("");
  const run = (label: string, callback: () => Promise<void>) => callback().then(() => setMessage(label)).catch((error) => setMessage(error.message));
  return <div className="part-actions">
    <button className="primary-button" onClick={onShow3D}>Show on 3D car</button>
    <button onClick={() => run("Added to shopping list", () => action("shopping", { componentId: part.id, quantity: 1, priority: "Normal" }))}>Add to shopping</button>
    <button onClick={() => run("Bookmarked", () => action("states", { componentId: part.id, state: "bookmarked" }))}>Bookmark</button>
    <button onClick={() => run("Added to price watch", () => action("states", { componentId: part.id, state: "price-watch" }))}>Price watch</button>
    {message && <span>{message}</span>}
  </div>;
}

function PricePanel({ part }: { part: PartComponent }) {
  const [data, setData] = useState<{ source?: string; offers: ProviderOffer[]; providers: ProviderResult[]; history: Record<string, unknown>[]; fetchedAt?: string | null }>({ offers: [], providers: [], history: [] });
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState("price");
  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    try { const response = await fetch(`/api/bmw/prices/${part.id}${refresh ? "?refresh=1" : ""}`); setData(await response.json()); }
    finally { setLoading(false); }
  }, [part.id]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(false); }, 0); return () => window.clearTimeout(timer); }, [load]);
  const offers = useMemo(() => [...data.offers].sort((a, b) => sort === "brand" ? a.brand.localeCompare(b.brand) : sort === "delivery" ? String(a.delivery).localeCompare(String(b.delivery)) : sort === "condition" ? a.condition.localeCompare(b.condition) : (a.price ?? Infinity) - (b.price ?? Infinity)), [data.offers, sort]);
  const newOffers = offers.filter((offer) => offer.condition === "New");
  const usedOffers = offers.filter((offer) => offer.condition === "Used");
  return <section className="tech-section price-panel">
    <div className="section-title"><div><span className="eyebrow">No sample prices</span><h3>Supplier comparison</h3></div><div className="inline-controls"><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort prices"><option value="price">Cheapest</option><option value="brand">Brand</option><option value="condition">New / used</option><option value="delivery">Delivery</option></select><button onClick={() => load(true)} disabled={loading}>{loading ? "Refreshing…" : "Refresh live"}</button></div></div>
    {data.fetchedAt && <p className="microcopy">{data.source === "cached" ? "Cached supplier data" : "Live refresh"} · {new Date(data.fetchedAt).toLocaleString("en-GB")}</p>}
    {offers.length ? <>
      {[{ title: "New parts", list: newOffers }, { title: "Used parts", list: usedOffers }].map((group) => group.list.length ? <div key={group.title}><h4>{group.title}</h4><div className="table-scroll"><table><thead><tr><th>Supplier</th><th>Condition</th><th>Brand</th><th>Number</th><th>Price</th><th>Availability</th><th>Delivery</th><th></th></tr></thead><tbody>{group.list.map((offer, i) => <tr key={`${offer.provider}-${offer.partNumber}-${i}`}><td>{offer.provider}</td><td>{offer.condition}</td><td>{offer.brand}</td><td><code>{offer.partNumber || "—"}</code></td><td>{offer.price === null ? "Not stated" : money(offer.price)}</td><td>{offer.availability}</td><td>{offer.delivery ?? "—"}</td><td><a className="shop-link" href={offer.productUrl} target="_blank" rel="noreferrer">Open in {offer.provider}</a></td></tr>)}</tbody></table></div></div> : null)}
    </> : <div className="provider-grid">{(data.providers.length ? data.providers : [
      { provider: "Trodo", status: "configuration-required", searchUrl: "https://www.trodo.lv", message: "Live feed not configured." },
      { provider: "Zepro", status: "configuration-required", searchUrl: "https://zepro.pro/lv/catalog", message: "Authenticated search has not produced structured offers yet." },
      { provider: "RRR", status: "configuration-required", searchUrl: `https://rrr.lt/en/search?exact=1&q=${encodeURIComponent(part.oem[0]?.number ?? part.name)}`, message: "Authorised marketplace API required for listing import." },
    ] as ProviderResult[]).map((provider) => <div className="provider-status" key={provider.provider}><div><strong>{provider.provider}</strong><span className={`status-dot ${provider.status}`}></span></div><p>{provider.message}</p>{provider.searchUrl && <a href={provider.searchUrl} target="_blank" rel="noreferrer">Search {provider.provider}</a>}</div>)}</div>}
    {data.history.length > 0 && <div className="history-strip"><strong>Price history</strong>{data.history.slice(-8).map((row, index) => <span key={index} title={String(row.recorded_at)}>{String(row.provider)} {money(row.price)}</span>)}</div>}
  </section>;
}

function PartDetail({ part, parts, onShow3D, onOpenPart, onChanged }: { part: PartComponent; parts: PartComponent[]; onShow3D: () => void; onOpenPart: (id: string) => void; onChanged: () => void }) {
  return <article className="part-detail" id="part-detail">
    <div className="breadcrumbs"><Link href="/bmw">BMW E91</Link><span>›</span><span>{part.system}</span><span>›</span><span>{part.assembly}</span><span>›</span><strong>{part.name}</strong></div>
    <header className="part-header"><div><span className="eyebrow">Stable component ID · {part.id}</span><h2>{part.name}</h2><p>{part.description}</p></div><CompatibilityBadge value={part.compatibility} /></header>
    <PartActions part={part} onShow3D={onShow3D} onChanged={onChanged} />
    <div className="fact-grid compact">
      <div><span>Location</span><strong>{part.location}</strong></div><div><span>Quantity</span><strong>{part.quantity ?? "Unknown"}</strong></div><div><span>Verification</span><strong>{part.verification}</strong></div><div><span>Last checked</span><strong>{part.lastVerified}</strong></div>
    </div>
    <section className="tech-section"><h3>BMW OEM & supersession</h3>{part.oem.length ? <div className="supersession-chain">{part.oem.map((oem, index) => <div key={`${oem.number}-${oem.role}`}><span>{camel(oem.role)}</span><code>{oem.formatted}</code>{oem.note && <small>{oem.note}</small>}{index < part.oem.length - 1 && <b>↓</b>}</div>)}</div> : <p className="empty-copy">OEM number not verified. Search by the installed manufacturer number only after checking the component label.</p>}</section>
    <section className="tech-section"><h3>VIN & SA compatibility</h3><p>{part.compatibilityReason}</p><div className="spec-table"><div><span>Engine</span><strong>{part.engineCompatibility}</strong></div><div><span>Transmission</span><strong>{part.transmissionCompatibility}</strong></div><div><span>Production</span><strong>{part.productionCompatibility}</strong></div>{part.optionRestrictions && <div><span>Catalogue restrictions</span><strong>{part.optionRestrictions}</strong></div>}{part.saEvaluation && <><div><span>Matched factory codes</span><strong>{part.saEvaluation.matched.join(", ") || "None required"}</strong></div><div><span>Missing required codes</span><strong>{part.saEvaluation.missing.join(", ") || "None"}</strong></div><div><span>Excluded codes present</span><strong>{part.saEvaluation.excludedPresent.join(", ") || "None"}</strong></div><div><span>Automatic result</span><strong>{part.saEvaluation.status}</strong></div></>}</div></section>
    {(part.catalogue?.length ?? 0) > 0 && <section className="tech-section"><h3>BMW catalogue mapping</h3><div className="catalogue-references">{part.catalogue!.map((reference, index) => <a href={reference.diagramUrl} target="_blank" rel="noreferrer" key={`${reference.source}-${reference.groupCode}-${reference.diagramId ?? index}`}><code>{reference.groupCode}</code><div><strong>{reference.groupName}{reference.diagramName ? ` · ${reference.diagramName}` : ""}</strong><span>{reference.source}{reference.diagramId ? ` · diagram ${reference.diagramId}` : ""}{reference.position ? ` · position ${reference.position}` : ""}</span><small>{reference.verification}{reference.note ? ` — ${reference.note}` : ""}</small></div></a>)}</div></section>}
    {Object.keys(part.technical).length > 0 && <section className="tech-section"><h3>Technical data</h3><div className="spec-table">{Object.entries(part.technical).map(([key, value]) => <div key={key}><span>{key}</span><strong>{value}</strong></div>)}</div></section>}
    <div className="dual-sections"><section className="tech-section"><h3>Failure symptoms</h3><ul>{part.symptoms.map((item) => <li key={item}>{item}</li>)}</ul></section><section className="tech-section"><h3>Diagnostics</h3><ol>{part.diagnostics.map((item) => <li key={item}>{item}</li>)}</ol></section></div>
    <section className="tech-section"><div className="section-title"><h3>Replacement notes</h3><span className="difficulty">{part.difficulty}</span></div><ul>{part.installationNotes.map((item) => <li key={item}>{item}</li>)}</ul><div className="buy-guidance"><strong>{part.buyGuidance}</strong><span>{part.buyGuidanceReason}</span></div></section>
    {part.aftermarket.length > 0 && <section className="tech-section"><h3>Aftermarket references</h3><div className="table-scroll"><table><thead><tr><th>Manufacturer</th><th>Number</th><th>Class</th><th>Verification</th></tr></thead><tbody>{part.aftermarket.map((item) => <tr key={`${item.manufacturer}-${item.partNumber}`}><td>{item.manufacturer}</td><td><code>{item.partNumber}</code></td><td>{item.quality}</td><td>{item.verification}</td></tr>)}</tbody></table></div></section>}
    {part.relatedPartIds.length > 0 && <section className="tech-section"><h3>Related components</h3><div className="chip-row">{part.relatedPartIds.map((id) => { const related = parts.find((item) => item.id === id); return related ? <button key={id} onClick={() => onOpenPart(id)}>{related.name}</button> : null; })}</div></section>}
    <PricePanel part={part} />
    <section className="tech-section sources"><h3>Sources & data quality</h3>{part.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><strong>{source.label}</strong><span>{source.kind} · checked {source.checkedAt}</span></a>)}</section>
  </article>;
}

function RecordForm({ kind, parts, onSaved }: { kind: "maintenance" | "faults"; parts: PartComponent[]; onSaved: () => void }) {
  const formRef = useRef<HTMLFormElement>(null); const [message, setMessage] = useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setMessage("Saving…");
    const formData = new FormData(event.currentTarget);
    const receipt = formData.get("receiptFile"); formData.delete("receiptFile");
    const data: Record<string, unknown> = Object.fromEntries(formData.entries());
    if (receipt instanceof File && receipt.size > 0) {
      const uploadBody = new FormData(); uploadBody.set("file", receipt);
      const upload = await fetch("/api/bmw/uploads", { method: "POST", body: uploadBody });
      const uploaded = await upload.json();
      if (!upload.ok) { setMessage(uploaded.error ?? "Receipt upload failed"); return; }
      data.receiptUrl = uploaded.url;
    }
    const numeric = ["mileage", "purchasePrice", "labourCost", "estimatedCost", "actualCost"]; for (const key of numeric) if (data[key]) data[key] = Number(data[key]);
    const response = await fetch(`/api/bmw/records?kind=${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    const result = await response.json(); if (!response.ok) { setMessage(result.error ?? "Could not save"); return; }
    formRef.current?.reset(); setMessage("Saved"); onSaved();
  };
  return <form className="record-form" ref={formRef} onSubmit={submit}><div className="form-grid">
    {kind === "maintenance" ? <>
      <label>Date<input required type="date" name="date" /></label><label>Mileage<input type="number" name="mileage" min="0" step="1" /></label>
      <label>Component<select name="componentId"><option value="">Unlinked</option>{parts.map((part) => <option value={part.id} key={part.id}>{part.name}</option>)}</select></label>
      <label>OEM number<input name="oemNumber" placeholder="Unknown if not verified" /></label><label>Installed manufacturer<input name="manufacturer" /></label><label>Manufacturer number<input name="manufacturerPartNumber" /></label>
      <label>Supplier<input name="supplier" /></label><label>Purchase price (€)<input type="number" name="purchasePrice" min="0" step="0.01" /></label><label>Labour (€)<input type="number" name="labourCost" min="0" step="0.01" /></label>
      <label>Warranty<input name="warranty" placeholder="e.g. 24 months" /></label><label>Receipt / photo<input type="file" name="receiptFile" accept="image/jpeg,image/png,image/webp,application/pdf" /></label><label className="wide">Reason for replacement<textarea name="reason" /></label><label className="wide">Installation notes<textarea name="installationNotes" /></label>
    </> : <>
      <label className="wide">Fault<input required name="fault" /></label><label>System<input required name="system" /></label><label>Severity<select name="severity"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label>
      <label>First noticed<input type="date" name="firstNoticed" /></label><label>Mileage<input type="number" name="mileage" min="0" /></label><label>Diagnosis<select name="diagnosisStatus"><option>Not started</option><option>Testing</option><option>Suspected</option><option>Confirmed</option></select></label>
      <label>Suspected component<select name="suspectedComponentId"><option value="">Unknown</option>{parts.map((part) => <option value={part.id} key={part.id}>{part.name}</option>)}</select></label><label>Repair status<select name="repairStatus"><option>Open</option><option>Diagnosis needed</option><option>Parts ordered</option><option>Scheduled</option><option>Resolved</option></select></label>
      <label>Estimated (€)<input type="number" name="estimatedCost" min="0" step="0.01" /></label><label className="wide">Symptoms<textarea name="symptoms" /></label><label className="wide">Notes<textarea name="notes" /></label>
    </>}
    </div><div className="form-footer"><button className="primary-button" type="submit">Save {kind === "maintenance" ? "service record" : "fault"}</button><span>{message}</span></div></form>;
}

export function BmwWorkspace({ initialParts, vehicle, initialPartId, initialTab = "overview" }: { initialParts: PartComponent[]; vehicle: VehicleProfile; initialPartId?: string; initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab); const [parts, setParts] = useState(initialParts); const [selectedPartId, setSelectedPartId] = useState(initialPartId ?? "main-thermostat");
  const [selectedRegion, setSelectedRegion] = useState<string | null>(initialPartId ? initialParts.find((p) => p.id === initialPartId)?.mesh.regionId ?? null : "engine-bay");
  const [search, setSearch] = useState(""); const [system, setSystem] = useState(""); const [compatibility, setCompatibility] = useState("");
  const [visibility, setVisibility] = useState<VisibilityState>({ body: true, transparentBody: false, wheels: true, engine: true, drivetrain: true, suspension: true, brakes: true, exhaust: true, electrical: true, interior: true });
  const [explode, setExplode] = useState(0); const [preset, setPreset] = useState<CameraPreset>("perspective"); const [focusTarget, setFocusTarget] = useState<PartComponent["mesh"] | null>(initialPartId ? initialParts.find((p) => p.id === initialPartId)?.mesh ?? null : null);
  const [records, setRecords] = useState<Record<string, Record<string, unknown>[]>>({ maintenance: [], faults: [], shopping: [], states: [] }); const [providerStatus, setProviderStatus] = useState<Record<string, unknown>[]>([]);
  const [editor, setEditor] = useState(""); const [adminMessage, setAdminMessage] = useState(""); const [mobileNav, setMobileNav] = useState(false);
  const selectedPart = parts.find((part) => part.id === selectedPartId) ?? parts[0];

  const reloadRecords = useCallback(() => Promise.all(["maintenance", "faults", "shopping", "states"].map(async (kind) => {
    const response = await fetch(`/api/bmw/records?kind=${kind}`); const data = await response.json(); return [kind, data.records ?? []] as const;
  })).then((entries) => setRecords(Object.fromEntries(entries))), []);
  useEffect(() => { reloadRecords(); fetch("/api/bmw/providers/status").then((r) => r.json()).then((d) => setProviderStatus(d.providers ?? [])).catch(() => {}); }, [reloadRecords]);
  useEffect(() => { const timer = window.setTimeout(() => { if (selectedPart) setEditor(JSON.stringify(selectedPart, null, 2)); }, 0); return () => window.clearTimeout(timer); }, [selectedPart]);

  const filteredParts = useMemo(() => {
    const q = search.toLowerCase().replace(/[^a-z0-9]+/g, "");
    return parts.filter((part) => (!system || part.system === system) && (!compatibility || part.compatibility === compatibility) && (!q || JSON.stringify(part).toLowerCase().replace(/[^a-z0-9]+/g, "").includes(q)));
  }, [parts, search, system, compatibility]);
  const regionParts = useMemo(() => selectedRegion ? parts.filter((part) => regionSystems[selectedRegion]?.includes(part.system) || part.mesh.regionId === selectedRegion || part.mesh.meshId === selectedRegion) : [], [selectedRegion, parts]);

  const openPart = (id: string) => { setSelectedPartId(id); setTab("parts"); requestAnimationFrame(() => document.getElementById("part-detail")?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  const showOn3D = (part: PartComponent) => { setFocusTarget(part.mesh); setSelectedRegion(part.mesh.regionId); setTab("overview"); setPreset("perspective"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const selectRegion = (id: string) => {
    setSelectedRegion(id); setFocusTarget(null);
    const exact = parts.filter((part) => part.mesh.regionId === id || part.mesh.meshId === id);
    if (exact.length === 1) openPart(exact[0].id);
  };

  const technicalView = (view: "body" | "transparent" | "engine" | "underbody" | "wheels-off" | "steering" | "hubs" | "drivetrain" | "transmission" | "electrical" | "hvac") => {
    setFocusTarget(null);
    if (view === "body") { setVisibility((state) => ({ ...state, body: !state.body })); return; }
    if (view === "transparent") { setVisibility((state) => ({ ...state, body: true, transparentBody: !state.transparentBody })); return; }
    if (view === "engine") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: true, engine: true })); setPreset("perspective"); setSelectedRegion("engine-bay"); return; }
    if (view === "underbody") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, drivetrain: true, suspension: true, brakes: true, exhaust: true })); setPreset("underside"); setSelectedRegion("underbody"); return; }
    if (view === "steering") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, engine: true, suspension: true, brakes: true })); setPreset("left"); setSelectedRegion("steering-rack"); return; }
    if (view === "hubs") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, suspension: true, brakes: false })); setPreset("left"); setSelectedRegion("front-wheel-bearing-left"); return; }
    if (view === "drivetrain") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, engine: false, drivetrain: true, suspension: true, brakes: false, exhaust: false })); setPreset("underside"); setExplode(0.28); setSelectedRegion("propeller-shaft"); return; }
    if (view === "transmission") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, engine: true, drivetrain: true, suspension: false, brakes: false, exhaust: false, interior: true })); setPreset("perspective"); setExplode(0.38); setSelectedRegion("clutch-assembly"); setFocusTarget({ meshId: "clutch-kit-240mm", regionId: "clutch-assembly", camera: [5.4, -2.4, 5.5], target: [0.85, 0.48, 0] }); return; }
    if (view === "electrical") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: true, engine: true, electrical: true, interior: true })); setPreset("perspective"); setExplode(0.18); setSelectedRegion("rear-power-distribution"); setFocusTarget({ meshId: "rear-power-distribution", regionId: "rear-power-distribution", camera: [-5.8, 3, -4.8], target: [-2.4, .72, -.76] }); return; }
    if (view === "hvac") { setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: true, engine: true, electrical: true, interior: true })); setPreset("perspective"); setExplode(0.2); setSelectedRegion("hvac-condenser"); setFocusTarget({ meshId: "ac-condenser", regionId: "hvac-condenser", camera: [7.2, 2.2, 0], target: [2.78, .72, 0] }); return; }
    setVisibility((state) => ({ ...state, body: true, transparentBody: true, wheels: false, suspension: true, brakes: true })); setPreset("left"); setSelectedRegion("front-left");
  };

  const saveEditor = async () => { setAdminMessage("Saving…"); try { const parsed = JSON.parse(editor); const response = await fetch("/api/bmw/admin/parts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parsed) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setParts((current) => [...current.filter((part) => part.id !== data.part.id), data.part]); setSelectedPartId(data.part.id); setAdminMessage("Saved to the BMW database"); } catch (error) { setAdminMessage(error instanceof Error ? error.message : "Invalid JSON"); } };

  return <div className="bmw-app">
    <header className="bmw-topbar"><Link className="wiki-back" href="/"><span>←</span><div><strong>Pelmeniicc Wiki</strong><small>Back to all pages</small></div></Link><button className="mobile-bmw-menu" onClick={() => setMobileNav(!mobileNav)}>Sections</button><div className="vin-pill"><span>Primary vehicle</span><code>{vehicle.vin}</code></div></header>
    <div className="bmw-layout">
      <aside className={`bmw-sidebar ${mobileNav ? "open" : ""}`}><div className="bmw-mark">E91</div><h1>My BMW</h1><p>320d Touring · M47N2<br />2005-10-06 · pre-LCI</p><nav>{tabs.map(([id, label]) => <button key={id} className={tab === id ? "active" : ""} onClick={() => { setTab(id); setMobileNav(false); }}>{label}<span>›</span></button>)}</nav><div className="side-status"><strong>{parts.length}</strong><span>real component records</span><small>{records.faults.length} current faults · {records.maintenance.length} service records</small></div></aside>
      <main className="bmw-main">
        {tab === "overview" && <>
          <section className="vehicle-hero"><div className="vehicle-title"><div><span className="eyebrow">VIN-linked technical workspace</span><h2>BMW 320d Touring</h2><p>E91 · M47N2 · 120 kW · RWD · German-market LHD · S200 DPF</p></div><CompatibilityBadge value="Verified build sheet · 2005-10-06" /></div>
            <div className="vehicle-stage"><Vehicle3D selectedRegion={selectedRegion} onSelectRegion={selectRegion} visibility={visibility} explode={explode} preset={preset} focusTarget={focusTarget} />
              <div className="view-controls"><div className="preset-row">{(["perspective", "front", "rear", "left", "right", "top", "underside"] as CameraPreset[]).map((view) => <button className={preset === view ? "active" : ""} key={view} onClick={() => { setPreset(view); setFocusTarget(null); }}>{camel(view)}</button>)}</div>
                <div className="technical-view-row"><span>Technical views</span><button onClick={() => technicalView("body")}>{visibility.body ? "Hide body" : "Show body"}</button><button className={visibility.transparentBody ? "active" : ""} onClick={() => technicalView("transparent")}>Transparent body</button><button onClick={() => technicalView("engine")}>Engine bay</button><button onClick={() => technicalView("underbody")}>Underbody</button><button onClick={() => technicalView("drivetrain")}>Drivetrain path</button><button onClick={() => technicalView("transmission")}>Clutch & gearbox</button><button onClick={() => technicalView("electrical")}>Electrical</button><button onClick={() => technicalView("hvac")}>S534 HVAC</button><button className={!visibility.wheels ? "active" : ""} onClick={() => technicalView("wheels-off")}>Wheels off</button><button onClick={() => technicalView("hubs")}>Hub & bearing</button><button onClick={() => technicalView("steering")}>Front steering</button></div>
                <div className="explode-control"><span>Exploded view</span><input aria-label="Exploded view amount" type="range" min="0" max="1" step="0.05" value={explode} onChange={(event) => setExplode(Number(event.target.value))} /></div>
                <div className="visibility-controls">{Object.keys(visibility).map((key) => <label key={key}><input type="checkbox" checked={visibility[key as keyof VisibilityState]} onChange={(event) => setVisibility((state) => ({ ...state, [key]: event.target.checked }))} /><span>{camel(key)}</span></label>)}</div>
              </div>
            </div>
            <div className="region-context"><div><span className="eyebrow">Selected physical area</span><h3>{selectedRegion ? camel(selectedRegion) : "Select the vehicle"}</h3><p>{selectedRegion ? `${regionSystems[selectedRegion]?.join(" · ") ?? "Vehicle structure"}. Choose a component group or select another mesh.` : "Rotate, zoom and click a region to move from physical location to assembly and component."}</p></div><div className="region-parts">{regionParts.slice(0, 8).map((part) => <button key={part.id} onClick={() => openPart(part.id)}><strong>{part.name}</strong><span>{part.system} · {part.oem.find((o) => o.role === "current")?.formatted ?? "OEM unverified"}</span></button>)}</div></div>
          </section>
          <section className="quick-grid"><button onClick={() => setTab("parts")}><strong>Parts catalogue</strong><span>OEM, supersessions, compatibility and search</span></button><button onClick={() => setTab("maintenance")}><strong>Maintenance</strong><span>Installed parts, mileage and costs</span></button><button onClick={() => setTab("faults")}><strong>Current faults</strong><span>{records.faults.length} tracked diagnosis records</span></button><button onClick={() => setTab("shopping")}><strong>Shopping & price watch</strong><span>New/used supplier separation</span></button></section>
          <ExplodedCoolingDiagram onPart={openPart} />
          <ExplodedEmissionsDiagram onPart={openPart} />
          <ExplodedSuspensionDiagram onPart={openPart} />
          <ExplodedBrakeDiagram onPart={openPart} />
          <ExplodedSteeringDiagram onPart={openPart} />
          <ExplodedHubDiagram onPart={openPart} />
          <ExplodedDrivetrainDiagram onPart={openPart} />
          <ExplodedTransmissionDiagram onPart={openPart} />
          <AssemblyNavigator onPart={openPart} />
          <section className="catalogue-tree"><div className="section-title"><div><span className="eyebrow">VIN/type/date catalogue structure</span><h3>BMW catalogue groups</h3></div><a href="https://www.realoem.com/bmw/enUS/partgrp?id=VU31-EUR-10-2005-E91-BMW-320d" target="_blank" rel="noreferrer">Open VU31 RealOEM root ↗</a></div><p>Group roots follow BMW&apos;s catalogue hierarchy. Exact diagram IDs and positions are only displayed on component records when separately verified.</p><div>{catalogueTree.map((group) => { const count = parts.filter((part) => part.catalogue?.some((reference) => reference.groupCode === group.code)).length; return <a href={group.url} target="_blank" rel="noreferrer" key={group.code}><code>{group.code}</code><span>{group.name}</span><strong>{count}</strong></a>; })}</div></section>
          <section className="system-tree"><div className="section-title"><div><span className="eyebrow">Scalable hierarchy</span><h3>Vehicle systems</h3></div><span>{systemTree.length} top-level systems</span></div><div>{systemTree.map((item) => <details key={item.id}><summary>{item.name}<span>{item.assemblies.length}</span></summary><p>{item.assemblies.join(" · ")}</p></details>)}</div></section>
        </>}

        {tab === "parts" && <section className="catalogue"><header className="content-header"><div><span className="eyebrow">Search current, old, aftermarket and SA numbers</span><h2>Parts catalogue</h2><p>The verified VIN, production date and factory option list are evaluated before a record is marked compatible.</p></div><span className="count-pill">{filteredParts.length} / {parts.length}</span></header>
          <div className="parts-filters"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="OEM number, M47 thermostat, rear wheel bearing…" /><select value={system} onChange={(e) => setSystem(e.target.value)}><option value="">All systems</option>{[...new Set(parts.map((p) => p.system))].sort().map((value) => <option key={value}>{value}</option>)}</select><select value={compatibility} onChange={(e) => setCompatibility(e.target.value)}><option value="">All compatibility</option>{[...new Set(parts.map((p) => p.compatibility))].map((value) => <option key={value}>{value}</option>)}</select></div>
          <div className="parts-layout"><div className="part-list">{filteredParts.map((part) => <button className={selectedPartId === part.id ? "active" : ""} key={part.id} onClick={() => setSelectedPartId(part.id)}><div><span>{part.system} · {part.assembly}</span><strong>{part.name}</strong><code>{part.oem.find((oem) => oem.role === "current")?.formatted ?? part.aftermarket[0]?.partNumber ?? "OEM not verified"}</code></div><CompatibilityBadge value={part.compatibility} /></button>)}</div>{selectedPart && <div className="part-detail-column"><div className="standalone-link"><Link href={`/bmw/parts/${selectedPart.id}`}>Open standalone component page ↗</Link></div><PartDetail part={selectedPart} parts={parts} onShow3D={() => showOn3D(selectedPart)} onOpenPart={openPart} onChanged={reloadRecords} /></div>}</div>
        </section>}

        {tab === "maintenance" && <section><header className="content-header"><div><span className="eyebrow">Durable ownership history</span><h2>Maintenance & installed parts</h2><p>Records store component identity separately from OEM, installed brand, supplier and cost.</p></div></header><RecordForm kind="maintenance" parts={parts} onSaved={reloadRecords} /><div className="record-list">{records.maintenance.map((record) => <article key={String(record.id)}><div><strong>{String(record.date)}</strong><span>{fmtNumber(record.mileage)} km</span></div><h3>{parts.find((p) => p.id === record.component_id)?.name ?? "Unlinked service item"}</h3><p>{String(record.installation_notes ?? record.reason ?? "No notes")}</p><footer><span>{String(record.manufacturer ?? "Manufacturer unknown")}</span><span>{money(record.purchase_price)} parts</span><span>{money(record.labour_cost)} labour</span></footer></article>)}</div></section>}

        {tab === "faults" && <section><header className="content-header"><div><span className="eyebrow">Diagnosis before replacement</span><h2>Current faults</h2><p>Suspected parts are not promoted to confirmed until evidence is recorded.</p></div></header><RecordForm kind="faults" parts={parts} onSaved={reloadRecords} /><div className="fault-grid">{records.faults.map((record) => <article key={String(record.id)}><div className="fault-head"><span className={`severity ${String(record.severity).toLowerCase()}`}>{String(record.severity)}</span><span>{String(record.repair_status)}</span></div><h3>{String(record.fault)}</h3><p>{String(record.symptoms ?? "No symptoms recorded")}</p><div><span>{String(record.system)}</span><span>{fmtNumber(record.mileage)} km</span><span>{money(record.estimated_cost)} estimated</span></div>{record.suspected_component_id && <button onClick={() => openPart(String(record.suspected_component_id))}>Open suspected component</button>}</article>)}</div></section>}

        {tab === "shopping" && <section><header className="content-header"><div><span className="eyebrow">Parts, favourites and supplier readiness</span><h2>Shopping & price watch</h2><p>Live prices appear only when a legitimate provider connector returns real data.</p></div></header><div className="provider-readiness">{providerStatus.map((provider) => <article key={String(provider.provider)}><strong>{String(provider.provider)}</strong><span>{String(provider.mode)}</span><p>{String(provider.detail)}</p><b>{provider.configured ? "Configured" : "Action required"}</b></article>)}</div><div className="shopping-table table-scroll"><table><thead><tr><th>Part</th><th>OEM</th><th>Qty</th><th>Priority</th><th>Supplier</th><th>Notes</th></tr></thead><tbody>{records.shopping.map((row) => { const part = parts.find((p) => p.id === row.component_id); return <tr key={String(row.id)}><td><button onClick={() => part && openPart(part.id)}>{part?.name ?? String(row.component_id)}</button></td><td><code>{part?.oem.find((o) => o.role === "current")?.formatted ?? "Unknown"}</code></td><td>{String(row.quantity ?? 1)}</td><td>{String(row.priority)}</td><td>{String(row.preferred_supplier ?? "Compare")}</td><td>{String(row.notes ?? "")}</td></tr>; })}{records.shopping.length === 0 && <tr><td colSpan={6}>Use “Add to shopping” on a component page.</td></tr>}</tbody></table></div><div className="state-grid">{["bookmarked", "price-watch", "installed", "previously-installed", "rejected"].map((state) => <article key={state}><h3>{camel(state)}</h3>{records.states.filter((row) => row.state === state).map((row) => <button key={String(row.id)} onClick={() => openPart(String(row.component_id))}>{parts.find((p) => p.id === row.component_id)?.name ?? String(row.component_id)}</button>)}</article>)}</div></section>}

        {tab === "specifications" && <section><header className="content-header"><div><span className="eyebrow">Evidence priority: VIN → SA code → date → engine → model</span><h2>Verified vehicle configuration</h2><p>Factory data for {vehicle.shortVin} is stored once and applied to catalogue compatibility automatically.</p></div></header><div className="vehicle-profile"><div className="fact-grid">{Object.entries(vehicle).filter(([key, value]) => !["id", "notes", "factoryOptions", "factoryOptionCodes"].includes(key) && !Array.isArray(value)).map(([key, value]) => <div key={key}><span>{camel(key)}</span><strong>{String(value)}</strong></div>)}</div><div className="build-sheet-confirmed"><strong>Verified build sheet imported</strong><p>{vehicle.factoryOptions.length} factory and build codes are active. Required codes, alternative-code groups and excluded codes are compared whenever a component carries structured SA restrictions.</p></div><div className="factory-options">{[...new Set(vehicle.factoryOptions.map((option) => option.category))].map((category) => <section key={category}><h3>{category}</h3><div>{vehicle.factoryOptions.filter((option) => option.category === category).map((option) => <article key={option.code}><code>{option.code}</code><span>{option.label}</span></article>)}</div></section>)}</div><ul>{vehicle.notes.map((note) => <li key={note}>{note}</li>)}</ul></div></section>}

        {tab === "data" && <section><header className="content-header"><div><span className="eyebrow">Owner-only write surface</span><h2>BMW data manager</h2><p>Edit a stable component record, its OEM chain, sources, catalogue reference and 3D mapping. Invalid or incomplete records are rejected server-side.</p></div></header><div className="data-manager"><aside>{parts.map((part) => <button className={part.id === selectedPartId ? "active" : ""} key={part.id} onClick={() => setSelectedPartId(part.id)}>{part.name}<small>{part.id}</small></button>)}<button onClick={() => { setSelectedPartId(""); setEditor(JSON.stringify({ id: "new-component", name: "", description: "", system: "", assembly: "", location: "", quantity: null, compatibility: "VIN / Option Verification Required", compatibilityReason: "", engineCompatibility: "M47N2", transmissionCompatibility: "Not verified", productionCompatibility: "Not verified", oem: [], aftermarket: [], technical: {}, symptoms: [], diagnostics: [], installationNotes: [], specialTools: [], relatedPartIds: [], difficulty: "Unknown", buyGuidance: "Depends on condition", buyGuidanceReason: "", mesh: { meshId: "underbody", regionId: "underbody", camera: [7, 4, 8], target: [0, 0, 0] }, catalogue: [], sources: [], verification: "Not verified", lastVerified: new Date().toISOString().slice(0, 10), tags: [] }, null, 2)); }}>+ New component</button></aside><div><textarea spellCheck={false} value={editor} onChange={(e) => setEditor(e.target.value)} /><div className="form-footer"><button className="primary-button" onClick={saveEditor}>Validate & save</button><span>{adminMessage}</span></div><p className="microcopy">The save endpoint is protected by the authenticated owner email. Supplier credentials and session cookies are never available here.</p></div></div></section>}
      </main>
    </div>
  </div>;
}
