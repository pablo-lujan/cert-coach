/**
 * Phase 2 HTTP surface: token auth, security headers, SSE, static SPA, local
 * exhibits, and a guarded remote image proxy.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CoreError, computeReadiness, isVerified, loadCert, retention, teachingCard, writeJsonAtomic } from "../../engine/core/cert-core.mjs";
import { buildPrime } from "../../engine/scripts/build_prime.mjs";
import { readStatus } from "./page-state.mjs";
import { isAuthorized, sameToken, setAuthCookie, originAllowed } from "./auth.mjs";
import { localAssetPath, proxyRemote } from "./assets.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(HERE, "..", "public");
const MAX_BODY = 1024 * 1024;

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

const CSP =
  "default-src 'none'; " +
  "script-src 'self'; " +
  "style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; " +
  "connect-src 'self'; " +
  "font-src 'none'; worker-src 'none'; frame-src 'none'; media-src 'none'; manifest-src 'none'; " +
  "base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";

function security(res) {
  res.setHeader("Content-Security-Policy", CSP);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

function sendJson(res, code, body) {
  security(res);
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

function sendText(res, code, body, type = "text/plain; charset=utf-8") {
  security(res);
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

function sendFile(res, file, type, cache = "no-store", extra = {}) {
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch {
    return sendText(res, 404, "not found");
  }
  security(res);
  res.writeHead(200, { "content-type": type, "cache-control": cache, ...extra });
  res.end(buf);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size > MAX_BODY) {
        reject(new CoreError("BODY_TOO_LARGE", "Request body is too large."));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new CoreError("BAD_JSON", "Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function statusFor(e) {
  switch (e?.code) {
    case "INVALID_ANSWER":
    case "BAD_JSON":
    case "BODY_TOO_LARGE":
    case "ASSET_URL":
    case "ASSET_TYPE":
    case "ASSET_SIZE":
    case "ASSET_EMPTY":
      return 400;
    case "ASSET_FETCH":
      return 502;
    case "STALE_REV":
    case "STALE_RUN":
    case "STALE_QID":
    case "PHASE":
    case "LOOP_IDLE":
    case "LOCKED":
    case "SECTION_LOCKED":
      return 409;
    case "CERT_NOT_FOUND":
    case "CERT_INCOMPLETE":
    case "NO_QUESTION":
      return 404;
    default:
      return 500;
  }
}

function requireAuth(req, res, token) {
  if (isAuthorized(req, token)) return true;
  sendJson(res, 401, { ok: false, code: "UNAUTHORIZED", error: "Missing or invalid token. Open the URL printed by the server." });
  return false;
}

function sse(req, res, root, loop, chat, url) {
  res.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    connection: "keep-alive",
    "x-accel-buffering": "no",
  });
  res.write("retry: 2000\n\n");
  let offset = Number(url.searchParams.get("offset") || 0) || 0;
  let lastRev = -1;
  let tick = 0;
  let closed = false;

  const push = () => {
    if (closed || res.writableEnded) return;
    try {
      const state = loop.getState();
      const status = readStatus(root, loop.certCode, offset);
      offset = status.offset;
      if (state.rev !== lastRev || status.lines.length) {
        lastRev = state.rev;
        res.write(`event: state\ndata: ${JSON.stringify({ type: "state", state, status: status.lines, offset })}\n\n`);
      } else {
        tick++;
        if (tick % 15 === 0) res.write(": keepalive\n\n");
      }
    } catch {
      /* keep the stream open */
    }
  };

  const onState = () => push();
  const onChat = (event) => {
    if (closed || res.writableEnded) return;
    try {
      res.write(`event: chat\ndata: ${JSON.stringify(event)}\n\n`);
    } catch {
      /* stream closed */
    }
  };
  push();
  loop.on("state", onState);
  chat?.on("event", onChat);
  const iv = setInterval(push, 1000);
  req.on("close", () => {
    closed = true;
    clearInterval(iv);
    loop.off("state", onState);
    chat?.off("event", onChat);
  });
}

function flattenNodes(nodes, out = []) {
  for (const n of nodes || []) {
    out.push({ id: n.id, title: n.title || n.id, domain: n.domain || "", summary: n.summary || "", anchor: n.anchor || n.id });
    if (n.children?.length) flattenNodes(n.children, out);
  }
  return out;
}

function dashboard(root, loop) {
  const c = loadCert(root, loop.certCode);
  const readiness = computeReadiness(c);
  const items = Object.values(c.progress.items || {});
  const boxes = [0, 0, 0, 0];
  for (const it of items) boxes[Math.min(3, Math.max(0, Number(it.box) || 0))]++;
  const due = items.filter((it) => it.due && Date.parse(it.due) <= Date.now()).length;
  const gradeable = c.bank.filter((q) => q.gradeable).length;
  const verified = c.bank.filter((q) => q.verification?.status === "confirmed" || q.verification?.status === "corrected").length;
  const pending = c.bank.filter((q) => q.verification?.status === "pending").length;
  const weak = Object.entries(readiness.by_domain || {})
    .filter(([, v]) => v.seen > 0)
    .sort((a, b) => a[1].accuracy - b[1].accuracy)
    .slice(0, 5)
    .map(([domain, v]) => ({ domain, accuracy: v.accuracy, seen: v.seen, total: v.total }));
  return {
    cert: c.code,
    title: c.meta?.title || c.code,
    readiness,
    boxes,
    due,
    gradeable,
    verified,
    pending,
    total: c.bank.length,
    weak,
    sessions: (c.progress.sessions || []).length,
  };
}

/** Exam is a rehearsal: keep it shut until most of the bank has been seen. */
function examGateOpen(coverage) {
  if (String(process.env.CERT_COACH_EXAM_GATE || "").toLowerCase() === "off") return true;
  return Number(coverage) >= 0.8;
}

function planSnapshot(root, loop) {
  const c = loadCert(root, loop.certCode);
  const readiness = computeReadiness(c);
  const items = c.progress.items || {};
  const nodeMap = new Map();
  const addNode = (n) => {
    if (!nodeMap.has(n.id)) {
      nodeMap.set(n.id, {
        id: n.id,
        title: n.title || n.id,
        domain: n.domain || "",
        summary: n.summary || "",
        anchor: n.anchor || n.id,
        docUrl: n.doc_url || "",
        total: 0,
        seen: 0,
        correct: 0,
        wrong: 0,
        attempts: 0,
        box: 0,
        due: null,
        dueCount: 0,
        lastSeen: 0,
        lastOk: null,
        deps: n.deps || [],
        accuracy: null,
        status: "unseen",
      });
    }
    return nodeMap.get(n.id);
  };
  for (const n of flattenNodes(c.dag.nodes || [])) addNode(n);
  for (const q of c.bank || []) {
    if (!q.gradeable) continue;
    const row = addNode({ id: q.node || "(unmapped)", title: q.node || "(unmapped)", domain: q.domain || "(unmapped)" });
    row.total++;
    const it = items[q.id];
    if (it && it.attempts > 0) {
      row.seen++;
      row.correct += Number(it.correct || 0);
      row.wrong += Number(it.wrong || 0);
      row.attempts += Number(it.attempts || 0);
      row.box = Number(it.box || 0);
      row.due = it.due || null;
      if (it.due && Date.parse(it.due) <= Date.now()) row.dueCount = Number(row.dueCount || 0) + 1;
      const seenAt = Date.parse(it.last_seen || "") || 0;
      if (seenAt > row.lastSeen) { row.lastSeen = seenAt; row.lastOk = it.lastCorrect === true; }
    }
  }
  const nodeRows = [...nodeMap.values()].map((row) => {
    const answered = row.correct + row.wrong;
    row.accuracy = answered ? Number((row.correct / answered).toFixed(3)) : null;
    if (!row.total) row.status = "no_bank_items";
    else if (!row.seen) row.status = "unseen";
    else if (row.box === 1 || (row.accuracy != null && row.accuracy < 0.7)) row.status = "gap";
    else if (row.box === 2) row.status = "review";
    else if (row.box >= 3) row.status = "mastered";
    else row.status = "learning";
    return row;
  });
  const gradeable = c.bank.filter((q) => q.gradeable);
  // The pool the console can actually put in front of the learner: gradeable AND
  // verified. Coverage and the exam gate are measured against THIS — a question
  // whose answer is not confirmed is never served, so counting it would promise
  // coverage that can never arrive (PL300 carries 151 such items).
  const servable = gradeable.filter(isVerified);
  const seenQuestions = servable.filter((q) => (items[q.id]?.attempts || 0) > 0).length;
  const coverage = servable.length ? seenQuestions / servable.length : 0;
  const due = Object.values(items).filter((it) => it.due && Date.parse(it.due) <= Date.now()).length;
  const weakNodes = nodeRows
    .filter((n) => n.seen > 0 && (n.status === "gap" || (n.accuracy != null && n.accuracy < 0.7)))
    .sort((a, b) => (a.accuracy ?? 1) - (b.accuracy ?? 1) || b.wrong - a.wrong);
  const domainRows = (c.meta.domains || []).map((d) => {
    const rows = nodeRows.filter((n) => n.domain === d.id);
    const qs = gradeable.filter((q) => q.domain === d.id);
    const seen = qs.filter((q) => (items[q.id]?.attempts || 0) > 0).length;
    let correct = 0;
    let wrong = 0;
    for (const q of qs) {
      const it = items[q.id];
      if (!it) continue;
      correct += Number(it.correct || 0);
      wrong += Number(it.wrong || 0);
    }
    const answered = correct + wrong;
    return {
      id: d.id,
      name: d.name || d.id,
      weight_min: d.weight_min,
      weight_max: d.weight_max,
      skills: d.skills || [],
      total: qs.length,
      seen,
      correct,
      wrong,
      accuracy: answered ? Number((correct / answered).toFixed(3)) : null,
      coverage: qs.length ? Number((seen / qs.length).toFixed(3)) : 0,
      nodes: rows,
      weak: rows.filter((n) => n.status === "gap"),
    };
  });

  const target = { readiness: 0.85, coverage: 0.8 };
  const probeSize = Math.max(1, Number(loop.probeSize || 20));
  const probeDone = seenQuestions >= probeSize;
  const ready = readiness.value >= target.readiness && coverage >= target.coverage;
  let phase = "progress";
  let why = "";
  let next = "";
  if (!probeDone) {
    phase = "probe";
    why = `Diagnostic probe ${seenQuestions}/${probeSize}. The remaining ${probeSize - seenQuestions} probe question(s) are for calibration, not coverage.`;
    next = `Probe ${probeSize - seenQuestions} more question(s) (${seenQuestions}/${probeSize}), then open Plan.`;
  } else if (ready) {
    phase = "ready";
    why = "Weighted readiness and question coverage are both at target.";
    next = "Take a timed mock, then review the remaining gaps.";
  } else if (weakNodes.length || due) {
    phase = "plan";
    why = weakNodes.length
      ? `${weakNodes.length} node(s) are below 70% accuracy${due ? ` and ${due} item(s) are due.` : "."}`
      : `${due} item(s) are due for review.`;
    next = weakNodes[0]
      ? `Drill ${weakNodes[0].title} (${Math.round((weakNodes[0].accuracy || 0) * 100)}%) and its prerequisites.`
      : `Clear ${due} due item(s) before adding new material.`;
  } else {
    phase = "progress";
    why = `Coverage is ${(coverage * 100).toFixed(1)}%; readiness is ${(readiness.value * 100).toFixed(1)}%.`;
    next = "Continue practice and close weak nodes; the 80% coverage target is measured across the bank, not a requirement to answer every unseen item.";
  }
  const steps = [
    { name: "Probe", state: probeDone ? "done" : "current" },
    { name: "Plan", state: probeDone ? (phase === "plan" ? "current" : phase === "probe" ? "todo" : "done") : "todo" },
    { name: "Progress", state: ready || phase === "progress" ? "current" : "todo" },
  ];
  return {
    target,
    criteria: "Ready = weighted readiness ≥ 85% and servable-question coverage ≥ 80% — the servable pool is the items that are gradeable AND verified. Domain/node detail is shown below so an aggregate cannot hide a gap.",
    phase,
    ready,
    why,
    next,
    steps,
    unseen: servable.length - seenQuestions,
    seenQuestions,
    probeSize,
    probeDone,
    due,
    coverage: Number(coverage.toFixed(4)),
    // The honest denominator, stated: what the bank holds, what can be graded,
    // what can be SERVED, and what still waits for a documented check.
    pool: {
      total: c.bank.length,
      gradeable: gradeable.length,
      servable: servable.length,
      verified: c.bank.filter(isVerified).length,
      pending: c.bank.filter((q) => q.verification?.status === "pending").length,
    },
    readiness,
    domains: domainRows,
    nodes: nodeRows,
    weakNodes,
    // Delayed recall: of the answers that came back after >= N days, how many
    // were still right. null until real delayed re-tests exist.
    retention: retention(c),
    // The probe runs live in the console's page state; the Map shows the last few
    // so the learner can see the calibration history without opening the sheet.
    probeRuns: (loop.getState()?.meta?.probeRuns || []).slice(-5),
    // The exam is a rehearsal instrument: exposing it before most of the bank
    // has been seen produces a meaningless score. Gated until coverage >= 80%.
    // CERT_COACH_EXAM_GATE=off is the test/ops override.
    examUnlocked: examGateOpen(coverage),
    examGate: { need: 0.8, coverage: Number(coverage.toFixed(4)), seen: seenQuestions, of: servable.length, override: process.env.CERT_COACH_EXAM_GATE === "off" },
  };
}

/* ── the door: a downloads page, and the console behind it ────────────
 * The public host serves the artefact people actually use — the single-file study
 * page — and keeps the console one click away for the two things only a server can
 * do: grade through the shared loop, and hold progress across machines. Progress
 * crosses between them as a file: the page saves one, this page loads it. */

/** What build_coach has produced, newest listing first. */
function distFiles(root) {
  const dir = path.join(root, "dist");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".html"))
    .map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, bytes: st.size, at: new Date(st.mtimeMs).toISOString().slice(0, 10) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function downloadsPage(root, certCode) {
  const rows = distFiles(root).map((f) => `<tr><td><a href="/download/${encodeURIComponent(f.name)}">${f.name}</a></td><td class="n">${(f.bytes / 1048576).toFixed(1)} MB</td><td class="n">${f.at}</td></tr>`).join("")
    || `<tr><td colspan="3" class="note">No build has been produced yet. On the box: <code>node engine/scripts/build_coach.mjs &lt;CERT&gt;</code></td></tr>`;
  const dlName = String(certCode || "coach").replace(/[^A-Za-z0-9]/g, "") + "-console-progress.json";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>cert-coach — downloads</title>
<style>
:root{--ink:#1c1a17;--ink2:#57503f;--rule:#e7e0d2;--bg:#faf7f0;--card:#fff;--accent:#8a5a2b}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:840px;margin:0 auto;padding:38px 20px 64px}
h1{font-size:23px;margin:0 0 6px}h2{font-size:16px;margin:28px 0 8px}p{color:var(--ink2);margin:6px 0}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--rule);border-radius:10px;overflow:hidden}
th,td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--rule);font-size:14px}
th{background:#f3ece0;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink2)}
td.n{text-align:right;font-variant-numeric:tabular-nums;color:var(--ink2);white-space:nowrap}
a{color:var(--accent)}
.box{background:var(--card);border:1px solid var(--rule);border-radius:10px;padding:14px 16px;margin-top:10px}
button{font:inherit;padding:7px 13px;border-radius:8px;border:1px solid var(--rule);background:#fff;cursor:pointer}
.note{font-size:13px;color:var(--ink2)}code{background:#f3ece0;padding:1px 5px;border-radius:4px}
</style></head><body><main>
<h1>cert-coach — downloads</h1>
<p>The single-file study pages. Open one in a browser: no server, no network, no account. The questions, the theory and the answers are inside the file, and your progress stays in that browser.</p>
<h2>The builds</h2>
<table><thead><tr><th>File</th><th class="n">Size</th><th class="n">Built</th></tr></thead><tbody>${rows}</tbody></table>
<p class="note"><code>.exhibits.html</code> is a companion file: the questions that need a picture, with the picture inside it. Without it those questions are simply not in the main file.</p>
<h2>Carry your progress</h2>
<div class="box">
<p><b>Save my progress…</b> inside a study page writes a <code>*-progress.json</code>. Load it here so the console and the page share one record.</p>
<p><button id="exp" data-download="${dlName}">Download the console's progress</button> <span id="expmsg" class="note"></span></p>
<p><label>Load a progress file into the console:<br><input type="file" id="imp" accept="application/json,.json"></label> <span id="impmsg" class="note"></span></p>
<p class="note">Loading merges: a question keeps whichever record has more attempts, so a session is never lost. The console reads it on its next question.</p>
</div>
<h2>The console</h2>
<p><a href="/console">Open the console</a>${certCode ? ` — the working surface for the current workspace (<b>${certCode}</b>)` : ""}.</p>
<!-- Served as a file, not inline: the console's CSP is script-src 'self', which blocks
     an inline block. See web/public/downloads.js. -->
<script src="/downloads.js" defer></script>
</main></body></html>`;
}

export function createStudyServer({ root, loop, token = "", chat = null, runtime = null, switchCert = null, ui = null }) {
  // Library/tests keep the full UI; the CLI decides via --with-chat/--with-logs.
  const uiPrefs = { chat: ui?.chat !== false, logs: ui?.logs !== false };
  const rt = runtime || { loop, chat };
  const server = http.createServer(async (req, res) => {
    try {
      security(res);
      const url = new URL(req.url, "http://127.0.0.1");
      const method = req.method || "GET";
      const loop = rt.loop;
      const chat = rt.chat;

      // The door. A token in the URL is exchanged for an HttpOnly cookie; one gate
      // covers the downloads page, the console and the builds themselves.
      const qToken = url.searchParams.get("token");
      const tokenLogin = Boolean(qToken && token && sameToken(qToken, token));
      if (tokenLogin) setAuthCookie(res, token);
      const doorOpen = () => (token ? Boolean(tokenLogin || isAuthorized(req, token)) : true);
      const doorClosed = () => sendText(res, 401, "Open the token URL printed by cert-coach-web in your terminal.");

      // `/` is the downloads page — the artefact the learner actually uses, one click
      // from the console. The console moved to `/console`.
      if (method === "GET" && (url.pathname === "/" || url.pathname === "/downloads")) {
        if (!doorOpen()) return doorClosed();
        return sendText(res, 200, downloadsPage(root, rt.loop?.certCode || ""), "text/html; charset=utf-8");
      }
      if (method === "GET" && (url.pathname === "/console" || url.pathname === "/console/" || url.pathname === "/index.html")) {
        if (!doorOpen()) return doorClosed();
        return sendFile(res, path.join(PUBLIC, "index.html"), "text/html; charset=utf-8");
      }
      // A build, by name. The pattern cannot leave dist/: no slashes, no inner dots.
      if (method === "GET" && url.pathname.startsWith("/download/")) {
        if (!doorOpen()) return doorClosed();
        const name = path.basename(decodeURIComponent(url.pathname.slice("/download/".length)));
        if (!/^[A-Za-z0-9._-]+\.html$/.test(name)) return sendText(res, 404, "No such build.");
        const file = path.join(root, "dist", name);
        if (!fs.existsSync(file)) return sendText(res, 404, "No such build yet — build it with: node engine/scripts/build_coach.mjs <CERT>");
        // A download, not a preview: send it as an attachment so the browser saves
        // the file instead of rendering it in place.
        return sendFile(res, file, "text/html; charset=utf-8", "no-store", {
          "content-disposition": `attachment; filename="${name}"`,
        });
      }
      if (method === "GET" && (url.pathname === "/preview" || url.pathname === "/preview/")) {
        return sendFile(res, path.join(PUBLIC, "preview.html"), "text/html; charset=utf-8");
      }
      if (method === "GET" && url.pathname === "/preview.css") {
        return sendFile(res, path.join(PUBLIC, "preview.css"), "text/css; charset=utf-8");
      }
      if (method === "GET" && url.pathname === "/preview.js") {
        return sendFile(res, path.join(PUBLIC, "preview.js"), "text/javascript; charset=utf-8");
      }
      // Serve any top-level module in web/public: /app.js, /spa-logic.js,
      // /spa-render.js, /spa-store.js, ... The pattern forbids slashes and dots
      // except the trailing .js, so it cannot escape PUBLIC.
      if (method === "GET" && /^\/[a-z0-9-]+\.js$/.test(url.pathname)) {
        const name = url.pathname.slice(1);
        const file = path.join(PUBLIC, name);
        if (fs.existsSync(file)) return sendFile(res, file, "text/javascript; charset=utf-8");
      }
      if (method === "GET" && url.pathname === "/styles.css") {
        return sendFile(res, path.join(PUBLIC, "styles.css"), "text/css; charset=utf-8");
      }
      if (method === "GET" && url.pathname === "/vendor/mermaid.min.js") {
        return sendFile(res, path.join(PUBLIC, "vendor", "mermaid.min.js"), "text/javascript; charset=utf-8", "public, max-age=86400");
      }
      if (method === "GET" && url.pathname === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
      }

      if (url.pathname.startsWith("/api/")) {
        if (!requireAuth(req, res, token)) return;
        if (method === "POST" && !originAllowed(req)) {
          return sendJson(res, 403, { ok: false, code: "ORIGIN", error: "Cross-site request rejected." });
        }

        // Progress crosses between the surfaces as a file: a study page saves one,
        // the downloads page loads it here. The console's ledger is re-read from disk
        // on the loop's next operation, so this write is picked up without a restart.
        if (method === "GET" && url.pathname === "/api/progress/export") {
          const c = loadCert(root, loop.certCode);
          const name = String(c.code || "coach").replace(/[^A-Za-z0-9]/g, "") + "-console-progress.json";
          res.writeHead(200, {
            "content-type": "application/json; charset=utf-8",
            "content-disposition": `attachment; filename="${name}"`,
            "cache-control": "no-store",
          });
          return res.end(JSON.stringify(c.progress, null, 2));
        }
        if (method === "POST" && url.pathname === "/api/progress/import") {
          let incoming;
          try {
            incoming = await readBody(req);
          } catch (e) {
            return sendJson(res, statusFor(e), { ok: false, code: e?.code || "BAD_JSON", error: String(e?.message || e) });
          }
          if (!incoming || typeof incoming.items !== "object" || incoming.items === null) {
            return sendJson(res, 400, { ok: false, error: "That file is not a progress export (no items map)." });
          }
          const c = loadCert(root, loop.certCode);
          const inThisBank = new Set((c.bank || []).map((q) => q.id));
          let merged = 0;
          let kept = 0;
          for (const [id, rec] of Object.entries(incoming.items)) {
            if (!inThisBank.has(id)) { kept++; continue; }
            const cur = c.progress.items[id];
            // Keep whichever record has more attempts — never lose a session.
            if (!cur || Number(rec?.attempts || 0) > Number(cur.attempts || 0)) {
              c.progress.items[id] = Object.assign({}, cur || {}, {
                box: Number(rec?.box) || Number(cur?.box) || 0,
                attempts: Number(rec?.attempts) || 0,
                correct: Number(rec?.correct) || 0,
                wrong: Number(rec?.wrong) || 0,
                due: rec?.due || null,
                last_seen: rec?.seen || rec?.last_seen || null,
                node: cur?.node ?? rec?.node,
                domain: cur?.domain ?? rec?.domain,
              });
              merged++;
            }
          }
          c.progress.updated_at = new Date().toISOString();
          writeJsonAtomic(path.join(c.dir, "progress.json"), c.progress);
          return sendJson(res, 200, { ok: true, merged, kept, cert: c.code });
        }

        if (method === "GET" && url.pathname === "/api/certs") {
          const certs = [];
          try {
            for (const ent of fs.readdirSync(root, { withFileTypes: true })) {
              if (!ent.isDirectory() || ent.name.startsWith(".")) continue;
              try {
                const meta = JSON.parse(fs.readFileSync(path.join(root, ent.name, "cert_meta.json"), "utf8"));
                certs.push({ code: ent.name, title: meta.title || ent.name, current: ent.name === loop.certCode });
              } catch {
                /* not a cert workspace */
              }
            }
          } catch {
            /* no root */
          }
          return sendJson(res, 200, { ok: true, current: loop.certCode, certs });
        }
        if (method === "POST" && url.pathname === "/api/certs") {
          const body = await readBody(req);
          const code = String(body.cert || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
          if (!/^[A-Z][A-Z0-9]{1,11}$/.test(code)) {
            return sendJson(res, 400, { ok: false, error: "Enter an exam code like AZ-104, DP-600, or AWS-SAA." });
          }
          const dir = path.join(root, code);
          if (fs.existsSync(path.join(dir, "cert_meta.json"))) {
            return sendJson(res, 409, { ok: false, error: `${code} already exists — switch to it instead.` });
          }
          fs.mkdirSync(path.join(dir, "raw"), { recursive: true });
          // No per-cert extractor copy. There is ONE freecram extractor
          // (engine/freecram-extractor.js) and ONE examprepper extractor; a per-cert copy used to be
          // templated in here and then froze — the SAPC03/ copy still carried INJECTED_CERT = "SAPC02"
          // long after the workspace became SAP-C03, and the 8 copies had drifted into 4 versions.
          // The central extractor auto-detects the exam code from the page, so a copy buys nothing.
          const extractorPath = path.join(path.resolve(HERE, "../.."), "engine", "freecram-extractor.js");
          const extractorAvailable = fs.existsSync(extractorPath);
          const raw = fs.existsSync(path.join(dir, "raw"))
            ? fs.readdirSync(path.join(dir, "raw")).filter((f) => /\.(json|html?)$/i.test(f))
            : [];
          return sendJson(res, 200, {
            ok: true,
            code,
            dir,
            state: { meta: false, dag: false, bank: false, progress: false, theory: false, extractor: extractorAvailable, raw_files: raw },
            next: [
              `Research the official ${code} study guide and write ${code}/cert_meta.json (domains + weights + sources).`,
              extractorAvailable
                ? `Open the exam page, paste engine/freecram-extractor.js into the browser console (it detects the code), move the downloaded ${code}_questions.json to ${code}/raw/.`
                : `Put a question dump in ${code}/raw/.`,
              `Run node engine/scripts/ingest.mjs ${code} && node engine/scripts/validate.mjs ${code}.`,
              `Then ask the agent: "research ${code}" (or finish it in the TUI).`,
            ],
          });
        }
        if (method === "POST" && url.pathname === "/api/switch") {
          if (!switchCert) return sendJson(res, 503, { ok: false, code: "SWITCH_DISABLED", error: "Cert switching is not configured." });
          const body = await readBody(req);
          const cert = await switchCert(String(body.cert || ""));
          return sendJson(res, 200, { ok: true, cert });
        }
        if (method === "GET" && url.pathname === "/api/health") {
          return sendJson(res, 200, {
            ok: true,
            cert: loop.certCode,
            runId: loop.runId,
            loop: loop.status(),
            state: loop.getState().phase,
            chat: chat?.status() || { enabled: false, running: false, busy: false, error: "chat not configured" },
          });
        }
        if (method === "GET" && url.pathname === "/api/bootstrap") {
          const c = loadCert(root, loop.certCode);
          return sendJson(res, 200, {
            ok: true,
            cert: c.code,
            title: c.meta?.title || c.code,
            runId: loop.runId,
            state: loop.getState(),
            dashboard: dashboard(root, loop),
            plan: planSnapshot(root, loop),
            ui: uiPrefs,
            chat: {
              // Single source of truth: the bridge decides whether chat is usable
              // (CLI *and* a provider key). Reporting `Boolean(cliPath)` here made
              // the UI enable the composer for a keyless user.
              enabled: Boolean(chat?.status?.().enabled),
              messages: chat?.history || [],
              status: chat?.status() || { enabled: false, running: false, busy: false },
            },
          });
        }
        if (method === "GET" && url.pathname === "/api/state") {
          return sendJson(res, 200, loop.getState());
        }
        if (method === "GET" && url.pathname === "/api/status") {
          return sendJson(res, 200, { ok: true, loop: loop.status(), dashboard: dashboard(root, loop), plan: planSnapshot(root, loop) });
        }
        if (method === "GET" && url.pathname === "/api/dag") {
          const c = loadCert(root, loop.certCode);
          return sendJson(res, 200, { ok: true, cert: c.code, nodes: c.dag.nodes || [] });
        }
        if (method === "GET" && url.pathname === "/api/prime") {
          const c = loadCert(root, loop.certCode);
          let primingMd = "";
          try { primingMd = fs.readFileSync(path.join(c.dir, "priming.md"), "utf8"); } catch { /* intros are optional */ }
          const items = (c.bank || []).filter((q) => q.gradeable && isVerified(q));
          const prime = buildPrime({ items, nodes: c.dag.nodes || [], primingMd });
          return sendJson(res, 200, { ok: true, cert: c.code, ...prime });
        }
        if (method === "GET" && url.pathname === "/api/theory") {
          const c = loadCert(root, loop.certCode);
          const node = url.searchParams.get("node");
          if (!node) return sendJson(res, 200, { ok: true, nodes: flattenNodes(c.dag.nodes) });
          const t = teachingCard(c, node, "requested");
          return sendJson(res, 200, { ok: true, ...t });
        }
        if (method === "GET" && url.pathname === "/api/log") {
          let text = "";
          try {
            text = fs.readFileSync(path.join(root, loop.certCode, "study_log.md"), "utf8");
          } catch {
            /* no log yet */
          }
          const tail = text.length > 120_000 ? text.slice(-120_000) : text;
          return sendJson(res, 200, { ok: true, text: tail });
        }
        if (method === "GET" && url.pathname === "/api/events") {
          return sse(req, res, root, loop, chat, url);
        }
        if (method === "GET" && url.pathname === "/api/asset") {
          const src = url.searchParams.get("src") || "";
          const got = await proxyRemote(root, src);
          res.setHeader("content-type", got.type);
          res.setHeader("cache-control", "private, max-age=86400");
          res.setHeader("x-asset-cache", got.cached ? "hit" : "miss");
          return res.end(got.buf);
        }

        if (method === "GET" && url.pathname === "/api/chat") {
          return sendJson(res, 200, { ok: true, messages: chat?.history || [], status: chat?.status() || null });
        }
        if (method === "POST" && url.pathname === "/api/prompt") {
          if (!chat) return sendJson(res, 503, { ok: false, code: "CHAT_DISABLED", error: "Teaching chat is not configured." });
          const body = await readBody(req);
          const out = await chat.prompt(body.text, loop.getState());
          return sendJson(res, 202, { ok: true, disposition: out.disposition });
        }
        if (method === "POST" && url.pathname === "/api/abort") {
          if (!chat) return sendJson(res, 503, { ok: false, code: "CHAT_DISABLED", error: "Teaching chat is not configured." });
          await chat.abort();
          return sendJson(res, 200, { ok: true });
        }
        if (method === "POST" && url.pathname === "/api/start") {
          const body = await readBody(req);
          if (!loop.running) {
            if (body.mode) loop.mode = String(body.mode);
            if (body.domain !== undefined) loop.domain = body.domain ? String(body.domain) : undefined;
            if (body.node !== undefined) loop.node = body.node ? String(body.node) : undefined;
            if (body.include_unverified !== undefined) loop.includeUnverified = body.include_unverified === true;
            if (body.mock_size !== undefined) loop.setTestShape({ size: body.mock_size });
            if (body.probe_size !== undefined) loop.probeSize = Math.max(1, Math.floor(Number(body.probe_size) || 20));
            if (body.mock_minutes !== undefined) loop.setTestShape({ minutes: body.mock_minutes });
          }
          const wasRunning = loop.running;
          const state = wasRunning ? loop.getState() : await loop.start();
          return sendJson(res, wasRunning ? 200 : 202, { ok: true, runId: loop.runId, state });
        }
        if (method === "POST" && url.pathname === "/api/answer") {
          const body = await readBody(req);
          const state = await loop.submit(body);
          return sendJson(res, 202, {
            ok: true,
            runId: loop.runId,
            rev: state.rev,
            answerId: state.submitted?.answerId || body.answerId,
            phase: state.phase,
            state,
          });
        }
        if (method === "POST" && url.pathname === "/api/predict") {
          const body = await readBody(req);
          const state = await loop.predictStart({ node: body.node, step: body.step });
          return sendJson(res, state.phase === "predict" ? 202 : 200, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/predict/answer") {
          const body = await readBody(req);
          const state = await loop.predictSubmit(body);
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/probe/start") {
          const body = await readBody(req);
          const state = await loop.probeSheetStart({ size: body.size });
          return sendJson(res, state.phase === "probe_sheet" ? 202 : 200, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/probe/answer") {
          const body = await readBody(req);
          const out = await loop.probeSheetAnswer(body);
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: loop.getState().phase, graded: out.graded, readiness: out.readiness, state: loop.getState() });
        }
        if (method === "POST" && url.pathname === "/api/probe/finish") {
          const state = loop.probeSheetFinish();
          return sendJson(res, 200, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/next") {
          const body = await readBody(req);
          const state = await loop.next(body);
          return sendJson(res, 202, { ok: true, runId: loop.runId, rev: state.rev, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/exam/begin") {
          const state = await loop.examBegin();
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/exam/start") {
          const state = loop.examStart();
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/exam/nav") {
          const body = await readBody(req);
          const state = loop.examNav(body);
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/exam/review") {
          const state = loop.examReview();
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/exam/finish") {
          const state = loop.examFinish();
          return sendJson(res, 202, { ok: true, runId: loop.runId, phase: state.phase, state });
        }
        if (method === "POST" && url.pathname === "/api/stop") {
          const state = loop.stop("stopped by client");
          return sendJson(res, 200, { ok: true, state });
        }
        return sendText(res, 404, "not found");
      }

      if (method === "GET" && url.pathname.startsWith("/assets/")) {
        if (!requireAuth(req, res, token)) return;
        const rel = decodeURIComponent(url.pathname.slice("/assets/".length));
        const [cert, qid, ...rest] = rel.split("/");
        const target = localAssetPath(root, cert, qid, rest);
        if (!target || !fs.existsSync(target)) return sendText(res, 404, "not found");
        const type = MIME[path.extname(target).toLowerCase()] || "application/octet-stream";
        res.setHeader("content-type", type);
        res.setHeader("cache-control", "public, max-age=86400");
        return fs.createReadStream(target).pipe(res);
      }

      return sendText(res, 404, "not found");
    } catch (e) {
      const code = statusFor(e);
      if (code >= 500) console.error(e);
      if (!res.headersSent) sendJson(res, code, { ok: false, code: e?.code || "ERROR", error: e?.message || String(e) });
      else res.destroy();
    }
  });

  return {
    server,
    listen(port = 0, host = "127.0.0.1") {
      return new Promise((resolve, reject) => {
        const onError = (e) => {
          server.off("listening", onListening);
          reject(e);
        };
        const onListening = () => {
          server.off("error", onError);
          const addr = server.address();
          resolve({ port: addr.port, host: addr.address, url: `http://${host}:${addr.port}/` });
        };
        server.once("error", onError);
        server.once("listening", onListening);
        server.listen(port, host);
      });
    },
    close() {
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
