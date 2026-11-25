/**
 * The probe sheet — the one batched surface (docs/plan-2026-11-25/01 §Step 2).
 *
 * 20 questions on one page, answered at the learner's own pace. Each answer is
 * graded by the server as it lands and the reply carries the whole sheet back, so
 * a reload (or a second tab) shows exactly the same thing. The card renders its
 * own answer area; the interactive types reuse spa-interactive.js with the card
 * as their container. No fetch calls here: every action dispatches an event and
 * the wiring layer in app.js owns the network.
 *
 * The sheet updates **in place**: only the card whose state changed is rebuilt.
 * Rebuilding the whole sheet emptied the scroll container, which reset the page to
 * the top and threw the learner away from the card that had just opened — the
 * reported bug of 2026-11-25.
 */
import { renderMarkdownInto } from "./spa-mermaid.js";
import { renderInteractive, isInteractive, collectInteractive, isInteractiveComplete } from "./spa-interactive.js";
import { safeHttpUrl, imageSrc } from "./spa-logic.js";

/** Per-card selections for the non-interactive types (interactive ones live in the DOM). */
const picked = new Map();

/** The control the learner just used, so the rebuilt card can take focus back.
 *  Without it the clicked button dies with the old node and focus falls to <body> —
 *  the "focus jumps to the start of the page" report of 2026-11-25. */
let keepFocus = null;

export function resetProbeView() {
  picked.clear();
  keepFocus = null;
}

function tag(t, cls, text) {
  const n = document.createElement(t);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

/** The intro: what the run is, and the history of past runs. */
export function renderProbeIntro(host, { history = [], size = 20 } = {}) {
  host.replaceChildren();
  const card = tag("section", "card");
  card.append(tag("h2", null, `Calibration probe — ${size} questions, all on one page`));
  card.append(tag("p", "muted", "Every area of the exam gets questions, so the run reads a floor and a ceiling per area. Unseen questions come first; run it whenever you want a fresh read. About 20–30 minutes — starting is deliberate."));
  card.append(tag("p", "muted", "Each answer is graded as it lands: the tell, why the other options lose, and on a miss the topic's theory right below the question. Every answer counts as a real attempt."));
  const actions = tag("div", "actions");
  const start = tag("button", "primary", "Start the probe");
  start.type = "button";
  start.id = "probe-start";
  start.addEventListener("click", () => emit("probe:start", {}));
  actions.append(start);
  card.append(actions);
  if (history.length) {
    const box = tag("div", "probe-history");
    box.append(tag("h3", null, "Previous runs"));
    for (const r of history.slice().reverse()) {
      const areas = Object.entries(r.byArea || {}).map(([d, a]) => `${d} ${a.ok}/${a.total}`).join(" · ");
      box.append(tag("div", "probe-run", `${String(r.at || "").slice(0, 10)} · ${r.correct}/${r.total} correct${areas ? " · " + areas : ""}`));
    }
    card.append(box);
  }
  host.append(card);
}

/** The top bar. It carries the counters as data attributes so it can be reused:
 *  a rebuilt node would be a new one every answer, and the finish handler reads
 *  the numbers at click time instead of capturing them once. */
function buildBar(items) {
  const bar = tag("div", "sheet-top");
  bar.append(tag("span", "sheet-count muted", ""));
  const actions = tag("div", "actions");
  const fin = tag("button", "primary", "Finish & calibrate");
  fin.type = "button";
  fin.id = "probe-finish";
  fin.addEventListener("click", () => {
    emit("probe:finish", {
      answered: Number(bar.dataset.answered || 0),
      total: Number(bar.dataset.total || 0),
    });
  });
  actions.append(fin);
  bar.append(actions);
  return bar;
}

function barText(bar, items, answered) {
  bar.dataset.total = String(items.length);
  bar.dataset.answered = String(answered);
  const count = bar.querySelector(".sheet-count");
  if (count) count.textContent = `Probe · ${answered} of ${items.length} answered`;
}

/** One question card, in whatever state the server reports it. */
function buildCard(it, i, items, host, sheet) {
  const card = tag("section", "qcard" + (it.answered ? " done" : ""));
  card.dataset.qid = it.id;
  card.tabIndex = -1; // focusable target: the rebuild hands focus back here, never to <body>

  const top = tag("div", "qtop");
  top.append(tag("span", null, `Question ${i + 1} of ${items.length} · ${it.domainName || it.domain}`));
  top.append(tag("span", null, it.answered ? (it.correct ? "✓" : "✗") : (it.type === "multi" ? "select all that apply" : "one answer")));
  card.append(top);
  card.append(tag("h2", "stem", it.stem || ""));

  const imgs = tag("div", "images");
  for (const im of it.images || []) {
    const src = imageSrc(im);
    if (!src) continue;
    const fig = tag("figure", "exhibit");
    const img = document.createElement("img");
    img.src = src;
    img.alt = im.label || "exhibit";
    img.loading = "lazy";
    fig.append(img, tag("figcaption", null, im.label || "exhibit"));
    imgs.append(fig);
  }
  if (imgs.children.length) card.append(imgs);

  const body = tag("div", "options");
  const interactive = isInteractive(it.type);
  if (it.answered) {
    for (const o of it.options || []) {
      const b = tag("button", "option");
      b.type = "button";
      b.disabled = true;
      if ((it.answer || []).includes(o.value)) b.classList.add("right");
      else if ((it.selected || []).includes(o.value)) b.classList.add("wrong");
      b.append(tag("span", "key", o.value), tag("span", null, o.text || ""));
      body.append(b);
    }
  } else if (interactive) {
    renderInteractive(body, it, []);
  } else {
    const sel = picked.get(it.id) || new Set();
    for (const o of it.options || []) {
      const b = tag("button", "option" + (sel.has(o.value) ? " selected" : ""));
      b.type = "button";
      b.dataset.value = o.value;
      b.append(tag("span", "key", o.value), tag("span", null, o.text || ""));
      b.addEventListener("click", () => {
        if (it.type === "multi") {
          if (sel.has(o.value)) sel.delete(o.value); else sel.add(o.value);
          picked.set(it.id, sel);
          keepFocus = { qid: it.id, value: o.value }; // the tick keeps focus on the same option
          renderProbeSheet(host, sheet);
          return;
        }
        // Single choice: answering is the click (the sheet reveals in place).
        picked.set(it.id, new Set([o.value]));
        keepFocus = { qid: it.id };
        emit("probe:answer", { qid: it.id, selected: [o.value] });
      });
      body.append(b);
    }
  }
  card.append(body);

  if (!it.answered) {
    const row = tag("div", "actions");
    if (it.type === "multi" || interactive) {
      const ck = tag("button", "primary", "Check answer");
      ck.type = "button";
      ck.disabled = it.type === "multi" ? !((picked.get(it.id) || new Set()).size) : !isInteractiveComplete(body, it);
      ck.addEventListener("click", () => {
        const values = interactive ? collectInteractive(body, it) : [...(picked.get(it.id) || [])];
        keepFocus = { qid: it.id };
        emit("probe:answer", { qid: it.id, selected: values });
      });
      row.append(ck);
    }
    const dk = tag("button", "ghost", "I don't know");
    dk.type = "button";
    dk.addEventListener("click", () => {
      keepFocus = { qid: it.id };
      emit("probe:answer", { qid: it.id, selected: [], dontKnow: true });
    });
    row.append(dk);
    card.append(row);
  } else {
    card.append(tag("p", "verdict " + (it.correct ? "good" : "bad"),
      it.correct ? "Correct" : it.dontKnow ? "Marked as \u201cI don't know\u201d" : "Incorrect"));
    card.append(tag("p", "explanation", "Answer: " + ((it.answer || []).join(", ") || "?") + (it.explanation ? "\n\n" + it.explanation : "")));
    const src = safeHttpUrl(it.source || "");
    if (src) {
      const p = tag("p", "source-line");
      const a = tag("a", null, src);
      a.href = src;
      a.target = "_blank";
      a.rel = "noreferrer";
      p.append(a);
      card.append(p);
    }
    if (!it.correct && it.theory?.section) {
      const det = document.createElement("details");
      det.className = "theory";
      det.open = true;
      det.append(tag("summary", null, "Theory — " + (it.theory.title || it.node)));
      const tb = tag("div", "theory-body");
      renderMarkdownInto(tb, it.theory.section);
      det.append(tb);
      card.append(det);
    }
  }
  return card;
}

/** Everything that decides how a card looks, as one short hash. A card whose hash is
 *  unchanged is left alone — that is what keeps the sheet (and the page scroll) still. */
function cardSig(it) {
  const ticks = [...(picked.get(it.id) || [])].sort().join(",");
  const raw = [
    it.answered ? 1 : 0, it.correct ? 1 : 0, it.dontKnow ? 1 : 0,
    (it.selected || []).join(","), (it.answer || []).join(","), ticks,
    (it.options || []).length, it.stem || "", it.explanation || "", it.theory ? (it.theory.title || "1") : "",
    it.domainName || it.domain || "", it.type || "",
  ].join("\u0001");
  let h = 5381;
  for (let i = 0; i < raw.length; i++) h = ((h << 5) + h + raw.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** The sheet itself: every question, its state, and its own reveal.
 *
 *  Only the card whose state changed is rebuilt, in place. Replacing the container — or
 *  every card — reset the page scroll, which is what used to send the learner back to the
 *  top of a 20-question sheet the moment they answered. */
export function renderProbeSheet(host, sheet) {
  const items = sheet?.items || [];
  const answered = items.filter((it) => it.answered).length;

  let bar = host.querySelector(".sheet-top");
  if (!bar) {
    bar = buildBar(items);
    host.replaceChildren(bar);
  }
  barText(bar, items, answered);

  const known = new Map([...host.querySelectorAll(".qcard")].map((n) => [n.dataset.qid, n]));
  items.forEach((it, i) => {
    const old = known.get(it.id);
    const sig = cardSig(it);
    if (old && old.dataset.sig === sig) {
      known.delete(it.id);           // nothing changed for this card: leave the node alone
      return;
    }
    const fresh = buildCard(it, i, items, host, sheet);
    fresh.dataset.sig = sig;
    if (old) {
      old.replaceWith(fresh);
      known.delete(it.id);
      takeFocusBack(fresh, it);
    } else {
      host.append(fresh);
    }
  });
  for (const stale of known.values()) stale.remove();
}

/** Hand focus back to the card the learner just used — the same option on a tick, the card
 *  itself once it is answered (its options are disabled). `preventScroll` keeps the position
 *  exactly where it was: focus must follow the answer, not drag the page anywhere. */
function takeFocusBack(card, it) {
  if (!keepFocus || keepFocus.qid !== it.id) return;
  const want = keepFocus;
  keepFocus = null;
  let target = card;
  if (want.value != null && !it.answered) {
    const value = String(want.value).replace(/["\\]/g, "");
    const opt = card.querySelector(`[data-value="${value}"]`);
    if (opt) target = opt;
  }
  try {
    target.focus({ preventScroll: true });
  } catch {
    try { target.focus(); } catch { /* jsdom without focus options */ }
  }
}
