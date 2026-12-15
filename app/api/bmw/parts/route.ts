import { queryParts } from "@/lib/bmw/db";
import { seedParts } from "@/lib/bmw/seed";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = { q: url.searchParams.get("q") ?? undefined, system: url.searchParams.get("system") ?? undefined, compatibility: url.searchParams.get("compatibility") ?? undefined, limit: Number(url.searchParams.get("limit") ?? 50), offset: Number(url.searchParams.get("offset") ?? 0) };
  try {
    return Response.json(await queryParts(params), { headers: { "cache-control": "private, max-age=30" } });
  } catch {
    const q = params.q?.toLowerCase().replace(/[^a-z0-9]+/g, "") ?? "";
    const parts = seedParts.filter((part) => {
      if (params.system && part.system !== params.system) return false;
      if (params.compatibility && part.compatibility !== params.compatibility) return false;
      if (!q) return true;
      return JSON.stringify(part).toLowerCase().replace(/[^a-z0-9]+/g, "").includes(q);
    });
    return Response.json({ parts, total: parts.length, limit: 100, offset: 0, storage: "seed-fallback" });
  }
}

