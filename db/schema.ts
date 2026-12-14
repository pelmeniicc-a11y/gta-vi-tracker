import { integer, real, sqliteTable, text, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const vehicles = sqliteTable("vehicles", {
  id: text("id").primaryKey(), vin: text("vin").notNull().unique(), jsonData: text("json_data").notNull(), updatedAt: text("updated_at").notNull(),
});

export const components = sqliteTable("components", {
  id: text("id").primaryKey(), name: text("name").notNull(), system: text("system").notNull(), assembly: text("assembly").notNull(),
  compatibility: text("compatibility").notNull(), searchText: text("search_text").notNull(), jsonData: text("json_data").notNull(),
  managedSeed: integer("managed_seed").notNull().default(0), sourceRevision: text("source_revision"), updatedAt: text("updated_at").notNull(),
}, (table) => [index("components_system_idx").on(table.system), index("components_assembly_idx").on(table.assembly), index("components_compatibility_idx").on(table.compatibility), index("components_name_idx").on(table.name)]);

export const partNumbers = sqliteTable("part_numbers", {
  id: integer("id").primaryKey({ autoIncrement: true }), componentId: text("component_id").notNull(), normalizedNumber: text("normalized_number").notNull(),
  displayNumber: text("display_number").notNull(), numberType: text("number_type").notNull(), manufacturer: text("manufacturer"),
}, (table) => [uniqueIndex("part_numbers_unique_idx").on(table.componentId, table.normalizedNumber, table.manufacturer), index("part_numbers_lookup_idx").on(table.normalizedNumber), index("part_numbers_component_idx").on(table.componentId)]);

export const maintenanceRecords = sqliteTable("maintenance_records", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), date: text("date").notNull(), mileage: integer("mileage"), componentId: text("component_id"),
  oemNumber: text("oem_number"), manufacturer: text("manufacturer"), manufacturerPartNumber: text("manufacturer_part_number"), supplier: text("supplier"),
  purchasePrice: real("purchase_price"), labourCost: real("labour_cost"), installationNotes: text("installation_notes"), warranty: text("warranty"),
  receiptUrl: text("receipt_url"), removedComponent: text("removed_component"), reason: text("reason"), createdAt: text("created_at").notNull(),
});

export const serviceEventDetails = sqliteTable("service_event_details", {
  recordId: text("record_id").primaryKey(), system: text("system").notNull(), action: text("action").notNull(), status: text("status").notNull(),
  datePrecision: text("date_precision").notNull(), mileagePrecision: text("mileage_precision").notNull(), documentLabel: text("document_label"), updatedAt: text("updated_at").notNull(),
}, (table) => [index("service_event_details_system_idx").on(table.system), index("service_event_details_status_idx").on(table.status)]);

export const componentInstallations = sqliteTable("component_installations", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), componentId: text("component_id").notNull(), lifecycleState: text("lifecycle_state").notNull(),
  status: text("status").notNull(), manufacturer: text("manufacturer"), partNumber: text("part_number"), oemNumber: text("oem_number"), installedDate: text("installed_date"),
  installedMileage: integer("installed_mileage"), removedDate: text("removed_date"), removedMileage: integer("removed_mileage"), datePrecision: text("date_precision"),
  mileagePrecision: text("mileage_precision"), sourceServiceEventId: text("source_service_event_id"), notes: text("notes").notNull(), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (table) => [index("component_installations_vehicle_component_idx").on(table.vehicleId, table.componentId), index("component_installations_status_idx").on(table.status)]);

export const maintenancePlans = sqliteTable("maintenance_plans", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), componentId: text("component_id").notNull(), currentState: text("current_state").notNull(),
  lastServiceEventId: text("last_service_event_id"), inspectionMileage: integer("inspection_mileage"), intervalKm: integer("interval_km"), priority: text("priority").notNull(),
  status: text("status").notNull(), estimatedCost: real("estimated_cost"), basis: text("basis").notNull(), notes: text("notes").notNull(), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
}, (table) => [index("maintenance_plans_vehicle_status_idx").on(table.vehicleId, table.status), index("maintenance_plans_component_idx").on(table.componentId)]);

export const faults = sqliteTable("faults", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), fault: text("fault").notNull(), system: text("system").notNull(), symptoms: text("symptoms"),
  severity: text("severity").notNull(), firstNoticed: text("first_noticed"), mileage: integer("mileage"), diagnosisStatus: text("diagnosis_status"),
  suspectedComponentId: text("suspected_component_id"), confirmedComponentId: text("confirmed_component_id"), notes: text("notes"), repairStatus: text("repair_status").notNull(),
  estimatedCost: real("estimated_cost"), actualCost: real("actual_cost"), createdAt: text("created_at").notNull(),
});

export const faultComponentLinks = sqliteTable("fault_component_links", {
  id: text("id").primaryKey(), faultId: text("fault_id").notNull(), componentId: text("component_id").notNull(), relationship: text("relationship").notNull(),
  confidence: text("confidence").notNull(), notes: text("notes").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("fault_component_links_unique_idx").on(table.faultId, table.componentId, table.relationship), index("fault_component_links_fault_idx").on(table.faultId), index("fault_component_links_component_idx").on(table.componentId)]);

export const faultActions = sqliteTable("fault_actions", {
  id: text("id").primaryKey(), faultId: text("fault_id").notNull(), date: text("date").notNull(), datePrecision: text("date_precision").notNull(), mileage: integer("mileage"),
  action: text("action").notNull(), result: text("result").notNull(), notes: text("notes").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [index("fault_actions_fault_date_idx").on(table.faultId, table.date)]);

export const shoppingList = sqliteTable("shopping_list", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), componentId: text("component_id").notNull(), preferredManufacturer: text("preferred_manufacturer"),
  quantity: integer("quantity").notNull().default(1), preferredSupplier: text("preferred_supplier"), priority: text("priority").notNull(), notes: text("notes"), createdAt: text("created_at").notNull(),
});

export const partStates = sqliteTable("part_states", {
  id: text("id").primaryKey(), vehicleId: text("vehicle_id").notNull(), componentId: text("component_id").notNull(), state: text("state").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("part_states_vehicle_component_state_idx").on(table.vehicleId, table.componentId, table.state)]);

export const supplierOffers = sqliteTable("supplier_offers", {
  id: text("id").primaryKey(), componentId: text("component_id").notNull(), provider: text("provider").notNull(), providerKey: text("provider_key").notNull(),
  jsonData: text("json_data").notNull(), price: real("price"), currency: text("currency").notNull().default("EUR"), availability: text("availability"), fetchedAt: text("fetched_at").notNull(),
}, (table) => [uniqueIndex("supplier_offers_provider_key_idx").on(table.provider, table.providerKey), index("supplier_offers_component_idx").on(table.componentId), index("supplier_offers_fetched_idx").on(table.fetchedAt)]);

export const priceHistory = sqliteTable("price_history", {
  id: text("id").primaryKey(), componentId: text("component_id").notNull(), provider: text("provider").notNull(), providerKey: text("provider_key").notNull(), brand: text("brand"),
  partNumber: text("part_number"), price: real("price").notNull(), currency: text("currency").notNull().default("EUR"), availability: text("availability"), recordedAt: text("recorded_at").notNull(),
}, (table) => [index("price_history_component_time_idx").on(table.componentId, table.recordedAt)]);

export const providerSessions = sqliteTable("provider_sessions", {
  provider: text("provider").primaryKey(), encryptedData: text("encrypted_data").notNull(), expiresAt: text("expires_at").notNull(), updatedAt: text("updated_at").notNull(),
});

// Printer relay. Credentials are one-way hashes; printer secrets never leave the laptop.
export const printerLink = sqliteTable('printer_link', {
  id: integer('id').primaryKey(), tokenHash: text('token_hash').notNull(), pairedAt: integer('paired_at').notNull(),
  receivedAt: integer('received_at'), viewerAt: integer('viewer_at').notNull().default(0), telemetry: text('telemetry'),
});
export const printerPairing = sqliteTable('printer_pairing', {
  codeHash: text('code_hash').primaryKey(), tokenHash: text('token_hash').notNull().unique(), expiresAt: integer('expires_at').notNull(),
});
export const printerCommands = sqliteTable('printer_commands', {
  id: text('id').primaryKey(), kind: text('kind').notNull(), payload: text('payload').notNull(), status: text('status').notNull(),
  createdAt: integer('created_at').notNull(), expiresAt: integer('expires_at').notNull(), message: text('message'),
}, t=>[index('printer_commands_status_created_idx').on(t.status,t.createdAt)]);
export const printerLimits = sqliteTable('printer_limits', {
  key: text('key').primaryKey(), startedAt: integer('started_at').notNull(), count: integer('count').notNull(),
});

// One independently updatable value per profile field or objective. Completion
// keys deliberately have no foreign key into the versioned content catalogue.
export const gtaProgress = sqliteTable('gta_progress', {
  owner: text('owner').notNull(), profile: text('profile').notNull(), key: text('key').notNull(),
  value: text('value').notNull(), revision: text('revision').notNull(),
}, table => [uniqueIndex('gta_progress_owner_profile_key').on(table.owner, table.profile, table.key)]);
