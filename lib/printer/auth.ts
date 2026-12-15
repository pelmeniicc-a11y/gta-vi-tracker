export type PrinterEnv = { DB:D1Database; BUCKET:R2Bucket; PRINTER_OWNER_EMAIL?:string };
export function isPrinterOwner(request:Request,env:PrinterEnv){const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();return !!email&&!!env.PRINTER_OWNER_EMAIL&&email===env.PRINTER_OWNER_EMAIL.trim().toLowerCase();}
export function csrf(request:Request){return request.headers.get('Origin')===new URL(request.url).origin && request.headers.get('X-Printer-Request')==='1' && request.headers.get('Sec-Fetch-Site')!=='cross-site';}
export async function sha256(value:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');}
export async function tokenHash(request:Request){const token=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];return token?sha256(token):null;}
