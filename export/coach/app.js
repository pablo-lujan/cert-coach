/* ── cert-coach single-file app ────────────────────────────────────────
 * First of two inlined halves (see app-views.js for the views). Inlined verbatim by
 * engine/scripts/build_coach.mjs, after the DATA block it reads. Kept as a real
 * file so it can be linted and driven by a DOM test (tests/coach-export.test.mjs)
 * instead of hiding inside a template literal.
 *
 * Storage: ONE key per cert ("cc_<CERT>_coach_v1") and a schema-versioned payload.
 * The key never changes — a newer build reads what older builds wrote and migrates
 * it forward. Unknown top-level fields are preserved on save, so this build does
 * not destroy what a newer one saved.
 */
const $ = (s, r = document) => r.querySelector(s);
/* ── language ─────────────────────────────────────────────────────────
 * The page is written in English. A build may carry an overlay in the DATA
 * block: DATA.lang ("en" | "es"), DATA.ui (exact English string → translation),
 * DATA.uiRules ([regex, replacement] for sentences with numbers in them) and
 * DATA.html (whole blocks whose English is assembled from parts, e.g. the
 * footer). Every user-visible string goes through el() or one of the call sites
 * below, so the overlay has a single seam. A string the overlay does not carry
 * falls through unchanged — an untranslated label is a visible gap, never a
 * blank page, and the build never has to be edited to add a translation.
 */
const localize = (s) => {
  if (DATA.lang !== "es" || s == null) return s;
  const t = String(s);
  if (DATA.ui && Object.prototype.hasOwnProperty.call(DATA.ui, t)) return DATA.ui[t];
  for (const [re, out] of DATA.uiRules || []) {
    const rx = new RegExp(re);
    if (rx.test(t)) return t.replace(rx, out);
  }
  return t;
};
const localizeHtml = (key) => (DATA.lang === "es" && DATA.html && DATA.html[key]) ? DATA.html[key] : "";
const el = (t, cls, txt) => { const n = document.createElement(t); if (cls) n.className = cls; if (txt != null) n.textContent = localize(txt); return n; };
const KEY = "cc_" + DATA.cert + "_coach_v1" + (DATA.storeSuffix || "");
const SCHEMA = 2;
const BUILD = DATA.built;
const clone = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const DAY = 86400000;
const domName = (id) => DATA.domains.find((d) => d.id === id)?.name || id;
const domOf = (id) => DATA.domains.find((d) => d.id === id);
const nodeOf = (id) => DATA.nodes.find((n) => n.id === id);
const byId = new Map(DATA.items.map((q) => [q.id, q]));
const withOrder = (it) => Object.assign({}, it, { o: shuffle(it.o) });

/* ── state (schema-versioned; migrates forward, never sideways) ─────── */
const MANAGED_KEYS = ["schema", "built", "cert", "items", "probe", "runs"];
let EXTRA = {};          // unknown top-level fields found on disk — preserved on save
let CARRY = null;        // set when this build booted over data from an older one
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
  let s;
  if (raw && typeof raw === "object" && raw.items && typeof raw.items === "object") {
    s = raw;
    for (const k of Object.keys(raw)) if (!MANAGED_KEYS.includes(k)) EXTRA[k] = raw[k];
    if (Object.keys(raw.items).length > 0 && raw.built !== BUILD) CARRY = raw.built || "an earlier build";
    if (!s.schema) s.schema = 1;
    // Forward migrations go here, chained oldest → newest. v1 → v2 is identity
    // (the shape {items, probe, runs} already matched); v2 stamps schema + built.
    if (s.schema < SCHEMA) s.schema = SCHEMA;
  } else {
    s = { schema: SCHEMA, items: {}, probe: { done: false, answered: 0, at: null, runs: [] }, runs: [] };
  }
  s.probe = Object.assign({ done: false, answered: 0, at: null, runs: [] }, s.probe || {});
  if (!Array.isArray(s.probe.runs)) s.probe.runs = [];
  if (!Array.isArray(s.runs)) s.runs = [];
  return s;
}
let S = load();
const save = () => {
  try {
    S.schema = Math.max(Number(S.schema) || 0, SCHEMA);
    S.built = BUILD;
    S.cert = DATA.cert;
    localStorage.setItem(KEY, JSON.stringify(Object.assign({}, EXTRA, S)));
  } catch {}
};
const rec = (id) => S.items[id] || (S.items[id] = { box: 0, attempts: 0, correct: 0, wrong: 0, due: null, last: null, seen: null });
const INTERVALS = { 0: 1, 1: 1, 2: 3, 3: 14 };

const ORDERED = ["build-list", "drag-drop", "dropdown", "active-screen", "yes_no_table"];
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
  if (it.t === "yes_no_table") return new Array((it.rows || []).length).fill("");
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
  if (it.t === "yes_no_table") return sel.length > 0 && sel.length === (it.rows || []).length && sel.every((v) => v);
  return sel.length > 0 && sel.every((v) => v);
}
/** Render the answer area for any type. setSel receives the new selection. */
function renderAnswerArea(card, it, sel, setSel, locked, verdict) {
  // Exhibit images live INSIDE the file as data URIs, so a question that depends on
  // a picture still opens with no network. One seam: every card that asks a question
  // goes through here (practice, the probe sheet, the timed test).
  if (it.g && it.g.length) {
    const wrap = el("div", "assets");
    for (const src of it.g) {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      wrap.append(img);
    }
    card.append(wrap);
  }
  // The picture in a hot-area / active-screen item is SVG taken from a question dump.
  // innerHTML never runs a <script> it inserts, but it DOES fire inline event handlers
  // and it does fetch a referenced resource — so strip both, plus the elements that can
  // fetch (image/use/foreignObject/iframe) or carry a stylesheet. A blocklist, and a
  // belt to the CSP's braces: the CSP already forbids every network fetch in the file.
  const safeSvg = (raw) => String(raw || "")
    .replace(/<\s*(script|style|foreignObject|iframe|object|embed|image|use|a|animate|set|handler|listener)\b[\s\S]*?(<\s*\/\s*\1\s*>|$)/gi, "")
    .replace(/<\s*(script|style|foreignObject|iframe|object|embed|image|use|a)\b[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")   // drop inline handlers
    .replace(/\s(xlink:href|href|src)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")  // no referenced resource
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
    const re = /\[(\d+)\]/g;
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
  if (it.t === "yes_no_table") {
    // "Select one answer per row": the statement on the left, one judgement on
    // the right. Rendered as a row of selects, the same shape as drag-drop, so
    // the reading order matches the answer array.
    const table = el("div", "blist");
    (it.rows || []).forEach((text, i) => {
      const line = el("div", "brow");
      line.append(el("span", "x", text));
      const s2 = document.createElement("select");
      s2.className = "sel";
      const blank = document.createElement("option"); blank.value = ""; blank.textContent = "— select —"; s2.append(blank);
      it.o.forEach((o) => { const op = document.createElement("option"); op.value = o.v; op.textContent = o.x || o.v; s2.append(op); });
      if (sel[i]) s2.value = sel[i];
      s2.disabled = !!locked;
      s2.addEventListener("change", () => { const next = sel.slice(); next[i] = s2.value; setSel(next); });
      line.append(s2);
      table.append(line);
    });
    card.append(table);
    if (!locked) card.append(el("p", "note", "Choose an answer for every statement."));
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

/* ── probe history ──────────────────────────────────────────────────── */
function pushProbeRun(run) {
  S.probe.runs = (S.probe.runs || []).concat([run]).slice(-10);
  S.probe.done = true;
  S.probe.answered = run.total;
  S.probe.at = run.at || new Date().toISOString();
  save();
}

/* ── probe selection: every domain represented (a floor/ceiling read per
 * area), unseen first, then least-recently-seen; blueprint weight decides
 * which domains get the extra slots. Deterministic rules, no model. ──── */
function pickProbeSet(n = 20) {
  const total = Math.min(n, DATA.items.length);
  const doms = DATA.domains.map((d) => d.id);
  const quota = {};
  const base = Math.floor(total / Math.max(1, doms.length));
  let rem = total - base * doms.length;
  doms.forEach((id) => { quota[id] = base; });
  const byWeight = DATA.domains.slice().sort((a, b) => (b.w - a.w) || String(a.id).localeCompare(String(b.id)));
  for (let i = 0; i < rem; i++) quota[byWeight[i % byWeight.length].id]++;
  const picked = [];
  for (const id of doms) {
    const pool = DATA.items.filter((q) => q.d === id);
    const unseen = pool.filter((q) => !((S.items[q.id]?.attempts || 0) > 0));
    const order = unseen.length
      ? shuffle(unseen)
      : shuffle(pool).sort((a, b) => ((S.items[a.id]?.seen || 0) - (S.items[b.id]?.seen || 0)));
    picked.push(...order.slice(0, quota[id]));
  }
  if (picked.length < total) {
    const have = new Set(picked.map((q) => q.id));
    picked.push(...shuffle(DATA.items.filter((q) => !have.has(q.id))).slice(0, total - picked.length));
  }
  return picked.slice(0, total).map(withOrder);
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

/* ── per-node stats for the map ─────────────────────────────────────── */
function nodeStats() {
  return DATA.nodes.map((n) => {
    const its = DATA.items.filter((q) => q.n === n.id);
    const seen = its.filter((q) => (S.items[q.id]?.attempts || 0) > 0);
    const right = seen.filter((q) => S.items[q.id]?.last === true);
    const due = its.filter((q) => { const r = S.items[q.id]; return r?.due && Date.parse(r.due) <= Date.now(); }).length;
    let lastSeen = 0, lastOk = null;
    for (const q of seen) {
      const r = S.items[q.id];
      if ((r?.seen || 0) > lastSeen) { lastSeen = r.seen || 0; lastOk = !!r.last; }
    }
    return { id: n.id, title: n.t, domain: n.d, total: its.length, seen: seen.length,
             accuracy: seen.length ? right.length / seen.length : null, due, lastSeen, lastOk };
  });
}

/* ── dependency layers: foundations first ("axiom up") ──────────────── */
let __layers = null;
function nodeLayers() {
  if (__layers) return __layers;
  const nodeById = new Map(DATA.nodes.map((n) => [n.id, n]));
  const memo = {};
  const depth = (id, guard) => {
    if (memo[id] != null) return memo[id];
    guard = guard || new Set();
    if (guard.has(id)) return 0;                       // cycle guard; broken data must not hang the page
    guard.add(id);
    const n = nodeById.get(id);
    let d = 0;
    for (const p of (n?.p || [])) d = Math.max(d, 1 + depth(p, new Set(guard)));
    memo[id] = d;
    return d;
  };
  DATA.nodes.forEach((n) => depth(n.id));
  __layers = memo;
  return memo;
}

/* ── minimal markdown → HTML (headings, bold, code, links, lists, tables) ── */
function md(src) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  const out = [];
  const lines = String(src || "").split("\n");
  let list = null, tbl = null;
  const closeList = () => { if (list) { out.push("<ul>" + list.join("") + "</ul>"); list = null; } };
  const closeTbl = () => { if (tbl) { out.push("<table>" + tbl.join("") + "</table>"); tbl = null; } };
  for (const line of lines) {
    const l = line.trim();
    if (!l) { closeList(); closeTbl(); continue; }
    if (/^\|/.test(l)) {
      if (/^\|[\s:|-]+\|$/.test(l)) continue; // separator row
      const cells = l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (!tbl) { tbl = []; tbl.push("<tr>" + cells.map((c) => "<th>" + inline(c) + "</th>").join("") + "</tr>"); }
      else tbl.push("<tr>" + cells.map((c) => "<td>" + inline(c) + "</td>").join("") + "</tr>");
      continue;
    }
    closeTbl();
    if (/^[-*]\s+/.test(l)) { if (!list) list = []; list.push("<li>" + inline(l.replace(/^[-*]\s+/, "")) + "</li>"); continue; }
    closeList();
    if (/^####\s+/.test(l)) { out.push("<h4>" + inline(l.replace(/^#+\s+/, "")) + "</h4>"); continue; }
    if (/^###\s+/.test(l)) { out.push("<h3>" + inline(l.replace(/^#+\s+/, "")) + "</h3>"); continue; }
    if (/^>\s?/.test(l)) { out.push("<blockquote>" + inline(l.replace(/^>\s?/, "")) + "</blockquote>"); continue; }
    out.push("<p>" + inline(l) + "</p>");
  }
  closeList(); closeTbl();
  return out.join("\n");
}

/* ── shared bits ───────────────────────────────────────────────────── */
function optionButton(o, selected, onClick, locked, verdict) {
  const b = el("button", "opt");
  b.type = "button";
  b.dataset.value = o.v; // so a repaint can hand focus back to the same option
  if (selected) b.classList.add("sel");
  if (verdict) { if (verdict.right.includes(o.v)) b.classList.add("right"); else if (selected) b.classList.add("wrong"); }
  const otext = el("span", "x", o.x);
  // Tight on purpose: "With a savings plan" is English, not SQL.
  if (/^\s*(SELECT\s+[\s\S]*\bFROM\b|WITH\s+\w+\s+AS\s*\(|CREATE\s+(TABLE|VIEW|INDEX|SCHEMA|ROLE|USER)\b|INSERT\s+INTO\b|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\b|ALTER\s+TABLE\b)/i.test(o.x || "")) otext.classList.add("code");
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
  p.append(el("b", null, localize("Why the exam asks this: ")));
  p.append(document.createTextNode(localize(b.section + " is " + b.weight + " of the scored content, and this topic is one of the tasks it tests.")));
  return p;
}

/** "You last saw this N days ago and got it wrong" — the learner's own history. */
function historyLine(itemId) {
  const r = S.items[itemId];
  if (!r || !r.seen) return null;
  const days = Math.max(0, Math.round((Date.now() - r.seen) / 86400000));
  const p = el("p", "note");
  p.textContent = localize(days === 0 ? "You worked on this earlier today." :
    "You last saw this " + days + " day" + (days === 1 ? "" : "s") + " ago — " + (r.last ? "you got it right." : "you got it wrong."));
  return p;
}

function progressBar(ratio, ok) {
  const b = el("div", "bar"), i = el("i", ok ? "ok" : null);
  i.style.width = Math.min(100, Math.round(ratio * 100)) + "%";
  b.append(i);
  return b;
}
