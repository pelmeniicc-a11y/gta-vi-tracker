import { requireEditor } from "../../../_auth";
import { queryPart } from "@/lib/bmw/db";
import { getSeedPart } from "@/lib/bmw/seed";
import { zeproProvider } from "@/lib/bmw/providers/zepro";

export async function POST(request: Request) {
  const denied = requireEditor(request); if (denied) return denied;
  const requestedId = new URL(request.url).searchParams.get("component") ?? "main-thermostat";
  let part = null;
  try { part = await queryPart(requestedId); } catch { part = getSeedPart(requestedId); }
  if (!part) return Response.json({ error: "Component not found" }, { status: 404 });

  const result = await zeproProvider.search(part);
  return Response.json({
    componentId: part.id,
    searchedNumbers: part.oem.map((item) => item.number),
    provider: result.provider,
    status: result.status,
    offerCount: result.offers.length,
    offers: result.offers,
    fetchedAt: result.fetchedAt,
    message: result.message,
  }, { headers: { "cache-control": "no-store" } });
}
