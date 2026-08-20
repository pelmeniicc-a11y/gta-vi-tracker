import { queryPart } from "@/lib/bmw/db";
import { getSeedPart } from "@/lib/bmw/seed";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let part = null;
  try { part = await queryPart(id); } catch { part = getSeedPart(id); }
  return part ? Response.json({ part }) : Response.json({ error: "Component not found" }, { status: 404 });
}

