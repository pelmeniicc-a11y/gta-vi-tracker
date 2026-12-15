import { env } from "cloudflare:workers";

export async function GET() {
  const cfg = env as unknown as Record<string, string | undefined>;
  return Response.json({ providers: [
    { provider: "Trodo", configured: Boolean(cfg.TRODO_PRODUCT_FEED_URL), mode: cfg.TRODO_PRODUCT_FEED_URL ? "Authorised feed" : "Direct shop only", detail: "No public API was confirmed and the retail site rejects automated retrieval. The connector accepts an authorised product feed without scraping." },
    { provider: "Zepro", configured: Boolean(cfg.ZEPRO_USERNAME && cfg.ZEPRO_PASSWORD && cfg.SUPPLIER_SESSION_ENCRYPTION_KEY), mode: "Server-side session", detail: "A protected validation endpoint performs a real authenticated OEM search; credentials, cookies and tokens never reach the browser." },
    { provider: "RRR", configured: false, mode: "Direct OEM search", detail: "RRR supports direct OEM searches, but its site prohibits catalogue copying without consent. Live import therefore awaits authorised Ovoko/RRR API access." },
  ] }, { headers: { "cache-control": "private, max-age=60" } });
}
