import { env } from "cloudflare:workers";

export function canEdit(request: Request) {
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  const configured = (env as unknown as Record<string, string | undefined>).BMW_ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(email && configured && email === configured);
}

export function requireEditor(request: Request) {
  return canEdit(request) ? null : Response.json({ error: "Editor access required" }, { status: 403 });
}

export async function safeJson(request: Request, maxBytes = 60_000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("Request is too large");
  return JSON.parse(text) as Record<string, unknown>;
}

