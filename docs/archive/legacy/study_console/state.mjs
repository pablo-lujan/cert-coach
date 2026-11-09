/**
 * state.mjs — the only writer of the study page's state.
 *
 * Two callers share this file:
 *   - console.mjs      (CLI + HTTP server; model-driven loop)
 *   - cert-coach.ts    (extension-hosted detached loop)
 *
 * It deliberately owns NOTHING about grading. progress.json, bank.json and
 * study_log.md belong to the extension's commitAnswer(); this module only
 * describes what the browser should render.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CONSOLE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(CONSOLE_DIR, "..");
export const STATE_DIR = path.join(CONSOLE_DIR, "state");

export function ensureStateDir() {
	fs.mkdirSync(STATE_DIR, { recursive: true });
}

export function statePath(cert) {
	return path.join(STATE_DIR, `${cert}.json`);
}
export function answerPath(cert, rev) {
	return path.join(STATE_DIR, `${cert}.answer.${rev}.json`);
}
export function nextPath(cert, rev) {
	return path.join(STATE_DIR, `${cert}.next.${rev}.json`);
}
export function statusPath(cert) {
	return path.join(STATE_DIR, `${cert}.status.jsonl`);
}

export function readState(cert) {
	try {
		return JSON.parse(fs.readFileSync(statePath(cert), "utf8"));
	} catch {
		return null;
	}
}

export function writeState(cert, patch) {
	ensureStateDir();
	const prev = readState(cert) || {};
	const rev = (Number(prev.rev) || 0) + 1;
	const next = { ...prev, ...patch, cert, rev, updatedAt: new Date().toISOString() };
	fs.writeFileSync(statePath(cert), JSON.stringify(next, null, 2), "utf8");
	return next;
}

/** Prefer local vision_assets (offline, exact bytes); fall back to remote URLs. */
export function resolveImages(q, { cert, root = DEFAULT_ROOT } = {}) {
	const out = [];
	const id = String(q.id || "");
	if (id && cert) {
		const dir = path.join(root, cert, "vision_assets", id);
		try {
			const files = fs
				.readdirSync(dir)
				.filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f))
				.filter((f) => f.toLowerCase() !== "sheet.jpg")
				.sort();
			for (const f of files) {
				out.push({ src: `/assets/${cert}/${id}/${encodeURIComponent(f)}`, label: f.replace(/\.[^.]+$/, "") });
			}
			if (fs.existsSync(path.join(dir, "sheet.jpg"))) {
				out.push({ src: `/assets/${cert}/${id}/sheet.jpg`, label: "contact sheet" });
			}
		} catch {
			/* no local assets for this item */
		}
	}
	if (!out.length && Array.isArray(q.remote)) {
		for (const u of q.remote) if (/^https?:\/\//i.test(u)) out.push({ src: u, label: "exhibit", remote: true });
	}
	return out;
}

export function normalizeQuestion(q, ctx) {
	const options = (q.options || []).map((o) => ({ value: String(o?.value ?? ""), text: String(o?.text ?? "") }));
	return {
		id: q.id || "",
		node: q.node || "(unmapped)",
		domain: q.domain || "",
		stem: String(q.stem || ""),
		options,
		multi: q.multi === true || options.length > 0 && Array.isArray(q.answer) && q.answer.length > 1,
		images: Array.isArray(q.images) ? q.images : resolveImages(q, ctx),
		index: q.index ?? null,
	};
}

export function armQuestion({ cert, q, mode = "practice", meta = {}, root = DEFAULT_ROOT }) {
	return writeState(cert, {
		phase: "question",
		mode,
		q: normalizeQuestion(q, { cert, root }),
		feedback: null,
		submitted: undefined,
		teach: null,
		meta,
	});
}

export function armFeedback({ cert, feedback, meta }) {
	const patch = { phase: "feedback", feedback: feedback || {} };
	if (meta !== undefined) patch.meta = meta;
	return writeState(cert, patch);
}

export function armIdle({ cert, meta }) {
	return writeState(cert, { phase: "idle", q: null, feedback: null, submitted: undefined, teach: null, meta: meta || {} });
}

/** Publish a teach card (node theory + source) and wait for the learner to resume. */
export function armTeach({ cert, teach, meta }) {
	return writeState(cert, { phase: "teach", teach: teach || {}, q: null, feedback: null, submitted: undefined, meta: meta || {} });
}

/** Append one coach status line; the page streams these over SSE. */
export function appendStatus(cert, line) {
	ensureStateDir();
	const rec = { at: new Date().toISOString(), line: String(line) };
	try {
		fs.appendFileSync(statusPath(cert), JSON.stringify(rec) + "\n", "utf8");
	} catch {
		/* best effort */
	}
}

/** Read status lines after a byte offset. Returns { lines, offset }. */
export function readStatus(cert, fromByte = 0) {
	const p = statusPath(cert);
	let size = 0;
	try {
		size = fs.statSync(p).size;
	} catch {
		return { lines: [], offset: 0 };
	}
	let start = Number(fromByte) || 0;
	if (start > size) start = 0; // file was rotated/truncated
	if (start === size) return { lines: [], offset: size };
	const fd = fs.openSync(p, "r");
	try {
		const len = size - start;
		const buf = Buffer.alloc(len);
		fs.readSync(fd, buf, 0, len, start);
		const lines = buf
			.toString("utf8")
			.split("\n")
			.filter(Boolean)
			.map((l) => {
				try {
					return JSON.parse(l);
				} catch {
					return { at: null, line: l };
				}
			});
		return { lines, offset: size };
	} finally {
		fs.closeSync(fd);
	}
}

export function rmFile(p) {
	try {
		fs.rmSync(p, { force: true });
	} catch {
		/* ignore */
	}
}

/** Block until a JSON file appears (or timeout). Returns the parsed object or null. */
export async function waitForFile(file, timeoutMs = 900_000, pollMs = 350) {
	const started = Date.now();
	for (;;) {
		if (fs.existsSync(file)) {
			try {
				const body = JSON.parse(fs.readFileSync(file, "utf8"));
				if (body && typeof body === "object") return body;
			} catch {
				/* mid-write; retry */
			}
		}
		if (Date.now() - started >= timeoutMs) return null;
		await new Promise((r) => setTimeout(r, pollMs));
	}
}
