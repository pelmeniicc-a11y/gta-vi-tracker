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

function jsonLdOffers(html: string, fetchedAt: string, searchUrl: string) {
  const offers: ProviderOffer[] = [];
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const value = JSON.parse(match[1]);
      const entries = Array.isArray(value) ? value : [value];
      for (const item of entries) {
        if (!item || !String(item["@type"] ?? "").toLowerCase().includes("product")) continue;
        const rawOffer = Array.isArray(item.offers) ? item.offers[0] : item.offers ?? {};
        const offer: ProviderOffer = {
          provider: "Zepro", condition: "New", brand: typeof item.brand === "object" ? String(item.brand.name ?? "Unknown") : String(item.brand ?? "Unknown"),
          partNumber: String(item.mpn ?? item.sku ?? ""), oemNumbers: [], name: String(item.name ?? ""), price: euro(rawOffer.price), currency: "EUR",
          vatIncluded: null, availability: String(rawOffer.availability ?? "Not stated").split("/").pop() ?? "Not stated", quantity: null, warehouse: null,
          delivery: null, images: Array.isArray(item.image) ? item.image.map(String) : item.image ? [String(item.image)] : [], productUrl: String(item.url ?? rawOffer.url ?? searchUrl),
          fetchedAt, matchConfidence: "Generic E91 Match", matchReason: "Zepro catalogue result matched by OEM/manufacturer number; final VIN and option restrictions follow the component record.",
        };
        if (validOffer(offer)) offers.push(offer);
      }
    } catch { /* ignore malformed page data */ }
  }
  return offers;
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
      const offers = jsonLdOffers(html, fetchedAt, searchUrl.toString());
      return { provider: "Zepro", status: "live", offers, searchUrl: "https://zepro.pro/lv/catalog", fetchedAt, message: offers.length ? "Live authenticated Zepro catalogue results." : "Zepro authentication succeeded, but the catalogue page did not expose structured product offers for this query. The adapter will not invent prices." };
    } catch (error) {
      return emptyResult("Zepro", "unavailable", "https://zepro.pro/lv/catalog", error instanceof Error ? `Zepro connector unavailable: ${error.message}` : "Zepro connector unavailable.");
    }
  },
};

