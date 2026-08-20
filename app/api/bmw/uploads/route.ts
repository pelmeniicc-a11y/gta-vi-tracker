import { env } from "cloudflare:workers";
import { requireEditor } from "../_auth";

export async function POST(request: Request) {
  const denied = requireEditor(request); if (denied) return denied;
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "File is required" }, { status: 400 });
  if (file.size > 5_000_000) return Response.json({ error: "Maximum file size is 5 MB" }, { status: 400 });
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) && file.type !== "application/pdf") return Response.json({ error: "Use JPEG, PNG, WebP or PDF" }, { status: 400 });
  const bucket = (env as unknown as { BUCKET?: R2Bucket }).BUCKET;
  if (!bucket) return Response.json({ error: "Attachment storage is unavailable" }, { status: 503 });
  const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
  const key = `bmw/receipts/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  await bucket.put(key, file.stream(), { httpMetadata: { contentType: file.type }, customMetadata: { originalName: file.name.slice(0, 160) } });
  return Response.json({ key, url: `/api/bmw/uploads/${encodeURIComponent(key)}` }, { status: 201 });
}

