import { getCachedOffers, getPriceHistory, queryPart, storeOffers } from "@/lib/bmw/db";
import { getSeedPart } from "@/lib/bmw/seed";
import { searchProviders } from "@/lib/bmw/providers";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const refresh = new URL(request.url).searchParams.get("refresh") === "1";
  let part = null;
  try { part = await queryPart(id); } catch { part = getSeedPart(id); }
  if (!part) return Response.json({ error: "Component not found" }, { status: 404 });
  let cached = [];
  try { cached = await getCachedOffers(id, refresh ? 0 : 360); } catch { /* database not ready */ }
  if (cached.length && !refresh) {
    let history: unknown[] = []; try { history = await getPriceHistory(id); } catch { /* no history */ }
    return Response.json({ source: "cached", offers: cached, providers: [], history, fetchedAt: cached[0]?.fetchedAt ?? null });
  }
  const providers = await searchProviders(part);
  const offers = providers.flatMap((provider) => provider.offers).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  try { await storeOffers(id, offers); } catch { /* connector results remain usable even if cache is unavailable */ }
  let history: unknown[] = []; try { history = await getPriceHistory(id); } catch { /* no history */ }
  return Response.json({ source: "live", offers, providers, history, fetchedAt: new Date().toISOString() });
}

