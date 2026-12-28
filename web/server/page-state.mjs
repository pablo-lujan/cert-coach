/**
 * page-state.mjs — browser page state, owned by the server.
 *
 * This module owns ONLY what the browser renders. It never grades, never writes
 * progress.json, and never stores the answer key before `feedback`.
 *
 * State lives under <workspace>/.cert-coach/state/ and is disposable. There are
 * no answer.<rev>.json / next.<rev>.json files: the StudyLoop holds waiters in
 * memory and persists the state needed for reload/crash recovery.
 */
import fs from "node:fs";
import path from "node:path";
import { writeJsonAtomic } from "../../engine/core/cert-core.mjs";

export const WEB_DIR = ".cert-coach";

export function webDir(root) {
  return path.join(root, WEB_DIR);
}
export function stateDir(root) {
  return path.join(webDir(root), "state");
}
export function statePath(root, cert) {
  return path.join(stateDir(root), `${cert}.json`);
}
export function statusPath(root, cert) {
  return path.join(stateDir(root), `${cert}.status.jsonl`);
}
export function lockPath(root) {
  return path.join(webDir(root), "web.lock");
}

export function ensureStateDir(root) {
  fs.mkdirSync(stateDir(root), { recursive: true });
}

export function readState(root, cert) {
  try {
    const s = JSON.parse(fs.readFileSync(statePath(root, cert), "utf8"));
    return s && s.v === 2 ? s : null;
  } catch {
    return null;
  }
}

export function writeState(root, cert, patch) {
  ensureStateDir(root);
  const prev = readState(root, cert) || {};
  const rev = (Number(prev.rev) || 0) + 1;
  const next = {
    ...prev,
    ...patch,
    v: 2,
    cert,
    rev,
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(statePath(root, cert), next);
  return next;
}

export function armQuestion({ root, cert, runId, q, mode = "practice", meta = {} }) {
  return writeState(root, cert, {
    runId,
    phase: "question",
    mode,
    q,
    feedback: null,
    submitted: null,
    teach: null,
    meta,
  });
}

export function armFeedback({ root, cert, feedback, meta }) {
  const patch = { phase: "feedback", feedback: feedback || {} };
  if (meta !== undefined) patch.meta = meta;
  return writeState(root, cert, patch);
}

export function armTeach({ root, cert, teach, meta }) {
  return writeState(root, cert, {
    phase: "teach",
    teach: teach || {},
    q: null,
    feedback: null,
    submitted: null,
    meta: meta || {},
  });
}

/**
 * Prediction-before-teaching: the learner sees one item before the step is
 * taught, so their prediction is on record when the teaching resolves it. The
 * card carries no verdict styling; the resolution arrives with the teach card
 * that follows.
 */
export function armPredict({ root, cert, runId, q, predict, mode = "predict", meta = {} }) {
  return writeState(root, cert, {
    runId,
    phase: "predict",
    mode,
    q,
    predict: predict || {},
    feedback: null,
    submitted: null,
    teach: null,
    meta,
  });
}

export function armExamIntro({ root, cert, exam, meta }) {
  return writeState(root, cert, {
    phase: "exam_intro",
    mode: "exam",
    q: null,
    feedback: null,
    submitted: null,
    teach: null,
    exam: exam || {},
    meta: meta || {},
  });
}

export function armExamReview({ root, cert, review, meta }) {
  return writeState(root, cert, {
    phase: "exam_review",
    mode: "exam",
    q: null,
    feedback: null,
    submitted: null,
    teach: null,
    exam: { review },
    meta: meta || {},
  });
}

export function armMockSummary({ root, cert, mock, meta }) {
  return writeState(root, cert, {
    phase: "mock_summary",
    mock: mock || {},
    q: null,
    feedback: null,
    submitted: null,
    teach: null,
    meta: meta || {},
  });
}

/**
 * The probe sheet: 20 questions held open at once. It is a page state like any
 * other — the browser renders it, the server grades it — so a reload (or a
 * restart) resumes the same sheet instead of redrawing a new one.
 */
export function armProbeSheet({ root, cert, sheet, meta }) {
  return writeState(root, cert, {
    phase: "probe_sheet",
    mode: "probe",
    q: null,
    feedback: null,
    submitted: null,
    teach: null,
    probeSheet: sheet || {},
    meta: meta || {},
  });
}

export function armIdle({ root, cert, meta }) {
  return writeState(root, cert, {
    phase: "idle",
    q: null,
    feedback: null,
    submitted: null,
    teach: null,
    meta: meta || {},
  });
}

export function appendStatus(root, cert, line) {
  ensureStateDir(root);
  const rec = { at: new Date().toISOString(), line: String(line) };
  try {
    fs.appendFileSync(statusPath(root, cert), JSON.stringify(rec) + "\n", "utf8");
  } catch {
    /* status is best effort */
  }
}

/** Read status lines after a byte offset. Returns { lines, offset }. */
export function readStatus(root, cert, fromByte = 0) {
  const p = statusPath(root, cert);
  let size = 0;
  try {
    size = fs.statSync(p).size;
  } catch {
    return { lines: [], offset: 0 };
  }
  let start = Number(fromByte) || 0;
  if (start > size) start = 0;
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
