#!/usr/bin/env node
/**
 * build_prime.mjs — compile the priming section from a workspace. No model, no network.
 *
 * The priming screen (docs/plan-2026-11-25/03) has two layers:
 *   1. per-domain intros — authored once per cert in <CERT>/priming.md (source of truth here);
 *   2. per-node discriminator BLOCKS — compiled from the bank's own verified explanations.
 *
 * An item written in the house style (docs/EXPLANATION_STYLE.md) carries, for one question:
 *   The tell: …                 the deciding signal
 *   Why the others are wrong:   (A) … — why it loses        the confusors
 *   Rule to remember: …         the transferable lesson
 * Those three belong together — the confusors are the bait for THIS discriminator. So the
 * compiler emits, per node, a list of BLOCKS `{ d, c }` where `d` is the item's rule (else its
 * tell) and `c` is that question's wrong-option lines. Two items stating the same discriminator
 * (near-duplicate) share one block, so the screen reads "this lesson — and these traps".
 *
 * Used by engine/scripts/build_coach.mjs. CLI:  node engine/scripts/build_prime.mjs <CERT>
 */
import fs from "node:fs";
import path from "node:path";

// Note: no /m flag. With /m, `$` matches at every line end and each capture stops
// after its first line — silently dropping the rest of a multi-line tell or the
// remaining wrong-option lines. The header is anchored with (?:^|\n) instead.
const RULE_RE = /(?:^|\n)Rule to remember:[ \t]*([^\n]*)/;
const TELL_RE = /(?:^|\n)The tell:[ \t]*([\s\S]*?)(?=\n[ \t]*\n|$)/;
// Confusors: the per-option "why this loses" lines, inside the "Why the others are wrong:"
// block. Line forms: "(B) ORDER BY … — reason" (mcq/multi) or "left outer join — reason"
// (interactive items, whose wrong options are values, not letters). Everything in that block
// is a confusor by construction.
const BAIT_RE = /(?:^|\n)Why the others are wrong:[ \t]*\n([\s\S]*?)(?=\n[ \t]*\n|$)/;
const BAIT_LETTERED = /^\(([A-Za-z0-9]+)\)\s*(.*)$/;

// No cap here: the compiler returns every distinct block / confusor it found. How much of a
// topic to show is a *display* decision, made by each renderer (first few + an expandable
// "show N more"), so nothing can be silently cut.
// Near-duplicate collapse: two items in the same node often state the same discriminator in
// slightly different words. Collapse them when they are token-similar. Short strings (a
// handful of words) are never merged — a coincidence there is not a duplicate.
const SIM_MIN_TOKENS = 6;
const SIM_THRESHOLD = 0.6;

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// A confusor is identified by the option it names — the part before its "— reason". Two
// questions baiting with "ORDER BY ProductID" are one confusor. Labels that are not
// self-describing ("Yes", "No") are keyed by their whole text, so two different baits are
// never merged into one.
const baitLabel = (s) => norm(String(s).split(/\s+[\u2014\u2013-]\s+/)[0] || "");
const baitKey = (s) => {
  const label = baitLabel(s);
  return label.split(" ").filter(Boolean).length >= 3 ? "L:" + label : "T:" + norm(s);
};
const toks = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
function jaccard(a, b) {
  if (a.size < SIM_MIN_TOKENS || b.size < SIM_MIN_TOKENS) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const uni = a.size + b.size - inter;
  return uni ? inter / uni : 0;
}

/** One "Why the others are wrong" line → its confusor text ("label — reason"), or null.
 *  Accepts the lettered form "(A) label — reason" and the interactive form "label — reason". */
function parseBait(line) {
  const t = String(line || "").trim();
  if (!t) return null;
  let txt;
  const m = t.match(BAIT_LETTERED);
  if (m) txt = m[2].trim();
  else {
    // interactive items: the wrong option IS a value, so the line is "value — why it loses"
    if (!/\S\s+[\u2014\u2013]\s+\S/.test(t)) return null;
    txt = t;
  }
  txt = txt.replace(/^[-\u2013\u2014]\s*/, "").trim();
  if (!txt) return null;
  if (/\bCORRECT\b/i.test(txt)) return null; // a correct option in a multi-select is the key, not a bait
  if (/^rule to remember:/i.test(txt)) return null; // never let the rule line leak in as a bait
  return txt;
}

/**
 * @param {{items?: Array, nodes?: Array, primingMd?: string}} input
 *   items  — bank items (any shape with {node, explanation}); verified ones are expected
 *   nodes  — dag nodes (used for the id universe; items without a matching node are skipped)
 * @returns {{intros: Record<string,string>, nodes: Record<string,{groups:{d:string,c:string[]}[]}>}}
 */
export function buildPrime({ items = [], nodes = [], primingMd = "" } = {}) {
  const nodeIds = new Set(nodes.map((n) => n && n.id).filter(Boolean));
  const byNode = new Map(); // node id -> block[]
  const groupsFor = (id) => {
    if (!byNode.has(id)) byNode.set(id, []);
    return byNode.get(id);
  };
  const findGroup = (arr, disc) => {
    const n = norm(disc);
    const tk = toks(disc);
    for (const g of arr) {
      if (g.norm === n) return g;
      if (jaccard(g.toks, tk) >= SIM_THRESHOLD) return g;
    }
    const g = { d: String(disc).trim(), c: [], norm: n, toks: tk, idx: new Map() };
    arr.push(g);
    return g;
  };
  for (const q of items) {
    const id = q && q.node;
    if (!id || (nodeIds.size && !nodeIds.has(id))) continue;
    const e = String((q && q.explanation) || "");
    if (!e) continue;
    const rule = e.match(RULE_RE);
    const tell = e.match(TELL_RE);
    const disc = (rule && rule[1].trim()) || (tell && tell[1].replace(/\s+/g, " ").trim()) || "";
    if (!disc) continue;
    const g = findGroup(groupsFor(id), disc);
    const baitBlock = e.match(BAIT_RE);
    if (!baitBlock) continue;
    for (const line of baitBlock[1].split("\n")) {
      const txt = parseBait(line);
      if (!txt) continue;
      const key = baitKey(txt);
      const cur = g.idx.get(key);
      if (cur === undefined) { g.idx.set(key, g.c.length); g.c.push(txt); }
      else if (txt.length > g.c[cur].length) g.c[cur] = txt; // keep the fuller reason
    }
  }
  const out = {};
  for (const [id, arr] of byNode) {
    // A node nothing compiled for is dropped: the payload must not carry empty entries.
    if (!arr.length) continue;
    // Drop the dedup scratch (Sets / token lists / index maps) so the payload is plain JSON.
    out[id] = { groups: arr.map((g) => ({ d: g.d, c: g.c })) };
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
  return { intros, nodes: out };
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
  const all = Object.values(prime.nodes);
  const nBlocks = all.reduce((a, b) => a + b.groups.length, 0);
  const nConf = all.reduce((a, b) => a + b.groups.reduce((x, g) => x + g.c.length, 0), 0);
  const maxBlocks = Math.max(0, ...all.map((b) => b.groups.length));
  const maxConf = Math.max(0, ...all.flatMap((b) => b.groups.map((g) => g.c.length)));
  console.log(`intros: ${Object.keys(prime.intros).length} · nodes with content: ${Object.keys(prime.nodes).length} · blocks: ${nBlocks} · confusors: ${nConf} · busiest node: ${maxBlocks} blocks · busiest block: ${maxConf} confusors`);
}
