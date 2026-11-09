/**
 * Leaf UI helpers: connection dot, notice bar, card switching, phase pill,
 * layout toggle, and the coach status log.
 *
 * No feature logic lives here, so every module can depend on these freely.
 */
import { el } from "./spa-dom.js";
import { store } from "./spa-store.js";

export function setConnection(kind) {
  el.connection.classList.remove("live", "down");
  if (kind === "live") el.connection.classList.add("live");
  if (kind === "down") el.connection.classList.add("down");
  el.connection.title = kind === "live" ? "live" : kind === "down" ? "reconnecting" : "connecting";
}

export function showNotice(text) {
  if (!text) {
    el.notice.hidden = true;
    el.notice.textContent = "";
    return;
  }
  el.notice.hidden = false;
  el.notice.textContent = text;
}

/** Show exactly one of the study cards. `null` shows none. */
export function only(card) {
  for (const c of [el.loading, el.idle, el.question, el.feedback, el.teach, el.mock]) {
    if (c) c.hidden = c !== card;
  }
}

export function setPhase(phase) {
  el.phasePill.textContent = phase || "idle";
}

export function setLayout(name) {
  store.activeLayout = ["triptych", "command"].includes(name) ? name : "triptych";
  el.app.dataset.layout = store.activeLayout;
  for (const b of el.layoutButtons) b.classList.toggle("active", b.dataset.appLayout === store.activeLayout);
  localStorage.setItem("certCoachLayout", store.activeLayout);
  return store.activeLayout;
}

/** Prepend coach log lines (newest first) and cap the list at 80. */
export function appendStatus(lines) {
  for (const item of lines || []) {
    const div = document.createElement("div");
    div.className = "status-line";
    const t = item?.at ? new Date(item.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";
    const strong = document.createElement("strong");
    strong.textContent = t ? `${t} ` : "";
    const span = document.createElement("span");
    span.textContent = item?.line || "";
    div.append(strong, span);
    el.statusLog.prepend(div);
  }
  while (el.statusLog.children.length > 80) el.statusLog.lastChild.remove();
  // Newest just under the "Coach log" title; older entries stay below.
  el.statusLog.parentElement.scrollTop = 0;
}
