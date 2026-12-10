/**
 * Interactive question formats: build-list (order), drag-drop (match),
 * dropdown (fill the blank), yes_no_table (one judgement per row) and the
 * diagram formats. Each renders its controls into a container and reads the
 * user's ordered answer back from the DOM, so the study and exam cards share
 * one implementation.
 *
 * The "selection" for these formats is an ORDERED ARRAY of values (position
 * matters), unlike the mcq/multi Set in store.selected.
 */

export function isInteractive(type) {
  return type === "build-list" || type === "drag-drop" || type === "dropdown" || type === "hot-area" || type === "active-screen" || type === "yes_no_table";
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Strip anything executable, fetching or styling before injecting an authored SVG.
 *  innerHTML never runs a <script> it inserts, but it DOES fire inline handlers and it
 *  does fetch a referenced resource, so drop the fetch-capable elements and any
 *  href/src too. A blocklist, and a belt to the CSP's braces: the console's CSP already
 *  forbids every network fetch (connect-src/img-src 'self'). Same rule as the standalone. */
function sanitizeSvg(svg) {
  return String(svg || "")
    .replace(/<\s*(script|style|foreignObject|iframe|object|embed|image|use|a|animate|set|handler|listener)\b[\s\S]*?(<\s*\/\s*\1\s*>|$)/gi, "")
    .replace(/<\s*(script|style|foreignObject|iframe|object|embed|image|use|a)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(xlink:href|href|src)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

/** Inject an authored SVG into a wrapper and return it, ready for click wiring. */
function injectSvg(container, svg) {
  const wrap = document.createElement("div");
  wrap.className = "svg-frame";
  wrap.innerHTML = sanitizeSvg(svg);
  const root = wrap.querySelector("svg");
  if (root) {
    root.removeAttribute("width");
    root.removeAttribute("height");
    root.classList.add("interactive-svg");
  }
  container.append(wrap);
  return wrap;
}

/** Tell the wiring layer (study submit) that an interactive answer changed. */
function notify(container) {
  container.dispatchEvent(new Event("change", { bubbles: true }));
}

function moveItem(list, row, dir) {
  const items = [...list.querySelectorAll(".bl-item")];
  const i = items.indexOf(row);
  const j = i + dir;
  if (j < 0 || j >= items.length) return;
  list.insertBefore(row, dir > 0 ? items[j].nextSibling : items[j]);
}

function renderBuildList(container, q, seed) {
  const opts = (q.options || []).map((o) => ({ value: String(o.value), text: String(o.text) }));
  let order = opts.map((o) => o.value);
  if (Array.isArray(seed) && seed.length === opts.length && seed.every((v) => opts.some((o) => o.value === v))) {
    order = seed;
  } else {
    order = shuffle(opts.map((o) => o.value));
  }
  const list = document.createElement("div");
  list.className = "bl-list";
  for (const v of order) {
    const opt = opts.find((o) => o.value === v);
    const row = document.createElement("div");
    row.className = "bl-item";
    row.dataset.value = v;
    const text = document.createElement("span");
    text.className = "q";
    text.textContent = opt.text;
    const up = document.createElement("button");
    up.type = "button";
    up.className = "ghost small";
    up.textContent = "▲";
    up.addEventListener("click", () => moveItem(list, row, -1));
    const down = document.createElement("button");
    down.type = "button";
    down.className = "ghost small";
    down.textContent = "▼";
    down.addEventListener("click", () => moveItem(list, row, 1));
    row.append(text, up, down);
    list.append(row);
  }
  container.append(list);
}

function makeSelect(choices, value) {
  const select = document.createElement("select");
  select.className = "dd-select";
  const blank = document.createElement("option");
  blank.value = "";
  blank.textContent = "— select —";
  select.append(blank);
  for (const c of choices) {
    const o = document.createElement("option");
    o.value = c.value;
    o.textContent = c.text;
    select.append(o);
  }
  if (value) select.value = value;
  return select;
}

function renderDragDrop(container, q, seed) {
  const opts = (q.options || []).map((o) => ({ value: String(o.value), text: String(o.text) }));
  const targets = shuffle((q.targets || []).map((o) => ({ value: String(o.value), text: String(o.text) })));
  const wrap = document.createElement("div");
  wrap.className = "dd-list";
  opts.forEach((o, i) => {
    const row = document.createElement("div");
    row.className = "dd-row";
    const label = document.createElement("span");
    label.className = "q";
    label.textContent = o.text;
    const select = makeSelect(targets, Array.isArray(seed) ? seed[i] : "");
    row.append(label, select);
    wrap.append(row);
  });
  container.append(wrap);
}

/** yes_no_table: "select one answer per row" — a statement per row, one judgement each. */
function renderYesNoTable(container, q, seed) {
  const rows = (q.rows || []).map((r) => String(r));
  const choices = (q.options || []).map((o) => ({ value: String(o.value), text: String(o.text) }));
  const wrap = document.createElement("div");
  wrap.className = "dd-list";
  rows.forEach((text, i) => {
    const row = document.createElement("div");
    row.className = "dd-row";
    const label = document.createElement("span");
    label.className = "q";
    label.textContent = text;
    const select = makeSelect(choices, Array.isArray(seed) ? seed[i] : "");
    row.append(label, select);
    wrap.append(row);
  });
  container.append(wrap);
}

function renderDropdown(container, q, seed) {
  const opts = (q.options || []).map((o) => ({ value: String(o.value), text: String(o.text) }));
  const blanks = (q.blanks || []).map((b) => (b?.options || []).map((o) => ({ value: String(o.value), text: String(o.text) })));
  const frag = document.createDocumentFragment();
  const stem = String(q.stem || "");
  const re = /\[(\d+)\]/g;
  let last = 0;
  let match;
  let bi = 0;
  while ((match = re.exec(stem)) !== null) {
    if (match.index > last) {
      const span = document.createElement("span");
      span.textContent = stem.slice(last, match.index);
      frag.append(span);
    }
    const forBlank = blanks[bi]?.length ? blanks[bi] : opts;
    frag.append(makeSelect(forBlank, Array.isArray(seed) ? seed[bi] : ""));
    bi++;
    last = match.index + match[0].length;
  }
  if (last < stem.length) {
    const span = document.createElement("span");
    span.textContent = stem.slice(last);
    frag.append(span);
  }
  container.append(frag);
}

/** hot-area: click ONE region of a diagram (single-select, like the real format). */
function renderHotArea(container, q, seed) {
  const wrap = injectSvg(container, q.svg);
  const selected = new Set((seed || []).map((s) => String(s)));
  const areas = [...wrap.querySelectorAll("[data-area]")];
  for (const el of areas) {
    const id = String(el.dataset.area);
    el.classList.toggle("selected", selected.has(id));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const on = el.classList.contains("selected");
      for (const other of areas) other.classList.remove("selected");
      if (!on) el.classList.add("selected");
      notify(container);
    });
  }
}

/** active-screen: click controls in the order you would perform them. */
function renderActiveScreen(container, q, seed) {
  const wrap = injectSvg(container, q.svg);
  const seq = (seed || []).map((s) => String(s));
  const controls = [...wrap.querySelectorAll("[data-action]")];
  const labelOf = (el) => (el.dataset.label || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48);
  const labelMap = {};
  for (const el of controls) labelMap[String(el.dataset.action)] = labelOf(el);

  const readout = document.createElement("div");
  readout.className = "as-seq";
  const renderSeq = () => {
    readout.replaceChildren();
    for (const id of seq) {
      const chip = document.createElement("span");
      chip.className = "as-chip";
      chip.dataset.action = id;
      chip.textContent = labelMap[id] || id;
      readout.append(chip);
    }
  };
  for (const el of controls) {
    const id = String(el.dataset.action);
    el.classList.toggle("selected", seq.includes(id));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const i = seq.indexOf(id);
      if (i >= 0) seq.splice(i, 1);
      else seq.push(id);
      for (const c of controls) c.classList.toggle("selected", seq.includes(String(c.dataset.action)));
      renderSeq();
      notify(container);
    });
  }
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "ghost small";
  clear.textContent = "Clear sequence";
  clear.addEventListener("click", () => {
    seq.length = 0;
    for (const c of controls) c.classList.remove("selected");
    renderSeq();
    notify(container);
  });
  renderSeq();
  const bar = document.createElement("div");
  bar.className = "as-bar";
  const hint = document.createElement("span");
  hint.className = "muted";
  hint.textContent = "Click the controls in the order you would perform them.";
  bar.append(hint, clear);
  container.append(bar, readout);
}

/** Render an interactive question into `container`, seeded from a prior answer. */
export function renderInteractive(container, q, seed) {
  const sel = Array.isArray(seed) ? seed : [];
  container.replaceChildren();
  if (q.type === "dropdown") {
    renderDropdown(container, q, sel);
    return;
  }
  const prompt = document.createElement("p");
  prompt.className = "interactive-prompt";
  prompt.textContent = q.stem || "";
  container.append(prompt);
  if (q.type === "build-list") renderBuildList(container, q, sel);
  else if (q.type === "drag-drop") renderDragDrop(container, q, sel);
  else if (q.type === "yes_no_table") renderYesNoTable(container, q, sel);
  else if (q.type === "hot-area") renderHotArea(container, q, sel);
  else if (q.type === "active-screen") renderActiveScreen(container, q, sel);
}

/** The ordered answer array, positionally aligned to the answer key. */
export function collectInteractive(container, q) {
  if (q.type === "build-list") {
    return [...container.querySelectorAll(".bl-item")].map((el) => el.dataset.value);
  }
  if (q.type === "hot-area") {
    return [...container.querySelectorAll("[data-area].selected")].map((el) => el.dataset.area);
  }
  if (q.type === "active-screen") {
    return [...container.querySelectorAll(".as-seq .as-chip")].map((el) => el.dataset.action);
  }
  if (q.type === "yes_no_table") {
    // One value per row, deliberately NOT filtered: a blank row must keep its
    // position, or a half-filled table would collect into a shorter array and
    // grade against the wrong rows.
    return [...container.querySelectorAll(".dd-select")].map((el) => el.value);
  }
  return [...container.querySelectorAll(".dd-select")].map((el) => el.value).filter(Boolean);
}

/** True when every control has a value (so the answer is submittable). */
export function isInteractiveComplete(container, q) {
  if (q.type === "build-list") return container.querySelectorAll(".bl-item").length > 0;
  if (q.type === "hot-area") return container.querySelectorAll("[data-area].selected").length > 0;
  if (q.type === "active-screen") return container.querySelectorAll(".as-seq .as-chip").length > 0;
  const selects = [...container.querySelectorAll(".dd-select")];
  return selects.length > 0 && selects.every((s) => s.value);
}
