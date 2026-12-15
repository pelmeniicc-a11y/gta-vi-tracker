import { env } from "cloudflare:workers";

function secretKey() {
  const value = (env as unknown as Record<string, string | undefined>).SUPPLIER_SESSION_ENCRYPTION_KEY;
  if (!value) throw new Error("SUPPLIER_SESSION_ENCRYPTION_KEY is not configured");
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  if (bytes.byteLength !== 32) throw new Error("SUPPLIER_SESSION_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSupplierSession(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await secretKey(), new TextEncoder().encode(value));
  const packed = new Uint8Array(iv.byteLength + encrypted.byteLength);
  packed.set(iv); packed.set(new Uint8Array(encrypted), iv.byteLength);
  return btoa(String.fromCharCode(...packed));
}

export async function decryptSupplierSession(value: string) {
  const packed = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.slice(0, 12) }, await secretKey(), packed.slice(12));
  return new TextDecoder().decode(decrypted);
}

