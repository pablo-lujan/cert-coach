#!/usr/bin/env node
/**
 * build_coach.mjs — pack the coach into one self-contained HTML file.
 * The page behaves like the coach: map → priming → probe → practice with
 * spaced repetition → timed test, plus the theory embedded.
 *
 * No server, no Node, no network. State lives in localStorage (schema-versioned;
 * a newer build reads the same key and migrates older data — see export/coach/app.js).
 *
 * This script is only a PACKER. The page it emits is assembled from
 * export/coach/shell.html + app.css + app.js (real, lintable files) plus a data
 * block built here. Nothing in the client is written inside a template literal
 * any more — that is what made a one-character regex slip silently blank the page.
 *
 * Honesty rules baked in:
 *  - only `confirmed`/`corrected` items are included;
 *  - items whose exhibit images are not stored locally are excluded;
 *  - readiness is blueprint-weighted ACCURACY over attempted items and is
 *    labelled as such; it is not Microsoft's scaled score, and the page says so;
 *  - the test is gated at 80% coverage, exactly like the console;
 *  - the footer states that the answers and the theory are inside the file.
 *
 * Usage: node engine/scripts/build_coach.mjs DP600 [outDir]
 */
import fs from "node:fs";
import path from "node:path";
import { buildPrime } from "./build_prime.mjs";

const cert = String(process.argv[2] || "DP600").toUpperCase();
const outDir = process.argv[3] || path.join(process.cwd(), "dist");
const dir = path.join(process.cwd(), cert);
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");

const meta = JSON.parse(read(path.join(dir, "cert_meta.json")));
const dag = JSON.parse(read(path.join(dir, "dag.json")));
const rawBank = JSON.parse(read(path.join(dir, "bank.json")));
const bank = Array.isArray(rawBank) ? rawBank : Object.values(rawBank);
const theoryMd = fs.existsSync(path.join(dir, "theory.md")) ? read(path.join(dir, "theory.md")) : "";
const primingMd = fs.existsSync(path.join(dir, "priming.md")) ? read(path.join(dir, "priming.md")) : "";

/* ── theory sections keyed by anchor ─────────────────────────────────── */
const sections = {};
{
  const parts = theoryMd.split(/^### /m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    // Headings look like "### onelake — OneLake is the single tenant-wide lake":
    // the anchor is only the part before the spaced dash.
    const heading = part.slice(0, nl).trim();
    const anchor = heading.split(/\s+[\u2014\u2013]\s+/)[0].trim();
    sections[anchor] = part.slice(nl + 1).trim();
  }
}

/* ── selectable items ────────────────────────────────────────────────── */
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const hasLocalImage = (q) => {
  const assets = q.assets || [];
  if (!assets.length) return true;
  return assets.some((a) => fs.existsSync(path.join(dir, "vision_assets", q.id, path.basename(String(a)))));
};
const usable = bank.filter((q) => q.gradeable && verified(q) && hasLocalImage(q));
const dropped = bank.filter((q) => q.gradeable && verified(q) && !hasLocalImage(q)).length;

const exam = meta.exam || {};
const band = String(exam.question_count || "").match(/(\d+)\s*[-–]\s*(\d+)/);
const examSize = Number(exam.sim_size) || (band ? Math.round((Number(band[1]) + Number(band[2])) / 2) : 50);

const opt = (o) => ({ v: String(o.value), x: String(o.text ?? o.value ?? "") });
const TYPE = (q) => {
  const t = String(q.type || "");
  if (["dropdown", "build-list", "drag-drop", "hot-area", "active-screen"].includes(t)) return t;
  return (q.answer || []).length > 1 || q.multi === true ? "multi" : "mcq";
};
const items = usable.map((q) => {
  const t = TYPE(q);
  const base = {
    id: q.id,
    d: q.domain,
    n: q.node,
    t,
    s: String(q.stem || "").trim(),
    o: (q.options || []).map(opt),
    a: (q.answer || []).map((x) => String(x)),
    e: String(q.explanation || "").trim(),
    u: String(q.verification?.source_url || ""),
  };
  // Interactive extras, only when the item actually uses them.
  if (t === "dropdown" && Array.isArray(q.blanks) && q.blanks.length) {
    base.bl = q.blanks.map((b) => (b?.options || []).map(opt));
  }
  if (t === "drag-drop" && Array.isArray(q.targets)) base.tg = q.targets.map(opt);
  if ((t === "hot-area" || t === "active-screen") && q.svg) {
    base.svg = String(q.svg);
    base.areas = (q.areas || []).map(String);
    base.actions = (q.actions || []).map(String);
  }
  return base;
});

const nodes = (dag.nodes || []).map((n) => ({
  id: n.id,
  t: n.title || n.id,
  d: n.domain,
  s: String(n.summary || "").slice(0, 240),
  a: n.anchor || n.id,
  u: String(n.doc_url || ""),
  p: Array.isArray(n.deps) ? n.deps.map(String) : [],
}));

const domains = (meta.domains || []).map((d) => ({
  id: d.id,
  name: d.name,
  w: Number(((Number(d.weight_min) || 0) + (Number(d.weight_max) || 0)) / 2) || 1 / (meta.domains || []).length,
}));

// Blueprint context per node: section name + its weight. Derived from cert_meta,
// never invented — this is the "why the exam asks this" line.
const domainMeta = new Map((meta.domains || []).map((d) => [d.id, d]));
const blueprint = {};
for (const n of nodes) {
  const d = domainMeta.get(n.d);
  if (!d) continue;
  const lo = Math.round((Number(d.weight_min) || 0) * 100);
  const hi = Math.round((Number(d.weight_max) || 0) * 100);
  blueprint[n.id] = {
    section: d.name || d.id,
    weight: lo === hi ? lo + "%" : lo + "–" + hi + "%",
  };
}

// Priming: per-domain intros authored in <CERT>/priming.md + per-node "watch for"
// rules compiled from the bank's own explanations (build_prime.mjs). No model.
const prime = buildPrime({ items: usable, nodes: dag.nodes || [], primingMd });
const primeRules = Object.values(prime.nodes).reduce((a, b) => a + b.rules.length, 0);

const payload = {
  cert: meta.code || cert,
  title: meta.title || cert,
  vendor: meta.vendor || "",
  exam: { minutes: Number(exam.minutes) || 100, pass: Number(exam.passing_score) || null, scale: Number(exam.score_scale) || null, size: examSize },
  domains,
  nodes,
  items,
  theory: sections,
  blueprint,
  prime,
  target: { readiness: 0.85, coverage: 0.8 },
  built: new Date().toISOString().slice(0, 10),
  dropped,
  bankTotal: bank.length,
};

/* ── read the page assets (real files, not string literals) ─────────── */
const assetsDir = path.join(process.cwd(), "export", "coach");
const asset = (name) => {
  const p = path.join(assetsDir, name);
  if (!fs.existsSync(p)) throw new Error("build_coach: missing asset " + path.join("export", "coach", name));
  return fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
};
const shell = asset("shell.html");
const css = asset("app.css");
const app = [asset("app.js"), asset("app-views.js")].join("\n");

/* ── assemble: data block + assets into the shell ───────────────────── */
const html = shell
  .replace("@@CSS@@", () => css)
  .replaceAll("@@CERT@@", payload.cert)
  .replaceAll("@@TITLE@@", payload.title)
  .replace("@@DATA@@", () => "const DATA = " + JSON.stringify(payload) + ";")
  .replace("@@APP@@", () => app.replace(/\n+$/, ""))
  .trimEnd() + "\n";

for (const token of ["@@CSS@@", "@@CERT@@", "@@TITLE@@", "@@DATA@@", "@@APP@@"]) {
  if (html.includes(token)) throw new Error("build_coach: unreplaced token " + token + " in the shell");
}

fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, cert + "-coach.html");
// Guard: the emitted page is still one big string, so parse its <script> before
// writing. A syntax error must fail the build instead of shipping a blank page.
{
  const open = html.indexOf("<script>");
  const close = html.lastIndexOf("</script>");
  if (open < 0 || close < 0) throw new Error("build_coach: no <script> block found");
  try { new Function(html.slice(open + 8, close)); }
  catch (e) { throw new Error("build_coach: generated script has a syntax error -> " + e.message); }
}
fs.writeFileSync(outFile, html, "utf8");
const kb = Math.round(fs.statSync(outFile).size / 1024);
console.log("items: " + items.length + " (dropped " + dropped + ") · nodes: " + nodes.length + " · theory sections: " + Object.keys(sections).length + " · priming rules: " + primeRules);
console.log("wrote " + outFile + " (" + kb + " KB)");
