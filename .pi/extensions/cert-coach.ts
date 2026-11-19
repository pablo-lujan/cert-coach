/**
 * cert-coach.ts — pi extension: deterministic state for a certification workspace.
 *
 * Load:  pi --extension ./cert-coach.ts
 *        (or copy to ~/.pi/agent/extensions/ or install as a package)
 *
 * What it owns:
 *   - question selection (blueprint-weighted, due-first)
 *   - grading (the answer never reaches the model from cert_next)
 *   - Leitner transitions + due dates in <CERT>/progress.json
 *   - the verification ledger in <CERT>/bank.json
 *   - an append-only <CERT>/study_log.md
 *
 * The teaching protocol lives in the certification-coach skill (.pi/skills/certification-coach/SKILL.md). This file only makes the
 * bookkeeping impossible to forget.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { StringEnum } from "@earendil-works/pi-ai";
import { defineTool, withFileMutationQueue, type ExtensionAPI, type ExtensionToolContext } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import * as core from "../../engine/core/cert-core.mjs";
import { runCertScript } from "../../engine/run-script.mjs";
import {
  Image,
  Input,
  SelectList,
  getCapabilities,
  getSelectListTheme,
  wrapTextWithAnsi,
  type SelectItem,
} from "@earendil-works/pi-tui";

// ── helpers ──────────────────────────────────────────────────────────────────

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const normCode = (s: string) => String(s || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
const nowIso = () => new Date().toISOString();

function writeJson(p: string, v: unknown) {
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n", "utf8");
}
function exists(p: string) {
  return fs.existsSync(p);
}
function result(text: string, details: unknown = undefined) {
  return { content: [{ type: "text" as const, text }], details };
}
function fail(text: string): never {
  throw new Error(text);
}

interface CertFiles {
  root: string;
  dir: string;
  code: string;
  meta: any;
  dag: any;
  bank: any[];
  progress: any;
}

const resolveCert = (cwd: string, requested?: string): CertFiles => core.resolveCert(cwd, requested) as CertFiles;
const computeReadiness = (c: CertFiles) => core.computeReadiness(c);
const pickCandidate = (c: CertFiles, opts: { mode: string; domain?: string; node?: string; includeUnverified: boolean }) =>
  core.pickCandidate(c, opts) as { q: any; it: any; due: boolean } | null;
const appendStudyLog = (c: CertFiles, line: string) => core.appendStudyLog(c, line);

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Open an exhibit in the OS default viewer/browser. Best effort; never blocks. */
function openExternal(target: string) {
  try {
    if (process.platform === "win32") {
      execFile("rundll32.exe", ["url.dll,FileProtocolHandler", target], { windowsHide: true }, () => {});
    } else if (process.platform === "darwin") {
      execFile("open", [target], () => {});
    } else {
      execFile("xdg-open", [target], () => {});
    }
  } catch {
    // Best effort: the URLs are also printed in the question text.
  }
}

type LoadedExhibit = { data: string; mime: string; filename: string };

/** Load an exhibit into base64 for the inline Image component. */
async function loadExhibit(asset: string): Promise<LoadedExhibit | null> {
  try {
    if (/^https?:\/\//i.test(asset)) {
      const res = await fetch(asset);
      if (!res.ok) return null;
      const mime = (res.headers.get("content-type") || "image/jpeg").split(";")[0];
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) return null;
      return { data: buf.toString("base64"), mime, filename: asset.split("/").pop() || "exhibit" };
    }
    if (exists(asset)) {
      const buf = fs.readFileSync(asset);
      if (!buf.length) return null;
      const ext = path.extname(asset).toLowerCase();
      const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".gif" ? "image/gif" : "image/jpeg";
      return { data: buf.toString("base64"), mime, filename: path.basename(asset) };
    }
  } catch {
    return null;
  }
  return null;
}

function inlineImages(loaded: LoadedExhibit[], theme: any): Image[] {
  return loaded.map(
    (x) =>
      new Image(
        x.data,
        x.mime,
        { fallbackColor: (str: string) => theme.fg("muted", str) },
        { maxWidthCells: 64, maxHeightCells: 14, filename: x.filename },
      ),
  );
}

class ExhibitSelect {
  private images: Image[];
  private list: SelectList;
  private title: string;
  constructor(title: string, images: Image[], items: SelectItem[], theme: any, done: (value: string | null) => void) {
    this.title = title;
    this.images = images;
    this.list = new SelectList(items, Math.min(Math.max(items.length, 1), 6), getSelectListTheme(theme));
    this.list.onSelect = (item) => done(item.value);
    this.list.onCancel = () => done(null);
  }
  render(width: number): string[] {
    const lines: string[] = [];
    const title = wrapTextWithAnsi(this.title, width);
    lines.push(...title.slice(0, 8));
    if (title.length > 8) lines.push("…");
    lines.push("");
    for (const img of this.images) lines.push(...img.render(width));
    lines.push("");
    lines.push(...this.list.render(width));
    return lines;
  }
  handleInput(data: string): void {
    this.list.handleInput(data);
  }
  invalidate(): void {
    for (const img of this.images) img.invalidate();
    this.list.invalidate();
  }
}

class ExhibitMultiInput {
  private images: Image[];
  private input: Input;
  private title: string;
  constructor(title: string, images: Image[], theme: any, done: (value: string | null) => void) {
    this.title = title;
    this.images = images;
    this.input = new Input({
      prompt: "A,C > ",
      placeholder: "A,C",
      placeholderStyle: (str: string) => theme.fg("muted", str),
    });
    this.input.focused = true;
    this.input.onSubmit = (value: string) => done(value);
    this.input.onEscape = () => done(null);
  }
  render(width: number): string[] {
    const lines: string[] = [];
    const title = wrapTextWithAnsi(this.title, width);
    lines.push(...title.slice(0, 8));
    if (title.length > 8) lines.push("…");
    lines.push("");
    for (const img of this.images) lines.push(...img.render(width));
    lines.push("");
    lines.push(...this.input.render(width));
    return lines;
  }
  handleInput(data: string): void {
    this.input.handleInput(data);
  }
  invalidate(): void {
    for (const img of this.images) img.invalidate();
    this.input.invalidate();
  }
}

// Pending tickets live in the extension process. cert_next hides the answer;
// cert_answer is the only way to grade and commit.
const pending = new Map<string, { qid: string; cert: string; mode: string; purpose: string; startedAt: number; order: string[] }>();

function pidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e: any) {
    return e?.code === "EPERM";
  }
}

/** Live web lock, if any. Stale locks are ignored (the server cleans them). */
function webLockLive(cwd: string): any | null {
  try {
    const p = path.join(cwd, ".cert-coach", "web.lock");
    const lock = JSON.parse(fs.readFileSync(p, "utf8"));
    return lock && pidAlive(Number(lock.pid)) ? lock : null;
  } catch {
    return null;
  }
}

/** In web mode the browser server owns the quiz loop; this surface is read-only. */
function assertQuizSurface(ctx?: ExtensionToolContext) {
  if (process.env.CERT_COACH_SURFACE === "web") {
    fail("The web console owns the quiz loop. Answer in the browser; this chat surface is read-only.");
  }
  if (ctx?.cwd) {
    const lock = webLockLive(ctx.cwd);
    if (lock) fail(`The web console is already running (pid ${lock.pid}). Close it or use the browser for the quiz.`);
  }
}

// ── tools ────────────────────────────────────────────────────────────────────

const setupTool = defineTool({
  name: "cert_setup",
  label: "Cert setup",
  description:
    "Scaffold a certification workspace and print the onboarding checklist. Deterministic: creates <CERT>/raw and reports what already exists, including whether the shared engine/freecram-extractor.js is present (there is no per-cert extractor copy). It does NOT invent cert_meta/dag/theory; those require the research phase.",
  promptSnippet: "Scaffold or inspect a certification workspace",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code, e.g. DP-600 or DP600" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    const typed = String(params.cert || "").trim().toUpperCase();
    const code = normCode(typed);
    if (!code) fail("Pass cert, e.g. cert_setup({cert:'DP-600'}).");
    const dir = path.join(ctx.cwd, code);
    fs.mkdirSync(path.join(dir, "raw"), { recursive: true });

    // There is ONE freecram extractor, at engine/freecram-extractor.js, like the one examprepper
    // extractor. This tool used to template it into the workspace with the exam code injected; the
    // copy then froze and drifted — 8 copies reached 4 versions and SAPC03/extractor.js still said
    // "SAPC02" after the workspace became SAP-C03. The central extractor auto-detects the exam code
    // from the page, so nothing needs injecting. Do not reintroduce the copy.
    const extractorPath = exists(path.join(PACKAGE_ROOT, "engine/freecram-extractor.js"))
      ? path.join(PACKAGE_ROOT, "engine/freecram-extractor.js")
      : path.join(ctx.cwd, "engine/freecram-extractor.js");
    const extractorAvailable = exists(extractorPath);

    const state = {
      meta: exists(path.join(dir, "cert_meta.json")),
      dag: exists(path.join(dir, "dag.json")),
      bank: exists(path.join(dir, "bank.json")),
      progress: exists(path.join(dir, "progress.json")),
      theory: exists(path.join(dir, "theory.md")),
      raw_files: exists(path.join(dir, "raw")) ? fs.readdirSync(path.join(dir, "raw")).filter((f) => /\.(json|html?)$/i.test(f)) : [],
      extractor: extractorAvailable,
    };

    const lines = [
      `${code} workspace: ${dir}`,
      `state: ${Object.entries(state).filter(([k]) => k !== "raw_files").map(([k, v]) => `${k}=${v ? "yes" : "no"}`).join(" ")}`,
      `raw files: ${state.raw_files.length ? state.raw_files.join(", ") : "none"}`,
      "",
      state.meta ? "NEXT: verify cert_meta weights against the official study guide, then continue." : "NEXT 1: research the official study guide and write cert_meta.json (domains + weights + source + verified_at).",
      state.raw_files.length
        ? "NEXT 2: run the ingester."
        : extractorAvailable
          ? `NEXT 2: open freecram, sign in, paste engine/freecram-extractor.js in the console (it detects the code), move the downloaded ${code}_questions.json to ${code}/raw/.`
          : "NEXT 2: put a question dump in " + code + "/raw/.",
      "NEXT 3: run node engine/scripts/ingest.mjs " + code + " && node engine/scripts/validate.mjs " + code,
      state.theory ? "" : "NEXT 4: research and write theory.md (anchors must match dag.json), then build dag.json.",
      "THEN: read the certification-coach skill and start the probe.",
    ].filter(Boolean);

    return result(lines.join("\n"), { cert: code, dir, state, extractorAvailable });
  },
});

const statusTool = defineTool({
  name: "cert_status",
  label: "Cert status",
  description:
    "Report the certification state: domains, blueprint weight, gradeable/unverified questions, Leitner boxes, due count, readiness, and the weakest node. Read-only.",
  promptSnippet: "Show certification readiness and gap summary",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code; omit if only one workspace exists" })),
    include_unverified: Type.Optional(Type.Boolean({ description: "Count unverified items as usable (default true)" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    const c = resolveCert(ctx.cwd, params.cert);
    const r = computeReadiness(c);
    const due = Object.values(c.progress.items || {}).filter((it: any) => it.due && Date.parse(it.due) <= Date.now()).length;
    const boxes = [0, 0, 0, 0];
    for (const it of Object.values(c.progress.items || {}) as any[]) boxes[it.box] = (boxes[it.box] || 0) + 1;
    const gradeable = c.bank.filter((q) => q.gradeable);
    const verified = c.bank.filter((q) => q.verification?.status === "confirmed" || q.verification?.status === "corrected");
    const confirmed = verified.length;
    const conf = { high: 0, medium: 0, low: 0, none: 0 };
    for (const q of verified) conf[(q.verification?.confidence as keyof typeof conf) || "none"]++;
    const weak = Object.entries(r.by_domain || {})
      .filter(([, v]: any) => v.seen > 0)
      .sort((a: any, b: any) => a[1].accuracy - b[1].accuracy)
      .slice(0, 3)
      .map(([k, v]: any) => `${k} ${(v.accuracy * 100).toFixed(0)}%`)
      .join(", ");
    const text = [
      `${c.code} — ${c.meta.title}`,
      `readiness: ${(r.value * 100).toFixed(1)}% (${r.label}) · coverage ${(r.coverage * 100).toFixed(0)}%`,
      (() => {
        const rt = core.retention(c);
        return rt.checks
          ? `retention: ${((rt.rate || 0) * 100).toFixed(1)}% · ${rt.correct}/${rt.checks} answers still correct after ${rt.days}+ days`
          : `retention: no delayed re-tests yet (a question must come back after ${rt.days}+ days)`;
      })(),
      `bank: ${c.bank.length} total · ${gradeable.length} gradeable · ${confirmed} answer-verified`,
      `verification: high ${conf.high} · medium ${conf.medium} · low ${conf.low} · unknown ${conf.none} · pending ${c.bank.filter((q) => q.verification?.status === "pending").length} · unverifiable ${c.bank.filter((q) => q.verification?.status === "unverifiable").length}`,
      `boxes: unseen ${boxes[0]} · gaps ${boxes[1]} · review ${boxes[2]} · mastered ${boxes[3]} · due now ${due}`,
      `domains: ${Object.entries(r.by_domain || {}).map(([k, v]: any) => `${k} ${v.seen}/${v.total} seen${v.accuracy == null ? "" : ` ${(v.accuracy * 100).toFixed(0)}%`}`).join(" | ")}`,
      weak ? `weakest: ${weak}` : "weakest: no attempts yet",
    ].join("\n");
    return result(text, { cert: c.code, readiness: r, boxes, due });
  },
});

const theoryTool = defineTool({
  name: "cert_theory",
  label: "Cert theory (read-only)",
  description:
    "Read the theory.md section and DAG metadata for a concept node. Read-only: it never returns a quiz answer, so it is safe for the web teaching chat while a question is open.",
  promptSnippet: "Read theory for a concept node",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code; omit if only one workspace exists" })),
    node: Type.String({ description: "Concept node id from dag.json" }),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    const c = resolveCert(ctx.cwd, params.cert);
    const node = core.findDagNode(c.dag.nodes, params.node) as any;
    if (!node) fail(`Unknown node ${params.node}. Read dag.json for valid node ids.`);
    const t = core.teachingCard(c, params.node, "requested") as any;
    const text = [`${t.title}${t.domain ? ` · ${t.domain}` : ""}`, t.summary, t.section, t.docUrl ? `Source: ${t.docUrl}` : ""]
      .filter(Boolean)
      .join("\n\n");
    return result(text || `No theory section found for ${params.node}.`, {
      cert: c.code,
      node: params.node,
      title: t.title,
      domain: t.domain,
      docUrl: t.docUrl,
      keywords: t.keywords,
    });
  },
});

const nextTool = defineTool({
  name: "cert_next",
  label: "Cert next question",
  description:
    "Select the next question by policy and return it WITHOUT the answer. Scripted/mock use only: normal study uses cert_ask. Modes: probe (unseen, blueprint-weighted, escalating), drill (due gaps first), practice (any). The result includes a ticket; you must call cert_answer with that ticket. Options are shuffled; answer by value (A/B/C), never by position.",
  promptSnippet: "Get the next certified question (answer hidden)",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code" })),
    mode: StringEnum(["probe", "drill", "practice"] as const),
    domain: Type.Optional(Type.String({ description: "Restrict to a domain id" })),
    node: Type.Optional(Type.String({ description: "Restrict to a concept node" })),
    include_unverified: Type.Optional(Type.Boolean({ description: "Allow items whose answer has not been verified against docs (default false: docs-first)" })),
    purpose: Type.Optional(
      Type.String({ description: "Why this is a scripted/mock run. Required so normal study cannot accidentally become self-play. Omit for interactive study." }),
    ),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    assertQuizSurface(ctx);
    if (!params.purpose) fail("cert_next is only for mock/scripted runs. Use cert_ask for normal study; it asks the user through the UI.");
    const c = resolveCert(ctx.cwd, params.cert);
    const chosen = pickCandidate(c, {
      mode: params.mode,
      domain: params.domain,
      node: params.node,
      includeUnverified: params.include_unverified === true,
    });
    if (!chosen) fail("No gradeable questions match. Top up the bank or run the research phase.");
    const q = chosen.q;
    const ticket = crypto.randomBytes(8).toString("hex");
    const order = shuffle((q.options || []).map((o: any) => o.value));
    pending.set(ticket, { qid: q.id, cert: c.code, mode: params.mode, purpose: params.purpose, startedAt: Date.now(), order });

    const opts = order.map((v) => {
      const o = q.options.find((x: any) => x.value === v);
      return `${v}. ${o?.text || "(imagen)"}`;
    });
    const text = [
      `TICKET ${ticket} · ${c.code} · ${q.domain}/${q.node || "unmapped"} · mode=${params.mode}`,
      q.gradeable ? "" : "WARNING: not gradeable.",
      q.verification?.status === "pending" ? "WARNING: answer not yet verified against official docs." : "",
      "",
      q.stem,
      "",
      ...opts,
      ...(q.assets?.length ? ["", "EXHIBIT(S):", ...q.assets] : []),
      "",
      `Reply with the option value(s). Then call cert_answer({ticket:"${ticket}", selected:[...], confidence:1-3, seconds:N}).`,
    ].filter((x) => x !== "").join("\n");
    return result(text, { ticket, id: q.id, domain: q.domain, node: q.node, unverified: q.verification?.status !== "confirmed" && q.verification?.status !== "corrected", options: order, assets: q.assets || [] });
  },
});

function commitAnswer(
  c: CertFiles,
  q: any,
  opts: { selected: string[]; confidence?: number; seconds?: number; note?: string; mode: string; answerId?: string }
) {
  const g = core.gradeAnswer(c, q, opts) as any;
  const optText = (q.options || []).map((o: any) => `${o.value}. ${o.text || "(imagen)"}`).join("\n");
  const mismatch = g.correct
    ? ""
    : `\nDiagnostic hints: confidence=${opts.confidence ?? "?"}. Confident-wrong = misconception; unsure-wrong = narrow gap; unsure-right = fragile. Probe around it before teaching.`;
  const text = [
    `${g.correct ? "CORRECT" : "INCORRECT"} · ${q.domain}/${q.node || "unmapped"}`,
    `answer: ${(g.answer || []).join(",") || "(none)"} · you: ${(g.selected || []).join(",") || "(none)"}`,
    mismatch,
    "",
    optText,
    "",
    `Why: ${g.explanation || "(no explanation in bank — verify against the source before teaching)"}`,
    g.source ? `Source: ${g.source}` : "Source: pending verification",
    "",
    `box ${g.box} · due ${String(g.due).slice(0, 10)} · readiness ${(g.readiness.value * 100).toFixed(1)}% (${g.readiness.label})`,
    g.correct ? "Next: cert_ask, same mode." : "Next: drill this node before moving on.",
  ].join("\n");
  return result(text, {
    correct: g.correct,
    answer: g.answer,
    explanation: g.explanation,
    box: g.box,
    due: g.due,
    readiness: g.readiness,
    duplicate: g.duplicate === true,
  });
}

const answerTool = defineTool({
  name: "cert_answer",
  label: "Cert answer",
  description:
    "Grade a ticket from cert_next, record the attempt in progress.json, apply the Leitner transition, refresh readiness, append to study_log.md, and reveal the correct answer + explanation + source. This is the only non-interactive write path for student state.",
  promptSnippet: "Grade an answer and update certification state",
  parameters: Type.Object({
    ticket: Type.String({ description: "Ticket returned by cert_next" }),
    selected: Type.Array(Type.String(), { description: "Selected option values, e.g. ['B'] or ['A','C']" }),
    confidence: Type.Optional(Type.Number({ description: "1=guess, 2=unsure, 3=confident" })),
    seconds: Type.Optional(Type.Number({ description: "Time spent, seconds" })),
    note: Type.Optional(Type.String({ description: "Free-text reasoning/why" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    assertQuizSurface(ctx);
    const p = pending.get(params.ticket);
    if (!p) fail("Unknown or expired ticket. Call cert_next again.");
    const c = resolveCert(ctx.cwd, p.cert);
    const q = c.bank.find((x) => x.id === p.qid);
    if (!q) fail(`Question ${p.qid} not in bank.`);
    const out = commitAnswer(c, q, {
      selected: params.selected,
      confidence: params.confidence,
      seconds: params.seconds,
      note: params.note,
      mode: p.mode,
      answerId: params.ticket,
    });
    pending.delete(params.ticket);
    return out;
  },
});

const askTool = defineTool({
  name: "cert_ask",
  label: "Cert ask (interactive)",
  description:
    "Interactive quiz: select the next question, open any exhibit images in the default viewer/browser, ask the USER through the terminal UI, grade, commit, and return feedback. Use this for normal study. The model cannot answer for the learner because the UI blocks until the user responds. Requires an interactive session; use cert_next + cert_answer only for scripted or mock runs.",
  promptSnippet: "Ask the learner a question through the UI and grade it",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code" })),
    mode: StringEnum(["probe", "drill", "practice"] as const),
    domain: Type.Optional(Type.String({ description: "Restrict to a domain id" })),
    node: Type.Optional(Type.String({ description: "Restrict to a concept node" })),
    include_unverified: Type.Optional(Type.Boolean({ description: "Allow unverified items (default false)" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    assertQuizSurface(ctx);
    if (!ctx.hasUI) fail("cert_ask needs an interactive session. Use cert_next + cert_answer instead.");
    const c = resolveCert(ctx.cwd, params.cert);
    const chosen = pickCandidate(c, {
      mode: params.mode,
      domain: params.domain,
      node: params.node,
      includeUnverified: params.include_unverified === true,
    });
    if (!chosen) fail("No gradeable questions match. Top up the bank or verify more answers.");
    const q = chosen.q;
    const exhibits = (q.assets || []).filter((a: any) => typeof a === "string" && a.length > 0);
    const autoOpen = process.env.CERT_COACH_NO_OPEN !== "1";
    const inlineSupported = ctx.mode === "tui" && getCapabilities().images !== null;
    const loaded = inlineSupported
      ? ((await Promise.all(exhibits.slice(0, 2).map(loadExhibit))).filter(Boolean) as LoadedExhibit[])
      : [];
    const useInline = loaded.length > 0;
    if (exhibits.length && !useInline && autoOpen) {
      for (const asset of exhibits.slice(0, 5)) openExternal(asset);
      ctx.ui.notify(`Opened ${Math.min(exhibits.length, 5)} exhibit image(s) externally.`, "info");
    }
    const exhibitNote = exhibits.length && !useInline
      ? `\n\n[exhibit: ${exhibits.length} image(s)${autoOpen ? " opened externally" : ""} — ${exhibits.slice(0, 5).join(" ")}]`
      : exhibits.length && useInline
        ? "\n\n[exhibit shown above]"
        : "";
    const started = Date.now();
    const order = shuffle((q.options || []).map((o: any) => o.value));
    const labels = order.map((v) => {
      const o = q.options.find((x: any) => x.value === v);
      return `${v}. ${o?.text || "(image option)"}`;
    });
    const warning = q.verification?.status === "pending" ? "\n\n[unverified answer — study only]" : "";
    let selected: string[] = [];

    if (q.answer.length > 1) {
      const raw = useInline
        ? await ctx.ui.custom<string | null>((_tui, theme, _kb, done) =>
            new ExhibitMultiInput(q.stem, inlineImages(loaded, theme), theme, done),
          )
        : await ctx.ui.input(
            `${q.stem}${exhibitNote}\n\n${labels.join("\n")}\n\nSelect ALL correct options (comma-separated, e.g. A,C)${warning}`,
            "A,C",
          );
      if (raw == null) return result("Cancelled.", { cancelled: true });
      selected = [...new Set((String(raw).toUpperCase().match(/[A-H]/g) || []))];
    } else if (useInline) {
      const items: SelectItem[] = order.map((v) => {
        const o = q.options.find((x: any) => x.value === v);
        return { value: v, label: `${v}. ${o?.text || "(image option)"}` };
      });
      const picked = await ctx.ui.custom<string | null>((_tui, theme, _kb, done) =>
        new ExhibitSelect(q.stem, inlineImages(loaded, theme), items, theme, done),
      );
      if (!picked) return result("Cancelled.", { cancelled: true });
      selected = [String(picked).trim()[0].toUpperCase()];
    } else {
      const picked = await ctx.ui.select(`${q.stem}${exhibitNote}\n\nSelect one${warning}`, labels);
      if (!picked) return result("Cancelled.", { cancelled: true });
      selected = [String(picked).trim()[0].toUpperCase()];
    }

    const conf = await ctx.ui.select("How sure were you?", ["1 — guess", "2 — unsure", "3 — confident"]);
    const confidence = conf ? Number(String(conf).trim()[0]) : undefined;
    const seconds = Math.round((Date.now() - started) / 1000);
    return commitAnswer(c, q, { selected, confidence, seconds, mode: params.mode, answerId: crypto.randomUUID() });
  },
});

const verifyTool = defineTool({
  name: "cert_verify",
  label: "Cert verify answer",
  description:
    "Record the outcome of checking an answer against official documentation. Accepts a question id (q_...) or a node id. status=confirmed (answer agrees), corrected (answer changed; pass corrected_answer), unverifiable (docs do not settle it; it becomes study-only). Updates bank.json and the verification ledger.",
  promptSnippet: "Record doc verification for an answer or concept node",
  parameters: Type.Object({
    cert: Type.Optional(Type.String({ description: "Exam code" })),
    target: Type.String({ description: "Question id (q_...) or concept node id" }),
    status: StringEnum(["confirmed", "corrected", "unverifiable"] as const),
    source_url: Type.String({ description: "Official documentation URL used" }),
    note: Type.Optional(Type.String({ description: "What the doc says / discrepancy" })),
    corrected_answer: Type.Optional(Type.Array(Type.String(), { description: "New answer values when status=corrected" })),
    node: Type.Optional(Type.String({ description: "Override the concept node for the target questions" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    const c = resolveCert(ctx.cwd, params.cert);
    if (!/^https?:\/\//.test(params.source_url)) fail("source_url must be an official http(s) URL.");
    const targets = params.target.startsWith("q_")
      ? c.bank.filter((q) => q.id === params.target)
      : c.bank.filter((q) => q.node === params.target);
    if (!targets.length) fail(`No questions match target ${params.target}.`);

    for (const q of targets) {
      if (params.node) {
        if (!c.dag.nodes.some((n: any) => n.id === params.node)) fail(`Unknown node ${params.node}.`);
        q.node = params.node;
        q.domain = c.dag.nodes.find((n: any) => n.id === params.node).domain;
        q.classification_overridden = true;
        q.classification_score = 99;
      }
      q.verification = {
        status: params.status,
        source_url: params.source_url,
        note: params.note ?? null,
        checked_at: nowIso(),
      };
      if (params.status === "corrected") {
        if (!params.corrected_answer?.length) fail("corrected_answer is required when status=corrected.");
        const vals = new Set((q.options || []).map((o: any) => o.value));
        const ans = [...new Set(params.corrected_answer.map((s) => s.toUpperCase()))].sort();
        if (!ans.every((a) => vals.has(a))) fail(`corrected_answer ${ans.join(",")} is not in options for ${q.id}.`);
        q.legacy = { ...(q.legacy || {}), answer_before_verification: q.answer };
        q.answer = ans;
        q.type = ans.length > 1 ? "multi" : "mcq";
        q.gradeable = (q.options || []).length >= 2 && (q.options || []).every((o: any) => (o.text || "").trim());
        q.flags = [...new Set([...(q.flags || []), "answer_corrected"])];
      }
      if (params.status === "unverifiable") q.gradeable = false;
    }
    await withFileMutationQueue(path.join(c.dir, "bank.json"), async () => {
      writeJson(path.join(c.dir, "bank.json"), c.bank);
    });
    appendStudyLog(c, `- ${nowIso()} | VERIFY | ${params.target} | ${params.status} | ${params.source_url}`);
    return result(`Verified ${targets.length} item(s) as ${params.status}.`, { count: targets.length, status: params.status });
  },
});

const runTool = defineTool({
  name: "cert_run",
  label: "Cert run script",
  description:
    "Run a certification script with the same Node binary that runs pi, so no PATH or working-directory setup is needed. Whitelisted scripts: ingest, validate, build_theory, verify_queue, apply_verification, build_gap_queue, build_bundle. Returns stdout/stderr and the exit code.",
  promptSnippet: "Run an ingest/validate/theory script with the pi Node binary",
  parameters: Type.Object({
    script: StringEnum(["ingest", "validate", "build_theory", "verify_queue", "apply_verification", "build_gap_queue", "build_bundle"] as const),
    cert: Type.Optional(Type.String({ description: "Exam code, e.g. DP600 or PL300 — not the project directory name; required except for build_bundle" })),
    args: Type.Optional(Type.Array(Type.String(), { description: "Extra args, e.g. the batch path for apply_verification" })),
  }),
  async execute(_id, params, _signal, _upd, ctx: ExtensionToolContext) {
    const r = await runCertScript({
      root: ctx.cwd,
      packageRoot: PACKAGE_ROOT,
      script: params.script,
      cert: params.cert || "",
      args: params.args || [],
    });
    const text = [
      r.command ? `$ ${r.command}` : "",
      r.stdout,
      r.stderr ? `[stderr]\n${r.stderr}` : "",
      r.ok ? "" : `Script ${params.script} failed (exit ${r.code ?? "?"}).`,
    ]
      .filter(Boolean)
      .join("\n")
      .trim();
    return {
      content: [{ type: "text" as const, text: text || (r.ok ? `Script ${params.script} completed with no output.` : `Script ${params.script} failed.`) }],
      details: { script: params.script, code: r.code },
      isError: !r.ok,
    };
  },
});

// ── extension factory ────────────────────────────────────────────────────────

export default function certCoach(pi: ExtensionAPI) {
  pi.registerTool(setupTool);
  pi.registerTool(statusTool);
  pi.registerTool(theoryTool);
  pi.registerTool(nextTool);
  pi.registerTool(answerTool);
  pi.registerTool(askTool);
  pi.registerTool(verifyTool);
  pi.registerTool(runTool);

  pi.registerCommand("cert", {
    description: "Certification status and start command. Usage: /cert [status|setup DP-600|start]",
    handler: async (args, ctx) => {
      const [sub, code] = String(args || "").trim().split(/\s+/);
      if (sub === "setup") {
        if (!code) {
          ctx.ui.notify("Usage: /cert setup DP-600", "warning");
          return;
        }
        const c = normCode(code);
        fs.mkdirSync(path.join(ctx.cwd, c, "raw"), { recursive: true });
        ctx.ui.notify(`Created ${c}/raw. Now ask the agent to run cert_setup({cert:'${code}'}).`, "info");
        return;
      }
      try {
        const c = resolveCert(ctx.cwd, sub === "status" || !sub ? code : sub);
        const r = computeReadiness(c);
        const due = Object.values(c.progress.items || {}).filter((it: any) => it.due && Date.parse(it.due) <= Date.now()).length;
        const boxes = [0, 0, 0, 0];
        for (const it of Object.values(c.progress.items || {}) as any[]) boxes[it.box] = (boxes[it.box] || 0) + 1;
        ctx.ui.notify(
          `${c.code} · ${(r.value * 100).toFixed(1)}% ${r.label} · due ${due} · gaps ${boxes[1]} · review ${boxes[2]} · mastered ${boxes[3]}\nStart: read the certification-coach skill and run the probe.`,
          "info"
        );
      } catch (e) {
        ctx.ui.notify(`${(e as Error).message}\nUse /cert setup DP-600 to scaffold.`, "warning");
      }
    },
  });

  // Footer status: cheap, always visible, no prompt cost.
  pi.on("session_start", async (_event, ctx) => {
    try {
      const c = resolveCert(ctx.cwd);
      const r = computeReadiness(c);
      const due = Object.values(c.progress.items || {}).filter((it: any) => it.due && Date.parse(it.due) <= Date.now()).length;
      ctx.ui.setStatus("cert", `${c.code} ${(r.value * 100).toFixed(0)}% · due ${due}`);
    } catch {
      // no workspace yet: stay silent
    }
  });
}
