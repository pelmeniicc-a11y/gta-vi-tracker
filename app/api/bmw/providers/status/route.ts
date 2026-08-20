import { env } from "cloudflare:workers";

export async function GET() {
  const cfg = env as unknown as Record<string, string | undefined>;
  return Response.json({ providers: [
    { provider: "Trodo", configured: Boolean(cfg.TRODO_PRODUCT_FEED_URL), mode: cfg.TRODO_PRODUCT_FEED_URL ? "Authorised feed" : "Direct shop only", detail: "Live prices require an authorised product-feed URL." },
    { provider: "Zepro", configured: Boolean(cfg.ZEPRO_USERNAME && cfg.ZEPRO_PASSWORD && cfg.SUPPLIER_SESSION_ENCRYPTION_KEY), mode: "Server-side session", detail: "Credentials and encrypted session data never reach the browser." },
    { provider: "RRR", configured: false, mode: "Direct OEM search", detail: "Live import awaits authorised Ovoko/RRR API access." },
  ] }, { headers: { "cache-control": "private, max-age=60" } });
}

