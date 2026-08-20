import { saveComponent } from "@/lib/bmw/db";
import type { PartComponent } from "@/lib/bmw/types";
import { requireEditor, safeJson } from "../../_auth";

export async function POST(request: Request) {
  const denied = requireEditor(request); if (denied) return denied;
  try {
    const part = await safeJson(request, 180_000) as unknown as PartComponent;
    if (!part.id || !part.name || !part.system || !part.assembly || !part.compatibility || !Array.isArray(part.oem) || !part.mesh) throw new Error("Missing required component fields");
    part.id = part.id.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
    if (!part.id) throw new Error("Invalid component ID");
    return Response.json({ part: await saveComponent(part) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid component" }, { status: 400 });
  }
}

