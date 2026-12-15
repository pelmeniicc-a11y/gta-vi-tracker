import { createRecord, listRecords } from "@/lib/bmw/db";
import { installationSeeds, issueActionSeeds, issueLinkSeeds, planSeeds, serviceSeeds } from "@/lib/bmw/ownershipSeed";
import { requireEditor, safeJson } from "../_auth";

const kinds = ["maintenance", "service", "faults", "shopping", "states", "installations", "plans", "issue-links", "issue-actions"] as const;
type Kind = typeof kinds[number];

function validKind(value: string | null): value is Kind { return kinds.includes(value as Kind); }
function fallbackRecords(kind: Kind) {
  if (kind === "service" || kind === "maintenance") return serviceSeeds.map((row) => ({ ...row, component_id: row.componentId, oem_number: row.oemNumber ?? null, manufacturer_part_number: row.manufacturerPartNumber ?? null, purchase_price: row.purchasePrice ?? null, labour_cost: row.labourCost ?? null, installation_notes: row.notes, date_precision: row.datePrecision, mileage_precision: row.mileagePrecision }));
  if (kind === "installations") return installationSeeds.map((row) => ({ ...row, component_id: row.componentId, lifecycle_state: row.lifecycleState, part_number: row.partNumber ?? null, oem_number: row.oemNumber ?? null, installed_date: row.installedDate ?? null, installed_mileage: row.installedMileage ?? null, date_precision: row.datePrecision ?? null, mileage_precision: row.mileagePrecision ?? null, source_service_event_id: row.sourceServiceEventId ?? null }));
  if (kind === "plans") return planSeeds.map((row) => ({ ...row, component_id: row.componentId, current_state: row.currentState, last_service_event_id: row.lastServiceEventId ?? null, inspection_mileage: row.inspectionMileage, interval_km: row.intervalKm ?? null, estimated_cost: row.estimatedCost ?? null }));
  if (kind === "issue-links") return issueLinkSeeds.map((row) => ({ ...row, fault_id: row.issueId, component_id: row.componentId }));
  if (kind === "issue-actions") return issueActionSeeds.map((row) => ({ ...row, fault_id: row.issueId, date_precision: row.datePrecision }));
  return [];
}

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  if (!validKind(kind)) return Response.json({ error: "Invalid record kind" }, { status: 400 });
  try { return Response.json({ records: await listRecords(kind) }); }
  catch { return Response.json({ records: fallbackRecords(kind), storage: "seed-fallback" }); }
}

export async function POST(request: Request) {
  const denied = requireEditor(request); if (denied) return denied;
  const kind = new URL(request.url).searchParams.get("kind");
  if (!validKind(kind)) return Response.json({ error: "Invalid record kind" }, { status: 400 });
  try {
    const input = await safeJson(request);
    if ((kind === "maintenance" || kind === "service") && typeof input.date !== "string") throw new Error("Date is required");
    if (kind === "faults" && (typeof input.fault !== "string" || typeof input.system !== "string")) throw new Error("Fault and system are required");
    if ((kind === "shopping" || kind === "states") && typeof input.componentId !== "string") throw new Error("Component is required");
    if ((kind === "installations" || kind === "plans") && typeof input.componentId !== "string") throw new Error("Component is required");
    if (kind === "issue-links" && (typeof input.faultId !== "string" || typeof input.componentId !== "string")) throw new Error("Issue and component are required");
    if (kind === "issue-actions" && (typeof input.faultId !== "string" || typeof input.date !== "string" || typeof input.action !== "string")) throw new Error("Issue, date and action are required");
    return Response.json({ record: await createRecord(kind, input) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid record" }, { status: 400 });
  }
}
