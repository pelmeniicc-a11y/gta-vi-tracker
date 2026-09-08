import vanilla from "./vanilla-data.json";
import { GUIDANCE } from "./guidance";

export const VERSION = vanilla.version;
export const VERIFIED_ON = vanilla.verifiedOn;
export const SOURCE = vanilla.source;
export const ENCHANTMENTS = vanilla.enchantments.map((raw) => ({
  ...raw,
  // Exclusive sets may be declared on only one side (notably Riptide).
  conflicts: vanilla.enchantments.filter((other) => other.id !== raw.id && ((raw.conflicts as string[]).includes(other.id) || (other.conflicts as string[]).includes(raw.id))).map((other) => other.id),
  ...GUIDANCE[raw.id],
}));
export type Enchantment = (typeof ENCHANTMENTS)[number];
export const BY_ID = Object.fromEntries(ENCHANTMENTS.map((e) => [e.id, e])) as Record<string, Enchantment>;
export const RULES = Object.fromEntries(ENCHANTMENTS.map((e) => [e.id, { maxLevel: e.maxLevel, bookMultiplier: e.anvilBookMultiplier, itemMultiplier: e.anvilItemMultiplier, conflicts: e.conflicts, items: e.supportedItems }]));
export type EnchantMap = Record<string, number>;

export const FAMILIES = [
  { id: "helmet", name: "Helmet", group: "Armour", representative: "diamond_helmet" },
  { id: "chestplate", name: "Chestplate", group: "Armour", representative: "diamond_chestplate" },
  { id: "leggings", name: "Leggings", group: "Armour", representative: "diamond_leggings" },
  { id: "boots", name: "Boots", group: "Armour", representative: "diamond_boots" },
  { id: "turtle_helmet", name: "Turtle Shell", group: "Armour", representative: "turtle_helmet" },
  { id: "elytra", name: "Elytra", group: "Armour", representative: "elytra" },
  { id: "sword", name: "Sword", group: "Weapons", representative: "diamond_sword" },
  { id: "axe", name: "Axe", group: "Weapons & tools", representative: "diamond_axe" },
  { id: "bow", name: "Bow", group: "Weapons", representative: "bow" },
  { id: "crossbow", name: "Crossbow", group: "Weapons", representative: "crossbow" },
  { id: "trident", name: "Trident", group: "Weapons", representative: "trident" },
  { id: "mace", name: "Mace", group: "Weapons", representative: "mace" },
  { id: "spear", name: "Spear", group: "Weapons", representative: "diamond_spear" },
  { id: "pickaxe", name: "Pickaxe", group: "Tools", representative: "diamond_pickaxe" },
  { id: "shovel", name: "Shovel", group: "Tools", representative: "diamond_shovel" },
  { id: "hoe", name: "Hoe", group: "Tools", representative: "diamond_hoe" },
  { id: "shears", name: "Shears", group: "Tools", representative: "shears" },
  { id: "fishing_rod", name: "Fishing Rod", group: "Tools", representative: "fishing_rod" },
  { id: "flint_and_steel", name: "Flint and Steel", group: "Tools", representative: "flint_and_steel" },
  { id: "brush", name: "Brush", group: "Tools", representative: "brush" },
  { id: "shield", name: "Shield", group: "Other", representative: "shield" },
  { id: "carrot_on_a_stick", name: "Carrot on a Stick", group: "Other", representative: "carrot_on_a_stick" },
  { id: "warped_fungus_on_a_stick", name: "Warped Fungus on a Stick", group: "Other", representative: "warped_fungus_on_a_stick" },
  { id: "compass", name: "Compass", group: "Other", representative: "compass" },
  { id: "heads", name: "Heads & pumpkin", group: "Other", representative: "carved_pumpkin" },
  { id: "book", name: "Enchanted Book", group: "Other", representative: "book" },
];
const MATERIALS = ["leather", "chainmail", "wooden", "stone", "copper", "iron", "golden", "diamond", "netherite"];
export function familyOf(id: string) {
  if (id === "turtle_helmet") return id;
  if (id.endsWith("_head") || id.endsWith("_skull") || id === "carved_pumpkin") return "heads";
  return MATERIALS.some((m) => id.startsWith(`${m}_`)) ? id.slice(id.indexOf("_") + 1) : id;
}
export const ITEMS = [...vanilla.items, { id: "book", name: "Enchanted Book" }].map((item) => ({ ...item, family: familyOf(item.id) }));
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export function supported(id: string) { return ENCHANTMENTS.filter((e) => id === "book" || e.supportedItems.includes(id)); }
export function conflictWith(id: string, selected: EnchantMap) { return BY_ID[id].conflicts.filter((other) => selected[other] > 0); }
export const roman = (n: number) => ["", "I", "II", "III", "IV", "V"][n] || String(n);
export const enchantLabel = (id: string, n: number) => `${BY_ID[id]?.name || id}${(BY_ID[id]?.maxLevel || 1) > 1 ? ` ${roman(n)}` : ""}`;
export const iconFor = (id: string) => {
  if (id === "crossbow") return "/minecraft-items/crossbow_standby.png";
  if (id === "compass") return "/minecraft-items/compass_00.png";
  if (id === "book") return "/minecraft-items/enchanted_book.png";
  if (id === "shield" || familyOf(id) === "heads" || id.startsWith("leather_")) return null;
  return `/minecraft-items/${id}.png`;
};
export function enchantability(id: string) {
  const f = familyOf(id);
  if (["bow", "crossbow", "trident", "fishing_rod", "book"].includes(id)) return 1;
  if (id === "mace") return 15;
  if (id === "turtle_helmet") return 9;
  const material = id.split("_")[0];
  const armour: Record<string, number> = { leather: 15, chainmail: 12, copper: 8, iron: 9, golden: 25, diamond: 10, netherite: 15 };
  const tools: Record<string, number> = { wooden: 15, stone: 5, copper: 13, iron: 14, golden: 22, diamond: 10, netherite: 15 };
  if (["helmet", "chestplate", "leggings", "boots"].includes(f)) return armour[material] || 0;
  return tools[material] || 0;
}
export function tableMax(e: Enchantment, item: string) {
  const ability = enchantability(item);
  if (!ability || !e.table || (item !== "book" && !e.primaryItems.includes(item))) return 0;
  const upperPower = Math.round((31 + 2 * Math.floor(ability / 4)) * 1.15);
  for (let level = e.maxLevel; level >= 1; level--) {
    if (e.minCost.base + e.minCost.per_level_above_first * (level - 1) <= upperPower) return level;
  }
  return 0;
}
export function acquisition(e: Enchantment) {
  if (e.id === "soul_speed") return "Piglin bartering and bastion loot. No enchanting table or librarian trades.";
  if (e.id === "swift_sneak") return "Ancient City chest loot. No enchanting table or librarian trades.";
  if (e.id === "wind_burst") return "Ominous vault rare rewards supply level I. Combine four I books for III. No enchanting table or librarian trades.";
  return `${e.villager ? "Normal librarian trades can offer enchanted books, including this enchantment’s maximum level. " : ""}${e.table ? "Eligible for table rolls on its primary items and books; the obtainable level depends on enchanting power. " : "Not in the enchanting-table pool. "}${e.randomLoot ? "Also eligible for generic enchanted-book loot; the individual loot table and fishing conditions still apply." : ""}`;
}

export type Preset = { name: string; note: string; enchants: EnchantMap };
export function presetsFor(item: string): Preset[] {
  const family = familyOf(item);
  const make = (name: string, ids: string[], note: string): Preset => ({ name, note, enchants: Object.fromEntries(ids.filter((id) => supported(item).some((e) => e.id === id)).map((id) => [id, BY_ID[id].maxLevel])) });
  const care = ["unbreaking", "mending"];
  const combat = ["sharpness", "looting", ...care];
  if (["pickaxe", "shovel", "hoe", "axe"].includes(family)) {
    const mining = ["efficiency", ...care];
    const options = [make("Fortune / general purpose", [...mining, "fortune"], "Fortune improves eligible block drops; Efficiency speeds suitable blocks."), make("Silk Touch", [...mining, "silk_touch"], "Collect intact blocks and process ores with a second Fortune tool.")];
    if (family === "axe") options.push(make("Combat & utility", [...mining, "sharpness", "fortune"], "Sharpness is applied to axes with a book; the axe does not support Looting or Sweeping Edge."), make("Undead combat", [...mining, "smite"], "Smite adds more damage against undead; it replaces Sharpness."));
    return options;
  }
  if (family === "sword" || family === "spear") {
    const extra = family === "sword" ? ["sweeping_edge"] : ["lunge"];
    return [make("General combat", [...combat, ...extra], "Broad damage and useful drops. Knockback and Fire Aspect are optional."), make("Maximum general damage", [...combat, ...extra, "fire_aspect"], "Adds fire damage against targets that can burn; Smite is stronger against undead."), make("Undead combat", ["smite", "looting", ...care, ...extra], "Smite V adds 12.5 damage points against undead."), make("Looting / mob farming", [...combat, ...(family === "sword" ? extra : [])], "No knockback or fire ticks to disrupt your farm. Spear Lunge is left off to preserve positioning.")];
  }
  if (family === "bow") return [make("Infinity", ["power", "unbreaking", "infinity", "flame"], "Carry one ordinary arrow. Mending is incompatible; Punch is optional."), make("Mending", ["power", ...care, "flame"], "Maintain the bow with XP and bring enough arrows. Punch is optional.")];
  if (family === "crossbow") return [make("Piercing", ["quick_charge", "piercing", ...care], "Arrows pass through targets and shields."), make("Multishot", ["quick_charge", "multishot", ...care], "A spread of three projectiles, useful against groups.")];
  if (family === "trident") return [make("Throwing / thunder", ["impaling", "loyalty", "channeling", ...care], "Loyalty returns throws; Channeling adds lightning in thunderstorms."), make("Riptide travel", ["impaling", "riptide", ...care], "Launch from water or rain. Loyalty and Channeling cannot be added.")];
  if (family === "mace") return [make("Smash attacks", ["density", "wind_burst", ...care], "Density rewards fall distance; Wind Burst enables chained smashes."), make("Armoured targets", ["breach", "wind_burst", ...care], "Breach weakens armour effectiveness instead of adding Density’s fall damage."), make("Undead targets", ["smite", "wind_burst", ...care], "Smite gives a large undead bonus, replacing Density or Breach.")];
  if (["helmet", "turtle_helmet", "chestplate", "leggings", "boots"].includes(family)) {
    const utility = family === "helmet" || family === "turtle_helmet" ? ["respiration", "aqua_affinity"] : family === "leggings" ? ["swift_sneak"] : family === "boots" ? ["feather_falling", "depth_strider"] : [];
    const general = ["protection", ...care, ...utility];
    const options = [make("General survival", general, "Broad protection with useful movement or breathing. Thorns is optional because of cost and retaliation.")];
    if (family === "boots") options.push(make("Nether travel", [...general, "soul_speed"], "Soul Speed helps on soul blocks. Use the armour-set builder to coordinate a Fire Protection piece."), make("Walking exploration", ["protection", ...care, "feather_falling", "frost_walker", "soul_speed"], "Frost Walker crosses surface water; it replaces Depth Strider."));
    return options;
  }
  if (family === "fishing_rod") return [make("Treasure fishing", ["luck_of_the_sea", "lure", ...care], "Use an open-water pool for treasure eligibility.")];
  if (family === "shears") return [make("Everyday shears", ["efficiency", ...care], "Apply books in an anvil; shears cannot be enchanted directly at the table.")];
  if (family === "heads" || family === "compass" || family === "book") return [];
  return [make("Long-lasting", care, "Unbreaking reduces wear; Mending repairs this item while held or equipped.")];
}

export function armourSet(style: string, water: string, soul: boolean, thorns: boolean, material = "diamond") {
  return ["helmet", "chestplate", "leggings", "boots"].map((slot) => {
    const item = `${material}_${slot}`;
    const enchants = { ...presetsFor(item)[0].enchants };
    if (slot === "chestplate" && style !== "general") { delete enchants.protection; enchants[`${style}_protection`] = 4; }
    if (slot === "boots") {
      if (water === "frost") { delete enchants.depth_strider; enchants.frost_walker = 2; }
      if (soul) enchants.soul_speed = 3;
    }
    if (thorns) enchants.thorns = 3;
    return { item, slot, enchants };
  });
}
