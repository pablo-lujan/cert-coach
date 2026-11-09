/**
 * Teaching-chat panel: message log, streaming answer, tool cards, and the
 * lifecycle events the server emits while a pi session answers.
 *
 * The server may compact a long session (chat.rotated); that surfaces here as a
 * dashed "session compacted" line so a context reset is never invisible.
 */
import { el } from "./spa-dom.js";
import { store } from "./spa-store.js";
import { showNotice } from "./spa-ui.js";
import { renderMarkdownInto } from "./spa-mermaid.js";
import { api } from "./spa-api.js";

function chatScroll(force = false) {
  if (!el.chatLog) return;
  const near = el.chatLog.scrollHeight - el.chatLog.scrollTop - el.chatLog.clientHeight < 80;
  if (force || near) el.chatLog.scrollTop = el.chatLog.scrollHeight;
}

export function appendChatMessage(role, text) {
  const div = document.createElement("div");
  div.className = "chat-msg " + (role === "user" ? "user" : role === "system" ? "system" : "assistant");
  if (role === "assistant") renderMarkdownInto(div, text);
  else div.textContent = text;
  el.chatLog.append(div);
  chatScroll();
  return div;
}

function setChatStatus(kind, text) {
  el.chatStatus.className = "chat-status" + (kind === "live" ? " live" : kind === "busy" ? " busy" : "");
  el.chatStatus.textContent = text;
}

/** Reflect the stored chat readiness into the composer controls. */
export function syncChatControls() {
  const { enabled, reason, busy } = store.chat;
  el.chatInput.disabled = !enabled;
  el.chatSend.disabled = !enabled || busy;
  el.chatStop.hidden = !busy;
  el.chatSend.textContent = enabled ? "Send" : "Chat off";
  setChatStatus(busy ? "busy" : enabled ? "live" : "off", busy ? "thinking" : enabled ? "ready" : "offline");
  el.chatStatus.title = enabled ? "Teaching chat ready" : (reason || "Teaching chat disabled");
}

export function renderChatHistory(messages) {
  el.chatLog.replaceChildren();
  for (const m of messages || []) {
    if (m.role === "user" || m.role === "assistant") appendChatMessage(m.role, m.text);
  }
  if (!el.chatLog.children.length) {
    const empty = document.createElement("div");
    empty.className = "chat-empty";
    empty.textContent = store.chat.enabled
      ? "Ask about the current question, a concept, or why an answer is right. The coach teaches; the quiz card grades."
      : (store.chat.reason || "Teaching chat is disabled. Start the server with --pi <pi|path> or set PI_BIN.");
    el.chatLog.append(empty);
  }
}

function renderTool(event) {
  let card = store.toolCards.get(event.id);
  if (event.status === "start" || !card) {
    card = document.createElement("div");
    card.className = "chat-tool";
    const head = document.createElement("div");
    head.className = "tool-head";
    const name = document.createElement("span");
    name.textContent = event.name || "tool";
    const state = document.createElement("span");
    state.className = "muted";
    head.append(name, state);
    const body = document.createElement("pre");
    body.className = "tool-body";
    card.append(head, body);
    el.chatLog.append(card);
    store.toolCards.set(event.id, card);
  }
  const state = card.querySelector(".tool-head .muted");
  const body = card.querySelector(".tool-body");
  if (event.status === "end") {
    state.textContent = event.isError ? "error" : "done";
    if (event.isError) card.classList.add("error");
    body.textContent = (event.text || "").slice(0, 3000);
  } else {
    state.textContent = event.status === "start" ? "running" : "…";
    if (event.partial) body.textContent = JSON.stringify(event.partial).slice(0, 1000);
    else if (event.args) body.textContent = JSON.stringify(event.args).slice(0, 1000);
  }
  chatScroll();
}

export function handleChatEvent(event) {
  const chat = store.chat;
  switch (event.type) {
    case "chat.user": {
      if (chat.pendingUser && chat.pendingUser === event.text) chat.pendingUser = "";
      else appendChatMessage("user", event.text);
      break;
    }
    case "chat.start": {
      chat.busy = true;
      syncChatControls();
      chat.stream = { div: appendChatMessage("assistant", ""), text: "" };
      break;
    }
    case "chat.delta": {
      if (!chat.stream) chat.stream = { div: appendChatMessage("assistant", ""), text: "" };
      chat.stream.text += event.text || "";
      chat.stream.div.textContent = chat.stream.text;
      chatScroll();
      break;
    }
    case "chat.message": {
      if (!chat.stream) chat.stream = { div: appendChatMessage("assistant", ""), text: "" };
      renderMarkdownInto(chat.stream.div, event.text || "");
      chat.stream = null;
      chatScroll();
      break;
    }
    case "chat.tool": {
      renderTool(event);
      break;
    }
    case "chat.done": {
      chat.busy = false;
      syncChatControls();
      chat.stream = null;
      break;
    }
    case "chat.error": {
      chat.busy = false;
      chat.stream = null;
      syncChatControls();
      showNotice(event.error || "Chat failed.");
      break;
    }
    case "chat.rotated": {
      // The server compacted the session before it ran out of context.
      appendChatMessage(
        "system",
        event.reason === "context-overflow"
          ? "Context limit reached - earlier turns were summarised. Keep going."
          : "Long session - starting a fresh context with a recap of earlier turns."
      );
      break;
    }
    default:
      break;
  }
}

export async function sendChat() {
  const text = el.chatInput.value.trim();
  if (!text || !store.chat.enabled || store.chat.busy) return;
  el.chatInput.value = "";
  store.chat.pendingUser = text;
  appendChatMessage("user", text);
  store.chat.busy = true;
  syncChatControls();
  try {
    const res = await api("/api/prompt", { text });
    if (res.disposition === "handled") {
      store.chat.busy = false;
      syncChatControls();
    }
  } catch (e) {
    store.chat.busy = false;
    store.chat.pendingUser = "";
    syncChatControls();
    showNotice(e.message);
  }
}

export async function abortChat() {
  try {
    await api("/api/abort", {});
    // Reflect the stop immediately. Waiting for the `chat.done` event left the
    // controls disabled and the status on "thinking" for a couple of seconds,
    // so Stop looked like it had not worked. The server's abort is authoritative;
    // a later chat.done is idempotent.
    store.chat.busy = false;
    syncChatControls();
    setChatStatus("live", "stopped");
  } catch (e) {
    showNotice(e.message);
  }
}
