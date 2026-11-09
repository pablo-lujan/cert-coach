#!/usr/bin/env node
/**
 * console.mjs — browser surface for the cert coach.
 *
 * The TUI can never paint images (Windows Terminal => pi reports images:null),
 * so exhibits are unreadable there. This serves questions to a localhost page
 * that CAN show them.
 *
 * Two ways to run the loop:
 *   1. Model-driven: `question` / `feedback` / `wait` are driven by chat turns.
 *   2. Extension-hosted: cert_console (in cert-coach.ts) runs the whole
 *      pick -> publish -> wait -> grade loop with no chat turn involved. This
 *      server only needs to be serving.
 *
 * Subcommands
 *   serve                          [--cert DP600] [--port 7787] [--no-open]
 *   question  (JSON on stdin)      -> rev+1 phase=question
 *   feedback  (JSON on stdin)      -> rev+1 phase=feedback
 *   idle      (JSON on stdin)      -> rev+1 phase=idle
 *   wait      --rev N --kind answer|next [--timeout 900]
 *   status    --line "text"        -> append a coach status line
 *   show
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import {
	CONSOLE_DIR,
	DEFAULT_ROOT,
	answerPath,
	appendStatus,
	armFeedback,
	armIdle,
	armQuestion,
	ensureStateDir,
	nextPath,
	readState,
	readStatus,
	statePath,
	waitForFile,
	writeState,
} from "./state.mjs";

const HERE = CONSOLE_DIR;
const HTML = path.join(HERE, "index.html");

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (name, dflt) => {
	const i = argv.indexOf("--" + name);
	if (i === -1) return dflt;
	const v = argv[i + 1];
	return v === undefined || v.startsWith("--") ? true : v;
};
const flag = (name) => argv.includes("--" + name);
const CERT = String(opt("cert", "") || "").toUpperCase();

function fail(msg) {
	console.error("ERROR: " + msg);
	process.exit(1);
}
function readStdin() {
	try {
		return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
	} catch (e) {
		fail("bad JSON on stdin: " + e.message);
	}
}

// ---------------------------------------------------------------- subcommands

function cmdQuestion() {
	const input = readStdin();
	const meta = input.meta || {};
	const s = armQuestion({ cert: CERT, q: input, mode: input.mode || "practice", meta });
	console.log(`question rev=${s.rev} id=${s.q.id || "(none)"} options=${s.q.options.length} images=${s.q.images.length}`);
	for (const im of s.q.images) console.log("  img " + im.src);
	appendStatus(CERT, `asked ${s.q.id || "(no id)"} · ${s.q.domain}/${s.q.node} · ${s.q.images.length} exhibit(s)`);
}
function cmdFeedback() {
	const input = readStdin();
	const s = armFeedback({ cert: CERT, feedback: input.feedback, meta: input.meta });
	console.log(`feedback rev=${s.rev} correct=${s.feedback?.correct}`);
	appendStatus(CERT, `graded ${s.q?.id || ""} → ${s.feedback?.correct ? "CORRECT" : "MISS"}${s.feedback?.box != null ? ` · box ${s.feedback.box}` : ""}`);
}
function cmdIdle() {
	const input = readStdin();
	const s = armIdle({ cert: CERT, meta: input.meta || {} });
	console.log(`idle rev=${s.rev}`);
}

// --------------------------------------------------------------------- server

const MIME = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".webp": "image/webp",
	".svg": "image/svg+xml",
	".json": "application/json; charset=utf-8",
};

function serve() {
	const port = Number(opt("port", 7787));
	ensureStateDir();
	const known = () => {
		if (CERT) return CERT;
		const dirs = fs
			.readdirSync(DEFAULT_ROOT, { withFileTypes: true })
			.filter((d) => d.isDirectory() && fs.existsSync(path.join(DEFAULT_ROOT, d.name, "cert_meta.json")))
			.map((d) => d.name);
		return dirs.length === 1 ? dirs[0] : dirs[0] || "CERT";
	};
	const CERTX = known();

	const server = http.createServer(async (req, res) => {
		const url = new URL(req.url, "http://127.0.0.1");
		const send = (code, body, type = "application/json; charset=utf-8") => {
			res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
			res.end(body);
		};

		if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
			try {
				return send(200, fs.readFileSync(HTML), MIME[".html"]);
			} catch {
				return send(500, "index.html missing");
			}
		}

		// Live push: state changes + coach status lines. Replaces 1s polling.
		if (req.method === "GET" && url.pathname === "/api/stream") {
			res.writeHead(200, {
				"content-type": "text/event-stream; charset=utf-8",
				"cache-control": "no-cache, no-transform",
				connection: "keep-alive",
				"x-accel-buffering": "no",
			});
			res.write(": connected\n\n");
			let lastRev = -1;
			let offset = Number(url.searchParams.get("offset") || 0);
			let alive = true;
			const tick = () => {
				if (!alive) return;
				try {
					const s = readState(CERTX) || { rev: 0, phase: "idle", cert: CERTX, q: null, feedback: null, meta: {} };
					const st = readStatus(CERTX, offset);
					offset = st.offset;
					if (s.rev !== lastRev || st.lines.length) {
						lastRev = s.rev;
						res.write(`data: ${JSON.stringify({ state: s, status: st.lines, offset: st.offset })}\n\n`);
					} else {
						res.write(": keepalive\n\n");
					}
				} catch {
					/* keep the stream open */
				}
			};
			tick();
			const iv = setInterval(tick, 400);
			req.on("close", () => {
				alive = false;
				clearInterval(iv);
			});
			return;
		}

		if (req.method === "GET" && url.pathname === "/api/state") {
			const s = readState(CERTX) || { rev: 0, phase: "idle", cert: CERTX, q: null, feedback: null, meta: {} };
			return send(200, JSON.stringify(s));
		}

		if (req.method === "POST" && url.pathname === "/api/answer") {
			let raw = "";
			req.on("data", (c) => (raw += c));
			req.on("end", () => {
				let body = {};
				try {
					body = JSON.parse(raw || "{}");
				} catch {
					return send(400, JSON.stringify({ ok: false, error: "bad json" }));
				}
				const cur = readState(CERTX);
				if (!cur || cur.phase !== "question") return send(409, JSON.stringify({ ok: false, error: "no open question" }));
				if (Number(body.rev) !== Number(cur.rev)) return send(409, JSON.stringify({ ok: false, error: "stale rev", rev: cur.rev }));
				const selected = (Array.isArray(body.selected) ? body.selected : []).map(String);
				if (!selected.length) return send(400, JSON.stringify({ ok: false, error: "empty selection" }));
				const payload = {
					rev: cur.rev,
					qid: cur.q?.id || "",
					selected,
					seconds: Number(body.seconds) || 0,
					confidence: Number(body.confidence) || 2,
					note: String(body.note || ""),
					at: new Date().toISOString(),
				};
				fs.writeFileSync(answerPath(CERTX, cur.rev), JSON.stringify(payload, null, 2), "utf8");
				writeState(CERTX, { phase: "submitted", submitted: payload });
				appendStatus(CERTX, `learner picked ${selected.join(",")} in ${payload.seconds}s (conf ${payload.confidence})`);
				send(200, JSON.stringify({ ok: true }));
			});
			return;
		}

		if (req.method === "POST" && url.pathname === "/api/next") {
			const cur = readState(CERTX);
			if (!cur) return send(409, JSON.stringify({ ok: false, error: "no state" }));
			fs.writeFileSync(nextPath(CERTX, cur.rev), JSON.stringify({ rev: cur.rev, at: new Date().toISOString() }, null, 2), "utf8");
			writeState(CERTX, { phase: "waiting" });
			appendStatus(CERTX, "learner asked for the next question");
			return send(200, JSON.stringify({ ok: true }));
		}

		if (req.method === "GET" && url.pathname.startsWith("/assets/")) {
			const rel = decodeURIComponent(url.pathname.slice("/assets/".length));
			const [cert, qid, ...rest] = rel.split("/");
			const base = path.join(DEFAULT_ROOT, cert, "vision_assets", qid);
			const target = path.join(base, ...rest);
			const safe = path.resolve(target).startsWith(path.resolve(base) + path.sep);
			if (!safe || !fs.existsSync(target)) return send(404, "not found", "text/plain");
			const type = MIME[path.extname(target).toLowerCase()] || "application/octet-stream";
			res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=86400" });
			return fs.createReadStream(target).pipe(res);
		}

		if (url.pathname === "/health") return send(200, JSON.stringify({ ok: true, cert: CERTX }));

		send(404, "not found", "text/plain");
	});

	server.listen(port, "127.0.0.1", () => {
		const addr = server.address();
		const base = `http://127.0.0.1:${addr.port}/`;
		console.log(`study_console serving ${CERTX} at ${base}`);
		console.log(`state: ${statePath(CERTX)}`);
		if (!flag("no-open")) {
			if (process.platform === "win32") execFile("cmd.exe", ["/c", "start", "", base], () => {});
			else if (process.platform === "darwin") execFile("open", [base], () => {});
			else execFile("xdg-open", [base], () => {});
		}
	});
}

// -------------------------------------------------------------------- dispatch

switch (cmd) {
	case "serve":
		serve();
		break;
	case "question":
		if (!CERT) fail("--cert is required");
		cmdQuestion();
		break;
	case "feedback":
		if (!CERT) fail("--cert is required");
		cmdFeedback();
		break;
	case "idle":
		if (!CERT) fail("--cert is required");
		cmdIdle();
		break;
	case "status": {
		if (!CERT) fail("--cert is required");
		const line = opt("line", "");
		if (!line || line === true) fail("--line is required");
		appendStatus(CERT, line);
		console.log("logged: " + line);
		break;
	}
	case "wait": {
		if (!CERT) fail("--cert is required");
		const rev = Number(opt("rev", 0));
		const kind = String(opt("kind", "answer"));
		if (!rev) fail("--rev is required");
		if (kind !== "answer" && kind !== "next") fail("--kind must be answer|next");
		const timeout = Number(opt("timeout", 900)) * 1000;
		const body = await waitForFile(kind === "answer" ? answerPath(CERT, rev) : nextPath(CERT, rev), timeout);
		if (!body) {
			console.error(`TIMEOUT waiting for ${kind} rev=${rev} after ${Math.round(timeout / 1000)}s`);
			process.exit(2);
		}
		console.log(JSON.stringify({ kind, rev, ...body }));
		break;
	}
	case "show": {
		if (!CERT) fail("--cert is required");
		const s = readState(CERT);
		if (!s) fail("no state");
		console.log(JSON.stringify(s, null, 2).slice(0, Number(opt("chars", 4000))));
		break;
	}
	default:
		fail("usage: console.mjs <serve|question|feedback|idle|status|wait|show> [opts]");
}
