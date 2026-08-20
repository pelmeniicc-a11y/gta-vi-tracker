import type { PartComponent, ProviderResult } from "../types";
import { rrrProvider } from "./rrr";
import { trodoProvider } from "./trodo";
import { zeproProvider } from "./zepro";

export const providers = [trodoProvider, zeproProvider, rrrProvider];

export async function searchProviders(part: PartComponent): Promise<ProviderResult[]> {
  const settled = await Promise.allSettled(providers.map((provider) => provider.search(part)));
  return settled.map((result, index) => result.status === "fulfilled" ? result.value : ({
    provider: providers[index].name, status: "unavailable", offers: [], searchUrl: "", fetchedAt: new Date().toISOString(), message: "Provider request failed; cached catalogue data remains available.",
  }));
}

