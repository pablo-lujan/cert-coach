#!/usr/bin/env node
/**
 * build_prime.mjs — compile the priming section from a workspace. No model, no network.
 *
 * The priming screen (docs/plan-2026-11-25/03) has two layers:
 *   1. per-domain intros — authored once per cert in <CERT>/priming.md (source of truth here);
 *   2. per-node "watch for" rules — compiled from the bank's own verified explanations:
 *      every item written in the house style carries "The tell: …" and optionally
 *      "Rule to remember: …" (docs/EXPLANATION_STYLE.md). This module extracts those
 *      lines, dedupes them per node, and caps the list so the screen stays readable.
 *
 * Used by engine/scripts/build_coach.mjs. CLI:  node engine/scripts/build_prime.mjs <CERT>
 */
import fs from "node:fs";
import path from "node:path";

const RULE_RE = /^Rule to remember:\s*(.+)$/m;
const TELL_RE = /^The tell:\s*([\s\S]*?)(?=\n\s*\n|$)/m;
// Caps bound how much one node shows. They must not silently drop a *distinct*
// discriminator: the two largest nodes in a cert (spark_notebooks here) carry more
// than the old 6/4, and were losing tips. High enough for the busiest node, low
// enough that the screen stays readable.
const CAPS = { rules: 10, tells: 8 };
// Near-duplicate collapse: two items in the same node often state the same rule in
// slightly different words (three "DESCRIBE HISTORY" tips, three "summary()" tips).
// Collapse them when they are token-similar. Short strings (a handful of words) are
// never merged — a coincidence there is not a duplicate.
const SIM_MIN_TOKENS = 6;
const SIM_THRESHOLD = 0.6;

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const toks = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
function jaccard(a, b) {
  if (a.size < SIM_MIN_TOKENS || b.size < SIM_MIN_TOKENS) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const uni = a.size + b.size - inter;
  return uni ? inter / uni : 0;
}

/** Add `value` unless it repeats an existing entry (exactly or near-duplicate). */
function pushUnique(bucket, key, value) {
  const v = String(value || "").trim();
  if (!v) return;
  const n = norm(v);
  if (bucket.norms[key].has(n)) return;
  const tk = toks(v);
  for (const prev of bucket.toks[key]) if (jaccard(prev, tk) >= SIM_THRESHOLD) return;
  bucket[key].push(v);
  bucket.norms[key].add(n);
  bucket.toks[key].push(tk);
}

/**
 * @param {{items?: Array, nodes?: Array, primingMd?: string}} input
 *   items  — bank items (any shape with {node, explanation}); verified ones are expected
 *   nodes  — dag nodes (used for the id universe; items without a matching node are skipped)
 * @returns {{intros: Record<string,string>, nodes: Record<string,{rules:string[],tells:string[]}>}}
 */
export function buildPrime({ items = [], nodes = [], primingMd = "" } = {}) {
  const nodeIds = new Set(nodes.map((n) => n && n.id).filter(Boolean));
  const byNode = new Map();
  const bucket = (id) => {
    if (!byNode.has(id)) {
      byNode.set(id, {
        rules: [], tells: [],
        norms: { rules: new Set(), tells: new Set() },
        toks: { rules: [], tells: [] },
      });
    }
    return byNode.get(id);
  };
  for (const q of items) {
    const id = q && q.node;
    if (!id || (nodeIds.size && !nodeIds.has(id))) continue;
    const e = String((q && q.explanation) || "");
    if (!e) continue;
    const rule = e.match(RULE_RE);
    const tell = e.match(TELL_RE);
    const b = bucket(id);
    if (rule) pushUnique(b, "rules", rule[1]);
    if (tell) pushUnique(b, "tells", tell[1].replace(/\s+/g, " "));
  }
  for (const [id, b] of [...byNode]) {
    b.rules = b.rules.slice(0, CAPS.rules);
    b.tells = b.tells.slice(0, CAPS.tells);
    // A node nothing compiled for is dropped: the payload must not carry empty
    // entries every consumer has to filter out.
    if (!b.rules.length && !b.tells.length) byNode.delete(id);
    // Drop the dedup scratch (Sets / token lists) so the payload is plain JSON.
    else byNode.set(id, { rules: b.rules, tells: b.tells });
  }
  const intros = {};
  {
    const parts = String(primingMd || "").split(/^##\s+/m).slice(1);
    for (const part of parts) {
      const nl = part.indexOf("\n");
      if (nl < 0) continue;
      const id = part.slice(0, nl).trim();
      const body = part.slice(nl + 1).trim();
      if (id && body) intros[id] = body;
    }
  }
  return { intros, nodes: Object.fromEntries(byNode) };
}

/* ── CLI: preview what a cert would emit ─────────────────────────────── */
if (process.argv[1] && process.argv[1].endsWith("build_prime.mjs")) {
  const cert = String(process.argv[2] || "").toUpperCase();
  if (!cert) {
    console.error("usage: node engine/scripts/build_prime.mjs <CERT>");
    process.exit(1);
  }
  const dir = path.join(process.cwd(), cert);
  const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  const rawBank = readJson(path.join(dir, "bank.json"));
  const bank = Array.isArray(rawBank) ? rawBank : Object.values(rawBank);
  const dag = readJson(path.join(dir, "dag.json"));
  const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
  const items = bank.filter((q) => q.gradeable && verified(q));
  const primingMd = fs.existsSync(path.join(dir, "priming.md")) ? fs.readFileSync(path.join(dir, "priming.md"), "utf8") : "";
  const prime = buildPrime({ items, nodes: dag.nodes || [], primingMd });
  const nRules = Object.values(prime.nodes).reduce((a, b) => a + b.rules.length, 0);
  const nTells = Object.values(prime.nodes).reduce((a, b) => a + b.tells.length, 0);
  console.log(`intros: ${Object.keys(prime.intros).length} · nodes with content: ${Object.keys(prime.nodes).length} · rules: ${nRules} · tells: ${nTells}`);
  for (const n of dag.nodes || []) {
    const b = prime.nodes[n.id];
    if (b && b.rules.length) console.log(`  ${n.id}: ${b.rules.length} rule(s)`);
  }
}
