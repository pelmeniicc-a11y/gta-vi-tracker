import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import vanilla from "../app/minecraft/enchanting/vanilla-data.json" with { type: "json" };
import { combineAnvil, conflicts, penaltyAfter, planAnvil, scratchBooks, validateEnchantments } from "../app/minecraft/enchanting/anvil-optimizer.mjs";

const rules = Object.fromEntries(vanilla.enchantments.map((e) => [e.id, { maxLevel: e.maxLevel, bookMultiplier: e.anvilBookMultiplier, itemMultiplier: e.anvilItemMultiplier, conflicts: e.conflicts, items: e.supportedItems }]));
const book = (enchantments, penalty = 0) => ({ kind: "book", enchantments, penalty });
const item = (enchantments = {}, penalty = 0) => ({ kind: "item", enchantments, penalty });
const max = (ids) => Object.fromEntries(ids.map((id) => [id, rules[id].maxLevel]));
const options = { rules, itemId: "diamond_pickaxe" };

test("all 43 release enchantments, exact maxima and authored details are present", async () => {
  assert.equal(vanilla.version, "26.2");
  assert.equal(vanilla.source.sha1, "2dc72797acbc1b63fc16a11c4ac393605f453754");
  assert.equal(vanilla.enchantments.length, 43);
  const expected = {
    aqua_affinity: 1, bane_of_arthropods: 5, binding_curse: 1, blast_protection: 4, breach: 4, channeling: 1, density: 5, depth_strider: 3,
    efficiency: 5, feather_falling: 4, fire_aspect: 2, fire_protection: 4, flame: 1, fortune: 3, frost_walker: 2, impaling: 5, infinity: 1,
    knockback: 2, looting: 3, loyalty: 3, luck_of_the_sea: 3, lunge: 3, lure: 3, mending: 1, multishot: 1, piercing: 4, power: 5,
    projectile_protection: 4, protection: 4, punch: 2, quick_charge: 3, respiration: 3, riptide: 3, sharpness: 5, silk_touch: 1,
    smite: 5, soul_speed: 3, sweeping_edge: 3, swift_sneak: 3, thorns: 3, unbreaking: 3, vanishing_curse: 1, wind_burst: 3,
  };
  assert.deepEqual(Object.fromEntries(vanilla.enchantments.map((e) => [e.id, e.maxLevel])), expected);
  const prose = await readFile(new URL("../app/minecraft/enchanting/guidance.ts", import.meta.url), "utf8");
  for (const e of vanilla.enchantments) {
    assert.match(prose, new RegExp(`\\b${e.id}: g\\(`));
    assert.equal(e.anvilBookMultiplier, Math.max(1, Math.floor(e.anvilItemMultiplier / 2)));
    assert.ok(e.supportedItems.length > 0);
  }
  assert.deepEqual(vanilla.enchantments.filter((e) => e.treasure).map((e) => e.id).sort(), ["binding_curse", "frost_walker", "mending", "soul_speed", "swift_sneak", "vanishing_curse", "wind_burst"]);
  assert.deepEqual(vanilla.enchantments.filter((e) => !e.villager).map((e) => e.id).sort(), ["soul_speed", "swift_sneak", "wind_burst"]);
});

test("current item restrictions include copper and spear, with Java-only distinctions", () => {
  assert.ok(rules.lunge.items.includes("copper_spear"));
  assert.ok(rules.looting.items.includes("netherite_spear"));
  assert.ok(!rules.sweeping_edge.items.includes("diamond_spear"));
  assert.ok(!rules.looting.items.includes("diamond_axe"));
  assert.ok(rules.efficiency.items.includes("shears"));
  assert.ok(rules.mending.items.includes("brush"));
  assert.ok(!rules.mending.items.includes("compass"));
  assert.ok(rules.vanishing_curse.items.includes("compass"));
  assert.ok(rules.swift_sneak.items.includes("diamond_leggings"));
  assert.ok(!rules.swift_sneak.items.includes("diamond_boots"));
});

test("mutual exclusions are symmetric even when the vanilla exclusive set is one-sided", () => {
  for (const [a, b] of [["fortune", "silk_touch"], ["infinity", "mending"], ["riptide", "channeling"], ["riptide", "loyalty"], ["multishot", "piercing"], ["depth_strider", "frost_walker"], ["density", "breach"], ["density", "smite"]]) {
    assert.ok(conflicts(a, b, rules));
    assert.ok(conflicts(b, a, rules));
    assert.match(validateEnchantments({ [a]: 1, [b]: 1 }, rules), /conflicts/);
  }
  const protection = ["protection", "fire_protection", "blast_protection", "projectile_protection"];
  for (const a of protection) for (const b of protection) if (a !== b) assert.ok(conflicts(a, b, rules));
  assert.ok(!conflicts("loyalty", "channeling", rules));
  assert.ok(!conflicts("feather_falling", "protection", rules));
  assert.equal(planAnvil({ ...options, target: { fortune: 3, silk_touch: 1 } }).status, "invalid");
});

test("slot asymmetry, equal-level upgrades, unchanged higher levels and conflict surcharges match AnvilMenu", () => {
  assert.equal(combineAnvil(book({ efficiency: 4 }), book({ efficiency: 4 }), options).cost, 5);
  assert.equal(combineAnvil(book({ efficiency: 5 }), book({ efficiency: 3 }), options).cost, 5);
  assert.equal(combineAnvil(book({ fortune: 3 }), book({ mending: 1 }), options).cost, 2);
  assert.equal(combineAnvil(book({ mending: 1 }), book({ fortune: 3 }), options).cost, 6);
  const mixed = combineAnvil(item({ fortune: 3 }), book({ silk_touch: 1, unbreaking: 3 }), options);
  assert.equal(mixed.cost, 4);
  assert.equal(mixed.conflictCost, 1);
  assert.deepEqual(mixed.dropped, ["silk_touch"]);
  assert.deepEqual(mixed.enchantments, { fortune: 3, unbreaking: 3 });
  assert.ok(combineAnvil(item({ fortune: 3 }), book({ silk_touch: 1 }), options).error);
  assert.equal(combineAnvil(item(), book({ sharpness: 5, mending: 1 }), options).cost, 2);
});

test("prior-work penalties use both inputs and max-depth output; Survival 40 is blocked", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(penaltyAfter), [0, 1, 3, 7, 15, 31, 63]);
  const merge = combineAnvil(item({}, 3), book({ mending: 1 }, 7), options);
  assert.equal(merge.cost, 12);
  assert.equal(merge.penalty, 15);
  assert.equal(combineAnvil(item({}, 31), book({ fortune: 3 }, 3), options).error, "Too Expensive!");
  assert.equal(combineAnvil(item({}, 31), book({ fortune: 3 }, 1), options).cost, 38);
  const creative = combineAnvil(item({}, 31), book({ fortune: 3 }, 3), { ...options, creative: true });
  assert.equal(creative.cost, 40);
  assert.equal(creative.penalty, 63);
});

function replay(plan, itemId, creative = false) {
  let sum = 0;
  for (const step of plan.steps) {
    const actual = combineAnvil(step.left, step.right, { rules, itemId, creative });
    assert.equal(actual.cost, step.cost);
    assert.equal(actual.penalty, step.output.penalty);
    assert.deepEqual(actual.enchantments, step.output.enchantments);
    assert.ok(creative || step.cost < 40);
    sum += step.cost;
  }
  assert.equal(sum, plan.totalCost);
}

test("complex eight-enchantment boots and seven-enchantment helmet have replayable legal trees", () => {
  for (const [itemId, ids] of [
    ["diamond_boots", ["protection", "feather_falling", "depth_strider", "soul_speed", "unbreaking", "mending", "thorns", "vanishing_curse"]],
    ["diamond_helmet", ["protection", "respiration", "aqua_affinity", "unbreaking", "mending", "thorns", "binding_curse"]],
  ]) {
    const result = planAnvil({ rules, itemId, target: max(ids) });
    assert.equal(result.status, "ok");
    assert.ok(result.plans.length >= 2);
    for (const plan of result.plans) { replay(plan, itemId); assert.deepEqual(plan.enchantments, max(ids)); }
    assert.ok(result.plans[0].totalCost <= result.plans[1].totalCost);
  }
});

test("owned duplicate books upgrade, unnecessary books stay unused, and existing enchantments are preserved", () => {
  const result = planAnvil({ ...options, target: { efficiency: 5, unbreaking: 3, fortune: 3, mending: 1 }, current: { efficiency: 4, unbreaking: 3 }, penalty: 3,
    books: [book({ efficiency: 4 }), book({ fortune: 3 }), book({ mending: 1 }), book({ sharpness: 5 })] });
  assert.equal(result.status, "ok");
  const plan = result.plans[0];
  assert.equal(plan.enchantments.efficiency, 5);
  assert.ok(plan.unusedBooks.includes(3));
  replay(plan, "diamond_pickaxe");
  const duplicate = planAnvil({ ...options, target: { efficiency: 5 }, books: [book({ efficiency: 4 }), book({ efficiency: 4 })] });
  assert.equal(duplicate.status, "ok");
  assert.equal(duplicate.plans[0].totalCost, 10); // IV onto item (4), then upgrade to V (5) + PWP 1.
  assert.equal(duplicate.plans[0].operations, 2);
  assert.equal(planAnvil({ ...options, current: { silk_touch: 1 }, target: { fortune: 3 } }).status, "invalid");
  assert.equal(planAnvil({ ...options, target: { efficiency: 5 }, books: [book({ efficiency: 4 })] }).status, "impossible");
});

test("fresh-book plans respect Wind Burst I-only loot and upgrade an existing II efficiently", () => {
  assert.equal(scratchBooks({ wind_burst: 3 }, {}, rules).length, 4);
  assert.equal(scratchBooks({ wind_burst: 3 }, { wind_burst: 2 }, rules).length, 2);
  const result = planAnvil({ rules, itemId: "mace", target: max(["density", "wind_burst", "unbreaking", "mending"]), current: { wind_burst: 2 } });
  assert.equal(result.status, "ok");
  replay(result.plans[0], "mace");
});

// Independent exhaustive schedule search (rather than subset/tree DP) supplies
// a small-case oracle. Every possible pair of live stacks and slot order is tried.
function exhaustiveMinimum(stacks, target, itemId) {
  let minimum = Infinity;
  const recurse = (live, total) => {
    if (total >= minimum) return;
    const final = live.find((s) => s.kind === "item");
    if (Object.keys(final.enchantments).length === Object.keys(target).length && Object.entries(target).every(([id, level]) => final.enchantments[id] >= level)) minimum = total;
    for (let a = 0; a < live.length; a++) for (let b = 0; b < live.length; b++) {
      if (a === b || live[b].kind !== "book") continue;
      const out = combineAnvil(live[a], live[b], { rules, itemId });
      if (!out.error) recurse([...live.filter((_, i) => i !== a && i !== b), out], total + out.cost);
    }
  };
  recurse(stacks, 0);
  return minimum;
}

test("DP minimum agrees with exhaustive schedule enumeration, including duplicate and worked books", () => {
  for (const [current, pwp, target, books] of [
    [{}, 0, { efficiency: 5, fortune: 3, mending: 1 }, [book({ efficiency: 5 }), book({ fortune: 3 }), book({ mending: 1 })]],
    [{}, 0, { efficiency: 5, mending: 1 }, [book({ efficiency: 4 }), book({ efficiency: 4 }), book({ mending: 1 })]],
    [{ unbreaking: 3 }, 3, { unbreaking: 3, fortune: 3, mending: 1 }, [book({ fortune: 3 }, 1), book({ mending: 1 })]],
    [{}, 7, { fortune: 3, mending: 1 }, [book({ fortune: 2 }), book({ fortune: 2 }), book({ mending: 1 }, 1)]],
    [{}, 0, { efficiency: 5, unbreaking: 3, mending: 1 }, [book({ efficiency: 4, mending: 1 }), book({ efficiency: 4 }), book({ unbreaking: 3 })]],
  ]) {
    const expected = exhaustiveMinimum([item(current, pwp), ...books], target, "diamond_pickaxe");
    const result = planAnvil({ ...options, target, current, penalty: pwp, books });
    assert.equal(result.plans[0]?.totalCost ?? Infinity, expected);
  }
});

test("blocked, Creative and invalid inventories are reported explicitly", () => {
  const base = { ...options, target: { mending: 1 }, penalty: 63 };
  assert.equal(planAnvil(base).status, "impossible");
  const creative = planAnvil({ ...base, creative: true });
  assert.equal(creative.plans[0].totalCost, 65);
  replay(creative.plans[0], "diamond_pickaxe", true);
  assert.equal(planAnvil({ ...options, target: { mending: 1 }, books: Array(13).fill(book({ mending: 1 })) }).status, "limit");
  assert.equal(planAnvil({ ...options, target: { mending: 1 }, books: [book({ mending: 2 })] }).status, "invalid");
  assert.equal(planAnvil({ ...options, target: { mending: 1 }, current: { mending: 1 } }).plans[0].totalCost, 0);
});

test("combined-book targets start with real books and do not charge an invented empty-book operation", () => {
  const single = planAnvil({ rules, itemId: "book", target: { mending: 1 } });
  assert.equal(single.plans[0].totalCost, 0);
  assert.deepEqual(single.plans[0].usedBooks, [0]);
  const combined = planAnvil({ rules, itemId: "book", target: { fortune: 3, efficiency: 5, mending: 1 } });
  assert.equal(combined.plans[0].totalCost, 8);
  assert.equal(combined.plans[0].operations, 2);
  replay(combined.plans[0], "book");
  const emptyInventory = planAnvil({ rules, itemId: "book", target: { mending: 1 }, books: [] });
  assert.equal(emptyInventory.status, "impossible");
});

test("every material variant has legal presets, and armour/table recommendations use current item rules", async () => {
  const bundle = await build({ entryPoints: [new URL("../app/minecraft/enchanting/catalogue.ts", import.meta.url).pathname], bundle: true, format: "esm", platform: "node", write: false });
  const catalogue = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
  for (const i of catalogue.ITEMS) for (const preset of catalogue.presetsFor(i.id)) {
    assert.equal(validateEnchantments(preset.enchants, rules, i.id), null, `${i.name}: ${preset.name}`);
  }
  for (const style of ["general", "fire", "blast", "projectile"]) for (const water of ["depth", "frost"]) {
    const set = catalogue.armourSet(style, water, true, true);
    assert.equal(set.length, 4);
    for (const piece of set) assert.equal(validateEnchantments(piece.enchants, rules, piece.item), null);
    const generalPoints = set.reduce((sum, p) => sum + (p.enchants.protection || 0), 0);
    assert.equal(generalPoints, style === "general" ? 16 : 12);
    assert.ok(generalPoints + set[3].enchants.feather_falling * 3 >= 20);
  }
  assert.equal(catalogue.tableMax(catalogue.BY_ID.efficiency, "diamond_pickaxe"), 4);
  assert.equal(catalogue.tableMax(catalogue.BY_ID.efficiency, "golden_pickaxe"), 5);
  assert.equal(catalogue.tableMax(catalogue.BY_ID.efficiency, "shears"), 0);
  assert.equal(catalogue.tableMax(catalogue.BY_ID.sharpness, "diamond_axe"), 0);
  assert.equal(catalogue.tableMax(catalogue.BY_ID.mending, "book"), 0);
  assert.equal(catalogue.enchantability("copper_spear"), 13);
  for (const id of ["brush", "shield", "elytra", "flint_and_steel", "carrot_on_a_stick", "warped_fungus_on_a_stick"]) assert.equal(catalogue.enchantability(id), 0);
});
