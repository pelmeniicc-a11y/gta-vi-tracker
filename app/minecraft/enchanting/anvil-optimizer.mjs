/**
 * Vanilla Java 26.2 book/item anvil planner.
 * Cost rules transcribed from the SHA-1-verified release's AnvilMenu class.
 * Dynamic programming enumerates all subsets, binary trees and slot orders.
 * States with identical contents and RepairCost have identical future costs;
 * retaining their three cheapest distinct trees preserves the minimum.
 * No renaming, durability repair or sacrificial equipment is modelled.
 */
export const MAX_BOOKS = 12;
export const MAX_REPAIR_COST = 2147483647;
export const penaltyAfter = (depth) => Math.min(2 ** depth - 1, MAX_REPAIR_COST);
export const increasedPenalty = (value) => Math.min(2 * value + 1, MAX_REPAIR_COST);
const entries = (map) => Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
const contentsKey = (map) => entries(map).map(([id, level]) => `${id}:${level}`).join(",");

export function conflicts(a, b, rules) {
  return a !== b && (rules[a]?.conflicts.includes(b) || rules[b]?.conflicts.includes(a));
}

export function validateEnchantments(enchantments, rules, itemId = "book") {
  if (!enchantments || typeof enchantments !== "object" || Array.isArray(enchantments)) return "Invalid enchantment list.";
  for (const [id, level] of Object.entries(enchantments)) {
    const rule = rules[id];
    if (!rule || !Number.isInteger(level) || level < 1 || level > rule.maxLevel) return `Invalid enchantment or level: ${id}.`;
    if (itemId !== "book" && !rule.items.includes(itemId)) return `${id} cannot be applied to this item.`;
    for (const other of Object.keys(enchantments)) if (conflicts(id, other, rules)) return `${id} conflicts with ${other}.`;
  }
  return null;
}

// Public, separately tested single-operation model. Book donors are the normal
// planner input; the item multiplier is retained for testing the enchantment fee.
export function combineAnvil(left, right, { rules, itemId, creative = false }) {
  if (right.kind !== "book") return { error: "The sacrifice must be an enchanted book." };
  const enchantments = { ...left.enchantments };
  let enchantmentCost = 0;
  let conflictCost = 0;
  let applied = 0;
  const dropped = [];
  for (const [id, donorLevel] of entries(right.enchantments)) {
    const rule = rules[id];
    if (!rule) return { error: `Unknown enchantment: ${id}.` };
    const current = enchantments[id] || 0;
    const level = Math.min(rule.maxLevel, current === donorLevel ? donorLevel + 1 : Math.max(current, donorLevel));
    let compatible = creative || left.kind === "book" || itemId === "book" || rule.items.includes(itemId);
    for (const other of Object.keys(enchantments)) {
      if (conflicts(id, other, rules)) { compatible = false; conflictCost++; }
    }
    if (!compatible) { dropped.push(id); continue; }
    enchantments[id] = level;
    enchantmentCost += rule.bookMultiplier * level;
    applied++;
  }
  if (!applied) return { error: "No enchantment on the right can be applied." };
  const priorWorkCost = left.penalty + right.penalty;
  const cost = Math.min(priorWorkCost + enchantmentCost + conflictCost, MAX_REPAIR_COST);
  if (!creative && cost >= 40) return { error: "Too Expensive!", cost };
  return {
    kind: left.kind, enchantments, penalty: increasedPenalty(Math.max(left.penalty, right.penalty)),
    cost, enchantmentCost, conflictCost, priorWorkCost, dropped,
    totalCost: (left.totalCost || 0) + (right.totalCost || 0) + cost,
    peakCost: Math.max(left.peakCost || 0, right.peakCost || 0, cost),
    left, right,
  };
}

export function scratchBooks(target, current, rules) {
  const books = [];
  for (const [id, level] of entries(target)) {
    if ((current[id] || 0) >= level) continue;
    // Ominous-vault books only supply Wind Burst I in vanilla 26.2.
    // Existing higher-level Wind Burst can be upgraded with fewer I books.
    if (id === "wind_burst") {
      const count = 2 ** (level - 1) - ((current[id] || 0) > 0 ? 2 ** (current[id] - 1) : 0);
      for (let i = 0; i < count; i++) books.push({ enchantments: { [id]: 1 }, penalty: 0, label: `Wind Burst I · ${i + 1}` });
    } else if (rules[id]) books.push({ enchantments: { [id]: level }, penalty: 0, label: id });
  }
  return books;
}

export function planAnvil({ itemId, target, current = {}, penalty = 0, books, rules, creative = false, onProgress }) {
  const invalid = validateEnchantments(target, rules, itemId) || validateEnchantments(current, rules, itemId);
  if (invalid) return { status: "invalid", message: invalid, plans: [] };
  if (!Number.isInteger(penalty) || penalty < 0 || penalty > MAX_REPAIR_COST) return { status: "invalid", message: "Invalid prior-work penalty.", plans: [] };
  for (const [id, level] of Object.entries(current)) {
    if ((target[id] || 0) < level) return { status: "invalid", message: "An anvil cannot remove or downgrade existing enchantments. Include them in the final item.", plans: [] };
  }
  const sourceBooks = books ?? scratchBooks(target, current, rules);
  if (sourceBooks.length > MAX_BOOKS) return { status: "limit", message: `Exact search supports up to ${MAX_BOOKS} individual books. Plan a smaller stage, then enter its resulting books and prior-work penalties.`, plans: [] };
  for (const book of sourceBooks) {
    const badBook = validateEnchantments(book.enchantments, rules);
    if (badBook || !Object.keys(book.enchantments).length || !Number.isInteger(book.penalty) || book.penalty < 0 || book.penalty > MAX_REPAIR_COST) return { status: "invalid", message: badBook || "Every book needs an enchantment and a valid prior-work penalty.", plans: [] };
  }
  // A new combined enchanted book starts from one of the actual input books.
  // There is no fictional empty enchanted-book target (a plain book is not an
  // interchangeable anvil target). An existing enchanted book keeps its leaf.
  const standaloneBook = itemId === "book" && Object.keys(current).length === 0 && Object.keys(target).length > 0;
  const goal = (node) => node.kind === (standaloneBook ? "book" : "item") && Object.keys(node.enchantments).length === Object.keys(target).length && entries(target).every(([id, level]) => (node.enchantments[id] || 0) >= level);
  const leaf = (kind, enchantments, pwp, label, index) => ({ kind, enchantments: { ...enchantments }, penalty: pwp, totalCost: 0, peakCost: 0, label, index, signature: `${kind}:${contentsKey(enchantments)}@${pwp}` });
  const leaves = [...(standaloneBook ? [] : [leaf("item", current, penalty, itemId, 0)]), ...sourceBooks.map((book, index) => leaf("book", book.enchantments, book.penalty, book.label || `Book ${index + 1}`, index + 1))];
  // The requested item can itself be a book; it remains the distinguished leaf
  // so exact inventories never accidentally substitute a different target.
  if (!standaloneBook && goal(leaves[0])) return { status: "ok", plans: [{ ...flattenPlan(leaves[0]), usedBooks: [], unusedBooks: sourceBooks.map((_, i) => i), unusedBookLabels: sourceBooks.map((b, i) => b.label || `Input book ${i + 1}`), mask: 1 }], searchedStates: 1, bookCount: sourceBooks.length };
  const size = 1 << leaves.length;
  const dp = Array(size);
  const best = [];
  let stateCount = 0;
  const sortPlans = (a, b) => a.totalCost - b.totalCost || a.peakCost - b.peakCost || a.penalty - b.penalty;
  const recordGoal = (node, mask) => {
    if (!goal(node) || best.some((other) => other.node.signature === node.signature)) return;
    best.push({ node, mask });
    best.sort((a, b) => sortPlans(a.node, b.node));
    if (best.length > 3) best.length = 3;
  };
  for (let i = 0; i < leaves.length; i++) {
    const node = leaves[i];
    dp[1 << i] = new Map([[`${contentsKey(node.enchantments)}@${node.penalty}`, [node]]]);
    stateCount++;
    recordGoal(node, 1 << i);
  }
  let transitions = 0;
  for (let mask = 1; mask < size; mask++) {
    if ((mask & (mask - 1)) === 0) continue;
    const bucket = new Map();
    const offer = (left, right) => {
      // Once three complete plans exist, an unfinished tree that already costs
      // more cannot become cheaper: every remaining operation has positive cost.
      if (best.length === 3 && left.totalCost + right.totalCost >= best[2].node.totalCost) return;
      const node = combineAnvil(left, right, { rules, itemId, creative });
      transitions++;
      if (node.error) return;
      if (node.kind === "item" && Object.keys(node.enchantments).some((id) => !target[id])) return;
      if (best.length === 3 && node.totalCost > best[2].node.totalCost) return;
      const key = `${contentsKey(node.enchantments)}@${node.penalty}`;
      const states = bucket.get(key) || [];
      if (states.length === 3 && sortPlans(node, states[2]) > 0) return;
      node.signature = `(${left.signature}>${right.signature})`;
      if (states.some((other) => other.signature === node.signature)) return;
      states.push(node);
      states.sort(sortPlans);
      if (states.length > 3) states.length = 3;
      if (!bucket.has(key)) stateCount++;
      bucket.set(key, states);
      recordGoal(node, mask);
    };
    for (let a = (mask - 1) & mask; a; a = (a - 1) & mask) {
      const b = mask ^ a;
      if (a < b || !dp[a] || !dp[b]) continue;
      for (const leftStates of dp[a].values()) for (const rightStates of dp[b].values()) {
        for (const left of leftStates) for (const right of rightStates) {
          if (right.kind !== "item") offer(left, right);
          if (left.kind !== "item") offer(right, left);
        }
      }
    }
    dp[mask] = bucket;
    if (onProgress && (mask & 63) === 0) onProgress(Math.round(mask / (size - 1) * 100));
    // Explicit failure, never a silently approximate answer, for pathological
    // multi-enchantment inventories. The UI can cancel by stopping the worker.
    if (stateCount > 450000 || transitions > 14000000) return { status: "limit", message: "This mixed-book inventory creates too many distinct states for an exact browser search. Split it into smaller stages; no approximate order has been presented as optimal.", plans: [], searchedStates: stateCount };
  }
  if (!best.length) return { status: "impossible", message: creative ? "These books cannot produce the selected final item. Check book levels, quantities and unwanted enchantments." : "No Survival order can finish this exact item with these books. Check missing or low-level books, unwanted enchantments and prior-work penalties; every Survival operation must cost under 40 levels.", plans: [], searchedStates: stateCount };
  return {
    status: "ok", searchedStates: stateCount, bookCount: sourceBooks.length,
    plans: best.map(({ node, mask }) => ({ ...flattenPlan(node), mask, usedBooks: sourceBooks.flatMap((_, i) => mask & (1 << (i + (standaloneBook ? 0 : 1))) ? [i] : []), unusedBooks: sourceBooks.flatMap((_, i) => mask & (1 << (i + (standaloneBook ? 0 : 1))) ? [] : [i]), unusedBookLabels: sourceBooks.flatMap((b, i) => mask & (1 << (i + (standaloneBook ? 0 : 1))) ? [] : [b.label || `Input book ${i + 1}`]) })),
  };
}

export function flattenPlan(root) {
  const steps = [];
  const visit = (node) => {
    if (!node.left) return { label: node.label, leafIndex: node.index, enchantments: node.enchantments, penalty: node.penalty, kind: node.kind };
    const left = visit(node.left);
    const right = visit(node.right);
    const step = steps.length + 1;
    const output = { label: node === root ? "Finished item" : node.kind === "item" ? `Item · step ${step}` : `Book · step ${step}`, step, enchantments: node.enchantments, penalty: node.penalty, kind: node.kind };
    steps.push({ step, left, right, output, cost: node.cost, enchantmentCost: node.enchantmentCost, priorWorkCost: node.priorWorkCost, conflictCost: node.conflictCost, dropped: node.dropped });
    return output;
  };
  visit(root);
  return { steps, totalCost: root.totalCost, peakCost: root.peakCost, penalty: root.penalty, enchantments: root.enchantments, operations: steps.length };
}
