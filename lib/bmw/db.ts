import { env } from "cloudflare:workers";
import { seedParts, vehicleProfile } from "./seed";
import type { PartComponent, ProviderOffer } from "./types";

const SOURCE_REVISION = "2026-08-22.17-vu31-body-workshop-ownership";
let initialized: Promise<void> | null = null;

function db() {
  const runtime = env as unknown as { DB?: D1Database };
  if (!runtime.DB) throw new Error("D1 database binding DB is unavailable");
  return runtime.DB;
}

function normalize(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, ""); }

function searchText(part: PartComponent) {
  const raw = [part.name, part.description, part.system, part.assembly, part.subassembly, part.location, part.optionRestrictions, part.compatibilityReason, ...part.tags,
    ...(part.saRestrictions?.requiresAll ?? []), ...(part.saRestrictions?.requiresAny ?? []), ...(part.saRestrictions?.excludes ?? []),
    ...part.oem.flatMap((item) => [item.number, item.formatted]),
    ...part.aftermarket.flatMap((item) => [item.manufacturer, item.partNumber]),
    ...(part.catalogue ?? []).flatMap((item) => [item.source, item.groupCode, item.groupName, item.diagramId, item.diagramName, item.position])]
    .filter(Boolean).join(" ").toLowerCase();
  return `${raw} ${normalize(raw)}`;
}

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY, vin TEXT NOT NULL UNIQUE, json_data TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS components (id TEXT PRIMARY KEY, name TEXT NOT NULL, system TEXT NOT NULL, assembly TEXT NOT NULL, compatibility TEXT NOT NULL, search_text TEXT NOT NULL, json_data TEXT NOT NULL, managed_seed INTEGER NOT NULL DEFAULT 0, source_revision TEXT, updated_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS components_system_idx ON components(system)`,
  `CREATE INDEX IF NOT EXISTS components_assembly_idx ON components(assembly)`,
  `CREATE INDEX IF NOT EXISTS components_compatibility_idx ON components(compatibility)`,
  `CREATE INDEX IF NOT EXISTS components_name_idx ON components(name)`,
  `CREATE TABLE IF NOT EXISTS part_numbers (id INTEGER PRIMARY KEY AUTOINCREMENT, component_id TEXT NOT NULL, normalized_number TEXT NOT NULL, display_number TEXT NOT NULL, number_type TEXT NOT NULL, manufacturer TEXT, UNIQUE(component_id, normalized_number, manufacturer))`,
  `CREATE INDEX IF NOT EXISTS part_numbers_lookup_idx ON part_numbers(normalized_number)`,
  `CREATE INDEX IF NOT EXISTS part_numbers_component_idx ON part_numbers(component_id)`,
  `CREATE TABLE IF NOT EXISTS maintenance_records (id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, date TEXT NOT NULL, mileage INTEGER, component_id TEXT, oem_number TEXT, manufacturer TEXT, manufacturer_part_number TEXT, supplier TEXT, purchase_price REAL, labour_cost REAL, installation_notes TEXT, warranty TEXT, receipt_url TEXT, removed_component TEXT, reason TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS faults (id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, fault TEXT NOT NULL, system TEXT NOT NULL, symptoms TEXT, severity TEXT NOT NULL, first_noticed TEXT, mileage INTEGER, diagnosis_status TEXT, suspected_component_id TEXT, confirmed_component_id TEXT, notes TEXT, repair_status TEXT NOT NULL, estimated_cost REAL, actual_cost REAL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS shopping_list (id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, component_id TEXT NOT NULL, preferred_manufacturer TEXT, quantity INTEGER NOT NULL DEFAULT 1, preferred_supplier TEXT, priority TEXT NOT NULL, notes TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS part_states (id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, component_id TEXT NOT NULL, state TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(vehicle_id, component_id, state))`,
  `CREATE TABLE IF NOT EXISTS supplier_offers (id TEXT PRIMARY KEY, component_id TEXT NOT NULL, provider TEXT NOT NULL, provider_key TEXT NOT NULL, json_data TEXT NOT NULL, price REAL, currency TEXT NOT NULL DEFAULT 'EUR', availability TEXT, fetched_at TEXT NOT NULL, UNIQUE(provider, provider_key))`,
  `CREATE INDEX IF NOT EXISTS supplier_offers_component_idx ON supplier_offers(component_id)`,
  `CREATE INDEX IF NOT EXISTS supplier_offers_fetched_idx ON supplier_offers(fetched_at)`,
  `CREATE TABLE IF NOT EXISTS price_history (id TEXT PRIMARY KEY, component_id TEXT NOT NULL, provider TEXT NOT NULL, provider_key TEXT NOT NULL, brand TEXT, part_number TEXT, price REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'EUR', availability TEXT, recorded_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS price_history_component_time_idx ON price_history(component_id, recorded_at)`,
  `CREATE TABLE IF NOT EXISTS provider_sessions (provider TEXT PRIMARY KEY, encrypted_data TEXT NOT NULL, expires_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
];

async function seedDatabase() {
  const d1 = db();
  const now = new Date().toISOString();
  await d1.prepare(`INSERT INTO vehicles (id, vin, json_data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET vin=excluded.vin, json_data=excluded.json_data, updated_at=excluded.updated_at`)
    .bind(vehicleProfile.id, vehicleProfile.vin, JSON.stringify(vehicleProfile), now).run();

  const storedSeed = await d1.prepare(`SELECT COUNT(*) AS count, MIN(source_revision) AS min_revision, MAX(source_revision) AS max_revision FROM components WHERE managed_seed = 1`).first<{ count: number; min_revision: string | null; max_revision: string | null }>();
  const seedIsCurrent = storedSeed?.count === seedParts.length && storedSeed.min_revision === SOURCE_REVISION && storedSeed.max_revision === SOURCE_REVISION;
  if (!seedIsCurrent) {
    const statements: D1PreparedStatement[] = [];
    for (const part of seedParts) {
      statements.push(d1.prepare(`INSERT INTO components (id, name, system, assembly, compatibility, search_text, json_data, managed_seed, source_revision, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, system=excluded.system, assembly=excluded.assembly, compatibility=excluded.compatibility, search_text=excluded.search_text, json_data=excluded.json_data, source_revision=excluded.source_revision, updated_at=excluded.updated_at
      WHERE components.managed_seed = 1 AND COALESCE(components.source_revision, '') <> excluded.source_revision`)
        .bind(part.id, part.name, part.system, part.assembly, part.compatibility, searchText(part), JSON.stringify(part), SOURCE_REVISION, now));
      statements.push(d1.prepare(`DELETE FROM part_numbers WHERE component_id = ? AND EXISTS (SELECT 1 FROM components WHERE id = ? AND managed_seed = 1)`).bind(part.id, part.id));
      const numberRows = [
        ...part.oem.map((item) => ({ value: item.number, display: item.formatted, type: item.role, manufacturer: "BMW" })),
        ...part.aftermarket.map((item) => ({ value: item.partNumber, display: item.partNumber, type: "aftermarket", manufacturer: item.manufacturer })),
      ];
      for (const item of numberRows) {
        statements.push(d1.prepare(`INSERT OR IGNORE INTO part_numbers (component_id, normalized_number, display_number, number_type, manufacturer)
          SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM components WHERE id = ? AND managed_seed = 1)`)
          .bind(part.id, normalize(item.value), item.display, item.type, item.manufacturer, part.id));
      }
    }
    for (let index = 0; index < statements.length; index += 80) {
      await d1.batch(statements.slice(index, index + 80));
    }
  }

  const count = await d1.prepare(`SELECT COUNT(*) AS count FROM maintenance_records`).first<{ count: number }>();
  if (!count?.count) {
    const records: Array<[string, string, number | null, string, string]> = [
      ["owner-oil-450k", "2026-01-01", 450000, "oil-filter", "Engine oil service recorded around 450,000 km; exact date, oil and filter brand not stored."],
      ["owner-front-shocks-444k", "2024-01-01", 444000, "recorded-bilstein-19-135021", "Front shock replacement recorded at approximately 444,000 km; axle/part mapping needs verification."],
      ["owner-rear-shocks-450k", "2024-01-01", 450000, "recorded-bilstein-22-136589", "Rear shock replacement recorded at approximately 450,000 km; paired part 22-136572 also recorded."],
      ["owner-rear-hub-2025", "2025-07-01", null, "rear-wheel-bearing-record", "Rear driver-side hub replaced in summer 2025; brand, price and exact mileage unknown."],
    ];
    for (const [id, date, mileage, componentId, notes] of records) {
      await d1.prepare(`INSERT OR IGNORE INTO maintenance_records (id, vehicle_id, date, mileage, component_id, installation_notes, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, vehicleProfile.id, date, mileage, componentId, notes, "Owner history import", now).run();
    }
  }

  const faultCount = await d1.prepare(`SELECT COUNT(*) AS count FROM faults`).first<{ count: number }>();
  if (!faultCount?.count) {
    const faults: Array<[string, string, string, string, string, string | null, string]> = [
      ["fault-thermostats", "Engine does not reach normal temperature", "Cooling", "High", "Long warm-up; thermostats known faulty for roughly 1.5 years; DPF warning history", "main-thermostat", "Open"],
      ["fault-ac", "Air conditioning does not cool", "HVAC / AC", "Medium", "No cooling; compressor suspected but not confirmed", null, "Diagnosis needed"],
      ["fault-pdc", "PDC inoperative", "PDC", "Medium", "No parking sensor operation", null, "Diagnosis needed"],
      ["fault-windows", "Rear windows can stick down", "Body Electrical", "High", "Rear windows intermittently remain down", null, "Open"],
      ["fault-headlight-wash", "Headlight washer system leaks", "Washer / Wipers", "Low", "Washer fluid leak", null, "Open"],
    ];
    for (const [id, fault, system, severity, symptoms, suspected, status] of faults) {
      await d1.prepare(`INSERT OR IGNORE INTO faults (id, vehicle_id, fault, system, symptoms, severity, diagnosis_status, suspected_component_id, repair_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, vehicleProfile.id, fault, system, symptoms, severity, "Not confirmed", suspected, status, now).run();
    }
  }

  // Ownership imports are idempotent and are applied even when an older production
  // database already contains records. Approximate dates/mileage remain explicit.
  await d1.prepare(`INSERT OR IGNORE INTO maintenance_records (id, vehicle_id, date, mileage, component_id, manufacturer, manufacturer_part_number, installation_notes, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind("owner-positive-load-wire-445k", vehicleProfile.id, "2025-01-01", 445000, "starter-alternator-bplus-cable", "Unknown", null, "Positive load wire replaced at approximately 445,000 km; exact date, supplier and part identity were not recorded. The ABS/DSC warning resolved afterwards.", "Owner history import · approximate date", now).run();
  await d1.prepare(`INSERT OR IGNORE INTO maintenance_records (id, vehicle_id, date, mileage, component_id, manufacturer, manufacturer_part_number, installation_notes, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind("owner-current-battery-amega", vehicleProfile.id, "2025-12-01", null, "factory-battery-80ah", "A-mega", "Premium 12V 78Ah 760A", "Current installed battery recorded as A-mega Premium 12 V 78 Ah 760 A. Date is approximate (winter 2025/26); battery registration is not recorded as completed. This does not alter the SB080 factory 80 Ah specification.", "Installed-component ownership record · approximate date", now).run();

  const additionalFaults: Array<[string, string, string, string, string, string, string]> = [
    ["fault-starter-cutoff", "Rare abrupt starter cut-off during cranking", "Engine Electrical", "High", "Starter occasionally stops abruptly mid-crank. CAS A0B2 was recorded historically and CAS D904 was recorded in March 2026; a later CAS scan was clean while the symptom remained.", "Intermittent · root cause not confirmed", "Open"],
    ["fault-high-rpm-surge", "Engine surging above 3,000 rpm", "Engine / Fuel / Charge Air", "High", "High-load or high-RPM surging above approximately 3,000 rpm; exact live-data baseline and trigger conditions are not yet recorded.", "Requires DDE live-data diagnosis", "Diagnosis needed"],
    ["fault-battery-registration", "Replacement battery registration not recorded", "Electrical", "Medium", "Current A-mega 78 Ah battery is installed; registration completion is unknown. Observed charging voltage has been approximately 13.4–13.7 V.", "Verify IBS fitment and registration history", "Verification needed"],
  ];
  for (const [id, fault, system, severity, symptoms, diagnosis, status] of additionalFaults) {
    await d1.prepare(`INSERT OR IGNORE INTO faults (id, vehicle_id, fault, system, symptoms, severity, diagnosis_status, repair_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, vehicleProfile.id, fault, system, symptoms, severity, diagnosis, status, now).run();
  }
  await d1.prepare(`UPDATE faults SET symptoms = ?, diagnosis_status = ?, notes = ? WHERE id = ?`)
    .bind("No PDC operation from the factory S508 front-and-rear system.", "Module communication and eight-sensor circuit require BMW-capable diagnosis", "Do not replace sensors from acoustic behavior alone; read PDC faults and test the exact sensor circuits.", "fault-pdc").run();
  await d1.prepare(`UPDATE faults SET symptoms = ?, diagnosis_status = ?, notes = ? WHERE id = ?`)
    .bind("S534 automatic air conditioning produces no cooling.", "Refrigerant pressure, compressor command and leak state not yet recorded", "Compressor failure is not confirmed; record static/running pressures and IHKA/DDE request before selecting parts.", "fault-ac").run();
}

export async function ensureBmwDatabase() {
  if (!initialized) {
    initialized = (async () => {
      const d1 = db();
      for (const statement of schemaStatements) await d1.prepare(statement).run();
      await seedDatabase();
    })().catch((error) => { initialized = null; throw error; });
  }
  return initialized;
}

export async function queryParts(params: { q?: string; system?: string; compatibility?: string; limit?: number; offset?: number }) {
  await ensureBmwDatabase();
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (params.system) { conditions.push("c.system = ?"); values.push(params.system); }
  if (params.compatibility) { conditions.push("c.compatibility = ?"); values.push(params.compatibility); }
  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase().replace(/[%_]/g, "");
    conditions.push(`(c.search_text LIKE ? OR c.id IN (SELECT component_id FROM part_numbers WHERE normalized_number LIKE ?))`);
    values.push(`%${q}%`, `%${normalize(q)}%`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = Math.min(Math.max(params.limit ?? 50, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);
  const rows = await db().prepare(`SELECT c.json_data FROM components c ${where} ORDER BY c.system, c.name LIMIT ? OFFSET ?`).bind(...values, limit, offset).all<{ json_data: string }>();
  const total = await db().prepare(`SELECT COUNT(*) AS count FROM components c ${where}`).bind(...values).first<{ count: number }>();
  return { parts: (rows.results ?? []).map((row) => JSON.parse(row.json_data) as PartComponent), total: total?.count ?? 0, limit, offset };
}

export async function queryPart(id: string) {
  await ensureBmwDatabase();
  const row = await db().prepare(`SELECT json_data FROM components WHERE id = ?`).bind(id).first<{ json_data: string }>();
  return row ? JSON.parse(row.json_data) as PartComponent : null;
}

export async function saveComponent(part: PartComponent) {
  await ensureBmwDatabase();
  const now = new Date().toISOString();
  await db().prepare(`INSERT INTO components (id, name, system, assembly, compatibility, search_text, json_data, managed_seed, source_revision, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, system=excluded.system, assembly=excluded.assembly, compatibility=excluded.compatibility, search_text=excluded.search_text, json_data=excluded.json_data, managed_seed=0, updated_at=excluded.updated_at`)
    .bind(part.id, part.name, part.system, part.assembly, part.compatibility, searchText(part), JSON.stringify(part), now).run();
  await db().prepare(`DELETE FROM part_numbers WHERE component_id = ?`).bind(part.id).run();
  for (const item of [...part.oem.map((x) => ({ n: x.number, d: x.formatted, t: x.role, m: "BMW" })), ...part.aftermarket.map((x) => ({ n: x.partNumber, d: x.partNumber, t: "aftermarket", m: x.manufacturer }))]) {
    await db().prepare(`INSERT OR IGNORE INTO part_numbers (component_id, normalized_number, display_number, number_type, manufacturer) VALUES (?, ?, ?, ?, ?)`)
      .bind(part.id, normalize(item.n), item.d, item.t, item.m).run();
  }
  return part;
}

export async function listRecords(kind: "maintenance" | "faults" | "shopping" | "states") {
  await ensureBmwDatabase();
  const table = { maintenance: "maintenance_records", faults: "faults", shopping: "shopping_list", states: "part_states" }[kind];
  const result = await db().prepare(`SELECT * FROM ${table} ORDER BY created_at DESC`).all();
  return result.results ?? [];
}

export async function createRecord(kind: "maintenance" | "faults" | "shopping" | "states", input: Record<string, unknown>) {
  await ensureBmwDatabase();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  if (kind === "maintenance") {
    await db().prepare(`INSERT INTO maintenance_records (id, vehicle_id, date, mileage, component_id, oem_number, manufacturer, manufacturer_part_number, supplier, purchase_price, labour_cost, installation_notes, warranty, receipt_url, removed_component, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, vehicleProfile.id, input.date, input.mileage ?? null, input.componentId ?? null, input.oemNumber ?? null, input.manufacturer ?? null, input.manufacturerPartNumber ?? null, input.supplier ?? null, input.purchasePrice ?? null, input.labourCost ?? null, input.installationNotes ?? null, input.warranty ?? null, input.receiptUrl ?? null, input.removedComponent ?? null, input.reason ?? null, now).run();
  } else if (kind === "faults") {
    await db().prepare(`INSERT INTO faults (id, vehicle_id, fault, system, symptoms, severity, first_noticed, mileage, diagnosis_status, suspected_component_id, confirmed_component_id, notes, repair_status, estimated_cost, actual_cost, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, vehicleProfile.id, input.fault, input.system, input.symptoms ?? null, input.severity ?? "Medium", input.firstNoticed ?? null, input.mileage ?? null, input.diagnosisStatus ?? "Not started", input.suspectedComponentId ?? null, input.confirmedComponentId ?? null, input.notes ?? null, input.repairStatus ?? "Open", input.estimatedCost ?? null, input.actualCost ?? null, now).run();
  } else if (kind === "shopping") {
    await db().prepare(`INSERT INTO shopping_list (id, vehicle_id, component_id, preferred_manufacturer, quantity, preferred_supplier, priority, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, vehicleProfile.id, input.componentId, input.preferredManufacturer ?? null, input.quantity ?? 1, input.preferredSupplier ?? null, input.priority ?? "Normal", input.notes ?? null, now).run();
  } else {
    await db().prepare(`INSERT OR IGNORE INTO part_states (id, vehicle_id, component_id, state, created_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(id, vehicleProfile.id, input.componentId, input.state, now).run();
  }
  return { id, ...input, createdAt: now };
}

export async function getCachedOffers(componentId: string, maxAgeMinutes = 360) {
  await ensureBmwDatabase();
  const since = new Date(Date.now() - maxAgeMinutes * 60_000).toISOString();
  const rows = await db().prepare(`SELECT json_data FROM supplier_offers WHERE component_id = ? AND fetched_at >= ? ORDER BY price IS NULL, price`).bind(componentId, since).all<{ json_data: string }>();
  return (rows.results ?? []).map((row) => JSON.parse(row.json_data) as ProviderOffer);
}

async function hash(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function storeOffers(componentId: string, offers: ProviderOffer[]) {
  await ensureBmwDatabase();
  for (const offer of offers) {
    const key = `${offer.provider}:${offer.productUrl || offer.partNumber}`;
    const id = await hash(key);
    await db().prepare(`INSERT INTO supplier_offers (id, component_id, provider, provider_key, json_data, price, currency, availability, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(provider, provider_key) DO UPDATE SET component_id=excluded.component_id, json_data=excluded.json_data, price=excluded.price, availability=excluded.availability, fetched_at=excluded.fetched_at`)
      .bind(id, componentId, offer.provider, key, JSON.stringify(offer), offer.price, offer.currency, offer.availability, offer.fetchedAt).run();
    if (offer.price !== null) {
      await db().prepare(`INSERT INTO price_history (id, component_id, provider, provider_key, brand, part_number, price, currency, availability, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), componentId, offer.provider, key, offer.brand, offer.partNumber, offer.price, offer.currency, offer.availability, offer.fetchedAt).run();
    }
  }
}

export async function getPriceHistory(componentId: string) {
  await ensureBmwDatabase();
  const rows = await db().prepare(`SELECT provider, brand, part_number, price, currency, availability, recorded_at FROM price_history WHERE component_id = ? ORDER BY recorded_at`).bind(componentId).all();
  return rows.results ?? [];
}

export async function getProviderSession(provider: string) {
  await ensureBmwDatabase();
  return db().prepare(`SELECT encrypted_data, expires_at FROM provider_sessions WHERE provider = ? AND expires_at > ?`).bind(provider, new Date().toISOString()).first<{ encrypted_data: string; expires_at: string }>();
}

export async function saveProviderSession(provider: string, encryptedData: string, expiresAt: string) {
  await ensureBmwDatabase();
  await db().prepare(`INSERT INTO provider_sessions (provider, encrypted_data, expires_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(provider) DO UPDATE SET encrypted_data=excluded.encrypted_data, expires_at=excluded.expires_at, updated_at=excluded.updated_at`)
    .bind(provider, encryptedData, expiresAt, new Date().toISOString()).run();
}
