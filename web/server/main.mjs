#!/usr/bin/env node
/**
 * Phase 1 server CLI: start the server-owned loop and expose the JSON API.
 *
 *   node server/main.mjs --cert DP600 --workspace . --port 0
 *
 * The browser SPA/auth/SSE layer arrives in Phase 2. This process is useful for
 * the Phase 1 HTTP gate and for the future `cert-coach-web` bin.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { CoreError, resolveCert } from "../../engine/core/cert-core.mjs";
import { StudyLoop } from "./loop.mjs";
import { acquireLock } from "./lock.mjs";
import { createStudyServer } from "./http.mjs";
import { newToken } from "./auth.mjs";
import { ChatBridge } from "./chat.mjs";
import { ensurePiCli } from "./pi.mjs";

function opt(argv, name, dflt) {
  const i = argv.indexOf("--" + name);
  if (i === -1) return dflt;
  const v = argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
}
const has = (argv, name) => argv.includes("--" + name);

function openBrowser(url) {
  const done = () => {};
  if (process.platform === "win32") execFile("rundll32.exe", ["url.dll,FileProtocolHandler", url], { windowsHide: true }, done);
  else if (process.platform === "darwin") execFile("open", [url], done);
  else execFile("xdg-open", [url], done);
}

/**
 * Non-internal IPv4 addresses a colleague could plausibly reach, best first.
 * Real LAN ranges (192.168/10/172.16-31) beat virtual-switch adapters such as
 * WSL's vEthernet, which are only reachable from this machine.
 */
function lanAddresses() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family !== "IPv4" || net.internal || net.address.startsWith("169.254.")) continue;
      found.push({ name, address: net.address });
    }
  }
  const rank = ({ name, address }) => {
    let score = 0;
    if (/^192\.168\./.test(address)) score = 40;
    else if (/^10\./.test(address)) score = 30;
    else if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) score = 20;
    if (/vEthernet|WSL|Hyper-V|Virtual|VMware|VirtualBox|Loopback|Tailscale|ZeroTier/i.test(name)) score -= 50;
    return -score;
  };
  return found.sort((a, b) => rank(a) - rank(b));
}

function usage() {
  console.log(`cert-coach-web — local study console

Usage:
  cert-coach-web --cert DP600 [options]

Options:
  --cert <CODE>              Certification workspace (omit if exactly one exists)
  --workspace <PATH>         Root containing <CERT>/ (default: cwd)
  --port <N>                 HTTP port (default: 0 = random)
  --host <ADDR>              bind address (default 127.0.0.1 = this machine only;
                             0.0.0.0 = whole LAN — this exposes the question bank,
                             keep the token private)
  --with-chat                show the teaching chat rail (default: hidden)
  --with-logs                show the Logs tab (default: hidden)
  --token <T>                access token (default: generated)
  --no-open                  do not open the browser
  --pi <CMD|PATH>            pi command or CLI path (default: pi/PI_BIN/dependency)
  --session-dir <PATH>       persist chat history (default: ephemeral)
  --mode <probe|drill|practice|mock>  default practice
  --probe-size <N>           diagnostic probe length (default 20)
  --mock-minutes <N>        mock time limit (0 = untimed)
  --domain <ID>              restrict to a domain
  --node <ID>                restrict to a concept node
  --include-unverified       allow pending/unverified questions
  --answer-timeout <SEC>     default 1800
  --next-timeout <SEC>       default 1800
  --no-teach-gate            disable the teach pause
  --teach-threshold <0..1>   default 0.5
  --teach-misses <N>         default 2
`);
}

export async function main() {
  const argv = process.argv.slice(2);
  if (has(argv, "help") || has(argv, "h")) {
    usage();
    return;
  }
  const root = path.resolve(String(opt(argv, "workspace", process.cwd())));
  const requested = opt(argv, "cert", "");
  if (requested === true) throw new CoreError("CONFIG", "--cert needs a value.");
  const cert = resolveCert(root, requested === "" ? undefined : String(requested));

  const loopOpts = {
    root,
    mode: String(opt(argv, "mode", "practice")),
    domain: opt(argv, "domain", undefined) || undefined,
    node: opt(argv, "node", undefined) || undefined,
    includeUnverified: has(argv, "include-unverified"),
    answerTimeoutMs: Math.max(0, Number(opt(argv, "answer-timeout", 1800))) * 1000,
    nextTimeoutMs: Math.max(0, Number(opt(argv, "next-timeout", 1800))) * 1000,
    teachGate: !has(argv, "no-teach-gate"),
    teachThreshold: Number(opt(argv, "teach-threshold", 0.5)),
    teachMisses: Number(opt(argv, "teach-misses", 2)),
    probeSize: Math.max(1, Number(opt(argv, "probe-size", 20)) || 20),
    mockMinutes: Math.max(0, Number(opt(argv, "mock-minutes", 0)) || 0),
  };
  const { cliPath, installed, installError } = ensurePiCli(opt(argv, "pi", ""));
  if (installed) console.log("pi: installed @earendil-works/pi-coding-agent (was missing).");
  else if (!cliPath) console.warn(`pi: not found; auto-install failed — ${installError || "no npm/network"}. Teaching chat stays disabled.`);
  const sessionDir = opt(argv, "session-dir", "") || "";
  const makeLoop = (code) => new StudyLoop({ ...loopOpts, cert: code });
  const makeChat = (code) =>
    new ChatBridge({
      root,
      cert: code,
      cliPath,
      sessionDir,
      session: Boolean(sessionDir),
    });

  let loop = makeLoop(cert.code);
  let chat = makeChat(cert.code);
  const runtime = { loop, chat };
  let lock = acquireLock(root, { cert: cert.code, runId: loop.runId });
  let api = null;
  let shuttingDown = false;

  const switchCert = async (requestedCode) => {
    const nextCert = resolveCert(root, String(requestedCode || ""));
    if (nextCert.code === runtime.loop.certCode) return nextCert.code;
    const nextLoop = makeLoop(nextCert.code);
    const nextChat = makeChat(nextCert.code);
    try {
      await runtime.chat.stop();
    } catch {
      /* best effort */
    }
    try {
      runtime.loop.stop("switching certification");
    } catch {
      /* best effort */
    }
    try {
      lock.release();
    } catch {
      /* best effort */
    }
    const nextLock = acquireLock(root, { cert: nextCert.code, runId: nextLoop.runId });
    try {
      await nextLoop.start();
    } catch (e) {
      nextLock.release();
      throw e;
    }
    runtime.loop = nextLoop;
    runtime.chat = nextChat;
    lock = nextLock;
    return nextCert.code;
  };

  const shutdown = async (signal = "shutdown") => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      runtime.loop.stop(`server ${signal}`);
    } catch {
      /* best effort */
    }
    try {
      await runtime.chat.stop();
    } catch {
      /* best effort */
    }
    try {
      lock.release();
    } catch {
      /* best effort */
    }
    if (api) await api.close();
  };

  try {
    await loop.start();
    const token = String(opt(argv, "token", process.env.CERT_COACH_TOKEN || newToken()));
    if (!token || token === "true") throw new CoreError("CONFIG", "--token needs a value.");
    // The teaching chat and the Logs tab are opt-in: they were rarely used and
    // the chat needs a provider key, while the log duplicates what the Path and
    // Dashboard already show. Both stay available via the flags below.
    const ui = { chat: has(argv, "with-chat"), logs: has(argv, "with-logs") };
    api = createStudyServer({ root, token, runtime, switchCert, ui });
    const port = Number(opt(argv, "port", 0));
    const host = String(opt(argv, "host", "127.0.0.1"));
    const addr = await api.listen(port, host);
    // 0.0.0.0 is not a destination: print URLs a browser can actually open.
    const bound = host === "0.0.0.0" || host === "::";
    const candidates = bound ? lanAddresses() : [{ name: host, address: host }];
    const shownHost = candidates[0]?.address || "127.0.0.1";
    const browserUrl = `http://${shownHost}:${addr.port}/?token=${encodeURIComponent(token)}`;
    console.log(`${cert.code} loop: ${browserUrl}`);
    for (const extra of candidates.slice(1)) {
      console.log(`${" ".repeat(cert.code.length + 7)}also: http://${extra.address}:${addr.port}/?token=${encodeURIComponent(token)}  (${extra.name})`);
    }
    if (shownHost !== "127.0.0.1" && shownHost !== "localhost") {
      console.warn(`WARNING: bound to ${host} — anyone who can reach ${shownHost}:${addr.port} and has the token can read the question bank. Keep it inside your network.`);
    }
    console.log(`runId ${runtime.loop.runId} · state ${runtime.loop.getState().phase}`);
    const chat = runtime.chat;
    console.log(
      chat.status().enabled
        ? `chat: enabled (${chat.cliPath}, key from ${chat.status().keySource})`
        : `chat: disabled — ${chat.error || "pass --pi or set PI_BIN"}`
    );
    if (!chat.status().enabled) console.log("study: fully available without a key (probe, practice, mock, teach cards, Path, Theory)");
    if (!has(argv, "no-open") && process.env.CERT_COACH_NO_OPEN !== "1") openBrowser(browserUrl);
    process.once("SIGINT", () => shutdown("SIGINT").finally(() => process.exit(0)));
    process.once("SIGTERM", () => shutdown("SIGTERM").finally(() => process.exit(0)));
    await new Promise(() => {});
  } catch (e) {
    await shutdown("startup failure");
    throw e;
  }
}

const invoked = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invoked) {
  main().catch((e) => {
    console.error(`ERROR: ${e?.message || e}`);
    process.exit(1);
  });
}
