// Rebuild with the unmodified Mojang Java 26.2 client JAR. No game code is
// redistributed: this exports factual registry values for the guide.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";

const jar = process.argv[2];
const expectedSha1 = "2dc72797acbc1b63fc16a11c4ac393605f453754";
if (!jar || createHash("sha1").update(readFileSync(jar)).digest("hex") !== expectedSha1) throw new Error("Supply the official, SHA-1-verified Java 26.2 client JAR.");
const names = execFileSync("unzip", ["-Z1", jar], { encoding: "utf8", maxBuffer: 16e6 }).split("\n");
const read = (path) => JSON.parse(execFileSync("unzip", ["-p", jar, path], { encoding: "utf8", maxBuffer: 16e6 }));
const language = read("assets/minecraft/lang/en_us.json");
const cache = new Map();
function expand(input, registry) {
  if (!input) return [];
  if (Array.isArray(input)) return [...new Set(input.flatMap((value) => expand(value, registry)))];
  if (typeof input === "object") return expand(input.id, registry);
  if (!input.startsWith("#")) return [input.replace("minecraft:", "")];
  const path = `data/minecraft/tags/${registry}/${input.slice(1).replace("minecraft:", "")}.json`;
  if (!cache.has(path)) cache.set(path, expand(read(path).values, registry));
  return cache.get(path);
}
const tag = (name) => new Set(expand(`#minecraft:${name}`, "enchantment"));
const table = tag("in_enchanting_table"), treasure = tag("treasure"), tradeable = tag("tradeable"), randomLoot = tag("on_random_loot"), curse = tag("curse");
const enchantments = names.filter((path) => /^data\/minecraft\/enchantment\/[^/]+\.json$/.test(path)).map((path) => {
  const id = path.split("/").at(-1).replace(".json", "");
  const raw = read(path);
  return { id, name: language[raw.description.translate], maxLevel: raw.max_level, weight: raw.weight,
    anvilItemMultiplier: raw.anvil_cost, anvilBookMultiplier: Math.max(1, Math.floor(raw.anvil_cost / 2)),
    supportedItems: expand(raw.supported_items, "item"), primaryItems: expand(raw.primary_items || raw.supported_items, "item"),
    conflicts: expand(raw.exclusive_set, "enchantment").filter((other) => other !== id),
    table: table.has(id), treasure: treasure.has(id), villager: tradeable.has(id), randomLoot: randomLoot.has(id), curse: curse.has(id),
    minCost: raw.min_cost, maxCost: raw.max_cost, slots: raw.slots, effects: raw.effects, sourcePath: path };
});
const itemIds = [...new Set(enchantments.flatMap((enchantment) => enchantment.supportedItems))].sort();
const items = itemIds.map((id) => ({ id, name: language[`item.minecraft.${id}`] || language[`block.minecraft.${id}`] || id }));
const output = {
  version: "26.2", edition: "Java Edition", verifiedOn: "2026-09-08",
  source: { name: "Mojang Java 26.2 game data", manifest: "https://piston-meta.mojang.com/v1/packages/3592ebc61c6b6c33bb8228fe5a9e90221df0be68/26.2.json",
    client: "https://piston-data.mojang.com/v1/objects/2dc72797acbc1b63fc16a11c4ac393605f453754/client.jar", sha1: expectedSha1,
    anvilClass: "net/minecraft/world/inventory/AnvilMenu.class", tableClass: "net/minecraft/world/inventory/EnchantmentMenu.class",
    notes: "Default vanilla datapack only. Optional trade_rebalance datapack is excluded." },
  items, enchantments,
};
mkdirSync(new URL("../app/minecraft/enchanting/", import.meta.url), { recursive: true });
writeFileSync(new URL("../app/minecraft/enchanting/vanilla-data.json", import.meta.url), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Extracted ${enchantments.length} enchantments and ${items.length} supported items from Java 26.2.`);
