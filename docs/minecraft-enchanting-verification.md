# Enchanting Guide verification — Java 26.2

Checked 2026-09-08. Default vanilla Java data only; no Bedrock, command-only levels, mods or optional Villager Trade Rebalance datapack.

## Primary release evidence

- [Official 26.2 release notes](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-2)
- [Mojang release manifest](https://piston-meta.mojang.com/v1/packages/3592ebc61c6b6c33bb8228fe5a9e90221df0be68/26.2.json)
- Client archive SHA-1, checked before extraction: `2dc72797acbc1b63fc16a11c4ac393605f453754`.
- `scripts/extract-enchanting-data.mjs` reproducibly extracts the 43 enchantments and resolves their recursive item/enchantment tags. Each entry retains its source path, current effects, max level, min/max enchanting-power costs, rarity weight, book/equipment anvil multipliers, supported and primary items, exclusive sets and acquisition flags.
- Reviewed the exact release's `AnvilMenu`, `EnchantmentMenu`, `EnchantmentHelper`, `EnchantingTableBlock`, `Items`, `ToolMaterial`, `ArmorMaterials`, `CombatRules`, `GrindstoneMenu`, `VillagerTrades` and `DamageEntity` classes. Decompiled game source and the game archive are not shipped in this repository.
- Minecraft Wiki pages were inaccessible to the research browser because of robots restrictions. They are offered as further reading in the UI, not represented as checked evidence. Current release data takes priority over old guides.

## Resolved differences from common older guides

- The release has **43** enchantments, including **Lunge III**. Copper equipment and all seven spear materials are included. Spear eligibility uses the actual supported-item tags, not a copied sword list; Sweeping Edge remains sword-only.
- Riptide's exclusivity can be declared on one side. Compatibility checks test both enchantments' exclusive sets, so Channeling and Loyalty both conflict with Riptide while remaining compatible with one another.
- Java Infinity and Mending still conflict. Impaling uses Java's aquatic-sensitive tag, not Bedrock's general wet-target rule.
- Lunge's actual 26.2 predicate requires **7 food points**, despite the older 1.21.11 release article mentioning six. Each successful effect costs 1 additional durability, with exhaustion 4 times the level.
- The current bookshelf power-transmitter tag is `#minecraft:replaceable`. The suggested clear-air gap works, without falsely asserting that every non-air gap blocks power. Only ordinary bookshelves supply power; cap 15.
- Wind Burst is loot-supplied at level I. Scratch planning uses four I books for III, or the appropriately reduced number when the current mace already has Wind Burst.
- Default librarian book trades use the `tradeable` tag. All enchantments except Soul Speed, Swift Sneak and Wind Burst are eligible. Optional biome-based trade rebalancing is explicitly excluded.
- Grindstones preserve curses. Prior work resets to zero for uncursed gear, but is rebuilt once per remaining curse: one curse leaves penalty 1; two leave 3.
- Armour protection uses the current `CombatRules` cap of 20 points and divisor 25. Ordinary Protection IV on four pieces yields 16 points; a specialist IV piece and three general IV pieces yield 20 against the specialist damage type and 12 against other eligible damage.

## Anvil model

The model accepts one distinguished existing item plus enchanted-book leaves. A new combined-book target starts from actual input books; it never assumes an unobtainable empty enchanted book. Normal anvil operations preserve the item name and do not repair durability in this model.

- Charge both input repair costs plus each accepted donor enchantment's **resulting** level times its book multiplier. The book multiplier is `max(1, floor(anvil_cost / 2))`.
- Equal levels upgrade by one, capped at the normal maximum. An unchanged higher level is still charged when a lower book of the same enchantment is sacrificed.
- Inapplicable donor enchants are skipped. Conflicting donor enchants add the normal 1-level surcharge per conflicting left-side enchantment; all-invalid donations have no result. Extra compatible enchants must be selected in the requested final item.
- Output repair cost is `min(2 * max(leftRepairCost, rightRepairCost) + 1, 2147483647)`.
- Survival rejects operations at **40 or more** levels. Creative displays theoretical costs but spends no player XP and bypasses the cap. The builder continues to offer normally applicable enchantments.
- Optimisation minimises the **sum of level charges**, not raw XP points or the required initial player level. Unknown work history is a zero-penalty lower-bound scenario, explicitly distinguished from a guaranteed Survival-safe result.

Subset dynamic programming considers every grouping and left/right order. For identical subset, enchantments and repair cost, it retains the three cheapest distinct trees; these have identical future transitions, preserving the exact minimum. It may leave unused inventory books aside and reports their original labels/copy numbers. Search supports up to 12 input books, with an explicit complexity refusal for pathological mixed-book state spaces; it never presents a truncated search as optimal.

## Validation

- Automated tests cover all 43 maximum levels, supported material/item distinctions, treasure/trade tags, symmetric conflicts, both slot orders, upgrades, discarded enchants and surcharges, already-enchanted targets, worked books, duplicate inventory books, unused inventory, prior-work growth, Survival/Creative boundaries and combined-book targets.
- Complex seven- and eight-enchantment armour plans are replayed operation by operation. An independent exhaustive live-stack schedule search checks the DP minimum on smaller mixed/duplicate/worked-book cases.
- Every authored preset for every selectable material is checked for legal support/compatibility. Armour-set variants and direct-table maximum examples are checked.
- Production rendering regression covers the new route and two-way map navigation while retaining existing wiki, BMW and Minecraft map assertions, including 3,607 structure markers, exact string seed, terrain/biome layers, portal tools and nearest-biome UI.
- Browser QA exercised item search, spear/copper selection, bow conflicts, existing items, Unknown work, exact duplicate books, alternatives, completed steps, copying, details, database search/item/treasure/table/compatibility filters, coordinated armour, and map navigation. Desktop, phone (375 CSS px usable width) and tablet (805 CSS px) layouts were inspected; no page-width overflow or failed item sprites were found.
- The enchanting TypeScript scope, repository ESLint, production build and regression suite pass. A separately attempted repository-wide TypeScript check also reports pre-existing BMW/Cloudflare declarations, duplicated BMW seed properties and the old ES2017/BigInt target mismatch; those unrelated files are preserved.
