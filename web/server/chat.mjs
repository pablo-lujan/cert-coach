/**
 * Teaching chat bridge. The quiz loop owns progress; this child owns conversation.
 * Tool profile is read-only for grading (cert_status + cert_theory), with
 * file/research/validation tools for teaching: read, web_search, web_fetch,
 * cert_verify. The quiz loop still owns progress; this child never grades.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EventEmitter } from "node:events";
import { CoreError } from "../../engine/core/cert-core.mjs";
import { RpcProcess } from "./rpc.mjs";
import { detectProviderKey, NO_KEY_REASON } from "./provider-key.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(HERE, "../..");

function textOf(message) {
  return (message?.content || [])
    .filter((x) => x.type === "text")
    .map((x) => x.text)
    .join("");
}

// A long study session eventually overflows a small-context model. When the child
// dies for that reason we compact instead of surfacing a dead chat.
const CONTEXT_OVERFLOW = /context (?:window|length|size)|context (?:is )?too (?:big|large|long)|maximum context|token limit|too many tokens|prompt is too long/i;
const DEFAULT_MAX_TURNS = 12;

function isContextOverflow(message) {
  return CONTEXT_OVERFLOW.test(String(message || ""));
}

function contextBlock(state) {
  const lines = [];
  lines.push(`[cert] ${state?.cert || "?"} · ${state?.mode || "practice"} · phase=${state?.phase || "idle"}`);
  if (state?.meta?.readiness) lines.push(`[readiness] ${state.meta.readiness}`);
  if (state?.meta?.node) lines.push(`[node] ${state.meta.node}`);
  if (state?.q) {
    lines.push(`[question] ${state.q.domain || ""}/${state.q.node || ""}`);
    lines.push(state.q.stem || "");
    for (const o of state.q.options || []) lines.push(`${o.value}. ${o.text}`);
    lines.push("[answer key is not available in phase=question]");
  }
  if (state?.feedback) {
    const f = state.feedback;
    lines.push(`[graded] ${f.correct ? "correct" : "incorrect"} · answer ${(f.answer || []).join(",")} · learner ${(f.selected || []).join(",")}`);
    if (f.explanation) lines.push(`[explanation] ${f.explanation}`);
    if (f.source) lines.push(`[source] ${f.source}`);
  }
  if (state?.teach) {
    lines.push(`[teach] ${state.teach.title || state.teach.node || ""}`);
    if (state.teach.summary) lines.push(state.teach.summary);
  }
  return lines.join("\n");
}

export class ChatBridge extends EventEmitter {
  constructor({ root, cert, cliPath, sessionDir = "", session = false, maxTurns, hasKey }) {
    super();
    this.root = root;
    this.cert = cert;
    this.cliPath = cliPath || "";
    this.sessionDir = sessionDir;
    this.session = session;
    this.rpc = null;
    this.busy = false;
    this.history = [];
    // Chat is the only key-gated feature; study works without a key. Detect up
    // front so a keyless colleague sees an explanation instead of an auth error.
    const key = hasKey ? { found: Boolean(hasKey()), source: "injected" } : detectProviderKey();
    this.key = key;
    // Context hygiene: rotate the pi child before it outgrows a small-context model,
    // carrying a short recap of earlier turns into the fresh session.
    const configured = Number(maxTurns ?? process.env.CERT_COACH_CHAT_MAX_TURNS ?? DEFAULT_MAX_TURNS);
    this.maxTurns = Number.isFinite(configured) && configured > 0 ? Math.floor(configured) : DEFAULT_MAX_TURNS;
    this.turns = 0;
    this.rotations = 0;
    this.recap = "";
    this.lastRotateReason = "";
    this.error = !cliPath
      ? "Teaching chat is unavailable: no pi CLI found. Pass --pi <pi|path> or set PI_BIN."
      : key.found
        ? null
        : NO_KEY_REASON;
    this._assistant = "";
    this._tools = new Map();
  }

  status() {
    return {
      enabled: Boolean(this.cliPath) && Boolean(this.key?.found),
      running: Boolean(this.rpc?.running),
      busy: this.busy,
      error: this.error,
      keyDetected: Boolean(this.key?.found),
      keySource: this.key?.source || "none",
      turns: this.turns,
      maxTurns: this.maxTurns,
      rotations: this.rotations,
      lastRotateReason: this.lastRotateReason,
      stderr: (this.rpc?.stderr || "").slice(-1200),
    };
  }

  _emitEvent(event) {
    this.emit("event", event);
  }

  async ensure() {
    if (this.rpc?.running) return;
    if (!this.cliPath) throw new CoreError("CHAT_DISABLED", "Teaching chat is unavailable: no pi CLI. Start with --pi <path> or set PI_BIN.");
    if (!this.key?.found) throw new CoreError("CHAT_NO_KEY", NO_KEY_REASON);
    const args = [
      "--extension", path.join(PACKAGE_ROOT, ".pi/extensions/cert-coach.ts"),
      "--tools", "cert_status,cert_theory,read,web_search,web_fetch,cert_verify",
      "--no-context-files",
      "--append-system-prompt", path.join(PACKAGE_ROOT, "web/prompts", "web-coach.md"),
    ];
    if (this.session && this.sessionDir) args.push("--session-dir", this.sessionDir);
    else args.push("--no-session");
    const rpc = new RpcProcess({
      cliPath: this.cliPath,
      cwd: this.root,
      args,
      env: { CERT_COACH_SURFACE: "web", CERT_COACH_CERT: this.cert },
    });
    rpc.on("event", (ev) => this._onRpc(ev));
    rpc.on("exit", (e) => {
      this.busy = false;
      this.rpc = null;
      if (isContextOverflow(e.message)) {
        // Compact rather than dead-end: keep the learner's thread alive.
        this.recap = this._buildRecap();
        this.turns = 0;
        this.rotations += 1;
        this.lastRotateReason = "context-overflow";
        this.error = null;
        this._emitEvent({ type: "chat.rotated", reason: "context-overflow", rotations: this.rotations, hasRecap: Boolean(this.recap) });
        this._emitEvent({ type: "chat.error", error: "Context limit reached. Earlier turns were summarised - your next message continues the conversation.", recoverable: true });
        return;
      }
      this.error = e.message;
      this._emitEvent({ type: "chat.error", error: e.message });
    });
    await rpc.start();
    this.rpc = rpc;
    this.error = null;
  }

  _onRpc(ev) {
    if (ev.type === "agent_start") {
      this.busy = true;
      this._assistant = "";
      this._emitEvent({ type: "chat.start" });
      return;
    }
    if (ev.type === "message_update") {
      const u = ev.assistantMessageEvent;
      if (u?.type === "text_delta" && u.delta) {
        this._assistant += u.delta;
        this._emitEvent({ type: "chat.delta", text: u.delta });
      }
      return;
    }
    if (ev.type === "message_end" && ev.message?.role === "assistant") {
      const text = textOf(ev.message);
      if (text) {
        this._assistant = text;
        this.history.push({ role: "assistant", text, at: new Date().toISOString() });
        if (this.history.length > 200) this.history = this.history.slice(-200);
        this._emitEvent({ type: "chat.message", text });
      }
      return;
    }
    if (ev.type === "tool_execution_start") {
      this._tools.set(ev.toolCallId, { name: ev.toolName, args: ev.args });
      this._emitEvent({ type: "chat.tool", id: ev.toolCallId, name: ev.toolName, args: ev.args, status: "start" });
      return;
    }
    if (ev.type === "tool_execution_update") {
      this._emitEvent({ type: "chat.tool", id: ev.toolCallId, name: ev.toolName, args: ev.args, partial: ev.partialResult, status: "update" });
      return;
    }
    if (ev.type === "tool_execution_end") {
      const text = (ev.result?.content || []).filter((x) => x.type === "text").map((x) => x.text).join("\n");
      this._emitEvent({ type: "chat.tool", id: ev.toolCallId, name: ev.toolName, status: "end", isError: ev.isError === true, text });
      this._tools.delete(ev.toolCallId);
      return;
    }
    if (ev.type === "agent_settled") {
      this.busy = false;
      this._emitEvent({ type: "chat.done" });
      return;
    }
    if (ev.type === "extension_error") {
      this.error = ev.error;
      this._emitEvent({ type: "chat.error", error: ev.error });
      return;
    }
    if (ev.type === "extension_ui_request") {
      // v1 tools do not request UI. Emit for diagnostics; do not auto-answer.
      this._emitEvent({ type: "chat.ui", request: ev });
      return;
    }
  }

  /** Short recap of earlier turns, injected once into a fresh session. */
  _buildRecap(limit = 6) {
    const users = this.history.filter((m) => m.role === "user").slice(-limit);
    const lastAssistant = [...this.history].reverse().find((m) => m.role === "assistant");
    const lines = [];
    if (users.length) {
      lines.push("Earlier in this session the learner asked:");
      for (const m of users) lines.push(`- ${String(m.text).replace(/\s+/g, " ").slice(0, 160)}`);
    }
    if (lastAssistant?.text) {
      lines.push(`Where we left off: ${String(lastAssistant.text).replace(/\s+/g, " ").slice(0, 400)}`);
    }
    return lines.join("\n");
  }

  /** Stop the child so the next prompt starts a fresh pi session. */
  async rotate(reason = "turn-limit") {
    if (this.rpc) {
      try { await this.rpc.stop(); } catch { /* ignore */ }
      this.rpc = null;
    }
    this.recap = this._buildRecap();
    this.turns = 0;
    this.rotations += 1;
    this.lastRotateReason = reason;
    this.busy = false;
    this._emitEvent({ type: "chat.rotated", reason, rotations: this.rotations, hasRecap: Boolean(this.recap) });
    return this.recap;
  }

  async prompt(text, state) {
    const clean = String(text || "").trim();
    if (!clean) throw new CoreError("EMPTY_PROMPT", "Message is empty.");
    if (this.turns >= this.maxTurns) await this.rotate("turn-limit");
    await this.ensure();
    this.history.push({ role: "user", text: clean, at: new Date().toISOString() });
    if (this.history.length > 200) this.history = this.history.slice(-200);
    this._emitEvent({ type: "chat.user", text: clean });
    this.busy = true;
    this.error = null;
    const parts = [];
    if (this.recap) {
      parts.push(`[session recap - earlier turns were summarised to keep this conversation responsive]\n${this.recap}`);
      this.recap = "";
    }
    parts.push(contextBlock(state));
    parts.push(`[learner]\n${clean}`);
    this.turns += 1;
    const disposition = await this.rpc.prompt(parts.join("\n\n"));
    return { disposition };
  }

  async abort() {
    if (!this.rpc?.running) return;
    await this.rpc.abort();
  }

  async stop() {
    if (this.rpc) await this.rpc.stop();
    this.rpc = null;
    this.busy = false;
  }
}
