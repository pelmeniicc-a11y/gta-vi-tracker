import { env } from "cloudflare:workers";
import { decryptSupplierSession, encryptSupplierSession } from "../security";
import { getProviderSession, saveProviderSession } from "../db";
import type { PartComponent, ProviderOffer, ProviderResult } from "../types";
import type { ProviderAdapter } from "./common";
import { emptyResult, euro, preferredNumbers, validOffer } from "./common";

function runtime() { return env as unknown as Record<string, string | undefined>; }
function cookies(response: Response) { return response.headers.get("set-cookie")?.split(/,(?=[^;,]+=)/).map((c) => c.split(";")[0]).join("; ") ?? ""; }
function token(html: string) { return html.match(/name=["']_token["'][^>]*value=["']([^"']+)["']/i)?.[1] ?? ""; }

async function authenticatedCookie() {
  const saved = await getProviderSession("zepro");
  if (saved) {
    try { return await decryptSupplierSession(saved.encrypted_data); } catch { /* authenticate again */ }
  }
  const cfg = runtime();
  if (!cfg.ZEPRO_USERNAME || !cfg.ZEPRO_PASSWORD) throw new Error("Zepro credentials are not configured");
  const loginUrl = cfg.ZEPRO_LOGIN_URL ?? "https://zepro.pro/lv/login";
  const loginPage = await fetch(loginUrl, { redirect: "manual", signal: AbortSignal.timeout(9000) });
  const pageHtml = await loginPage.text();
  const initialCookie = cookies(loginPage);
  const body = new URLSearchParams({ email: cfg.ZEPRO_USERNAME, password: cfg.ZEPRO_PASSWORD });
  const csrf = token(pageHtml); if (csrf) body.set("_token", csrf);
  const response = await fetch(loginUrl, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", ...(initialCookie ? { cookie: initialCookie } : {}), "user-agent": "Pelmeniicc-Wiki/1.0 private parts catalogue" }, body, signal: AbortSignal.timeout(9000) });
  const sessionCookie = [initialCookie, cookies(response)].filter(Boolean).join("; ");
  if (response.status >= 400 || !sessionCookie) throw new Error(`Zepro login returned HTTP ${response.status}`);
  const encrypted = await encryptSupplierSession(sessionCookie);
  await saveProviderSession("zepro", encrypted, new Date(Date.now() + 6 * 60 * 60_000).toISOString());
  return sessionCookie;
}

function normalized(value: unknown) { return String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }
function strings(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(strings);
  if (typeof value === "string" || typeof value === "number") return [String(value)];
  return [];
}
function object(value: unknown): Record<string, unknown> { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function first(...values: unknown[]) { return values.find((value) => typeof value === "string" || typeof value === "number"); }

function offerFromObject(item: Record<string, unknown>, fetchedAt: string, searchUrl: string): ProviderOffer | null {
  const rawOffer = object(Array.isArray(item.offers) ? item.offers[0] : item.offers);
  const brandValue = first(object(item.brand).name, item.brand, item.manufacturer, object(item.manufacturer).name);
  const partNumber = first(item.mpn, item.sku, item.partNumber, item.part_number, item.code, item.productCode);
  const name = first(item.name, item.productName, item.title);
  if (!partNumber || !name) return null;
  const oemNumbers = [...new Set([
    ...strings(item.oemNumbers), ...strings(item.oem_numbers), ...strings(item.oem), ...strings(item.crossReferences), ...strings(item.cross_references),
  ].map(normalized).filter(Boolean))];
  const imageValue = first(item.image, item.imageUrl, item.image_url);
  return {
    provider: "Zepro", condition: "New", brand: String(brandValue ?? "Unknown"), partNumber: String(partNumber), oemNumbers, name: String(name),
    price: euro(first(rawOffer.price, item.price, item.salePrice, item.sale_price)), currency: "EUR", vatIncluded: null,
    availability: String(first(rawOffer.availability, item.availability, item.stockStatus, item.stock_status) ?? "Not stated").split("/").pop() ?? "Not stated",
    quantity: null, warehouse: first(item.warehouse, object(item.stock).warehouse) ? String(first(item.warehouse, object(item.stock).warehouse)) : null,
    delivery: first(item.delivery, item.deliveryEstimate, item.delivery_estimate) ? String(first(item.delivery, item.deliveryEstimate, item.delivery_estimate)) : null,
    images: Array.isArray(item.image) ? item.image.map(String) : imageValue ? [String(imageValue)] : [],
    productUrl: String(first(item.url, item.productUrl, item.product_url, item.link, rawOffer.url) ?? searchUrl), fetchedAt,
    matchConfidence: "Generic E91 Match", matchReason: "Exact OEM/manufacturer-number match found in Zepro's authenticated structured catalogue payload; VIN and option restrictions follow the component record.",
  };
}

export function structuredOffers(html: string, fetchedAt: string, searchUrl: string, requestedNumbers: string[]) {
  const offers: ProviderOffer[] = [];
  const documents = [...html.matchAll(/<script[^>]+(?:type=["'](?:application\/ld\+json|application\/json)["']|id=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/gi)].slice(0, 30);
  const requested = new Set(requestedNumbers.map(normalized).filter(Boolean));
  let inspected = 0;
  const seen = new Set<string>();
  const visit = (value: unknown, depth = 0) => {
    if (depth > 9 || inspected > 6000 || value === null || value === undefined) return;
    inspected += 1;
    if (Array.isArray(value)) { for (const child of value.slice(0, 800)) visit(child, depth + 1); return; }
    if (typeof value !== "object") return;
    const item = value as Record<string, unknown>;
    const offer = offerFromObject(item, fetchedAt, searchUrl);
    if (offer) {
      const candidateNumbers = [offer.partNumber, ...offer.oemNumbers].map(normalized);
      const exactMatch = candidateNumbers.some((number) => requested.has(number));
      const key = `${normalized(offer.partNumber)}|${offer.productUrl}`;
      if (exactMatch && validOffer(offer) && !seen.has(key)) { seen.add(key); offers.push(offer); }
    }
    for (const child of Object.values(item)) visit(child, depth + 1);
  };
  for (const match of documents) {
    try {
      if (match[1].length <= 2_000_000) visit(JSON.parse(match[1]));
    } catch { /* ignore malformed page data */ }
  }
  return { offers, documentCount: documents.length, inspected };
}

export const zeproProvider: ProviderAdapter = {
  id: "zepro",
  name: "Zepro",
  async search(part: PartComponent): Promise<ProviderResult> {
    const cfg = runtime();
    const query = preferredNumbers(part)[0] ?? part.name;
    const base = cfg.ZEPRO_SEARCH_URL ?? "https://zepro.pro/lv/catalog";
    const searchUrl = new URL(base); searchUrl.searchParams.set(cfg.ZEPRO_QUERY_PARAMETER ?? "search", query);
    if (!cfg.ZEPRO_USERNAME || !cfg.ZEPRO_PASSWORD || !cfg.SUPPLIER_SESSION_ENCRYPTION_KEY) {
      return emptyResult("Zepro", "configuration-required", "https://zepro.pro/lv/catalog", "Server-side Zepro credentials or session-encryption key are not configured.");
    }
    try {
      const cookie = await authenticatedCookie();
      const response = await fetch(searchUrl, { headers: { cookie, accept: "text/html,application/xhtml+xml", "user-agent": "Pelmeniicc-Wiki/1.0 private parts catalogue" }, redirect: "follow", signal: AbortSignal.timeout(10000) });
      if (!response.ok || response.url.includes("/login")) return emptyResult("Zepro", "unavailable", "https://zepro.pro/lv/catalog", "Zepro authentication or catalogue access was rejected; cached data remains available.");
      const html = await response.text();
      const fetchedAt = new Date().toISOString();
      const parsed = structuredOffers(html, fetchedAt, searchUrl.toString(), preferredNumbers(part));
      return { provider: "Zepro", status: "live", offers: parsed.offers, searchUrl: "https://zepro.pro/lv/catalog", fetchedAt, message: parsed.offers.length ? `Live authenticated Zepro catalogue results (${parsed.documentCount} structured payloads inspected).` : `Zepro authentication succeeded; ${parsed.documentCount} structured payloads were inspected but none contained an exact requested part-number match. No price was invented.` };
    } catch (error) {
      return emptyResult("Zepro", "unavailable", "https://zepro.pro/lv/catalog", error instanceof Error ? `Zepro connector unavailable: ${error.message}` : "Zepro connector unavailable.");
    }
  },
};
