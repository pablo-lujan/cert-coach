/**
 * spa-map.js — pure helpers for the Map and the Priming screen.
 *
 * Kept apart from spa-views.js so the ordering and the badge rules can be tested
 * without a DOM. "Foundations first" is computed from the DAG's own deps — the
 * console never hand-orders the map — and a badge is a pure function of the node
 * row the server sends (docs/plan-2026-11-25/03).
 */

/** Depth of each node in the dependency graph (0 = depends on nothing). */
export function depLayers(nodes) {
  const byId = new Map((nodes || []).map((n) => [n.id, n]));
  const memo = new Map();
  const depth = (id, guard) => {
    if (memo.has(id)) return memo.get(id);
    const g = guard || new Set();
    if (g.has(id)) return 0; // a cycle in the data must not hang the view
    g.add(id);
    const n = byId.get(id);
    let d = 0;
    for (const p of (n && n.deps) || []) d = Math.max(d, 1 + depth(p, new Set(g)));
    memo.set(id, d);
    return d;
  };
  for (const n of nodes || []) depth(n.id);
  return memo;
}

/** Foundations first: sort nodes by dependency layer, then by their DAG order. */
export function orderNodesByDeps(domainNodes, allNodes) {
  const list = domainNodes || [];
  const universe = allNodes && allNodes.length ? allNodes : list;
  const layers = depLayers(universe);
  return list
    .map((n, i) => ({ n, i, layer: layers.get(n.id) || 0 }))
    .sort((a, b) => a.layer - b.layer || a.i - b.i)
    .map((x) => x.n);
}

const DAY = 86400000;

/** The learner's own history with a node: "last seen 9 days ago — missed it". */
export function lastSeenLine(node, now = Date.now()) {
  if (!node || !node.lastSeen) return "";
  const days = Math.max(0, Math.round((now - node.lastSeen) / DAY));
  const when = days === 0 ? "earlier today" : days === 1 ? "yesterday" : `${days} days ago`;
  return `last seen ${when} — ${node.lastOk ? "got it right" : "missed it"}`;
}

/**
 * Badges for one node row. A node the bank cannot drill is said in words
 * ("no questions yet"), never as "0% known".
 */
export function nodeBadges(node) {
  if (!node || !node.total || node.status === "no_bank_items") {
    return [{ text: "no questions yet", kind: "warn" }];
  }
  const out = [{ text: `${node.seen}/${node.total} seen`, kind: "" }];
  if (node.accuracy != null) {
    out.push({ text: `${Math.round(node.accuracy * 100)}% right`, kind: node.accuracy >= 0.7 ? "ok" : "bad" });
  }
  if (node.dueCount) out.push({ text: `${node.dueCount} due`, kind: "warn" });
  return out;
}
