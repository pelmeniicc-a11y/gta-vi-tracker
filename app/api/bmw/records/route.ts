import { createRecord, listRecords } from "@/lib/bmw/db";
import { requireEditor, safeJson } from "../_auth";

const kinds = ["maintenance", "faults", "shopping", "states"] as const;
type Kind = typeof kinds[number];

function validKind(value: string | null): value is Kind { return kinds.includes(value as Kind); }

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  if (!validKind(kind)) return Response.json({ error: "Invalid record kind" }, { status: 400 });
  try { return Response.json({ records: await listRecords(kind) }); }
  catch { return Response.json({ records: [], storage: "unavailable" }); }
}

export async function POST(request: Request) {
  const denied = requireEditor(request); if (denied) return denied;
  const kind = new URL(request.url).searchParams.get("kind");
  if (!validKind(kind)) return Response.json({ error: "Invalid record kind" }, { status: 400 });
  try {
    const input = await safeJson(request);
    if (kind === "maintenance" && typeof input.date !== "string") throw new Error("Date is required");
    if (kind === "faults" && (typeof input.fault !== "string" || typeof input.system !== "string")) throw new Error("Fault and system are required");
    if ((kind === "shopping" || kind === "states") && typeof input.componentId !== "string") throw new Error("Component is required");
    return Response.json({ record: await createRecord(kind, input) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid record" }, { status: 400 });
  }
}

