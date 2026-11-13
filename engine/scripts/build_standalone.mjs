#!/usr/bin/env node
/**
 * build_standalone.mjs — emit ONE self-contained HTML file that anyone can open
 * by double-clicking: practice + timed test over a cert's verified bank.
 *
 * No Node, no server, no install, no network. Data is embedded in the file.
 *
 * Honesty rules baked into the page:
 *  - only items whose answer is `confirmed`/`corrected` are included;
 *  - items that reference an exhibit we do not have locally are excluded (an
 *    offline page cannot show a remote screenshot);
 *  - the score is reported as RAW PERCENTAGE. Microsoft's 700/1000 is a scaled
 *    score and cannot be reproduced from a raw percentage, so the page says so
 *    instead of faking it.
 *  - the footer states plainly that the answers are inside the file.
 *
 * Usage: node engine/scripts/build_standalone.mjs DP600 [outDir]
 */
import fs from "node:fs";
import path from "node:path";

const cert = String(process.argv[2] || "DP600").toUpperCase();
const outDir = process.argv[3] || path.join(process.cwd(), "dist");
const dir = path.join(process.cwd(), cert);

const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const meta = JSON.parse(read(path.join(dir, "cert_meta.json")));
const rawBank = JSON.parse(read(path.join(dir, "bank.json")));
const bank = Array.isArray(rawBank) ? rawBank : Object.values(rawBank);

const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const hasLocalImage = (q) => {
  const assets = q.assets || [];
  if (!assets.length) return true; // no exhibit at all
  return assets.some((a) => {
    const p = path.join(dir, "vision_assets", q.id, path.basename(String(a)));
    return fs.existsSync(p);
  });
};

const usable = bank.filter((q) => q.gradeable && verified(q) && hasLocalImage(q));
const droppedMissingImages = bank.filter((q) => q.gradeable && verified(q) && !hasLocalImage(q)).length;

const exam = meta.exam || {};
const declared = String(exam.question_count || "");
const band = declared.match(/(\d+)\s*[-–]\s*(\d+)/);
const examSize = Number(exam.sim_size) || (band ? Math.round((Number(band[1]) + Number(band[2])) / 2) : 50);

const items = usable.map((q) => ({
  id: q.id,
  d: q.domain,
  n: q.node,
  // multi is decided by the ANSWER SET, not by a `multi` flag (the bank only
  // sets `answer.length > 1`). Getting this wrong made 12 items unanswerable.
  t: (q.answer || []).length > 1 || q.multi === true ? "multi" : "mcq",
  s: String(q.stem || "").trim(),
  o: (q.options || []).map((o) => ({ v: String(o.value), x: String(o.text || "") })),
  a: (q.answer || []).map((x) => String(x).toUpperCase()),
  e: String(q.explanation || "").trim(),
  u: String(q.verification?.source_url || ""),
}));

const domains = (meta.domains || []).map((d) => ({
  id: d.id,
  name: d.name,
  w: Number(d.weight_min) || 0,
}));

const payload = {
  cert: meta.code || cert,
  title: meta.title || cert,
  vendor: meta.vendor || "",
  exam: {
    minutes: Number(exam.minutes) || 100,
    pass: Number(exam.passing_score) || null,
    scale: Number(exam.score_scale) || null,
    size: examSize,
  },
  domains,
  items,
  built: new Date().toISOString().slice(0, 10),
  dropped: droppedMissingImages,
  bankTotal: bank.length,
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${payload.cert} — study test</title>
<style>
:root{--bg:#f7f4ee;--surface:#fffdf8;--ink:#242019;--ink2:#5c5446;--ink3:#8b8272;--rule:#e2dccf;--accent:#2f5d8a;--good:#1f7a5c;--bad:#b4402f;--warn:#8a6a1f}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:22px 18px 60px}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;justify-content:space-between;border-bottom:1px solid var(--rule);padding-bottom:12px;margin-bottom:18px}
h1{font-size:19px;margin:0}
.meta{color:var(--ink3);font-size:12px}
.tabs{display:flex;gap:6px}
.tabs button{border:1px solid var(--rule);background:var(--surface);color:var(--ink2);padding:7px 13px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer}
.tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.card{background:var(--surface);border:1px solid var(--rule);border-radius:14px;padding:20px;box-shadow:0 1px 2px rgba(60,45,20,.05)}
h2{font-size:16px;margin:0 0 10px}
p.lead{color:var(--ink2);margin:0 0 14px}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
button.primary{background:var(--accent);border:1px solid var(--accent);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer}
button.ghost{background:var(--surface);border:1px solid var(--rule);color:var(--ink2);padding:9px 15px;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.qhead{display:flex;justify-content:space-between;gap:10px;color:var(--ink3);font-size:12px;margin-bottom:10px;font-variant-numeric:tabular-nums}
.stem{font-size:16.5px;line-height:1.5;margin:0 0 16px;white-space:pre-wrap}
.opt{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:var(--surface);border:1px solid var(--rule);border-radius:11px;padding:11px 13px;margin-bottom:8px;cursor:pointer;font-size:14px;color:var(--ink)}
.opt:hover{border-color:var(--ink3)}
.opt.sel{border-color:var(--accent);background:#eef4fa}
.opt.right{border-color:var(--good);background:#e9f5ef}
.opt.wrong{border-color:var(--bad);background:#fdeeeb}
.opt .k{font-weight:800;color:var(--ink3);min-width:16px}
.opt .x{flex:1;white-space:pre-wrap}
.verdict{font-weight:800;margin:14px 0 6px}
.verdict.good{color:var(--good)}.verdict.bad{color:var(--bad)}
.expl{color:var(--ink2);white-space:pre-wrap}
a.src{color:var(--accent);font-size:12px;word-break:break-all}
.pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:6px;margin-top:16px}
.pal button{height:32px;border:1px solid var(--rule);background:var(--surface);border-radius:8px;font-size:12px;font-weight:700;color:var(--ink2);cursor:pointer}
.pal button.cur{background:var(--accent);border-color:var(--accent);color:#fff}
.pal button.ans{background:#dff0e8;border-color:var(--good);color:#17523d}
table{width:100%;border-collapse:collapse;margin:10px 0 4px;font-size:13px}
th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--rule)}
th{color:var(--ink3);font-size:11px;text-transform:uppercase;letter-spacing:.05em}
.big{font-size:34px;font-weight:800;margin:6px 0 0}
.note{color:var(--ink3);font-size:12px;margin-top:14px}
.miss{border-top:1px solid var(--rule);padding-top:14px;margin-top:14px}
footer{margin-top:26px;color:var(--ink3);font-size:11.5px;line-height:1.6;border-top:1px solid var(--rule);padding-top:12px}
kbd{background:#efe9dc;border:1px solid var(--rule);border-bottom-width:2px;border-radius:5px;padding:0 5px;font-size:11px}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${payload.cert} — ${payload.title} study test</h1>
      <div class="meta" id="metaLine"></div>
    </div>
    <div class="tabs">
      <button id="tabTest" class="on" type="button">Test</button>
      <button id="tabPractice" type="button">Practice</button>
    </div>
  </header>
  <main id="main"></main>
  <footer id="foot"></footer>
</div>
<script>
const DATA = ${JSON.stringify(payload)};
const $ = (s, r = document) => r.querySelector(s);
const el = (t, cls, txt) => { const n = document.createElement(t); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const byDomain = (id) => DATA.domains.find((d) => d.id === id);
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
// Option order is shuffled ONCE per question instance and then kept, so choices
// do not jump around when the card re-renders after a selection.
const withOrder = (it) => Object.assign({}, it, { o: shuffle(it.o) });
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const esc = (s) => String(s);

$("#metaLine").textContent = DATA.items.length + " verified questions · " + DATA.exam.minutes + " min · " +
  (DATA.exam.pass ? "Aim for the pass mark: " + DATA.exam.pass + "/" + DATA.exam.scale : "no published pass mark");

let state = null;
let mode = "test";

/* ── storage (practice memory only; no answers stored) ─────────────── */
const KEY = "cc_" + DATA.cert + "_seen";
const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const markSeen = (id, ok) => { const s = seen(); s[id] = { ok: !!ok, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

/* ── shared rendering ──────────────────────────────────────────────── */
function optionButton(o, selected, onClick, locked, verdict) {
  const b = el("button", "opt");
  b.type = "button";
  if (selected) b.classList.add("sel");
  if (verdict) { if (verdict.right.includes(o.v)) b.classList.add("right"); else if (selected) b.classList.add("wrong"); }
  b.append(el("span", "k", o.v), el("span", "x", o.x));
  b.disabled = !!locked;
  if (!locked) b.addEventListener("click", onClick);
  return b;
}

function renderFooter() {
  $("#foot").innerHTML =
    "Built " + DATA.built + " from a verified question bank: " + DATA.items.length + " of " + DATA.bankTotal +
    " items are gradeable here — only answers confirmed against official documentation are included" +
    (DATA.dropped ? ", and " + DATA.dropped + " items were left out because they depend on an exhibit image this file does not carry" : "") +
    ".<br><b>The answers are inside this file.</b> Anyone who opens it in a text editor can read them, so treat it as a practice " +
    "and calibration tool, not a proctored exam.<br>" +
    "Scores below are a raw percentage of questions correct. " + (DATA.vendor ? DATA.vendor + " reports a <i>scaled</i> score (" : "The exam reports a <i>scaled</i> score (") +
    (DATA.exam.pass ? DATA.exam.pass + "/" + DATA.exam.scale : "n/a") + "), which cannot be reproduced from a raw percentage — " +
    "the 70% line here is a study target, not the official pass mark.";
}

/* ── TEST mode ─────────────────────────────────────────────────────── */
function testIntro() {
  const sizes = [...new Set([DATA.exam.size, 40, 20].filter((n) => n > 0 && n <= DATA.items.length))];
  const m = $("#main");
  m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Timed test"));
  card.append(el("p", "lead", "Questions are drawn once, without repeats. You can move back and forth and change answers until you finish. Feedback comes at the end."));
  const row = el("div", "row");
  sizes.forEach((n, i) => {
    const b = el("button", i === 0 ? "primary" : "ghost", n + " questions");
    b.type = "button";
    b.title = Math.round((n / DATA.exam.size) * DATA.exam.minutes) + " minutes";
    b.addEventListener("click", () => startTest(n));
    row.append(b);
  });
  card.append(row);
  card.append(el("p", "note", "Time limit scales with length: a full test is " + DATA.exam.size + " questions in " + DATA.exam.minutes + " minutes."));
  m.append(card);
}

function startTest(n) {
  const chosen = shuffle(DATA.items).slice(0, Math.min(n, DATA.items.length)).map(withOrder);
  const minutes = Math.max(5, Math.round((chosen.length / DATA.exam.size) * DATA.exam.minutes));
  state = { kind: "test", items: chosen, answers: chosen.map(() => []), idx: 0, deadline: Date.now() + minutes * 60000, minutes, finished: false };
  tick();
  renderTest();
}

let timer = null;
function tick() {
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (!state || state.kind !== "test" || state.finished) return;
    if (Date.now() >= state.deadline) { finishTest(true); return; }
    const t = $("#timer"); if (t) t.textContent = clock();
  }, 1000);
}
const clock = () => {
  const left = Math.max(0, Math.round((state.deadline - Date.now()) / 1000));
  return String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
};

function renderTest() {
  if (!state || state.kind !== "test") return;
  const it = state.items[state.idx];
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const head = el("div", "qhead");
  head.append(el("span", null, "Question " + (state.idx + 1) + " of " + state.items.length + " · " + (byDomain(it.d)?.name || it.d)));
  const t = el("span", null, clock()); t.id = "timer"; head.append(t);
  card.append(head);
  card.append(el("h2", "stem", it.s));
  const sel = state.answers[state.idx];
  it.o.forEach((o) => card.append(optionButton(o, sel.includes(o.v), () => {
    if (it.t === "multi") {
      const i = sel.indexOf(o.v);
      if (i >= 0) sel.splice(i, 1); else sel.push(o.v);
    } else { state.answers[state.idx] = [o.v]; }
    renderTest();
  }, false, null)));
  if (it.t === "multi") card.append(el("p", "note", "Select every correct option — partial credit does not exist on the real exam."));

  const nav = el("div", "row"); nav.style.marginTop = "14px";
  const prev = el("button", "ghost", "← Previous"); prev.type = "button"; prev.disabled = state.idx === 0;
  prev.addEventListener("click", () => { state.idx--; renderTest(); });
  const next = el("button", "ghost", state.idx === state.items.length - 1 ? "Finish & score" : "Next →"); next.type = "button";
  next.addEventListener("click", () => { if (state.idx === state.items.length - 1) finishTest(false); else { state.idx++; renderTest(); } });
  nav.append(prev, next);
  const fin = el("button", "primary", "Finish & score"); fin.type = "button";
  fin.addEventListener("click", () => finishTest(false));
  nav.append(fin);
  card.append(nav);

  const pal = el("div", "pal");
  state.items.forEach((q, i) => {
    const b = el("button", null, String(i + 1)); b.type = "button";
    if (i === state.idx) b.classList.add("cur");
    else if (state.answers[i].length) b.classList.add("ans");
    b.addEventListener("click", () => { state.idx = i; renderTest(); });
    pal.append(b);
  });
  card.append(pal);
  m.append(card);
}

function finishTest(timedOut) {
  if (!state || state.kind !== "test") return;
  state.finished = true;
  if (timer) clearInterval(timer);
  const rows = state.items.map((it, i) => {
    const sel = state.answers[i].slice().sort();
    const key = it.a.slice().sort();
    return { it, sel, key, ok: sel.length === key.length && sel.every((v, k) => v === key[k]) };
  });
  const correct = rows.filter((r) => r.ok).length;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Your result"));
  card.append(el("div", "big", pct(correct, rows.length) + "%"));
  card.append(el("p", "lead", correct + " of " + rows.length + " correct" + (timedOut ? " · time ran out" : "") + " · " + pct(correct, rows.length) + "% is a raw percentage; the official score is scaled."));

  const per = DATA.domains.map((d) => {
    const rs = rows.filter((r) => r.it.d === d.id);
    return { name: d.name, total: rs.length, ok: rs.filter((r) => r.ok).length };
  }).filter((r) => r.total > 0);
  const tbl = el("table");
  const hr = el("tr"); ["Section", "Correct", "Score"].forEach((h) => hr.append(el("th", null, h))); tbl.append(hr);
  per.forEach((r) => { const tr = el("tr"); tr.append(el("td", null, r.name), el("td", null, r.ok + "/" + r.total), el("td", null, pct(r.ok, r.total) + "%")); tbl.append(tr); });
  card.append(tbl);

  const misses = rows.filter((r) => !r.ok);
  if (misses.length) {
    card.append(el("h2", null, "What you missed (" + misses.length + ")"));
    misses.forEach((r) => {
      const box = el("div", "miss");
      box.append(el("h2", "stem", r.it.s));
      r.it.o.forEach((o) => box.append(optionButton(o, r.sel.includes(o.v), null, true, { right: r.key })));
      box.append(el("p", "verdict bad", "Correct: " + r.key.join(", ") + " · you: " + (r.sel.join(", ") || "—")));
      if (r.it.e) box.append(el("p", "expl", r.it.e));
      if (r.it.u) { const a = el("a", "src", "Source: " + r.it.u); a.href = r.it.u; a.target = "_blank"; a.rel = "noreferrer"; box.append(a); }
      card.append(box);
    });
  }
  const again = el("button", "primary", "New test"); again.type = "button"; again.addEventListener("click", testIntro);
  const row = el("div", "row"); row.style.marginTop = "16px"; row.append(again);
  card.append(row);
  m.append(card);
}

/* ── PRACTICE mode ─────────────────────────────────────────────────── */
function pickPractice() {
  const s = seen();
  const unseen = DATA.items.filter((q) => !s[q.id]);
  if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)];
  const pool = DATA.items;
  return pool[Math.floor(Math.random() * pool.length)];
}

function practiceNext() {
  const it = withOrder(pickPractice());
  state = { kind: "practice", it, sel: [], checked: false };
  renderPractice();
}

function renderPractice() {
  const it = state.it;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const head = el("div", "qhead");
  const known = Object.keys(seen()).length;
  head.append(el("span", null, (byDomain(it.d)?.name || it.d) + " · seen " + known + "/" + DATA.items.length));
  head.append(el("span", null, it.t === "multi" ? "select all that apply" : byDomain(it.d) ? "one answer" : ""));
  card.append(head);
  card.append(el("h2", "stem", it.s));
  const verdict = state.checked ? { right: it.a } : null;
  it.o.forEach((o) => card.append(optionButton(o, state.sel.includes(o.v), () => {
    if (state.checked) return;
    if (it.t === "multi") { const i = state.sel.indexOf(o.v); if (i >= 0) state.sel.splice(i, 1); else state.sel.push(o.v); }
    else state.sel = [o.v];
    renderPractice();
  }, state.checked, verdict)));

  const row = el("div", "row"); row.style.marginTop = "12px";
  if (!state.checked) {
    const b = el("button", "primary", "Check answer"); b.type = "button";
    b.disabled = state.sel.length === 0;
    b.addEventListener("click", () => {
      const sel = state.sel.slice().sort(), key = it.a.slice().sort();
      const ok = sel.length === key.length && sel.every((v, k) => v === key[k]);
      markSeen(it.id, ok);
      state.checked = true; state.ok = ok; renderPractice();
    });
    row.append(b);
  } else {
    const b = el("button", "primary", "Next question →"); b.type = "button"; b.addEventListener("click", practiceNext);
    row.append(b);
  }
  card.append(row);

  if (state.checked) {
    card.append(el("p", "verdict " + (state.ok ? "good" : "bad"), state.ok ? "Correct" : "Incorrect"));
    card.append(el("p", "expl", "Answer: " + it.a.join(", ") + (it.e ? "\\n\\n" + it.e : "")));
    if (it.u) { const a = el("a", "src", "Source: " + it.u); a.href = it.u; a.target = "_blank"; a.rel = "noreferrer"; card.append(a); }
  }
  m.append(card);
}

/* ── mode switching + keyboard ─────────────────────────────────────── */
function setMode(next) {
  mode = next;
  $("#tabTest").classList.toggle("on", mode === "test");
  $("#tabPractice").classList.toggle("on", mode === "practice");
  if (timer) clearInterval(timer);
  state = null;
  if (mode === "test") testIntro(); else practiceNext();
}
$("#tabTest").addEventListener("click", () => setMode("test"));
$("#tabPractice").addEventListener("click", () => setMode("practice"));

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (mode === "practice") {
    const it = state?.it; if (!it) return;
    const n = Number(e.key);
    if (n >= 1 && n <= it.o.length) { const o = it.o[n - 1]; if (!state.checked) { if (it.t === "multi") { const i = state.sel.indexOf(o.v); if (i >= 0) state.sel.splice(i, 1); else state.sel.push(o.v); } else state.sel = [o.v]; renderPractice(); } }
    if (e.key === "Enter") { if (!state.checked && state.sel.length) { const b = [...document.querySelectorAll("button.primary")].find((x) => x.textContent.startsWith("Check")); b?.click(); } else if (state.checked) { const b = [...document.querySelectorAll("button.primary")].find((x) => x.textContent.startsWith("Next")); b?.click(); } }
  }
});

renderFooter();
setMode("test");
</script>
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `${cert}-standalone.html`);
// Guard: the page is a JS template literal; a single-escaped regex (\s vs \\s)
// is silently eaten at build time and yields a blank page. Parse before writing.
{
  const open = html.indexOf("<script>");
  const close = html.lastIndexOf("</script>");
  if (open < 0 || close < 0) throw new Error("build_standalone: no <script> block found");
  try { new Function(html.slice(open + 8, close)); }
  catch (e) { throw new Error("build_standalone: generated script has a syntax error -> " + e.message); }
}
fs.writeFileSync(outFile, html, "utf8");
const kb = Math.round(fs.statSync(outFile).size / 1024);
console.log(`items: ${items.length} (dropped ${droppedMissingImages} needing a missing exhibit) of ${bank.length}`);
console.log(`exam: ${payload.exam.size} questions · ${payload.exam.minutes} min · pass ${payload.exam.pass}/${payload.exam.scale}`);
console.log(`wrote ${outFile} (${kb} KB)`);
