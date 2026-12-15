import type { PartComponent, ProviderOffer, ProviderResult } from "../types";

export interface ProviderAdapter {
  id: "trodo" | "zepro" | "rrr";
  name: ProviderResult["provider"];
  search(part: PartComponent): Promise<ProviderResult>;
}

export function preferredNumbers(part: PartComponent) {
  const current = part.oem.filter((item) => item.role === "current").map((item) => item.number);
  const other = part.oem.filter((item) => item.role !== "current").map((item) => item.number);
  const aftermarket = part.aftermarket.map((item) => item.partNumber);
  return [...new Set([...current, ...other, ...aftermarket])];
}

export function emptyResult(provider: ProviderResult["provider"], status: ProviderResult["status"], searchUrl: string, message: string): ProviderResult {
  return { provider, status, offers: [], searchUrl, fetchedAt: new Date().toISOString(), message };
}

export function validOffer(offer: ProviderOffer) {
  return Boolean(offer.productUrl && offer.name && offer.provider && offer.currency === "EUR" && (offer.price === null || Number.isFinite(offer.price)));
}

export function euro(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const normalized = value.replace(/[^0-9,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

