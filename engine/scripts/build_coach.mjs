#!/usr/bin/env node
/**
 * build_coach.mjs — one self-contained HTML file that behaves like the coach,
 * not just a quiz: probe → path (readiness + coverage + weakest nodes) →
 * practice with spaced repetition → timed test, plus the theory embedded.
 *
 * No server, no Node, no network. State lives in localStorage.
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

const cert = String(process.argv[2] || "DP600").toUpperCase();
const outDir = process.argv[3] || path.join(process.cwd(), "dist");
const dir = path.join(process.cwd(), cert);
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");

const meta = JSON.parse(read(path.join(dir, "cert_meta.json")));
const dag = JSON.parse(read(path.join(dir, "dag.json")));
const rawBank = JSON.parse(read(path.join(dir, "bank.json")));
const bank = Array.isArray(rawBank) ? rawBank : Object.values(rawBank);
const theoryMd = fs.existsSync(path.join(dir, "theory.md")) ? read(path.join(dir, "theory.md")) : "";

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
  target: { readiness: 0.85, coverage: 0.8 },
  built: new Date().toISOString().slice(0, 10),
  dropped,
  bankTotal: bank.length,
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${payload.cert} — coach</title>
<style>
:root{--bg:#f7f4ee;--surface:#fffdf8;--ink:#242019;--ink2:#5c5446;--ink3:#8b8272;--rule:#e2dccf;--accent:#2f5d8a;--good:#1f7a5c;--bad:#b4402f;--warn:#8a6a1f}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:920px;margin:0 auto;padding:22px 18px 60px}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;justify-content:space-between;border-bottom:1px solid var(--rule);padding-bottom:12px;margin-bottom:16px}
h1{font-size:19px;margin:0}
.meta{color:var(--ink3);font-size:12px}
.tabs{display:flex;gap:6px;flex-wrap:wrap}
.tabs button{border:1px solid var(--rule);background:var(--surface);color:var(--ink2);padding:7px 13px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer}
.tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.tabs button.off{opacity:.45;cursor:not-allowed}
.card{background:var(--surface);border:1px solid var(--rule);border-radius:14px;padding:20px;margin-bottom:14px;box-shadow:0 1px 2px rgba(60,45,20,.05)}
h2{font-size:16px;margin:0 0 10px}
h3{font-size:14px;margin:18px 0 6px}
p.lead{color:var(--ink2);margin:0 0 12px}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
button.primary{background:var(--accent);border:1px solid var(--accent);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer}
button.ghost{background:var(--surface);border:1px solid var(--rule);color:var(--ink2);padding:9px 15px;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:6px 0 14px}
.stat{border:1px solid var(--rule);border-radius:12px;padding:12px 14px;background:#fff}
.stat .k{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink3)}
.stat .v{font-size:26px;font-weight:800;margin-top:2px}
.stat .h{font-size:11px;color:var(--ink3);margin-top:2px}
.bar{height:7px;border-radius:4px;background:#eee6d8;overflow:hidden;margin-top:6px}
.bar i{display:block;height:100%;background:var(--accent)}
.bar i.ok{background:var(--good)}
table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13px}
th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--rule)}
th{color:var(--ink3);font-size:11px;text-transform:uppercase;letter-spacing:.05em}
td.num{font-variant-numeric:tabular-nums}
.qhead{display:flex;justify-content:space-between;gap:10px;color:var(--ink3);font-size:12px;margin-bottom:10px;font-variant-numeric:tabular-nums}
.stem{font-size:16.5px;line-height:1.5;margin:0 0 14px;white-space:pre-wrap}
.opt{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:var(--surface);border:1px solid var(--rule);border-radius:11px;padding:11px 13px;margin-bottom:8px;cursor:pointer;font-size:14px;color:var(--ink)}
.opt:hover{border-color:var(--ink3)}
.opt.sel{border-color:var(--accent);background:#eef4fa}
.opt.right{border-color:var(--good);background:#e9f5ef}
.opt.wrong{border-color:var(--bad);background:#fdeeeb}
.opt .k{font-weight:800;color:var(--ink3);min-width:16px}
.opt .x{flex:1;white-space:pre-wrap}
.opt .x.code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;line-height:1.5}
.verdict{font-weight:800;margin:14px 0 6px}
.verdict.good{color:var(--good)}.verdict.bad{color:var(--bad)}
.expl{color:var(--ink2);white-space:pre-wrap}
a.src,a{color:var(--accent)}
select.sel{border:1px solid var(--rule);background:#fff;color:var(--ink);border-radius:8px;padding:5px 8px;font-size:14px;margin:0 4px}
.blist{margin:6px 0 12px}
.brow{display:flex;align-items:center;gap:8px;border:1px solid var(--rule);border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fff}
.brow .x{flex:1}
.brow .grip{font-weight:800;color:var(--ink3);min-width:14px}
button.mv{border:1px solid var(--rule);background:var(--surface);border-radius:7px;width:26px;height:26px;font-size:11px;cursor:pointer;color:var(--ink2)}
button.mv:disabled{opacity:.35;cursor:not-allowed}
.svg-frame{border:1px solid var(--rule);border-radius:12px;padding:8px;background:#fff;margin:6px 0 10px}
.svg-frame svg{max-width:100%;height:auto;display:block}
.svg-frame [data-area],.svg-frame [data-action]{cursor:pointer}
.svg-frame [data-area].picked,.svg-frame [data-action].picked{outline:3px solid var(--accent);outline-offset:-3px}
.svg-frame [data-action][data-step]::after{content:attr(data-step)}
.pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:6px;margin-top:16px}
.pal button{height:32px;border:1px solid var(--rule);background:var(--surface);border-radius:8px;font-size:12px;font-weight:700;color:var(--ink2);cursor:pointer}
.pal button.cur{background:var(--accent);border-color:var(--accent);color:#fff}
.pal button.ans{background:#dff0e8;border-color:var(--good);color:#17523d}
.big{font-size:34px;font-weight:800;margin:6px 0 0}
.note{color:var(--ink3);font-size:12px;margin-top:10px}
.miss{border-top:1px solid var(--rule);padding-top:14px;margin-top:14px}
.pill{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:#eee6d8;color:var(--ink2)}
.pill.good{background:#dff0e8;color:#17523d}.pill.bad{background:#fdeeeb;color:#8d2d20}.pill.warn{background:#fdf2d8;color:#7a5a12}
.theory h4{font-size:13.5px;margin:16px 0 6px}
.theory p{margin:0 0 10px}
.theory ul{margin:0 0 10px 18px;padding:0}
.theory li{margin:0 0 5px}
.theory code{background:#efe9dc;border-radius:4px;padding:0 4px;font-size:12.5px}
.theory table{margin:10px 0}
.theory blockquote{border-left:3px solid var(--rule);margin:10px 0;padding-left:12px;color:var(--ink2)}
.nodebtn{display:block;width:100%;text-align:left;background:var(--surface);border:1px solid var(--rule);border-radius:10px;padding:9px 12px;margin-bottom:6px;font-size:13px;cursor:pointer;color:var(--ink)}
.nodebtn.sel{border-color:var(--accent);background:#eef4fa}
footer{margin-top:26px;color:var(--ink3);font-size:11.5px;line-height:1.6;border-top:1px solid var(--rule);padding-top:12px}
kbd{background:#efe9dc;border:1px solid var(--rule);border-bottom-width:2px;border-radius:5px;padding:0 5px;font-size:11px}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${payload.cert} — ${payload.title}</h1>
      <div class="meta" id="metaLine"></div>
    </div>
    <div class="tabs" id="tabs"></div>
  </header>
  <main id="main"></main>
  <footer id="foot"></footer>
</div>
<script>
const DATA = ${JSON.stringify(payload)};
const $ = (s, r = document) => r.querySelector(s);
const el = (t, cls, txt) => { const n = document.createElement(t); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const KEY = "cc_" + DATA.cert + "_coach_v1";
const clone = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const DAY = 86400000;
const domName = (id) => DATA.domains.find((d) => d.id === id)?.name || id;
const domOf = (id) => DATA.domains.find((d) => d.id === id);
const nodeOf = (id) => DATA.nodes.find((n) => n.id === id);
const byId = new Map(DATA.items.map((q) => [q.id, q]));
const withOrder = (it) => Object.assign({}, it, { o: shuffle(it.o) });

/* ── state ─────────────────────────────────────────────────────────── */
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && raw.items) return raw;
  } catch {}
  return { items: {}, probe: { done: false, answered: 0, at: null }, runs: [] };
}
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const rec = (id) => S.items[id] || (S.items[id] = { box: 0, attempts: 0, correct: 0, wrong: 0, due: null, last: null, seen: null });
const INTERVALS = { 0: 1, 1: 1, 2: 3, 3: 14 };

const ORDERED = ["build-list", "drag-drop", "dropdown", "active-screen"];
function grade(it, sel) {
  if (ORDERED.includes(it.t)) {
    return sel.length === it.a.length && sel.every((v, i) => v === it.a[i]);
  }
  const a = sel.slice().sort(), k = it.a.slice().sort();
  return a.length === k.length && a.every((v, i) => v === k[i]);
}
const isInteractive = (it) => ORDERED.includes(it.t) || it.t === "hot-area";
/** Initial selection for a question instance (build-list starts shuffled). */
function initialSel(it) {
  if (it.t === "build-list") return shuffle(it.o.map((o) => o.v));
  if (it.t === "dropdown") return it.bl ? new Array(it.bl.length).fill("") : [""];
  if (it.t === "drag-drop") return it.o.map(() => "");
  return []; // hot-area, active-screen
}
/** Human label for an answer value (build-list answers are keys like "A"). */
function labelFor(it, v) {
  const hit = it.o.find((o) => o.v === v)
    || (it.bl || []).flat().find((o) => o.v === v)
    || (it.tg || []).find((o) => o.v === v);
  return hit ? (hit.x || hit.v) : v;
}
function answerText(it) { return (it.a || []).map((v) => labelFor(it, v)).join(", "); }
function isComplete(it, sel) {
  if (it.t === "build-list") return sel.length === it.o.length && sel.length > 0;
  if (it.t === "hot-area") return sel.length === 1;
  if (it.t === "active-screen") return sel.length > 0;
  return sel.length > 0 && sel.every((v) => v);
}
/** Render the answer area for any type. setSel receives the new selection. */
function renderAnswerArea(card, it, sel, setSel, locked, verdict) {
  const safeSvg = (raw) => String(raw || "")
    .replace(/<script[\\s\\S]*?<\\/script>/gi, "")
    .replace(/\\son\\w+\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)/gi, "")   // drop inline handlers
    .replace(/javascript:/gi, "");
  if (!isInteractive(it)) {
    it.o.forEach((o) => card.append(optionButton(o, sel.includes(o.v), () => {
      if (locked) return;
      let next;
      if (it.t === "multi") { next = sel.slice(); const i = next.indexOf(o.v); if (i >= 0) next.splice(i, 1); else next.push(o.v); }
      else next = [o.v];
      setSel(next);
    }, locked, verdict)));
    return;
  }
  if (it.t === "dropdown") {
    const wrap = el("div", "stem");
    const stem = it.s || "";
    const blanks = it.bl || [it.o];
    const re = /\\[(\\d+)\\]/g;
    let last = 0, m, bi = 0;
    const frag = document.createDocumentFragment();
    const addSelect = (choices, value, idx) => {
      const s2 = document.createElement("select");
      s2.className = "sel";
      const blank = document.createElement("option");
      blank.value = ""; blank.textContent = "— select —";
      s2.append(blank);
      choices.forEach((c) => { const o = document.createElement("option"); o.value = c.v; o.textContent = c.x || c.v; s2.append(o); });
      if (value) s2.value = value;
      s2.disabled = !!locked;
      s2.addEventListener("change", () => { const next = sel.slice(); next[idx] = s2.value; setSel(next); });
      frag.append(s2);
    };
    while ((m = re.exec(stem)) !== null) {
      if (m.index > last) frag.append(document.createTextNode(stem.slice(last, m.index)));
      addSelect(blanks[bi] || [], sel[bi] || "", bi);
      bi++; last = m.index + m[0].length;
    }
    if (!bi) { // no [n] placeholders: one menu at the end
      frag.append(document.createTextNode(stem));
      addSelect(blanks[0] || [], sel[0] || "", 0);
    } else if (last < stem.length) {
      frag.append(document.createTextNode(stem.slice(last)));
    }
    wrap.append(frag);
    card.append(wrap);
    return;
  }
  if (it.t === "build-list") {
    const list = el("div", "blist");
    sel.forEach((v, i) => {
      const row = el("div", "brow");
      const label = it.o.find((o) => o.v === v);
      row.append(el("span", "grip", String(i + 1)), el("span", "x", label ? label.x : v));
      const up = el("button", "mv", "▲"); up.type = "button"; up.disabled = locked || i === 0;
      up.addEventListener("click", () => { const n = sel.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; setSel(n); });
      const dn = el("button", "mv", "▼"); dn.type = "button"; dn.disabled = locked || i === sel.length - 1;
      dn.addEventListener("click", () => { const n = sel.slice(); [n[i + 1], n[i]] = [n[i], n[i + 1]]; setSel(n); });
      row.append(up, dn);
      list.append(row);
    });
    card.append(list);
    if (!locked) card.append(el("p", "note", "Put the steps in the correct order with the arrows."));
    return;
  }
  if (it.t === "drag-drop") {
    const list = el("div", "blist");
    it.o.forEach((row, i) => {
      const line = el("div", "brow");
      line.append(el("span", "x", row.x));
      const s2 = document.createElement("select");
      s2.className = "sel";
      const blank = document.createElement("option"); blank.value = ""; blank.textContent = "— match —"; s2.append(blank);
      (it.tg || []).forEach((t2) => { const o = document.createElement("option"); o.value = t2.v; o.textContent = t2.x || t2.v; s2.append(o); });
      if (sel[i]) s2.value = sel[i];
      s2.disabled = !!locked;
      s2.addEventListener("change", () => { const next = sel.slice(); next[i] = s2.value; setSel(next); });
      line.append(s2);
      list.append(line);
    });
    card.append(list);
    return;
  }
  if (it.t === "hot-area" || it.t === "active-screen") {
    const frame = el("div", "svg-frame");
    frame.innerHTML = safeSvg(it.svg);
    card.append(frame);
    const areas = it.t === "hot-area" ? "[data-area]" : "[data-action]";
    const nodes = [...frame.querySelectorAll(areas)];
    const paint = () => {
      nodes.forEach((n) => {
        const id = n.getAttribute("data-area") || n.getAttribute("data-action");
        n.classList.toggle("picked", sel.includes(id));
        if (it.t === "active-screen" && sel.includes(id)) {
          const idx = sel.indexOf(id) + 1;
          n.setAttribute("data-step", String(idx));
        } else n.removeAttribute("data-step");
      });
      const old = card.querySelector(".seq"); if (old) old.remove();
      if (it.t === "active-screen" && sel.length) {
        const seq = el("p", "note seq", "Order: " + sel.map((v, i) => (i + 1) + ". " + v).join("  →  "));
        card.append(seq);
      }
    };
    nodes.forEach((n) => {
      n.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (locked) return;
        const id = n.getAttribute("data-area") || n.getAttribute("data-action");
        if (it.t === "hot-area") { setSel([id]); return; }
        const next = sel.slice(); const i = next.indexOf(id);
        if (i >= 0) next.splice(i, 1); else next.push(id);
        setSel(next);
      });
    });
    paint();
    if (!locked) card.append(el("p", "note", it.t === "hot-area" ? "Click the correct area of the diagram." : "Click the controls in the order you would use them."));
    return;
  }
}
// Retention: a re-test counts only when it comes back after >= RETAIN_DAYS.
// Same-session repeats measure short-term recall, not retention.
const RETAIN_DAYS = 3;
function record(it, ok) {
  const r = rec(it.id);
  const gapDays = r.seen ? (Date.now() - r.seen) / 86400000 : null;
  if (gapDays != null && gapDays >= RETAIN_DAYS) {
    r.delayed = (r.delayed || 0) + 1;
    if (ok) r.delayedCorrect = (r.delayedCorrect || 0) + 1;
  }
  r.attempts++;
  if (ok) { r.correct++; r.box = Math.min(3, (r.box || 0) + 1); }
  else { r.wrong++; r.box = 1; }
  r.last = ok;
  r.seen = Date.now();
  const days = ok && r.box === 3 ? 30 : INTERVALS[r.box] || 1;
  r.due = new Date(Date.now() + days * DAY).toISOString();
  save();
}

/* ── metrics: blueprint-weighted accuracy + coverage ───────────────── */
function metrics() {
  const per = DATA.domains.map((d) => {
    const items = DATA.items.filter((q) => q.d === d.id);
    const seen = items.filter((q) => (S.items[q.id]?.attempts || 0) > 0);
    const right = seen.filter((q) => S.items[q.id]?.last === true);
    return { id: d.id, name: d.name, w: d.w, total: items.length, seen: seen.length, right: right.length,
             accuracy: seen.length ? right.length / seen.length : null,
             coverage: items.length ? seen.length / items.length : 0, items };
  });
  const totalSeen = DATA.items.filter((q) => (S.items[q.id]?.attempts || 0) > 0).length;
  const coverage = DATA.items.length ? totalSeen / DATA.items.length : 0;
  // weighted accuracy: only domains with attempts contribute, renormalised
  const present = per.filter((p) => p.accuracy != null);
  const wsum = present.reduce((a, p) => a + p.w, 0);
  const readiness = wsum ? present.reduce((a, p) => a + p.w * p.accuracy, 0) / wsum : 0;
  let rtChecks = 0, rtCorrect = 0;
  for (const q of DATA.items) {
    const r = S.items[q.id];
    if (!r || !r.delayed) continue;
    rtChecks += r.delayed;
    rtCorrect += r.delayedCorrect || 0;
  }
  const retention = { checks: rtChecks, correct: rtCorrect, rate: rtChecks ? rtCorrect / rtChecks : null, days: RETAIN_DAYS };

  const weakNodes = DATA.nodes.map((n) => {
    const its = DATA.items.filter((q) => q.n === n.id);
    const seen = its.filter((q) => (S.items[q.id]?.attempts || 0) > 0);
    const right = seen.filter((q) => S.items[q.id]?.last === true);
    return { id: n.id, title: n.t, domain: n.d, total: its.length, seen: seen.length,
             accuracy: seen.length ? right.length / seen.length : null };
  }).filter((n) => n.seen > 0 && n.accuracy < 0.7).sort((a, b) => a.accuracy - b.accuracy);
  return { per, totalSeen, coverage, readiness, weakNodes, retention };
}

/* ── minimal markdown → HTML (headings, bold, code, links, lists, tables) ── */
function md(src) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) => esc(s)
    .replace(/\`([^\`]+)\`/g, "<code>$1</code>")
    .replace(/\\*\\*([^*]+)\\*\\*/g, "<b>$1</b>")
    .replace(/\\[([^\\]]+)\\]\\((https?:[^)]+)\\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  const out = [];
  const lines = String(src || "").split("\\n");
  let list = null, tbl = null;
  const closeList = () => { if (list) { out.push("<ul>" + list.join("") + "</ul>"); list = null; } };
  const closeTbl = () => { if (tbl) { out.push("<table>" + tbl.join("") + "</table>"); tbl = null; } };
  for (const line of lines) {
    const l = line.trim();
    if (!l) { closeList(); closeTbl(); continue; }
    if (/^\\|/.test(l)) {
      if (/^\\|[\\s:|-]+\\|$/.test(l)) continue; // separator row
      const cells = l.replace(/^\\||\\|$/g, "").split("|").map((c) => c.trim());
      if (!tbl) { tbl = []; tbl.push("<tr>" + cells.map((c) => "<th>" + inline(c) + "</th>").join("") + "</tr>"); }
      else tbl.push("<tr>" + cells.map((c) => "<td>" + inline(c) + "</td>").join("") + "</tr>");
      continue;
    }
    closeTbl();
    if (/^[-*]\\s+/.test(l)) { if (!list) list = []; list.push("<li>" + inline(l.replace(/^[-*]\\s+/, "")) + "</li>"); continue; }
    closeList();
    if (/^####\\s+/.test(l)) { out.push("<h4>" + inline(l.replace(/^#+\\s+/, "")) + "</h4>"); continue; }
    if (/^###\\s+/.test(l)) { out.push("<h3>" + inline(l.replace(/^#+\\s+/, "")) + "</h3>"); continue; }
    if (/^>\\s?/.test(l)) { out.push("<blockquote>" + inline(l.replace(/^>\\s?/, "")) + "</blockquote>"); continue; }
    out.push("<p>" + inline(l) + "</p>");
  }
  closeList(); closeTbl();
  return out.join("\\n");
}

/* ── shared bits ───────────────────────────────────────────────────── */
function optionButton(o, selected, onClick, locked, verdict) {
  const b = el("button", "opt");
  b.type = "button";
  if (selected) b.classList.add("sel");
  if (verdict) { if (verdict.right.includes(o.v)) b.classList.add("right"); else if (selected) b.classList.add("wrong"); }
  const otext = el("span", "x", o.x);
  // Tight on purpose: "With a savings plan" is English, not SQL.
  if (/^\\s*(SELECT\\s+[\\s\\S]*\\bFROM\\b|WITH\\s+\\w+\\s+AS\\s*\\(|CREATE\\s+(TABLE|VIEW|INDEX|SCHEMA|ROLE|USER)\\b|INSERT\\s+INTO\\b|UPDATE\\s+\\w+\\s+SET\\b|DELETE\\s+FROM\\b|ALTER\\s+TABLE\\b)/i.test(o.x || "")) otext.classList.add("code");
  b.append(el("span", "k", o.v), otext);
  b.disabled = !!locked;
  if (!locked && onClick) b.addEventListener("click", onClick);
  return b;
}
function statBox(label, value, hint, cls) {
  const d = el("div", "stat");
  d.append(el("div", "k", label), el("div", "v" + (cls ? " " + cls : ""), value));
  if (hint) d.append(el("div", "h", hint));
  return d;
}
/** "Why the exam asks this" — the blueprint section and its weight. */
function whyLine(nodeId) {
  const b = DATA.blueprint[nodeId];
  if (!b) return null;
  const p = el("p", "note");
  p.append(el("b", null, "Why the exam asks this: "));
  p.append(document.createTextNode(b.section + " is " + b.weight + " of the scored content, and this topic is one of the tasks it tests."));
  return p;
}

/** "You last saw this N days ago and got it wrong" — the learner's own history. */
function historyLine(itemId) {
  const r = S.items[itemId];
  if (!r || !r.seen) return null;
  const days = Math.max(0, Math.round((Date.now() - r.seen) / 86400000));
  const p = el("p", "note");
  p.textContent = days === 0 ? "You worked on this earlier today." :
    "You last saw this " + days + " day" + (days === 1 ? "" : "s") + " ago — " + (r.last ? "you got it right." : "you got it wrong.");
  return p;
}

function progressBar(ratio, ok) {
  const b = el("div", "bar"), i = el("i", ok ? "ok" : null);
  i.style.width = Math.min(100, Math.round(ratio * 100)) + "%";
  b.append(i);
  return b;
}

/* ── PATH ──────────────────────────────────────────────────────────── */
function renderPath() {
  const m = $("#main"); m.replaceChildren();
  const M = metrics();
  const probe = S.probe;
  const needProbe = !probe.done;

  if (needProbe) {
    const c = el("section", "card");
    c.append(el("h2", null, "Start with the probe"));
    c.append(el("p", "lead", "Twenty questions across all three domains, drawn from what you have not seen. It is a map, not a test: missing them is expected and useful, because it shows where your floor is."));
    const b = el("button", "primary", "Run the 20-question probe"); b.type = "button";
    b.addEventListener("click", startProbe);
    const row = el("div", "row"); row.append(b);
    c.append(row);
    if (M.totalSeen > 0) c.append(el("p", "note", M.totalSeen + " question(s) already answered from earlier practice."));
    m.append(c);
  }

  const stats = el("section", "card");
  stats.append(el("h2", null, "Where you stand"));
  const grid = el("div", "stats");
  grid.append(statBox("Readiness", pct(M.readiness, 1) + "%", "blueprint-weighted accuracy, attempted items only"));
  grid.append(statBox("Coverage", pct(M.coverage, 1) + "%", M.totalSeen + " of " + DATA.items.length + " questions seen"));
  grid.append(statBox("Probe", probe.done ? "done" : "pending", probe.done ? "20 questions answered" : "not started yet"));
  grid.append(statBox("Retention", M.retention.checks ? pct(M.retention.rate, 1) + "%" : "—",
    M.retention.checks
      ? M.retention.correct + "/" + M.retention.checks + " still right after " + M.retention.days + "+ days"
      : "no re-tests after " + M.retention.days + "+ days yet"));
  stats.append(grid);
  stats.append(progressBar(M.coverage, M.coverage >= DATA.target.coverage));
  stats.append(el("p", "note", "Target: readiness ≥ " + pct(DATA.target.readiness, 1) + "% and coverage ≥ " + pct(DATA.target.coverage, 1) + "%. Readiness under low coverage is a floor, not a forecast."));
  stats.append(el("p", "note", "Retention is the only number here about memory rather than performance: it counts only answers that came back after " + M.retention.days + " or more days, so same-session repeats do not flatter it. It stays empty until such a re-test happens."));
  m.append(stats);

  const per = el("section", "card");
  per.append(el("h2", null, "By section"));
  const t = el("table");
  const hr = el("tr"); ["Section", "Weight", "Seen", "Accuracy", "Coverage"].forEach((h) => hr.append(el("th", null, h))); t.append(hr);
  M.per.forEach((p) => {
    const tr = el("tr");
    tr.append(el("td", null, p.name), el("td", "num", pct(p.w, 1) + "%"),
      el("td", "num", p.seen + "/" + p.total),
      el("td", "num", p.accuracy == null ? "—" : pct(p.accuracy, 1) + "%"),
      el("td", "num", pct(p.coverage, 1) + "%"));
    t.append(tr);
  });
  per.append(t);
  if (M.weakNodes.length) {
    per.append(el("h3", null, "Weakest topics"));
    M.weakNodes.slice(0, 6).forEach((n) => {
      const b = el("button", "nodebtn");
      b.type = "button";
      b.append(el("span", null, n.title + " — " + pct(n.accuracy, 1) + "% of " + n.seen + " seen"), el("span", "pill bad", "drill"));
      b.addEventListener("click", () => startPractice(n.id));
      per.append(b);
    });
  } else if (M.totalSeen > 6) {
    per.append(el("p", "note", "No topic is below 70% accuracy yet."));
  }
  m.append(per);

  const go = el("section", "card");
  go.append(el("h2", null, "Next"));
  const row = el("div", "row");
  const p = el("button", "primary", "Practice"); p.type = "button"; p.addEventListener("click", () => startPractice(null));
  row.append(p);
  const locked = M.coverage < DATA.target.coverage;
  const tb = el("button", "ghost", locked ? "Test locked until " + pct(DATA.target.coverage, 1) + "% coverage" : "Timed test");
  tb.type = "button"; tb.disabled = locked;
  if (!locked) tb.addEventListener("click", testIntro);
  row.append(tb);
  go.append(row);
  if (locked) go.append(el("p", "note", "The test is a rehearsal. Until most of the bank has been seen it measures very little, so it stays shut — same rule as the desktop coach."));
  // Progress travels with the person, not the file. A new build keeps the same
  // storage key, but a file opened from a different path or a different browser
  // starts empty, so give them a way to carry it across.
  const exportBtn = el("button", "ghost", "Save my progress…"); exportBtn.type = "button";
  exportBtn.style.marginLeft = "auto";
  exportBtn.addEventListener("click", () => {
    const payload = { schema: 1, cert: DATA.cert, key: KEY, exportedAt: new Date().toISOString(), items: S.items, probe: S.probe, runs: S.runs };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = DATA.cert.replace(/[^A-Za-z0-9]/g, "") + "-progress.json";
    a.click();
  });
  const importBtn = el("button", "ghost", "Load progress…"); importBtn.type = "button";
  const fileInput = document.createElement("input");
  fileInput.type = "file"; fileInput.accept = "application/json,.json"; fileInput.style.display = "none";
  fileInput.addEventListener("change", () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const incoming = JSON.parse(String(rd.result || "{}"));
        if (!incoming || typeof incoming.items !== "object") throw new Error("not a progress file");
        let merged = 0, kept = 0;
        for (const [id, it] of Object.entries(incoming.items)) {
          if (!byId.has(id)) { kept++; continue; }          // question no longer in this build
          const cur = S.items[id];
          // Keep whichever record has more attempts; never lose a session.
          if (!cur || (it.attempts || 0) > (cur.attempts || 0)) { S.items[id] = it; merged++; }
        }
        if (!S.probe?.done && incoming.probe?.done) S.probe = incoming.probe;
        save(); renderPath();
        alert("Loaded " + merged + " question record(s)." + (kept ? " " + kept + " referred to questions that are not in this build and were skipped." : ""));
      } catch (e) {
        alert("That file could not be read as a progress export: " + (e.message || e));
      }
    };
    rd.readAsText(f);
  });
  row.append(exportBtn, importBtn, fileInput);
  const reset = el("button", "ghost", "Reset my progress"); reset.type = "button";
  reset.addEventListener("click", () => { if (confirm("Clear everything this file remembers on this browser?")) { S = { items: {}, probe: { done: false, answered: 0, at: null }, runs: [] }; save(); renderPath(); } });
  row.append(reset);
  m.append(go);
  setTabs("path");
}

/* ── PROBE ─────────────────────────────────────────────────────────── */
function startProbe() {
  const seen = new Set(Object.keys(S.items));
  let pool = DATA.items.filter((q) => !seen.has(q.id));
  if (pool.length < 20) pool = DATA.items.filter((q) => !seen.has(q.id)).concat(shuffle(DATA.items.filter((q) => seen.has(q.id))));
  const items = shuffle(pool).slice(0, 20).map(withOrder);
  run = { kind: "probe", items, idx: 0, answers: items.map((it) => initialSel(it)), checked: false, sel: [] };
  renderQuestion();
}

/* ── PRACTICE ──────────────────────────────────────────────────────── */
function dueNow(id) { const r = S.items[id]; return r?.due ? Date.parse(r.due) <= Date.now() : false; }
function pickPractice(nodeFilter) {
  let pool = DATA.items.filter((q) => !nodeFilter || q.n === nodeFilter);
  const unseen = pool.filter((q) => (S.items[q.id]?.attempts || 0) === 0);
  if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)];
  const due = pool.filter((q) => dueNow(q.id));
  if (due.length) return due[Math.floor(Math.random() * due.length)];
  return pool[Math.floor(Math.random() * pool.length)];
}
function startPractice(nodeFilter) {
  const it = withOrder(pickPractice(nodeFilter));
  run = { kind: "practice", it, sel: initialSel(it), checked: false, nodeFilter };
  renderQuestion();
}

/* ── question rendering (probe + practice) ─────────────────────────── */
let run = null;
function renderQuestion() {
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const isProbe = run.kind === "probe";
  const it = isProbe ? run.items[run.idx] : run.it;
  const head = el("div", "qhead");
  const left = el("span", null, isProbe
    ? "Probe · question " + (run.idx + 1) + " of " + run.items.length + " · " + domName(it.d)
    : domName(it.d) + " · " + (nodeOf(it.n)?.t || it.n));
  head.append(left, el("span", null, it.t === "multi" ? "select all that apply" : "one answer"));
  card.append(head);
  card.append(el("h2", "stem", it.s));

  const sel = isProbe ? run.answers[run.idx] : run.sel;
  const checked = !isProbe && run.checked;
  const verdict = checked ? { right: it.a } : null;
  renderAnswerArea(card, it, sel, (next) => {
    if (isProbe) run.answers[run.idx] = next; else run.sel = next;
    renderQuestion();
  }, checked, verdict);

  const row = el("div", "row"); row.style.marginTop = "12px";
  if (isProbe) {
    const next = el("button", "primary", run.idx === run.items.length - 1 ? "Finish probe" : "Next →");
    next.type = "button";
    next.disabled = !isComplete(it, sel);
    next.addEventListener("click", () => {
      const cur = run.items[run.idx];
      record(cur, grade(cur, run.answers[run.idx]));
      if (run.idx === run.items.length - 1) { S.probe = { done: true, answered: run.items.length, at: new Date().toISOString() }; save(); run = null; renderPath(); }
      else { run.idx++; renderQuestion(); }
    });
    const prev = el("button", "ghost", "← Previous"); prev.type = "button"; prev.disabled = run.idx === 0;
    prev.addEventListener("click", () => { run.idx--; renderQuestion(); });
    row.append(prev, next);
    card.append(row);
    card.append(el("p", "note", "The probe does not tell you whether you were right — that would turn a map into a test. Answers and explanations appear afterwards in Practice."));
  } else if (!checked) {
    const b = el("button", "primary", "Check answer"); b.type = "button"; b.disabled = !isComplete(it, sel);
    b.addEventListener("click", () => {
      run.ok = grade(it, run.sel);
      record(it, run.ok);
      run.checked = true;
      renderQuestion();
    });
    row.append(b);
    card.append(row);
  } else {
    // Self-direction: after the verdict the learner picks the next move instead of
    // being pushed down one fixed path.
    const same = el("button", "primary", "Same topic"); same.type = "button";
    same.addEventListener("click", () => startPractice(it.n));
    const anywhere = el("button", "ghost", "Anywhere"); anywhere.type = "button";
    anywhere.addEventListener("click", () => startPractice(null));
    const read = el("button", "ghost", "Read the theory"); read.type = "button";
    read.addEventListener("click", () => renderTheory(it.n));
    row.append(same, anywhere, read);
    card.append(row);
    card.append(el("p", "verdict " + (run.ok ? "good" : "bad"), run.ok ? "Correct" : "Incorrect"));
    card.append(el("p", "expl", "Answer: " + answerText(it) + (it.e ? "\\n\\n" + it.e : "")));
    if (it.u) { const a = el("a", "src", "Source: " + it.u); a.href = it.u; a.target = "_blank"; a.rel = "noreferrer"; card.append(a); }
    const hy = historyLine(it.id);
    if (hy) card.append(hy);
    const why2 = whyLine(it.n);
    if (why2) card.append(why2);
  }
  m.append(card);
  setTabs(run.kind);
}

/* ── THEORY ────────────────────────────────────────────────────────── */
let theoryNode = null;
function renderTheory(nodeId) {
  theoryNode = nodeId || theoryNode || DATA.nodes[0].id;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Theory"));
  card.append(el("p", "lead", "All " + DATA.nodes.length + " concept sections, each citing the official documentation the coach verified against."));
  const list = el("div");
  DATA.nodes.forEach((n) => {
    const b = el("button", "nodebtn" + (n.id === theoryNode ? " sel" : ""));
    b.type = "button";
    b.textContent = n.t || n.id;
    b.addEventListener("click", () => renderTheory(n.id));
    list.append(b);
  });
  card.append(list);
  m.append(card);

  const sec = el("section", "card theory");
  const n = nodeOf(theoryNode);
  sec.append(el("h2", null, n?.t || theoryNode));
  if (n?.u) { const a = el("a", "src", n.u); a.href = n.u; a.target = "_blank"; a.rel = "noreferrer"; sec.append(a); }
  const why = whyLine(theoryNode);
  if (why) sec.append(why);
  const body = DATA.theory[n?.a || theoryNode] || DATA.theory[theoryNode];
  const div = el("div");
  div.innerHTML = body ? md(body) : "<p class='note'>No theory section is embedded for this topic.</p>";
  sec.append(div);
  const drill = el("button", "ghost", "Drill this topic");
  drill.type = "button";
  drill.addEventListener("click", () => startPractice(theoryNode));
  const row = el("div", "row"); row.style.marginTop = "14px"; row.append(drill);
  sec.append(row);
  m.append(sec);
  setTabs("theory");
}

/* ── TEST ──────────────────────────────────────────────────────────── */
let test = null, timer = null;
function testIntro() {
  const sizes = [...new Set([DATA.exam.size, 40, 20].filter((n) => n > 0 && n <= DATA.items.length))];
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Timed test"));
  card.append(el("p", "lead", "Drawn once, without repeats. Move back and forth and change answers until you finish; feedback comes at the end."));
  const row = el("div", "row");
  sizes.forEach((n, i) => {
    const b = el("button", i === 0 ? "primary" : "ghost", n + " questions");
    b.type = "button";
    b.addEventListener("click", () => startTest(n));
    row.append(b);
  });
  card.append(row);
  card.append(el("p", "note", "Time scales with length: a full test is " + DATA.exam.size + " questions in " + DATA.exam.minutes + " minutes."));
  m.append(card);
  setTabs("test");
}
function startTest(n) {
  const chosen = shuffle(DATA.items).slice(0, Math.min(n, DATA.items.length)).map(withOrder);
  const minutes = Math.max(5, Math.round((chosen.length / DATA.exam.size) * DATA.exam.minutes));
  test = { items: chosen, answers: chosen.map((it) => initialSel(it)), idx: 0, deadline: Date.now() + minutes * 60000, finished: false };
  if (timer) clearInterval(timer);
  timer = setInterval(() => { if (!test || test.finished) return; if (Date.now() >= test.deadline) return finishTest(true); const t = $("#timer"); if (t) t.textContent = clock(); }, 1000);
  renderTest();
}
const clock = () => { const left = Math.max(0, Math.round((test.deadline - Date.now()) / 1000)); return String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0"); };
function renderTest() {
  const it = test.items[test.idx];
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const head = el("div", "qhead");
  head.append(el("span", null, "Question " + (test.idx + 1) + " of " + test.items.length + " · " + domName(it.d)));
  const t = el("span", null, clock()); t.id = "timer"; head.append(t);
  card.append(head);
  card.append(el("h2", "stem", it.s));
  const sel = test.answers[test.idx];
  renderAnswerArea(card, it, sel, (next) => { test.answers[test.idx] = next; renderTest(); }, false, null);
  if (it.t === "multi") card.append(el("p", "note", "Select every correct option — partial credit does not exist on the real exam."));
  const row = el("div", "row"); row.style.marginTop = "14px";
  const prev = el("button", "ghost", "← Previous"); prev.type = "button"; prev.disabled = test.idx === 0;
  prev.addEventListener("click", () => { test.idx--; renderTest(); });
  const next = el("button", "ghost", test.idx === test.items.length - 1 ? "Finish & score" : "Next →"); next.type = "button";
  next.addEventListener("click", () => { if (test.idx === test.items.length - 1) finishTest(false); else { test.idx++; renderTest(); } });
  const fin = el("button", "primary", "Finish & score"); fin.type = "button"; fin.addEventListener("click", () => finishTest(false));
  row.append(prev, next, fin); card.append(row);
  const pal = el("div", "pal");
  test.items.forEach((q, i) => {
    const b = el("button", null, String(i + 1)); b.type = "button";
    if (i === test.idx) b.classList.add("cur"); else if (test.answers[i].length) b.classList.add("ans");
    b.addEventListener("click", () => { test.idx = i; renderTest(); });
    pal.append(b);
  });
  card.append(pal);
  m.append(card);
  setTabs("test");
}
function finishTest(timedOut) {
  test.finished = true;
  if (timer) clearInterval(timer);
  const rows = test.items.map((it, i) => ({ it, sel: test.answers[i].slice().sort(), key: it.a.slice().sort(), ok: grade(it, test.answers[i]) }));
  const correct = rows.filter((r) => r.ok).length;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Your result"));
  card.append(el("div", "big", pct(correct, rows.length) + "%"));
  card.append(el("p", "lead", correct + " of " + rows.length + " correct" + (timedOut ? " · time ran out" : "") + ". A raw percentage; the official score is scaled and cannot be reproduced exactly."));
  const t = el("table");
  const hr = el("tr"); ["Section", "Correct", "Score"].forEach((h) => hr.append(el("th", null, h))); t.append(hr);
  DATA.domains.forEach((d) => {
    const rs = rows.filter((r) => r.it.d === d.id);
    if (!rs.length) return;
    const ok = rs.filter((r) => r.ok).length;
    const tr = el("tr"); tr.append(el("td", null, d.name), el("td", "num", ok + "/" + rs.length), el("td", "num", pct(ok, rs.length) + "%"));
    t.append(tr);
  });
  card.append(t);
  const misses = rows.filter((r) => !r.ok);
  if (misses.length) {
    card.append(el("h3", null, "What you missed (" + misses.length + ")"));
    misses.forEach((r) => {
      const box = el("div", "miss");
      box.append(el("h2", "stem", r.it.s));
      r.it.o.forEach((o) => box.append(optionButton(o, r.sel.includes(o.v), null, true, { right: r.key })));
      box.append(el("p", "verdict bad", "Correct: " + answerText(r.it) + " · you: " + (r.sel.map((v) => labelFor(r.it, v)).join(", ") || "—")));
      if (r.it.e) box.append(el("p", "expl", r.it.e));
      if (r.it.u) { const a = el("a", "src", "Source: " + r.it.u); a.href = r.it.u; a.target = "_blank"; a.rel = "noreferrer"; box.append(a); }
      const dr = el("button", "ghost", "Drill this topic"); dr.type = "button"; dr.addEventListener("click", () => startPractice(r.it.n));
      box.append(dr);
      card.append(box);
    });
  }
  const again = el("button", "primary", "New test"); again.type = "button"; again.addEventListener("click", testIntro);
  const row = el("div", "row"); row.style.marginTop = "16px"; row.append(again);
  card.append(row);
  m.append(card);
  test.finished = false;
  setTabs("test");
}

/* ── tabs ──────────────────────────────────────────────────────────── */
const TABS = [["path", "Path"], ["practice", "Practice"], ["theory", "Theory"], ["test", "Test"]];
function setTabs(active) {
  const M = metrics();
  const bar = $("#tabs"); bar.replaceChildren();
  TABS.forEach(([id, label]) => {
    const b = el("button", id === active ? "on" : "", label); b.type = "button";
    if (id === "test" && M.coverage < DATA.target.coverage) { b.classList.add("off"); b.title = "Locked until " + pct(DATA.target.coverage, 1) + "% coverage"; }
    b.addEventListener("click", () => {
      if (id === "path") return renderPath();
      if (id === "practice") return startPractice(null);
      if (id === "theory") return renderTheory(theoryNode);
      if (id === "test") { if (metrics().coverage < DATA.target.coverage) { renderPath(); alert("The test unlocks at " + pct(DATA.target.coverage, 1) + "% coverage — " + metrics().totalSeen + " of " + DATA.items.length + " questions seen so far."); return; } return testIntro(); }
    });
    bar.append(b);
  });
}

/* ── boot ──────────────────────────────────────────────────────────── */
$("#metaLine").textContent = DATA.items.length + " verified questions · " + DATA.nodes.length + " theory sections · " +
  (DATA.exam.pass ? "pass mark " + DATA.exam.pass + "/" + DATA.exam.scale + " (scaled)" : "no published pass mark");
$("#foot").innerHTML =
  "Built " + DATA.built + " from a verified bank: " + DATA.items.length + " of " + DATA.bankTotal + " items are gradeable here — only answers confirmed against official documentation are included" +
  (DATA.dropped ? ", and " + DATA.dropped + " were left out because they depend on an exhibit image this file does not carry" : "") + ".<br>" +
  "<b>The answers and the theory are inside this file.</b> Anyone can read them with a text editor, so treat it as a study coach and calibration tool, not a proctored exam.<br>" +
  "Readiness is blueprint-weighted accuracy over the questions you have attempted (domains you have not touched are excluded and the rest renormalised), and coverage is attempted ÷ total. " +
  "Your progress lives in this browser's local storage — nothing leaves the machine. A newer build of this file reads the same storage " +
  "when it is opened from the same place in the same browser; if you switch browser, or the file moves to a different path, use " +
  "<b>Save my progress…</b> and <b>Load progress…</b> on the Path tab to carry it across. " + (DATA.vendor ? DATA.vendor + "'s " : "The official ") + (DATA.exam.pass ? DATA.exam.pass + "/" + DATA.exam.scale : "score") + " is a scaled score; a raw percentage cannot reproduce it.";
renderPath();
</script>
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `${cert}-coach.html`);
// Guard: the whole page is a JS template literal. A single-escaped regex (\s instead
// of \\s) is silently eaten at build time and yields a blank coach. Parse the emitted
// script before writing so that class of bug fails the build instead of shipping.
{
  const open = html.indexOf("<script>");
  const close = html.lastIndexOf("</script>");
  if (open < 0 || close < 0) throw new Error("build_coach: no <script> block found");
  try { new Function(html.slice(open + 8, close)); }
  catch (e) { throw new Error("build_coach: generated script has a syntax error -> " + e.message); }
}
fs.writeFileSync(outFile, html, "utf8");
const kb = Math.round(fs.statSync(outFile).size / 1024);
console.log(`items: ${items.length} (dropped ${dropped}) · nodes: ${nodes.length} · theory sections: ${Object.keys(sections).length}`);
console.log(`wrote ${outFile} (${kb} KB)`);
