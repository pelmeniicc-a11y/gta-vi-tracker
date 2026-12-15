import type { ProviderAdapter } from "./common";
import { emptyResult, preferredNumbers } from "./common";

export const rrrProvider: ProviderAdapter = {
  id: "rrr",
  name: "RRR",
  async search(part) {
    const query = preferredNumbers(part)[0] ?? part.name;
    const searchUrl = `https://rrr.lt/en/search?exact=1&q=${encodeURIComponent(query)}`;
    return emptyResult(
      "RRR",
      "configuration-required",
      searchUrl,
      "Direct OEM-number search is available. Live listing import is disabled until an authorised Ovoko/RRR marketplace API agreement is configured; the public site prohibits copying and distributing catalogue content without consent."
    );
  },
};

