#!/usr/bin/env node
/**
 * translate_draft.mjs — draft a translation of one cert's study material.
 *
 * WHAT IT PRODUCES, AND WHAT IT DOES NOT.
 * It writes <CERT>/i18n/<lang>.json: a DRAFT overlay that engine/scripts/build_coach.mjs
 * merges (with --lang <code>) so the standalone can be built in another language.
 * `origen: ai`, and the file says so: a machine draft is reviewable material, never
 * a certification of meaning. Nothing here touches bank.json, dag.json or theory.md.
 *
 * Where the work runs: the MSI's Ollama by default (SOUL, "Background and bulk
 * work"); --provider openrouter uses OPENROUTER_API_KEY when the MSI is not there.
 * Either way the model drafts and a human reviews.
 *
 * Re-runnable: an existing overlay is read first and its entries are KEPT unless
 * --redo is passed, so a run that dies half-way continues where it stopped and a
 * later run only fills the gaps.
 *
 * Usage:
 *   node engine/tools/authoring/translate_draft.mjs PL300 --lang es
 *   node engine/tools/authoring/translate_draft.mjs PL300 --lang es --provider openrouter --model <id>
 *   node engine/tools/authoring/translate_draft.mjs PL300 --lang es --part ui,domains,nodes
 *   node engine/tools/authoring/translate_draft.mjs PL300 --lang es --limit 5 --dry-run
 *
 * Parts: ui, html, domains, nodes, prime, theory, items (default: all).
 */
import fs from "node:fs";
import path from "node:path";
import { buildPrime } from "../../scripts/build_prime.mjs";

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const has = (n) => argv.includes("--" + n);
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));

const cert = String(positional[0] || "").toUpperCase();
if (!cert) { console.error("usage: translate_draft.mjs <CERT> --lang es [--provider msi|openrouter] [--model id] [--part ui,items] [--limit N] [--redo] [--dry-run]"); process.exit(1); }
const lang = String(flag("lang", "es")).toLowerCase();
const provider = String(flag("provider", "msi")).toLowerCase();
const MSI_BASE = process.env.MSI_OLLAMA || "http://100.113.248.17:11434";
const model = flag("model", provider === "msi" ? "qwen3.5:9b-64k" : "deepseek/deepseek-v4-flash");
const parts = new Set(String(flag("part", "ui,html,domains,nodes,prime,theory,items")).split(",").map((s) => s.trim()).filter(Boolean));
const limit = Number(flag("limit", 0)) || 0;
const redo = has("redo");
const dry = has("dry-run");

const dir = path.join(process.cwd(), cert);
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const readText = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");

/* ── the English source material, selected exactly as build_coach does ── */
const meta = read(path.join(dir, "cert_meta.json"));
const dag = read(path.join(dir, "dag.json"));
const rawBank = read(path.join(dir, "bank.json"));
const bank = Array.isArray(rawBank) ? rawBank : Object.values(rawBank);
const theoryMd = fs.existsSync(path.join(dir, "theory.md")) ? readText(path.join(dir, "theory.md")) : "";
const primingMd = fs.existsSync(path.join(dir, "priming.md")) ? readText(path.join(dir, "priming.md")) : "";
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
/* The SAME selection build_coach uses, exhibit images included — otherwise the
 * overlay is keyed against items the page does not carry, and compilePrime()'s
 * per-node rules would not line up with the ones the build emits. */
const hasLocalImage = (q) => {
  const assets = q.assets || [];
  if (!assets.length) return true;
  return assets.some((a) => fs.existsSync(path.join(dir, "vision_assets", q.id, path.basename(String(a)))));
};
const items = bank.filter((q) => q.gradeable && verified(q) && hasLocalImage(q));
const sections = {};
for (const part of theoryMd.split(/^### /m).slice(1)) {
  const nl = part.indexOf("\n");
  const anchor = part.slice(0, nl).trim().split(/\s+[\u2014\u2013]\s+/)[0].trim();
  sections[anchor] = part.slice(nl + 1).trim();
}
const prime = buildPrime({ items, nodes: dag.nodes || [], primingMd });
const TYPE = (q) => { const t = String(q.type || ""); if (["dropdown", "build-list", "drag-drop", "hot-area", "active-screen", "yes_no_table"].includes(t)) return t; return (q.answer || []).length > 1 || q.multi === true ? "multi" : "mcq"; };

/* ── the user-visible interface strings (the seam is t()/localize() in the client):
 *    exact strings, and rules for sentences that carry numbers ───────────── */
const UI_EXACT = [
  "— select —", "— match —",
  "Put the steps in the correct order with the arrows.",
  "Click the correct area of the diagram.",
  "Click the controls in the order you would use them.",
  "You worked on this earlier today.",
  "Map", "Priming", "Probe", "Practice", "Theory", "Test",
  "no questions yet", "calibrate any time",
  "The map — what this exam is made of",
  "Every scored area with its blueprint weight and every concept the bank covers, foundations first. Grey means untouched; click any topic for its theory and a drill.",
  "Readiness", "blueprint-weighted accuracy, attempted items only", "Coverage", "Retention",
  "Calibrate — 20 questions", "Timed test",
  "Your progress — this file",
  "It lives in this browser's local storage, keyed to this certification. A newer build opened with the same filename in the same folder keeps it; if the file moves or you switch browser, carry it with Save / Load below.",
  "Save my progress…", "Load progress…", "Reset my progress",
  "Clear everything this file remembers on this browser?",
  "Priming — what to expect before you're asked",
  "The shape of the exam first, then the discriminators each area uses — so the probe reads as patterns, not surprises. Read it once at the start; reopen it any time from the ribbon.",
  "The shape of the exam",
  "What this area covers follows the official skill list; the rules below come from its verified questions.",
  "No compiled rules yet for this area — it still gets probed.",
  "How this screen is built: the area intros are authored once per certification (from the official skills outline); the rules are compiled automatically from the verified questions' own explanations. Nothing is generated at run time.",
  "Calibration probe — 20 questions, all on one page",
  "Every area of the exam gets questions, so the run reads a floor and a ceiling per area. Unseen questions come first; run it whenever you want a fresh read. It takes about 20–30 minutes — starting is deliberate.",
  "Each answer reveals its discriminators right there: the tell, why the other options lose, and the rule. Miss one and the topic's theory opens below it. Answers count as real attempts.",
  "Start the probe", "Back to the map", "Finish & calibrate",
  "Leave the probe? Answered questions are already saved as attempts.",
  "select all that apply", "one answer", "Check answer", "I don't know",
  "Correct", "Incorrect", "Marked as \u201cI don't know\u201d",
  "Read the theory", "Drill this topic", "Calibration result",
  "Section", "Correct", "Score", "Calibrate again",
  "Same topic", "Anywhere",
  "Drawn once, without repeats. Move back and forth and change answers until you finish; feedback comes at the end.",
  "← Previous", "Next →", "Finish & score", "Your result", "New test",
  "Select every correct option — partial credit does not exist on the real exam.",
];
const UI_RULES = [
  ["^Question (\\d+) of (\\d+) · (.+)$", "Pregunta $1 de $2 · $3"],
  ["^(\\d+) of (\\d+) questions seen$", "$1 de $2 preguntas vistas"],
  ["^(\\d+) of (\\d+) seen$", "$1 de $2 vistas"],
  ["^(\\d+)% right$", "$1% acertadas"],
  ["^(\\d+) due$", "$1 pendientes"],
  ["^(\\d+)% of scored content · (\\d+)/(\\d+) seen$", "$1% del contenido puntuable · $2/$3 vistas"],
  ["^(\\d+) verified questions · (\\d+) theory sections · pass mark (\\d+)/(\\d+) \\(scaled\\)$", "$1 preguntas verificadas · $2 secciones de teoría · nota de aprobado $3/$4 (escalada)"],
  ["^(\\d+) verified questions · (\\d+) theory sections · no published pass mark$", "$1 preguntas verificadas · $2 secciones de teoría · sin nota de aprobado publicada"],
  ["^(\\d+) still right after (\\d+)\\+ days$", "$1 siguen correctas tras $2+ días"],
  ["^no re-tests after (\\d+)\\+ days yet$", "aún no hay repasos tras $1+ días"],
  ["^last: (\\S+) · (\\d+)/(\\d+)$", "última: $1 · $2/$3"],
  ["^Probe history: ", "Historial de calibración: "],
  ["^Target: readiness ≥ (\\d+)% and coverage ≥ (\\d+)%\\. Readiness under low coverage is a floor, not a forecast\\.$", "Objetivo: preparación ≥ $1% y cobertura ≥ $2%. La preparación con cobertura baja es un suelo, no una previsión."],
  ["^Test locked until (\\d+)% coverage$", "Test bloqueado hasta $1% de cobertura"],
  ["^Locked until (\\d+)% coverage$", "Bloqueado hasta $1% de cobertura"],
  ["^The test unlocks at (\\d+)% coverage — (\\d+) of (\\d+) questions seen so far\\.$", "El test se desbloquea al $1% de cobertura — $2 de $3 preguntas vistas hasta ahora."],
  ["^Probe · (\\d+) of (\\d+) answered$", "Calibración · $1 de $2 respondidas"],
  ["^You answered (\\d+) of (\\d+) — finish anyway\\?$", "Has respondido $1 de $2 — ¿terminar igualmente?"],
  ["^(\\d+) questions$", "$1 preguntas"],
  ["^Time scales with length: a full test is (\\d+) questions in (\\d+) minutes\\.$", "El tiempo escala con la longitud: un test completo son $1 preguntas en $2 minutos."],
  ["^(\\d+) of (\\d+) correct\\. This is a map of where you are — the misses are the useful part\\.$", "$1 de $2 correctas. Esto es un mapa de dónde estás — los fallos son la parte útil."],
  ["^(\\d+) of (\\d+) correct( · time ran out)?\\. A raw percentage; the official score is scaled and cannot be reproduced exactly\\.$", "$1 de $2 correctas$3. Un porcentaje bruto; la nota oficial es escalada y no se puede reproducir exactamente."],
  ["^What missed \\((\\d+)\\)$", "Lo que fallaste ($1)"],
  ["^What you missed \\((\\d+)\\)$", "Lo que fallaste ($1)"],
  ["^Your progress carried over from build (.+) — nothing was lost\\. This build reads the same storage and migrates older data forward\\.$", "Tu progreso viene de la build $1 — no se ha perdido nada. Esta build lee el mismo almacenamiento y migra los datos anteriores."],
  ["^(.+) — discriminators to expect$", "$1 — discriminadores que esperar"],
  ["^All (\\d+) concept sections, each citing the official documentation the coach verified against\\.$", "Las $1 secciones de conceptos, cada una citando la documentación oficial contra la que se verificó."],
  ["^(.+) is ([\\d.–\\-]+%?) of the scored content, and this topic is one of the tasks it tests\\.$", "$1 es el $2 del contenido puntuable, y este tema es una de las tareas que evalúa."],
  ["^Loaded (\\d+) question record\\(s\\)\\.(.*)$", "Cargados $1 registros de pregunta.$2"],
  ["^That file could not be read as a progress export: ", "Ese archivo no se pudo leer como exportación de progreso: "],
  ["^Answer: ", "Respuesta: "],
  ["^Source: ", "Fuente: "],
  ["^Correct: ", "Correcta: "],
  ["^Theory — ", "Teoría — "],
  ["^Order: ", "Orden: "],
  ["^Why the exam asks this: $", "Por qué el examen pregunta esto: "],
  ["^last seen ", "visto por última vez "],
  ["(\\d+) days? ago", "hace $1 días"],
  [" — got it right", " — acertaste"],
  [" — missed it", " — fallaste"],
  ["^earlier today", "hoy"],
];
const FOOT_EN = "footer block (see export/coach/app-views.js)";

/* ── the model call ─────────────────────────────────────────────────── */
const TIMEOUT_MS = Number(flag("timeout", 240_000)) || 240_000;
async function callModel(systemRule, userText) {
  if (dry) { console.log("[dry-run]\n" + systemRule + "\n---\n" + userText.slice(0, 400) + "\n"); return "(dry)"; }
  const prompt = systemRule + "\n\n" + userText;
  if (provider === "openrouter") {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new Error("OPENROUTER_API_KEY is not set (see SOUL: MSI first, cheapest OpenRouter key second)");
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + key },
      body: JSON.stringify({ model, temperature: 0, max_tokens: 8000, response_format: { type: "json_object" }, messages: [{ role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = await res.json();
    return String(j.choices?.[0]?.message?.content ?? "");
  }
  const res = await fetch(`${MSI_BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, stream: false, think: false, options: { temperature: 0, num_predict: 8000 }, messages: [{ role: "user", content: prompt }] }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json();
  return String(j?.message?.content ?? j?.response ?? "");
}
const jsonOf = (text) => {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("no JSON in the reply: " + text.slice(0, 200));
  return JSON.parse(text.slice(a, b + 1));
};

const RULE = "You are a professional technical translator. Translate Microsoft certification study material from English into neutral Spanish (Spain). "
  + "Keep product, service and function names in English (Power BI, DAX, Power Query, Fabric, column and table names, DAX function names). "
  + "Preserve the meaning exactly: never fix, extend or explain the content, and never answer the question. "
  + "Keep every placeholder token such as $1, $2, $3 untouched, and keep any literal backslash sequences untouched. "
  + "Return ONLY a JSON object, no prose.";

/* ── the overlay, merged over whatever a previous run left ──────────── */
const outPath = path.join(dir, "i18n", lang + ".json");
let out = fs.existsSync(outPath) && !redo
  ? JSON.parse(fs.readFileSync(outPath, "utf8"))
  : { origen: "ai", note: "DRAFT translation written by a model. Not reviewed by a human: it may be wrong, and nothing here may enter bank.json or set a verification status.", cert, lang, model, provider, at: null, ui: {}, uiRules: [], html: {}, domains: {}, nodes: {}, prime: { intros: {}, nodes: {} }, theory: {}, items: {} };
out.cert = cert; out.lang = lang; out.model = model; out.provider = provider; out.at = new Date().toISOString();
const keep = (obj, k) => obj[k] != null && obj[k] !== "";
/* Saved after every unit of work: a long run against a remote model must not lose
 * an hour of translation because the last call died. */
const saveOut = () => { fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n", "utf8"); };

let calls = 0, failed = 0;
async function translateTexts(texts) {
  const got = await callModel(RULE, 'Translate each string of this JSON array into Spanish. Return {"out":[...]} with the SAME length and the SAME order, one translated string per input.\n\n' + JSON.stringify(texts));
  const m = jsonOf(got);
  const arr = Array.isArray(m) ? m : m.out;
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error(`expected ${texts.length} strings, got ${Array.isArray(arr) ? arr.length : "none"}`);
  return arr.map(String);
}
async function batch(map, entries, size) {
  // A failed chunk is split in half and retried, down to single strings: one long
  // reply that truncates must cost one string, not the whole block. A cert with a
  // 849-item bank exposed this — PL300's 356 items never hit the cap.
  const run = async (slice) => {
    if (!slice.length) return 0;
    calls++;
    try {
      const got = await translateTexts(slice.map(([, v]) => v));
      slice.forEach(([k], j) => { map[k] = got[j]; });
      saveOut();
      return slice.length;
    } catch (e) {
      if (slice.length === 1) { failed++; console.log(`  ! ${slice[0][0]}: ${e.message}`); return 0; }
      const mid = Math.ceil(slice.length / 2);
      return (await run(slice.slice(0, mid))) + (await run(slice.slice(mid)));
    }
  };
  for (let i = 0; i < entries.length; i += size) {
    const slice = entries.slice(i, i + size).filter(([k]) => !keep(map, k));
    if (!slice.length) continue;
    const before = Object.keys(map).length;
    await run(slice);
    console.log(`  ${Math.min(i + size, entries.length)}/${entries.length}${Object.keys(map).length === before ? " (no progress)" : ""}`);
  }
}

/* ── ui ─────────────────────────────────────────────────────────────── */
if (parts.has("ui")) {
  console.log("ui — exact strings + rules");
  // In batches: one 64-string request invites a truncated reply, and a truncated
  // reply costs the whole block.
  await batch(out.ui, UI_EXACT.map((s) => [s, s]), 16);
  if (!out.uiRules.length) {
    // Chunked: 60 rules in one reply truncates on a local model (measured on
    // SAPC03, 2026-12-10 — the single call kept failing with "no JSON").
    const merged = [];
    let ok = true;
    for (let i = 0; i < UI_RULES.length; i += 12) {
      const chunk = UI_RULES.slice(i, i + 12);
      calls++;
      try {
        const got = await callModel(RULE, 'Translate the second element of each [regex, replacement] pair in this JSON array into Spanish. Leave the regex untouched and leave every $1..$9 placeholder untouched. Return {"rules":[[regex,replacement],...]} with the SAME length and order.\n\n' + JSON.stringify(chunk));
        const m = jsonOf(got);
        const arr = Array.isArray(m) ? m : m.rules;
        if (!Array.isArray(arr) || arr.length !== chunk.length) throw new Error("expected " + chunk.length + ", got " + (Array.isArray(arr) ? arr.length : "none"));
        chunk.forEach((r, j) => merged.push([r[0], String(arr[j][1])]));
      } catch (e) { ok = false; failed++; console.log("  ! rules chunk at " + i + ": " + e.message); }
    }
    if (ok && merged.length === UI_RULES.length) { out.uiRules = merged; saveOut(); }
  }
  console.log(`  ui ${Object.keys(out.ui).length}/${UI_EXACT.length} · rules ${out.uiRules.length}/${UI_RULES.length}`);
}

/* ── html block: the footer ─────────────────────────────────────────── */
if (parts.has("html")) {
  const FOOT = readText(path.join(process.cwd(), "export", "coach", "app.js")).length ? null : null;
  const footEn = [
    "Built {built} from a verified bank: {n} of {total} items are gradeable here — only answers confirmed against official documentation are included, and {dropped} were left out because they depend on an exhibit image this file does not carry.",
    "<b>The answers and the theory are inside this file.</b> Anyone can read them with a text editor, so treat it as a study coach and calibration tool, not a proctored exam.",
    "Your progress lives in this browser's local storage under one stable key per certification; newer builds read it and migrate older data forward — open a new build with the <b>same filename in the same folder</b> and nothing is lost.",
    "If the file moves or you switch browser, use <b>Save my progress…</b> / <b>Load progress…</b> on the Map.",
    "Readiness is blueprint-weighted accuracy over the questions you have attempted (domains you have not touched are excluded and the rest renormalised), and coverage is attempted ÷ total.",
    "The official pass mark is a scaled score; a raw percentage cannot reproduce it.",
  ].join(" ");
  if (!keep(out.html, "foot")) {
    console.log("html — footer");
    calls++;
    try {
      const got = await callModel(RULE, 'Translate this footer into Spanish. Keep the HTML tags (<b>, <br>) exactly where they are, keep every {token} placeholder untouched, and keep the file name reference. Return {"text":"..."}.\n\n' + footEn);
      const t = jsonOf(got).text;
      if (t) out.html.foot = String(t);
    } catch (e) { failed++; console.log("  ! foot: " + e.message); }
  }
}

/* ── domains, nodes ─────────────────────────────────────────────────── */
if (parts.has("domains")) {
  const entries = (meta.domains || []).map((d) => [d.id, String(d.name || d.id)]);
  console.log("domains — " + entries.length);
  await batch(out.domains, entries, 8);
}
if (parts.has("nodes")) {
  const nodes = (dag.nodes || []).slice(0, limit || undefined);
  const pairs = [];
  for (const n of nodes) {
    if (n.title) pairs.push([n.id + "\u0000t", String(n.title)]);
    if (n.summary) pairs.push([n.id + "\u0000s", String(n.summary).slice(0, 240)]);
  }
  console.log("nodes — " + nodes.length);
  const tmp = {};
  await batch(tmp, pairs, 10);
  for (const [k, v] of Object.entries(tmp)) {
    const [id, field] = k.split("\u0000");
    out.nodes[id] = out.nodes[id] || {};
    out.nodes[id][field] = v;
  }
}

/* ── priming (domain intros + the discriminator blocks compiled from explanations) ──── */
if (parts.has("prime")) {
  const intros = Object.entries(prime.intros || {});
  console.log("prime — intros " + intros.length);
  await batch(out.prime.intros, intros, 4);
  // Blocks: each block is { d: discriminator, c: [confusors] }. Translate both halves and
  // reassemble by position (the overlay must line up 1:1 with the compiled English blocks).
  const pairs = [];
  for (const [nid, b] of Object.entries(prime.nodes || {})) {
    (b.groups || []).forEach((g, gi) => {
      pairs.push([nid + "\u0000d" + gi, String(g.d)]);
      (g.c || []).forEach((c, ci) => pairs.push([nid + "\u0000c" + gi + "_" + ci, String(c)]));
    });
  }
  console.log("prime — blocks " + pairs.length);
  const tmp = {};
  await batch(tmp, pairs, 8);
  for (const [nid, b] of Object.entries(prime.nodes || {})) {
    const groups = (b.groups || []).map((g, gi) => ({
      d: tmp[nid + "\u0000d" + gi] || g.d,
      c: (g.c || []).map((c, ci) => tmp[nid + "\u0000c" + gi + "_" + ci] || c),
    }));
    if (groups.length) out.prime.nodes[nid] = { groups };
  }
}

/* ── theory ─────────────────────────────────────────────────────────── */
if (parts.has("theory")) {
  const secs = Object.entries(sections);
  console.log("theory — " + secs.length + " sections");
  for (const [anchor, body] of secs.slice(0, limit || undefined)) {
    if (keep(out.theory, anchor)) continue;
    calls++;
    try {
      const chunks = [];
      for (let i = 0; i < body.length; i += 3000) chunks.push(body.slice(i, i + 3000));
      const partsEs = [];
      for (const c of chunks) {
        const got = await callModel(RULE, 'Translate this markdown section into Spanish. Keep markdown syntax, headings, tables, links and inline code exactly. Keep product and function names in English. Return {"text":"..."}.\n\n' + c);
        partsEs.push(String(jsonOf(got).text ?? ""));
      }
      out.theory[anchor] = partsEs.join("");
      saveOut();
      console.log(`  ${anchor}`);
    } catch (e) { failed++; console.log(`  ! ${anchor}: ${e.message}`); }
  }
}

/* ── items ──────────────────────────────────────────────────────────── */
if (parts.has("items")) {
  console.log("items — " + items.length);
  let done = 0;
  for (const q of items.slice(0, limit || undefined)) {
    if (keep(out.items, q.id) && out.items[q.id].s) { done++; continue; }
    const src = { stem: String(q.stem || ""), options: (q.options || []).map((o) => ({ v: String(o.value), x: String(o.text || "") })), explanation: String(q.explanation || "") };
    const ask = 'Translate this multiple-choice certification item into Spanish (the STEM and the option texts and the EXPLANATION). Keep product, service, function, table/column names and any code in English. Never change or fix the meaning, and never reveal or change which option is correct. Return {"stem":"...","options":[{"v":"A","x":"..."}],"explanation":"..."} with the same options in the same order and the same "v" values.\n\n' + JSON.stringify(src);
    for (let attempt = 1; attempt <= 2; attempt++) {
      calls++;
      try {
        const m = jsonOf(await callModel(RULE, ask));
        out.items[q.id] = { s: String(m.stem || ""), o: Object.fromEntries((m.options || []).map((o) => [String(o.v), String(o.x)])), e: String(m.explanation || "") };
        saveOut();
        done++;
        if (done % 10 === 0) console.log(`  ${done}/${items.length}`);
        break;
      } catch (e) {
        if (attempt === 2) { failed++; console.log(`  ! ${q.id}: ${e.message}`); }
      }
    }
  }
  console.log(`  items ${Object.keys(out.items).length}/${items.length}`);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`\nwrote ${path.relative(process.cwd(), outPath)} — ${calls} model call(s), ${failed} failed.`);
console.log(`  ui ${Object.keys(out.ui).length} · rules ${out.uiRules.length} · domains ${Object.keys(out.domains).length} · nodes ${Object.keys(out.nodes).length} · prime ${Object.keys(out.prime.intros).length}+${Object.keys(out.prime.nodes).length} · theory ${Object.keys(out.theory).length} · items ${Object.keys(out.items).length}`);
console.log("  Nothing in bank.json/dag.json/theory.md was touched. Review before teaching from it.");
