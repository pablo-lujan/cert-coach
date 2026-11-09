/**
 * Minimal strict-JSONL RPC client for the pi teaching child.
 *
 * We do not use readline: U+2028/U+2029 are valid inside JSON strings. The
 * client spawns via process.execPath so Windows works without a `node` shim.
 */
import { spawn } from "node:child_process";
import { StringDecoder } from "node:string_decoder";
import { EventEmitter } from "node:events";
import { CoreError } from "../../engine/core/cert-core.mjs";

export class RpcProcess extends EventEmitter {
  constructor({ cliPath, cwd, args = [], env = {} }) {
    super();
    this.cliPath = cliPath;
    this.cwd = cwd;
    this.args = args;
    this.env = env;
    this.child = null;
    this.decoder = new StringDecoder("utf8");
    this.buffer = "";
    this.stderr = "";
    this.pending = new Map();
    this.seq = 0;
    this.exitError = null;
    this.stopped = false;
  }

  get running() {
    return Boolean(this.child && this.child.exitCode === null && !this.exitError);
  }

  async start() {
    if (this.child) return;
    if (!this.cliPath) throw new CoreError("CHAT_DISABLED", "No pi CLI configured. Pass --pi or set PI_BIN.");
    this.stopped = false;
    this.exitError = null;
    const child = spawn(process.execPath, [this.cliPath, "--mode", "rpc", ...this.args], {
      cwd: this.cwd,
      env: { ...process.env, ...this.env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.child = child;
    child.stdout.on("data", (chunk) => this._onData(chunk));
    child.stderr.on("data", (chunk) => {
      this.stderr = (this.stderr + chunk.toString()).slice(-64_000);
      this.emit("stderr", chunk.toString());
    });
    child.once("exit", (code, signal) => {
      const err = new Error(`pi RPC exited (code=${code} signal=${signal}). ${this.stderr.slice(-800)}`);
      if (!this.stopped) {
        this.exitError = err;
        this.emit("exit", err);
      }
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    });
    child.once("error", (e) => {
      this.exitError = e;
      this.emit("exit", e);
    });
    child.stdin.on("error", (e) => {
      this.exitError = e;
      this.emit("exit", e);
    });
    await new Promise((resolve) => setTimeout(resolve, 120));
    if (this.child.exitCode !== null || this.exitError) throw this.exitError || new Error("pi RPC failed to start");
  }

  _onData(chunk) {
    this.buffer += this.decoder.write(chunk);
    let i;
    while ((i = this.buffer.indexOf("\n")) !== -1) {
      let line = this.buffer.slice(0, i);
      this.buffer = this.buffer.slice(i + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.trim()) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        this.emit("badline", line);
        continue;
      }
      if (msg.type === "response" && msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.success === false) p.reject(new Error(msg.error || "RPC command failed"));
        else p.resolve(msg);
        continue;
      }
      this.emit("event", msg);
    }
  }

  send(type, data = {}, timeoutMs = 30_000) {
    if (!this.child || !this.running) return Promise.reject(this.exitError || new Error("pi RPC is not running."));
    const id = `c${++this.seq}`;
    const command = { id, type, ...data };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC ${type} timed out.`));
      }, timeoutMs);
      timer.unref?.();
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      try {
        this.child.stdin.write(JSON.stringify(command) + "\n");
      } catch (e) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(e);
      }
    });
  }

  async prompt(message) {
    const res = await this.send("prompt", { message }, 120_000);
    return res.data?.disposition;
  }

  async abort() {
    return this.send("abort", {});
  }

  async getState() {
    return (await this.send("get_state")).data;
  }

  /** Reserved for extension dialogs; the v1 teaching tools do not use UI. */
  respondUi(id, response) {
    if (!this.child) return;
    this.child.stdin.write(JSON.stringify({ type: "extension_ui_response", id, ...response }) + "\n");
  }

  async stop() {
    if (!this.child) return;
    this.stopped = true;
    const child = this.child;
    this.child = null;
    try { child.stdin.end(); } catch { /* ignore */ }
    await new Promise((resolve) => {
      const t = setTimeout(() => {
        try { child.kill("SIGKILL"); } catch { /* ignore */ }
        resolve();
      }, 1200);
      child.once("exit", () => { clearTimeout(t); resolve(); });
      try { child.kill("SIGTERM"); } catch { /* ignore */ }
    });
  }
}
