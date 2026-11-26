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
 * Usage: node engine/scripts/build_coach.mjs DP600 [outDir] [--lang es]
 *
 * Language: the page is English. `--lang es` overlays <CERT>/i18n/es.json, a
 * translation DRAFT (see engine/tools/authoring/translate_draft.mjs), onto the
 * payload and writes <CERT>-coach.es.html. Strings the overlay does not carry
 * stay English — the overlay is data, never a fork of the client.
 */
import fs from "node:fs";
import path from "node:path";
import { buildPrime } from "./build_prime.mjs";

const argv = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = argv.indexOf("--" + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : dflt;
};
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const cert = String(positional[0] || "DP600").toUpperCase();
const outDir = positional[1] || path.join(process.cwd(), "dist");
const lang = String(flag("lang", "en")).toLowerCase();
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

/* Exhibit images, inlined as data URIs. The page is one file and must open with no
 * network and no folder next to it, so an item that needs a picture carries it. */
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml" };
const localImages = (q) => (q.assets || [])
  .map((a) => path.join(dir, "vision_assets", q.id, path.basename(String(a))))
  .filter((f) => fs.existsSync(f))
  .map((f) => "data:" + (MIME[path.extname(f).toLowerCase()] || "application/octet-stream") + ";base64," + fs.readFileSync(f).toString("base64"));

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
  // Exhibit images, inlined. `hasLocalImage` above decided whether the item may ship;
  // this is what the page actually renders.
  const imgs = localImages(q);
  if (imgs.length) base.g = imgs;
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

/* ── language overlay: a translation DRAFT, merged as data ──────────── */
if (lang !== "en") {
  const i18nPath = path.join(dir, "i18n", lang + ".json");
  if (!fs.existsSync(i18nPath)) throw new Error(`build_coach: --lang ${lang} but ${path.relative(process.cwd(), i18nPath)} does not exist (run engine/tools/authoring/translate_draft.mjs)`);
  const ov = JSON.parse(read(i18nPath));
  payload.lang = lang;
  payload.ui = ov.ui || {};
  payload.uiRules = ov.uiRules || [];
  payload.html = ov.html || {};
  // The footer is injected as HTML, so a placeholder written with angle brackets
  // would be swallowed as an unknown tag. The overlay uses {tokens}; the build
  // substitutes the real numbers, exactly like the English footer states them.
  if (payload.html.foot) {
    const vars = {
      built: payload.built, n: payload.items.length, total: payload.bankTotal,
      bankTotal: payload.bankTotal, dropped: payload.dropped, vendor: payload.vendor,
      pass: payload.exam.pass ?? "", scale: payload.exam.scale ?? "",
    };
    payload.html.foot = payload.html.foot.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  }
  // A translated edition must say, in its own language, that it is a machine draft.
  // The sentence lives in the overlay (data), never hard-coded per language here.
  if (payload.html.foot && payload.html.note) payload.html.foot = payload.html.foot + " " + payload.html.note;
  const miss = { domains: 0, nodes: 0, items: 0, theory: 0, prime: 0 };
  for (const d of payload.domains) { const t = ov.domains && ov.domains[d.id]; if (t) d.name = t; else miss.domains++; }
  for (const n of payload.nodes) { const t = ov.nodes && ov.nodes[n.id]; if (t) { if (t.t) n.t = t.t; if (t.s) n.s = t.s; } else miss.nodes++; }
  for (const it of payload.items) {
    const t = ov.items && ov.items[it.id];
    if (!t) { miss.items++; continue; }
    if (t.s) it.s = t.s;
    if (t.e) it.e = t.e;
    if (t.o) for (const o of it.o) if (t.o[o.v]) o.x = t.o[o.v];
    if (t.bl) it.bl = t.bl;
    if (t.tg) it.tg = t.tg;
  }
  for (const k of Object.keys(payload.theory)) { const t = ov.theory && ov.theory[k]; if (t) payload.theory[k] = t; else miss.theory++; }
  if (ov.prime) {
    for (const d of Object.keys(payload.prime.intros || {})) { const t = ov.prime.intros && ov.prime.intros[d]; if (t) payload.prime.intros[d] = t; else miss.prime++; }
    for (const nid of Object.keys(payload.prime.nodes || {})) {
      const t = ov.prime.nodes && ov.prime.nodes[nid];
      if (t && Array.isArray(t.rules)) payload.prime.nodes[nid].rules = t.rules; else miss.prime++;
    }
  }
  payload.uiUntranslated = Object.values(payload.ui).length;
  const gaps = Object.entries(miss).filter(([, v]) => v > 0).map(([k, v]) => k + ":" + v).join(" ") || "none";
  console.log(`lang ${lang} — content gaps: ${gaps} · overlay ui strings: ${Object.keys(payload.ui).length} · html blocks: ${Object.keys(payload.html).length}`);
}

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
  .replace('<html lang="en">', `<html lang="${lang}">`)
  .replaceAll("@@CERT@@", payload.cert)
  .replaceAll("@@TITLE@@", payload.title)
  .replace("@@DATA@@", () => "const DATA = " + JSON.stringify(payload) + ";")
  .replace("@@APP@@", () => app.replace(/\n+$/, ""))
  .trimEnd() + "\n";

for (const token of ["@@CSS@@", "@@CERT@@", "@@TITLE@@", "@@DATA@@", "@@APP@@"]) {
  if (html.includes(token)) throw new Error("build_coach: unreplaced token " + token + " in the shell");
}

fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, cert + "-coach" + (lang === "en" ? "" : "." + lang) + ".html");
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
