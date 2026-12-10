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
// JSON is embedded inside a <script> block, so it must not contain the sequences that
// end that block or break a JS string. JSON.stringify does NOT escape `<`, so a dump,
// a stem, a translation or a theory line carrying `</script>` or `<!--` would close the
// script and inject markup. Escape `<` (and the line separators); JSON.parse restores
// the originals byte-for-byte, so nothing the learner sees changes.
const dataLiteral = (o) => JSON.stringify(o)
  .replace(/</g, "\\u003c")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029");
// Where a newer build can be fetched. The page is a file handed to someone; this is
// the one link back to whatever is current. Overridable per host with --portal or
// CERT_COACH_PORTAL; defaults to the permanent public door, never a trycloudflare name.
const portal = String(flag("portal", process.env.CERT_COACH_PORTAL || "https://certs.pablolujan.com/")).trim();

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
  if (["dropdown", "build-list", "drag-drop", "hot-area", "active-screen", "yes_no_table"].includes(t)) return t;
  return (q.answer || []).length > 1 || q.multi === true ? "multi" : "mcq";
};
const itemPayload = (q, imgs) => {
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
  // Exhibit images, inlined. An item that needs a picture goes to the COMPANION file,
  // which is built with its own copies: a page opened from disk cannot read a file
  // next to it (file:// has no CORS), so the pictures must travel with the page that
  // shows them — and the daily file stays small because they travel apart.
  if (imgs.length) base.g = imgs;
  // Interactive extras, only when the item actually uses them.
  if (t === "dropdown" && Array.isArray(q.blanks) && q.blanks.length) {
    base.bl = q.blanks.map((b) => (b?.options || []).map(opt));
  }
  if (t === "drag-drop" && Array.isArray(q.targets)) base.tg = q.targets.map(opt);
  // Matrix: the statements to judge. The choices ride in `o`, the key in `a`.
  if (t === "yes_no_table") base.rows = (q.rows || []).map((r) => String(r));
  if ((t === "hot-area" || t === "active-screen") && q.svg) {
    base.svg = String(q.svg);
    base.areas = (q.areas || []).map(String);
    base.actions = (q.actions || []).map(String);
  }
  return base;
};

/* Read each item's images once, then split. Text-only items stay in the file the
 * learner opens every day; picture items go to the companion. */
const imgsFor = new Map(usable.map((q) => [q.id, localImages(q)]));
const textItems = usable.filter((q) => !imgsFor.get(q.id).length);
const pictureItems = usable.filter((q) => imgsFor.get(q.id).length);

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

// Priming: per-domain intros authored in <CERT>/priming.md + per-node discriminator BLOCKS
// compiled from the bank's own explanations (build_prime.mjs). No model.
const prime = buildPrime({ items: usable, nodes: dag.nodes || [], primingMd });
const primeBlocks = Object.values(prime.nodes).reduce((a, b) => a + b.groups.length, 0);

/* ── the shared payload: everything that does not depend on which items a file carries ── */
const COMMON = {
  cert: meta.code || cert,
  title: meta.title || cert,
  vendor: meta.vendor || "",
  exam: { minutes: Number(exam.minutes) || 100, pass: Number(exam.passing_score) || null, scale: Number(exam.score_scale) || null, size: examSize },
  domains,
  nodes,
  theory: sections,
  blueprint,
  prime,
  target: { readiness: 0.85, coverage: 0.8 },
  portal,
  built: new Date().toISOString().slice(0, 10),
  dropped,
  bankTotal: bank.length,
};

/* ── language overlay: a translation DRAFT, merged as data ────────────
 * The shared parts (areas, concepts, theory, priming) are translated ONCE, here.
 * The items are per file, so they are merged inside emit(). */
let overlay = null;
if (lang !== "en") {
  const i18nPath = path.join(dir, "i18n", lang + ".json");
  if (!fs.existsSync(i18nPath)) throw new Error(`build_coach: --lang ${lang} but ${path.relative(process.cwd(), i18nPath)} does not exist (run engine/tools/authoring/translate_draft.mjs)`);
  overlay = JSON.parse(read(i18nPath));
  COMMON.lang = lang;
  COMMON.ui = overlay.ui || {};
  COMMON.uiRules = overlay.uiRules || [];
  const miss = { domains: 0, nodes: 0, theory: 0, prime: 0 };
  for (const d of COMMON.domains) { const t = overlay.domains && overlay.domains[d.id]; if (t) d.name = t; else miss.domains++; }
  for (const n of COMMON.nodes) { const t = overlay.nodes && overlay.nodes[n.id]; if (t) { if (t.t) n.t = t.t; if (t.s) n.s = t.s; } else miss.nodes++; }
  for (const k of Object.keys(COMMON.theory)) { const t = overlay.theory && overlay.theory[k]; if (t) COMMON.theory[k] = t; else miss.theory++; }
  if (overlay.prime) {
    for (const d of Object.keys(COMMON.prime.intros || {})) { const t = overlay.prime.intros && overlay.prime.intros[d]; if (t) COMMON.prime.intros[d] = t; else miss.prime++; }
    for (const nid of Object.keys(COMMON.prime.nodes || {})) {
      const t = overlay.prime.nodes && overlay.prime.nodes[nid];
      // The overlay carries whole translated blocks ({ d, c }). Accept it only when it lines
      // up 1:1 with the compiled English blocks, so a stale overlay falls back to English
      // rather than mispairing a discriminator with another block's confusors.
      const g = t && Array.isArray(t.groups) ? t.groups : null;
      if (g && g.length === COMMON.prime.nodes[nid].groups.length) COMMON.prime.nodes[nid].groups = g;
      else miss.prime++;
    }
  }
  COMMON.sharedGaps = miss;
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

/* ── emit one page ──────────────────────────────────────────────────── */
fs.mkdirSync(outDir, { recursive: true });
function emit(list, fileName, extra = {}) {
  const payload = Object.assign({}, COMMON, { items: list.map((q) => itemPayload(q, imgsFor.get(q.id) || [])) }, extra);
  if (overlay) {
    const miss = Object.assign({}, COMMON.sharedGaps, { items: 0 });
    for (const it of payload.items) {
      const t = overlay.items && overlay.items[it.id];
      if (!t) { miss.items++; continue; }
      if (t.s) it.s = t.s;
      if (t.e) it.e = t.e;
      if (t.o) for (const o of it.o) if (t.o[o.v]) o.x = t.o[o.v];
      if (t.bl) it.bl = t.bl;
      if (t.tg) it.tg = t.tg;
    }
    // The footer is injected as HTML and counts THIS file's items, so its {tokens}
    // are substituted here, per file, not once for the batch.
    const vars = {
      built: payload.built, n: payload.items.length, total: payload.bankTotal,
      bankTotal: payload.bankTotal, dropped: payload.dropped, vendor: payload.vendor,
      pass: payload.exam.pass ?? "", scale: payload.exam.scale ?? "",
    };
    let foot = String((overlay.html && overlay.html.foot) || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    if (foot && overlay.html && overlay.html.note) foot = foot + " " + overlay.html.note;
    payload.html = foot ? { foot, note: (overlay.html && overlay.html.note) || "" } : (overlay.html || {});
    const gaps = Object.entries(miss).filter(([, v]) => v > 0).map(([k, v]) => k + ":" + v).join(" ") || "none";
    console.log(`${fileName} [${lang}] — content gaps: ${gaps}`);
  }

  const html = shell
    .replace("@@CSS@@", () => css)
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replaceAll("@@CERT@@", payload.cert)
    .replaceAll("@@TITLE@@", payload.title)
    .replace("@@DATA@@", () => "const DATA = " + dataLiteral(payload) + ";")
    .replace("@@APP@@", () => app.replace(/\n+$/, ""))
    .trimEnd() + "\n";

  for (const token of ["@@CSS@@", "@@CERT@@", "@@TITLE@@", "@@DATA@@", "@@APP@@"]) {
    if (html.includes(token)) throw new Error("build_coach: unreplaced token " + token + " in the shell");
  }
  // Guard: the emitted page is still one big string, so parse its <script> before
  // writing. A syntax error must fail the build instead of shipping a blank page.
  {
    const open = html.indexOf("<script>");
    const close = html.lastIndexOf("</script>");
    if (open < 0 || close < 0) throw new Error("build_coach: no <script> block found");
    try { new Function(html.slice(open + 8, close)); }
    catch (e) { throw new Error("build_coach: generated script has a syntax error -> " + e.message); }
  }
  const outFile = path.join(outDir, fileName);
  fs.writeFileSync(outFile, html, "utf8");
  const kb = Math.round(fs.statSync(outFile).size / 1024);
  console.log("  items: " + payload.items.length + " (dropped " + dropped + ") · nodes: " + nodes.length + " · theory sections: " + Object.keys(sections).length + " · priming blocks: " + primeBlocks);
  console.log("  wrote " + outFile + " (" + kb + " KB)");
  return { file: fileName, items: payload.items.length, kb, hasImages: list.some((q) => (imgsFor.get(q.id) || []).length) };
}

/* ── one file, or two when the bank needs pictures ──────────────────── */
/* Default: the daily page (text items) plus a companion for the picture items,
 * so the page the learner opens every day stays small. `--combined` instead puts
 * every item in one file — the same content the console serves — named
 * <CERT>-coach.full[.lang].html so it never overwrites the split pair. */
const suffix = lang === "en" ? "" : "." + lang;
const combined = argv.includes("--combined");
const mainName = cert + "-coach" + (combined ? ".full" : "") + suffix + ".html";
const exhibitsName = cert + "-coach.exhibits" + suffix + ".html";
const emitted = [];
if (combined) {
  emitted.push(emit(usable, mainName));
} else {
  emitted.push(emit(textItems, mainName, pictureItems.length ? { companion: { file: exhibitsName, count: pictureItems.length } } : {}));
  if (pictureItems.length) {
    emitted.push(emit(pictureItems, exhibitsName, { companionOf: mainName, storeSuffix: ".exhibits" }));
  }
}
if (process.env.CERT_COACH_BUILD_JSON) fs.writeFileSync(process.env.CERT_COACH_BUILD_JSON, JSON.stringify(emitted, null, 2) + "\n", "utf8");
