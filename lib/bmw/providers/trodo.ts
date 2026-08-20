import { env } from "cloudflare:workers";
import type { PartComponent, ProviderOffer, ProviderResult } from "../types";
import type { ProviderAdapter } from "./common";
import { emptyResult, euro, preferredNumbers, validOffer } from "./common";

type FeedItem = Record<string, unknown>;

function pick(item: FeedItem, keys: string[]) {
  for (const key of keys) if (item[key] !== undefined && item[key] !== null) return item[key];
  return null;
}

function normalizeItem(item: FeedItem, fetchedAt: string): ProviderOffer | null {
  const productUrl = String(pick(item, ["productUrl", "product_url", "url", "link"]) ?? "");
  const partNumber = String(pick(item, ["partNumber", "part_number", "sku", "mpn", "manufacturer_number"]) ?? "");
  const name = String(pick(item, ["name", "title", "product"]) ?? "");
  const rawOem = pick(item, ["oemNumbers", "oem_numbers", "oem", "references"]);
  const oemNumbers = Array.isArray(rawOem) ? rawOem.map(String) : String(rawOem ?? "").split(/[,;\s]+/).filter(Boolean);
  const offer: ProviderOffer = {
    provider: "Trodo", condition: "New", brand: String(pick(item, ["brand", "manufacturer"]) ?? "Unknown"), partNumber, oemNumbers,
    name, price: euro(pick(item, ["price", "price_eur", "gross_price"])), currency: "EUR", vatIncluded: pick(item, ["vatIncluded", "vat_included"]) === false ? false : true,
    availability: String(pick(item, ["availability", "stock_status", "stock"]) ?? "Not stated"), quantity: Number(pick(item, ["quantity", "stock_quantity"])) || null,
    warehouse: String(pick(item, ["warehouse"]) ?? "") || null, delivery: String(pick(item, ["delivery", "delivery_time"]) ?? "") || null,
    images: [], productUrl, fetchedAt, matchConfidence: "Generic E91 Match", matchReason: "Matched through a configured product feed; exact VIN/option fit still follows the component compatibility record.",
  };
  return validOffer(offer) ? offer : null;
}

export const trodoProvider: ProviderAdapter = {
  id: "trodo",
  name: "Trodo",
  async search(part: PartComponent): Promise<ProviderResult> {
    const runtime = env as unknown as Record<string, string | undefined>;
    const query = preferredNumbers(part)[0] ?? part.name;
    const publicSearch = "https://www.trodo.lv";
    if (!runtime.TRODO_PRODUCT_FEED_URL) {
      return emptyResult("Trodo", "configuration-required", publicSearch, "No public retail API was confirmed. The adapter is ready for Trodo's authorised affiliate/product feed; configure TRODO_PRODUCT_FEED_URL and optional TRODO_FEED_TOKEN.");
    }
    try {
      const url = new URL(runtime.TRODO_PRODUCT_FEED_URL);
      url.searchParams.set("q", query);
      const response = await fetch(url, { headers: runtime.TRODO_FEED_TOKEN ? { Authorization: `Bearer ${runtime.TRODO_FEED_TOKEN}` } : undefined, signal: AbortSignal.timeout(9000) });
      if (!response.ok) return emptyResult("Trodo", "unavailable", publicSearch, `Configured Trodo feed returned HTTP ${response.status}; cached data remains available.`);
      const payload = await response.json() as unknown;
      const rows = Array.isArray(payload) ? payload : Array.isArray((payload as { items?: unknown[] })?.items) ? (payload as { items: unknown[] }).items : [];
      const fetchedAt = new Date().toISOString();
      const requested = new Set(preferredNumbers(part).map((value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "")));
      const offers = rows.filter((row): row is FeedItem => Boolean(row && typeof row === "object"))
        .map((row) => normalizeItem(row, fetchedAt)).filter((offer): offer is ProviderOffer => Boolean(offer))
        .filter((offer) => [offer.partNumber, ...offer.oemNumbers].some((value) => requested.has(value.toLowerCase().replace(/[^a-z0-9]+/g, ""))));
      return { provider: "Trodo", status: "live", offers, searchUrl: publicSearch, fetchedAt, message: offers.length ? "Live authorised product-feed results with exact OEM/manufacturer-number matches." : "Feed connected; no exact structured part-number match was returned." };
    } catch {
      return emptyResult("Trodo", "unavailable", publicSearch, "Trodo feed request failed; cached catalogue data remains usable.");
    }
  },
};
