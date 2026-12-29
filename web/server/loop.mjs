/**
 * StudyLoop — the server-owned quiz state machine.
 *
 * One loop per cert/workspace. It is independent of HTTP requests and of pi's
 * run lifecycle. It waits in memory for answers/next, writes page state, and is
 * the only caller of core.gradeAnswer() on the web surface.
 *
 * Crash contract:
 *   - submit writes phase=submitted + answerId BEFORE grading;
 *   - a restart re-enters gradeAnswer with the same answerId (idempotent);
 *   - feedback/teach wait for Next; they never re-grade.
 */
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import { CoreError } from "../../engine/core/cert-core.mjs";
import * as core from "../../engine/core/cert-core.mjs";
import * as st from "./page-state.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Turn an internal stop reason into something a learner should read. */
function humanStopNote(reason) {
  const r = String(reason || "");
  if (/client/i.test(r)) return "Session stopped — nothing was scored or saved.";
  if (/switch/i.test(r)) return "Session closed because the certification changed.";
  if (/server|sigint|sigterm/i.test(r)) return "Session closed because the console shut down.";
  if (!r || r === "stopped") return "Start a practice run when you are ready.";
  return r;
}

export class StudyLoop extends EventEmitter {
  constructor(opts) {
    super();
    if (!opts?.root) throw new CoreError("CONFIG", "StudyLoop requires root.");
    if (!opts?.cert) throw new CoreError("CONFIG", "StudyLoop requires cert.");
    this.root = opts.root;
    this.certCode = core.normCode(opts.cert);
    this.mode = opts.mode || "practice";
    // True when a caller pinned the mode (CLI --mode, a test). When false, a
    // restart adopts the mode recorded in page state, so an interrupted probe
    // resumes as a probe instead of silently becoming practice.
    this.modePinned = Boolean(opts.mode);
    this.domain = opts.domain;
    this.node = opts.node;
    this.includeUnverified = opts.includeUnverified === true;
    this.answerTimeoutMs = Math.max(0, Number(opts.answerTimeoutMs ?? 30 * 60_000));
    this.nextTimeoutMs = Math.max(0, Number(opts.nextTimeoutMs ?? 30 * 60_000));
    this.teachGate = opts.teachGate !== false;
    this.teachThreshold = Math.min(1, Math.max(0, Number(opts.teachThreshold ?? 0.5)));
    this.teachMisses = Math.max(0, Math.floor(Number(opts.teachMisses ?? 2)));
    // Auto-shaped from the exam meta unless the caller pinned a number.
    this.mockSizeAuto = opts.mockSize == null;
    this.mockMinutesAuto = opts.mockMinutes == null;
    this.mockSize = Math.max(1, Math.floor(Number(opts.mockSize ?? 10)));
    this.mockMinutes = Math.max(0, Number(opts.mockMinutes ?? 0));
    this.mockDeadline = null;
    this.mockTimedOut = false;
    this.probeSize = Math.max(1, Math.floor(Number(opts.probeSize ?? 20)));
    this.probeDone = false;
    this.mockAnswers = [];
    this.mockStartedAt = null;
    this.runId = opts.runId || crypto.randomUUID();

    // Exam (full-fidelity simulated exam): a pre-planned, random-access run.
    this.examItems = [];
    this.examIndex = 0;
    this.examSelections = new Map();
    this.examFlags = new Set();
    this.examAnswered = new Set();
    this.examSeconds = new Map();

    // The probe sheet (the one batched surface): a planned list of questions the
    // learner answers in any order, graded one at a time as each answer lands.
    this.probeSheet = null;
    this.examStartedAt = null;
    this.examDeadline = null;
    this.examTimedOut = false;
    this.examSeriesCount = 0;
    this.examCaseCount = 0;

    this.running = false;
    this.asked = 0;
    this.graded = 0;
    this.rev = 0;
    this.qid = null;
    this.lastQid = null;
    this.last = "idle";
    this.error = null;
    this.startedAt = null;
    this.drillNode = null;
    this.taughtNodes = new Set();
    this.nodeStreak = new Map();
    this.sessionMisses = 0;

    this._submitChain = Promise.resolve();
    this._nextChain = Promise.resolve();
    this._answerTimer = null;
    this._nextTimer = null;
    this._mockTimer = null;
    this._nextQueued = false;
  }

  /**
   * Set the test shape. Passing a value pins it and turns off the exam-shaped
   * default; passing undefined lets the cert meta decide (45 questions / 100 min).
   * Without this, a caller that assigned `loop.mockSize` directly was silently
   * overridden by the default at start, and a 3-question test ran for 45.
   */
  setTestShape({ size, minutes } = {}) {
    if (size !== undefined) {
      this.mockSize = Math.max(1, Math.floor(Number(size) || 1));
      this.mockSizeAuto = false;
    }
    if (minutes !== undefined) {
      this.mockMinutes = Math.max(0, Number(minutes) || 0);
      this.mockMinutesAuto = false;
    }
  }

  _load() {
    return core.loadCert(this.root, this.certCode);
  }

  getState() {
    const s = st.readState(this.root, this.certCode);
    return (
      s || {
        v: 2,
        cert: this.certCode,
        runId: this.runId,
        rev: 0,
        phase: "idle",
        mode: this.mode,
        q: null,
        feedback: null,
        teach: null,
        submitted: null,
        meta: {},
      }
    );
  }

  status() {
    return {
      cert: this.certCode,
      runId: this.runId,
      running: this.running,
      phase: this.getState().phase,
      mode: this.mode,
      asked: this.asked,
      graded: this.graded,
      rev: this.getState().rev,
      qid: this.getState().q?.id || null,
      last: this.last,
      error: this.error,
      startedAt: this.startedAt,
      mock: { answered: this.mockAnswers.length, total: this.mockSize },
      exam: { answered: this.examAnswered.size, total: this.examItems.length, index: this.examIndex, flagged: this.examFlags.size },
      probe: { answered: this.asked, total: this.probeSize, done: this.probeDone },
      probeSheet: this.probeSheet
        ? { size: this.probeSheet.ids.length, answered: Object.keys(this.probeSheet.answered).length }
        : null,
    };
  }

  _emit(s) {
    this.rev = s.rev;
    this.emit("state", s);
  }

  _clearTimers() {
    if (this._answerTimer) clearTimeout(this._answerTimer);
    if (this._nextTimer) clearTimeout(this._nextTimer);
    if (this._mockTimer) clearTimeout(this._mockTimer);
    this._answerTimer = null;
    this._nextTimer = null;
    this._mockTimer = null;
  }

  _armMockTimer() {
    if (this._mockTimer) clearTimeout(this._mockTimer);
    if (!this.mockMinutes || !this.mockDeadline) return;
    this._mockTimer = setTimeout(() => {
      if (!this.running) return;
      if (this.mode === "exam") {
        this.examTimedOut = true;
        st.appendStatus(this.root, this.certCode, "exam time limit reached");
        this._finishExam();
      } else if (this.mode === "mock") {
        this.mockTimedOut = true;
        st.appendStatus(this.root, this.certCode, "mock time limit reached");
        this._finishMock();
      }
    }, Math.max(0, this.mockDeadline - Date.now()));
    this._mockTimer.unref?.();
  }

  _armAnswerTimer(rev) {
    if (this._answerTimer) clearTimeout(this._answerTimer);
    if (!this.answerTimeoutMs) return;
    this._answerTimer = setTimeout(() => {
      const s = this.getState();
      if (!this.running || s.phase !== "question" || Number(s.rev) !== Number(rev)) return;
      this._clearTimers();
      this.running = false;
      const out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        meta: { ...(s.meta || {}), note: "Paused — no answer for a while. Start again when you are ready." },
      });
      this.last = "paused: no answer";
      st.appendStatus(this.root, this.certCode, "paused: no answer in time");
      this._emit(out);
    }, this.answerTimeoutMs);
    this._answerTimer.unref?.();
  }

  _armNextTimer(rev) {
    if (this._nextTimer) clearTimeout(this._nextTimer);
    if (!this.nextTimeoutMs) return;
    this._nextTimer = setTimeout(() => {
      const s = this.getState();
      if (!this.running || !["feedback", "teach"].includes(s.phase) || Number(s.rev) !== Number(rev)) return;
      this._clearTimers();
      this.running = false;
      const out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        meta: { ...(s.meta || {}), note: "paused: waiting for Next" },
      });
      this.last = "paused: no Next";
      st.appendStatus(this.root, this.certCode, "paused: waiting for Next");
      this._emit(out);
    }, this.nextTimeoutMs);
    this._nextTimer.unref?.();
  }

  async start() {
    if (this.running) return this.getState();
    this.running = true;
    this.startedAt = Date.now();
    this.error = null;
    this.probeDone = false;
    // `asked` counts questions asked in THIS run. It was only ever reset in the
    // constructor, so a second probe started at 0+previousQuestions and the
    // "asked >= probeSize" guard ended it before the first question. A resume
    // (below) restores the persisted count from page state.
    this.asked = 0;
    this.last = "starting";

    const c = this._load();
    const prev = st.readState(this.root, c.code);
    if (prev && !this.modePinned) {
      const remembered = prev.phase === "idle" ? prev.meta?.lastMode : prev.mode;
      // `mock` is deliberately excluded: its answer list lives in memory, so a
      // half-finished test cannot be resumed honestly.
      if (remembered && remembered !== "mock") this.mode = remembered;
    }
    // A probe that was interrupted (stop, answer timeout, or a server restart)
    // must continue where it stopped. The counter lives in memory, so without
    // this the learner re-answers questions they had already done.
    if (this.mode === "probe" && prev?.meta?.probe) {
      const done = Number(prev.meta.probe.answered || 0);
      if (!prev.meta.probe.done && done > 0 && done < this.probeSize) {
        this.asked = done;
        st.appendStatus(this.root, this.certCode, `probe resumed at ${done}/${this.probeSize}`);
      }
    }
    // A probe sheet that was interrupted lives in the page state: restore it, so
    // a reload or a server restart resumes the same questions instead of drawing
    // a fresh 20 and silently losing the ones already answered.
    if (prev?.phase === "probe_sheet" && (prev.probeSheet?.items || []).length) {
      // The page state carries the browser's own view of the sheet (items, each
      // with its answered state); the ids and the answer records are rebuilt from
      // it, so restoring never depends on data the browser could not see.
      const items = prev.probeSheet.items || [];
      const answered = {};
      for (const it of items) {
        if (!it?.answered) continue;
        answered[it.id] = {
          correct: it.correct === true,
          dontKnow: it.dontKnow === true,
          selected: it.selected || [],
          answer: it.answer || [],
          explanation: it.explanation || "",
          source: it.source || "",
        };
      }
      this.probeSheet = {
        at: prev.probeSheet.at || null,
        ids: items.map((it) => String(it.id)),
        answered,
      };
      this.mode = "probe";
      this.running = true;
      st.appendStatus(this.root, this.certCode, `probe sheet resumed at ${Object.keys(this.probeSheet.answered).length}/${this.probeSheet.ids.length}`);
    }
    if (this.mode === "mock") {
      const defaults = core.examDefaults(c.meta);
      if (this.mockSizeAuto) this.mockSize = Math.max(1, defaults.size);
      if (this.mockMinutesAuto) this.mockMinutes = defaults.minutes;
      // Parts are fixed up front from the blueprint, not redrawn per question.
      this.mockPlan = core.planMock(c, this.mockSize, { includeUnverified: this.includeUnverified });
      this.mockRemaining = { ...this.mockPlan.quotas };
      this.mockTotal = this.mockPlan.total;
    }
    if (this.mode === "mock" && (!prev || prev.phase === "mock_summary" || prev.phase === "idle")) {
      this.mockAnswers = [];
      this.mockStartedAt = null;
      this.mockDeadline = null;
      this.mockTimedOut = false;
    }
    if (prev && prev.phase === "mock_summary") {
      this.mockAnswers = [];
      this.mockStartedAt = null;
      return this._askNext();
    }
    if (prev && prev.phase !== "idle") {
      // New process => new runId. A stale tab cannot submit into this run.
      const resumed = st.writeState(this.root, c.code, {
        runId: this.runId,
        meta: { ...(prev.meta || {}), note: "resumed after restart" },
      });
      this.rev = resumed.rev;
      this.qid = resumed.q?.id || null;
      this.lastQid = this.qid;
      this.last = `resumed ${resumed.phase}`;
      this.emit("state", resumed);

      if (resumed.phase === "question") {
        if (resumed.meta?.probe) {
          // `answered` in page state counts the question on screen, so subtract
          // it: the learner continues at this question, not after it.
          const pending = Math.max(0, Number(resumed.meta.probe.answered || 0) - 1);
          this.asked = pending;
          this.probeDone = Boolean(resumed.meta.probe.done);
        }
        this._armAnswerTimer(resumed.rev);
        return resumed;
      }
      if (resumed.phase === "submitted") {
        await this._settleSubmitted(resumed);
        return this.getState();
      }
      if (resumed.phase === "probe_sheet" && this.probeSheet) {
        // The sheet IS the restored state: hand it back instead of arming a
        // question over the top of it.
        this.last = "resumed probe_sheet";
        return resumed;
      }
      if (resumed.phase === "feedback" || resumed.phase === "teach") {
        this.drillNode = resumed.phase === "teach" ? resumed.teach?.node || null : null;
        if (resumed.meta?.probe) {
          this.asked = Number(resumed.meta.probe.answered || 0);
          this.probeDone = Boolean(resumed.meta.probe.done) || this.asked >= this.probeSize;
        }
        this._armNextTimer(resumed.rev);
        return resumed;
      }
    }
    return this._askNext();
  }

  async _askNext() {
    if (!this.running) return this.getState();
    const c = this._load();
    const drillNode = this.drillNode || this.node;
    this.drillNode = null;

    const opts = {
      mode: this.mode,
      domain: this.domain,
      node: drillNode,
      includeUnverified: this.includeUnverified,
    };
    let chosen = null;
    // A mock is a sample, so it draws without replacement: excluding only the last
    // question let a 45-question mock on a 20-item bank ask 45 questions with 28
    // repeats, which makes the score meaningless. Excluding everything already
    // asked in this mock means a thin bank finishes early instead.
    const excludeIds = this.mode === "mock"
      ? this.mockAnswers.map((a) => a.qid)
      : this.lastQid
        ? [this.lastQid]
        : [];
    if (this.mode === "mock") {
      chosen = this._nextMockQuestion(c);
    } else if (this.mode !== "drill" && excludeIds.length) {
      chosen = core.selectQuestion(c, { ...opts, excludeIds });
    }
    // This call is both the initial selection (no exclusions yet) and the retry
    // without exclusions. For a mock, once the draw is exhausted an empty pool
    // means "finish", so only retry when nothing was excluded in the first place.
    if (!chosen && (this.mode !== "mock" || excludeIds.length === 0)) {
      chosen = core.selectQuestion(c, opts);
    }
    if (!chosen && drillNode !== this.node) {
      chosen = core.selectQuestion(c, { ...opts, node: this.node });
    }
    // The bank ran out of unseen items before probeSize was reached. A diagnostic
    // cannot continue on repeats, so finish it here and say why — previously the
    // probe kept counting and silently re-served seen questions.
    if (chosen && this.mode === "probe" && chosen.fallback === "no-unseen") {
      this.running = false;
      this.probeDone = true;
      const note = `probe complete — all ${this.asked} unseen questions have been seen (target was ${this.probeSize}); open Path to plan the next phase`;
      const out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        meta: { note, probe: { answered: this.asked, total: this.probeSize, done: true, exhausted: true } },
      });
      this.last = "probe exhausted";
      st.appendStatus(this.root, this.certCode, `probe complete — bank exhausted after ${this.asked} items`);
      this._emit(out);
      return out;
    }
    if (!chosen && this.mode === "mock" && this.mockAnswers.length) {
      return this._finishMock();
    }
    if (!chosen) {
      this.running = false;
      const out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        meta: { note: "no gradeable questions match this filter" },
      });
      this.last = "no candidates";
      st.appendStatus(this.root, this.certCode, "no gradeable questions match — loop stopped");
      this._emit(out);
      return out;
    }

    const q = chosen.q;
    const readiness = core.computeReadiness(c);
    const card = core.toCard(c, q);
    card.index = this.mode === "mock" ? this.mockAnswers.length + 1 : this.asked + 1;
    if (this.mode === "mock" && !this.mockStartedAt) {
      this.mockStartedAt = Date.now();
      this.mockDeadline = this.mockMinutes ? this.mockStartedAt + this.mockMinutes * 60_000 : null;
      this._armMockTimer();
    }
    const out = st.armQuestion({
      root: this.root,
      cert: this.certCode,
      runId: this.runId,
      q: card,
      mode: this.mode,
      meta: {
        readiness: `${(readiness.value * 100).toFixed(1)}%`,
        mock: this.mode === "mock" ? { answered: this.mockAnswers.length, total: this.mockSize, deadline: this.mockDeadline, minutes: this.mockMinutes } : undefined,
        probe: this.mode === "probe" ? { answered: this.asked + 1, total: this.probeSize } : undefined,
        note: this.mode === "mock" ? "mock run · feedback is withheld until the end" : this.mode === "probe" ? `diagnostic probe ${Math.min(this.asked + 1, this.probeSize)}/${this.probeSize}` : "server-owned loop · answer in the browser",
      },
    });
    this.asked++;
    this.qid = q.id;
    this.lastQid = q.id;
    this.last = `asked ${q.id}`;
    st.appendStatus(
      this.root,
      this.certCode,
      `asked ${q.id} · ${q.domain}/${q.node || "?"} · ${(q.options || []).length} options · ${card.images.length} exhibit(s)`
    );
    this._armAnswerTimer(out.rev);
    this._emit(out);
    return out;
  }

  _findQuestion(c, id) {
    return (c.bank || []).find((q) => q.id === id) || null;
  }

  _normalizeSubmit(s, params) {
    if (!this.running) throw new CoreError("LOOP_IDLE", "The loop is not running. Start it first.");
    if (!s) throw new CoreError("LOOP_IDLE", "No page state.");
    if (params.runId && s.runId && String(params.runId) !== String(s.runId)) {
      throw new CoreError("STALE_RUN", "This tab belongs to an older server run. Reload the page.");
    }
    if (s.phase !== "question" || !s.q?.id) throw new CoreError("PHASE", `No open question (phase ${s.phase}).`);
    if (Number(params.rev) !== Number(s.rev)) throw new CoreError("STALE_REV", "This question has already moved on. Reload.");
    if (params.qid && String(params.qid) !== String(s.q.id)) throw new CoreError("STALE_QID", "This answer belongs to another question.");

    const itype = String(s.q.type || "");
    if (itype === "hot-area" || itype === "active-screen") {
      // Diagram formats carry author-chosen region/control ids (lowercase).
      // hot-area compares as a set (dedup + sort); active-screen keeps the
      // click order, like build-list.
      const allowed = new Set((itype === "hot-area" ? s.q.areas : s.q.actions || []).map((x) => String(x).trim().toLowerCase()).filter(Boolean));
      const raw = (Array.isArray(params.selected) ? params.selected : []).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
      const sel = itype === "hot-area" ? [...new Set(raw)].sort() : raw;
      if (!sel.length) throw new CoreError("INVALID_ANSWER", itype === "hot-area" ? "No region selected." : "No action selected.");
      const unknown = sel.filter((x) => !allowed.has(x));
      if (unknown.length) throw new CoreError("INVALID_ANSWER", `Unknown ${itype === "hot-area" ? "region" : "action"}(s): ${unknown.join(", ")}.`);
      const confidence = Number.isFinite(params.confidence) ? Number(params.confidence) : null;
      const seconds = Number.isFinite(params.seconds) ? Math.max(0, Number(params.seconds)) : null;
      const answerId = String(params.answerId || crypto.randomUUID());
      return { selected: sel, confidence, seconds, note: params.note ? String(params.note) : "", answerId };
    }
    if (itype === "build-list" || itype === "drag-drop" || itype === "dropdown" || itype === "yes_no_table") {
      // Ordered formats: keep the order, don't dedupe, and check against the
      // right value set (targets for drag-drop, per-blank union for dropdowns
      // that give each blank its own menu, options otherwise).
      let allowed;
      if (itype === "dropdown" && Array.isArray(s.q.blanks) && s.q.blanks.length) {
        allowed = new Set(s.q.blanks.flatMap((b) => (b?.options || []).map((o) => String(o.value))));
      } else {
        allowed = new Set(((itype === "drag-drop" ? s.q.targets : s.q.options) || []).map((o) => String(o.value)));
      }
      // Option values can be letter keys ("A") or text ("Auto Date/Time"), so
      // compare case-insensitively while keeping the canonical value for grading.
      const canonical = new Map();
      for (const v of allowed) {
        const k = String(v).toUpperCase();
        if (!canonical.has(k)) canonical.set(k, String(v));
      }
      const sel = (Array.isArray(params.selected) ? params.selected : [])
        .map((x) => String(x).trim())
        .filter(Boolean)
        .map((x) => canonical.get(x.toUpperCase()) ?? x.toUpperCase());
      if (!sel.length) throw new CoreError("INVALID_ANSWER", "No option selected.");
      const unknown = sel.filter((x) => !canonical.has(String(x).toUpperCase()));
      if (unknown.length) throw new CoreError("INVALID_ANSWER", `Unknown option(s): ${unknown.join(", ")}.`);
      // A matrix item is one judgement per statement: a partial table is not a
      // partially-correct answer, it is an unfinished one.
      if (itype === "yes_no_table" && sel.length !== (s.q.rows || []).length) {
        throw new CoreError("INVALID_ANSWER", `This question takes one answer for each of its ${(s.q.rows || []).length} statements.`);
      }
      const confidence = Number.isFinite(params.confidence) ? Number(params.confidence) : null;
      const seconds = Number.isFinite(params.seconds) ? Math.max(0, Number(params.seconds)) : null;
      const answerId = String(params.answerId || crypto.randomUUID());
      return { selected: sel, confidence, seconds, note: params.note ? String(params.note) : "", answerId };
    }

    const values = new Set((s.q.options || []).map((o) => String(o.value).toUpperCase()));
    const selected = [...new Set((Array.isArray(params.selected) ? params.selected : []).map((x) => String(x).trim().toUpperCase()).filter(Boolean))].sort();
    if (!selected.length) throw new CoreError("INVALID_ANSWER", "No option selected.");
    const unknown = selected.filter((x) => !values.has(x));
    if (unknown.length) throw new CoreError("INVALID_ANSWER", `Unknown option(s): ${unknown.join(", ")}.`);
    if (s.q.multi === true) {
      // multi allows any non-empty subset
    } else if (selected.length !== 1) {
      throw new CoreError("INVALID_ANSWER", "This question takes exactly one option.");
    }

    const confidence = Number.isFinite(params.confidence) ? Number(params.confidence) : null;
    const seconds = Number.isFinite(params.seconds) ? Math.max(0, Number(params.seconds)) : null;
    const answerId = String(params.answerId || crypto.randomUUID());
    return { selected, confidence, seconds, note: params.note ? String(params.note) : "", answerId };
  }

  /** Serialized submit. Writes `submitted` before grading. */
  submit(params = {}) {
    const task = async () => {
      const s = st.readState(this.root, this.certCode);
      const sub = this._normalizeSubmit(s, params);
      const c = this._load();
      const q = this._findQuestion(c, s.q.id);
      if (!q) throw new CoreError("NO_QUESTION", `Question ${s.q.id} is no longer in bank.json.`);

      if (this._answerTimer) clearTimeout(this._answerTimer);
      this._answerTimer = null;
      const submitted = st.writeState(this.root, c.code, {
        phase: "submitted",
        submitted: { ...sub, at: new Date().toISOString() },
        meta: { ...(s.meta || {}), note: "submitted; grading in the server" },
      });
      this.last = `submitted ${q.id}`;
      this._emit(submitted);
      st.appendStatus(
        this.root,
        c.code,
        `learner picked ${sub.selected.join(",")} in ${sub.seconds ?? "?"}s (conf ${sub.confidence ?? "?"})`
      );

      if (this.mode === "probe" && this.asked >= this.probeSize) {
        this.probeDone = true;
      }
      if (this.mode === "mock") {
        return this._mockSubmit(q, sub);
      }
      try {
        await this._gradeAndFeedback(submitted, q, sub);
      } catch (e) {
        this.error = e.message;
        this.running = false;
        st.appendStatus(this.root, c.code, `commit failed: ${this.error}`);
        throw e;
      }
      return this.getState();
    };
    const run = this._submitChain.then(task, task);
    this._submitChain = run.catch(() => {});
    return run;
  }

  async _settleSubmitted(s) {
    const c = this._load();
    const sub = s.submitted || {};
    const qid = s.q?.id || sub.qid;
    const q = this._findQuestion(c, qid);
    if (!q || !sub.answerId) {
      this.running = false;
      const out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        meta: { ...(s.meta || {}), note: "could not recover submitted answer" },
      });
      this.last = "recovery failed";
      st.appendStatus(this.root, this.certCode, "recovery failed: submitted question/answer id missing");
      this._emit(out);
      return out;
    }
    try {
      await this._gradeAndFeedback(s, q, {
        selected: sub.selected || [],
        confidence: sub.confidence ?? null,
        seconds: sub.seconds ?? null,
        note: sub.note || "",
        answerId: sub.answerId,
      });
    } catch {
      this.running = false;
    }
    return this.getState();
  }

  /**
   * Next question for the part with the most quota left. If a part's pool is
   * exhausted its quota is zeroed and the next part is used, so the test still ends
   * with a fair shape instead of silently repeating or starving.
   */
  _nextMockQuestion(c) {
    const asked = this.mockAnswers.map((a) => a.qid);
    const parts = Object.entries(this.mockRemaining || {})
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
    for (const [domain] of parts) {
      const pick = core.selectQuestion(c, {
        mode: "mock",
        domain,
        includeUnverified: this.includeUnverified,
        excludeIds: asked,
      });
      if (pick && pick.q) return { ...pick, part: domain };
      this.mockRemaining[domain] = 0;
    }
    return null;
  }

  async _mockSubmit(q, sub) {
    const c = this._load();
    let ev;
    try {
      ev = core.evaluateAnswer(q, sub.selected);
    } catch (e) {
      this.error = e.message;
      this.running = false;
      throw e;
    }
    this.mockAnswers.push({
      qid: q.id,
      stem: q.stem,
      node: q.node,
      domain: q.domain,
      selected: ev.selected,
      answer: ev.answer,
      correct: ev.correct,
      explanation: ev.explanation,
      source: ev.source,
      seconds: sub.seconds,
      confidence: sub.confidence,
    });
    if (this.mockRemaining && this.mockRemaining[q.domain] > 0) this.mockRemaining[q.domain]--;
    st.appendStatus(this.root, c.code, `test ${this.mockAnswers.length}/${this.mockTotal} recorded · ${ev.correct ? "correct" : "miss"} (feedback withheld)`);
    if (this.mockAnswers.length >= (this.mockTotal || this.mockSize)) return this._finishMock();
    this._answerTimer = null;
    return this._askNext();
  }

  _finishMock() {
    const c = this._load();
    this.running = false;
    this._clearTimers();
    const correct = this.mockAnswers.filter((a) => a.correct).length;
    // A test is only useful if it says where it went wrong and whether that clears
    // the real bar, so the summary carries a per-domain breakdown and the misses.
    const byDomain = {};
    for (const a of this.mockAnswers) {
      const id = a.domain || "unclassified";
      byDomain[id] ??= { domain: id, total: 0, correct: 0 };
      byDomain[id].total++;
      if (a.correct) byDomain[id].correct++;
    }
    const exam = c.meta?.exam || {};
    const passing = Number(exam.passing_score) || null;
    const scale = Number(exam.score_scale) || null;
    const score = this.mockAnswers.length ? Number((correct / this.mockAnswers.length).toFixed(4)) : 0;
    const pass = passing && scale
      ? { passing, scale, score: Math.round(score * scale), passed: score * scale >= passing }
      : null;
    const missed = this.mockAnswers
      .filter((a) => !a.correct)
      .slice(0, 25)
      .map((a) => ({
        qid: a.qid,
        stem: a.stem,
        domain: a.domain,
        node: a.node,
        selected: a.selected,
        answer: a.answer,
        explanation: a.explanation,
      }));
    const mock = {
      parts: {
        requested: this.mockPlan?.requested ?? this.mockSize,
        planned: this.mockPlan?.total ?? this.mockSize,
        quotas: this.mockPlan?.quotas || {},
        available: this.mockPlan?.available || {},
        shortfall: this.mockPlan?.shortfall || 0,
      },
      byDomain: Object.values(byDomain).sort((x, y) => y.total - x.total),
      pass,
      missed,
      requested: this.mockSize,
      completed: this.mockAnswers.length,
      total: this.mockAnswers.length,
      correct,
      score: this.mockAnswers.length ? Number((correct / this.mockAnswers.length).toFixed(4)) : 0,
      startedAt: this.mockStartedAt,
      deadline: this.mockDeadline,
      timedOut: this.mockTimedOut === true,
      elapsedMs: this.mockStartedAt ? Date.now() - this.mockStartedAt : null,
      answers: this.mockAnswers,
    };
    const out = st.armMockSummary({
      root: this.root,
      cert: c.code,
      mock,
      meta: { note: "mock complete · progress.json was not modified", readiness: undefined },
    });
    this.last = `mock complete ${correct}/${this.mockAnswers.length}`;
    st.appendStatus(this.root, c.code, `mock complete → ${correct}/${this.mockAnswers.length} · progress untouched`);
    this._emit(out);
    return out;
  }

  // ── Exam (full-fidelity simulated exam) ─────────────────────────────────────

  _isSeries(q) {
    return /(series of questions|will NOT be able to return|no podrás volver|no aparecerán)/i.test(q?.stem || "");
  }

  _isCaseStudy(q) {
    return /case study\s+\d+\s*-\s*/i.test(q?.stem || "");
  }

  _finalizeExamSections(c) {
    for (const item of this.examItems) {
      const q = this._findQuestion(c, item.qid);
      item.series = !!(q && this._isSeries(q));
      item.caseStudy = !!(q && this._isCaseStudy(q));
      item.locked = item.series || item.caseStudy;
      item.linear = !!item.series;
      item.caseName = item.caseStudy ? String((q?.stem || "").match(/case study\s+\d+\s*-\s*[A-Za-z0-9 ,.]+/i)?.[0] || "Case study").trim() : null;
    }
    this.examItems.sort((a, b) => (a.caseStudy ? 0 : a.series ? 1 : 2) - (b.caseStudy ? 0 : b.series ? 1 : 2));
    this.examSeriesCount = this.examItems.filter((it) => it.series).length;
    this.examCaseCount = this.examItems.filter((it) => it.caseStudy).length;
  }

  _examIntroPayload(c) {
    const e = c.meta?.exam || {};
    return {
      title: c.meta?.title || c.code,
      cert: c.code,
      size: this.examItems.length,
      requested: this.mockSize,
      minutes: this.mockMinutes,
      seatMinutes: Number(e.seat_minutes) || this.mockMinutes + 20,
      passing: Number(e.passing_score) || null,
      scale: Number(e.score_scale) || null,
      formats: Array.isArray(e.formats) ? e.formats : [],
      seriesCount: this.examSeriesCount,
      caseCount: this.examCaseCount,
      standaloneCount: this.examItems.length - this.examSeriesCount - this.examCaseCount,
      sections: ["Case studies (cannot return once you leave)", "Question series (cannot return once you leave)", "Standalone questions"],
      notes: e.notes || "",
    };
  }

  async examBegin() {
    const c = this._load();
    this._clearTimers();
    this.running = true;
    this.startedAt = Date.now();
    this.error = null;
    this.mode = "exam";
    const defaults = core.examDefaults(c.meta);
    this.mockSize = defaults.size;
    this.mockMinutes = defaults.minutes;
    this.mockPlan = core.planMock(c, this.mockSize, { includeUnverified: this.includeUnverified });
    // Pre-draw the full ordered exam once so navigation is random-access.
    this.examItems = [];
    const remaining = { ...this.mockPlan.quotas };
    const asked = new Set();
    for (let i = 0; i < this.mockPlan.total; i++) {
      const parts = Object.entries(remaining).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
      let placed = false;
      for (const [domain] of parts) {
        const pick = core.selectQuestion(c, { mode: "exam", domain, includeUnverified: this.includeUnverified, excludeIds: [...asked] });
        if (pick && pick.q) {
          this.examItems.push({ qid: pick.q.id, domain, node: pick.q.node });
          asked.add(pick.q.id);
          remaining[domain]--;
          placed = true;
          break;
        }
      }
      if (!placed) break;
    }
    // Problem-solution "series" questions and case studies both form locked
    // sections that lead the exam. Series are linear (no back); a case study
    // lets you move freely among its questions but locks once you leave it.
    this._finalizeExamSections(c);
    // The real exam always includes a case study; guarantee one when the bank has it.
    if (this.examCaseCount === 0) {
      const have = new Set(this.examItems.map((it) => it.qid));
      const cs = (c.bank || []).find((q) => q.gradeable && this._isCaseStudy(q) && (q.verification?.status === "confirmed" || q.verification?.status === "corrected") && !have.has(q.id));
      if (cs) {
        const last = this.examItems.length - 1;
        if (this.examItems[last] && !this.examItems[last].locked) this.examItems[last] = { qid: cs.id, domain: cs.domain, node: cs.node };
        else this.examItems.push({ qid: cs.id, domain: cs.domain, node: cs.node });
        this._finalizeExamSections(c);
      }
    }
    this.examIndex = 0;
    this.examSelections = new Map();
    this.examFlags = new Set();
    this.examAnswered = new Set();
    this.examSeconds = new Map();
    this.examStartedAt = null;
    this.examDeadline = null;
    this.examTimedOut = false;
    const out = st.armExamIntro({ root: this.root, cert: c.code, exam: this._examIntroPayload(c), meta: { note: "exam intro · progress.json is not modified" } });
    this.last = "exam intro";
    st.appendStatus(this.root, c.code, `exam planned: ${this.examItems.length} question(s) · ${Object.keys(this.mockPlan.quotas).length} domain part(s)`);
    this._emit(out);
    return out;
  }

  examStart() {
    const c = this._load();
    if (!this.running || this.mode !== "exam") throw new CoreError("LOOP_IDLE", "No exam in progress. Begin one first.");
    if (!this.examItems.length) {
      this.running = false;
      const out = st.armIdle({ root: this.root, cert: c.code, meta: { note: "no gradeable questions to build an exam" } });
      this.last = "exam empty";
      st.appendStatus(this.root, c.code, "exam could not start: no gradeable questions");
      this._emit(out);
      return out;
    }
    if (!this.examStartedAt) {
      this.examStartedAt = Date.now();
      this.examDeadline = this.mockMinutes ? this.examStartedAt + this.mockMinutes * 60_000 : null;
      this._armMockTimer();
    }
    return this._examQuestionAt(c, 0);
  }

  _examQuestionAt(c, index) {
    const item = this.examItems[index];
    if (!item) throw new CoreError("NO_QUESTION", `Exam question ${index + 1} not found.`);
    const q = this._findQuestion(c, item.qid);
    if (!q) throw new CoreError("NO_QUESTION", `Question ${item.qid} is no longer in bank.json.`);
    const card = core.toCard(c, q);
    card.index = index + 1;
    const palette = this.examItems.map((it, i) => ({
      i,
      locked: !!it.locked,
      series: !!it.series,
      caseStudy: !!it.caseStudy,
      // Explicit per-cell signals so the UI can show answered/flagged on the
      // current cell too, not just on the others.
      answered: this.examAnswered.has(i),
      flagged: this.examFlags.has(i),
      state: i === index ? "current" : this.examAnswered.has(i) ? "answered" : this.examFlags.has(i) ? "flagged" : "unanswered",
    }));
    const out = st.armQuestion({
      root: this.root,
      cert: c.code,
      runId: this.runId,
      q: card,
      mode: "exam",
      meta: {
        exam: {
          index,
          total: this.examItems.length,
          locked: !!item.locked,
          series: !!item.series,
          caseStudy: !!item.caseStudy,
          caseName: item.caseName || null,
          seriesCount: this.examSeriesCount,
          caseCount: this.examCaseCount,
          flagged: this.examFlags.has(index),
          answered: this.examAnswered.has(index),
          selected: this.examSelections.get(index) || [],
          deadline: this.examDeadline,
          minutes: this.mockMinutes,
          palette,
        },
        note: `exam ${index + 1}/${this.examItems.length} · feedback withheld until the end`,
      },
    });
    this.examIndex = index;
    this.qid = q.id;
    this.lastQid = q.id;
    this.asked++;
    this.last = `exam ${index + 1}`;
    st.appendStatus(this.root, c.code, `exam ${index + 1}/${this.examItems.length} · ${q.domain}/${q.node || "?"} · ${(q.options || []).length} option(s)`);
    this._armAnswerTimer(out.rev);
    this._emit(out);
    return out;
  }

  examNav({ index, selected, seconds, flagged } = {}) {
    const c = this._load();
    if (!this.running || this.mode !== "exam") throw new CoreError("LOOP_IDLE", "No exam in progress.");
    // Navigation is valid from a question AND from the review screen ("Return to
    // exam"). Refusing during exam_review made that button a dead end: the call
    // threw PHASE and the learner was stranded on the review screen.
    const phase = this.getState().phase;
    if (phase !== "question" && phase !== "exam_review") {
      throw new CoreError("PHASE", `Exam navigation is not available in phase ${phase}.`);
    }
    const target = index == null
      ? this.examIndex
      : Math.max(0, Math.min(this.examItems.length - 1, Math.floor(Number(index)) || 0));
    const lockedEnd = this.examSeriesCount + this.examCaseCount;
    const item = this.examItems[target];
    if (item?.locked) {
      if (item.caseStudy) {
        // Case study: free within its block, locked once you leave it.
        if (this.examIndex >= this.examCaseCount) throw new CoreError("SECTION_LOCKED", "You cannot return to a question in this section.");
      } else {
        // Series: linear, and locked once you leave it.
        if (this.examIndex >= lockedEnd || target < this.examIndex) throw new CoreError("SECTION_LOCKED", "You cannot return to a question in this section.");
      }
    }
    const from = this.examIndex;
    if (selected !== undefined) {
      const q = this._findQuestion(c, this.examItems[from]?.qid);
      const ordered = q && ["build-list", "drag-drop", "dropdown", "active-screen", "yes_no_table"].includes(q.type);
      const diagram = q && q.type === "hot-area";
      const raw = (Array.isArray(selected) ? selected : []).map((x) => String(x).trim()).filter(Boolean);
      // Ordered formats must keep the click order; hot-area/active-screen ids
      // are lowercase, so don't uppercase them (grading normalises later). Only
      // mcq/multi get the canonical uppercase+sort+dedupe.
      const vals = ordered || diagram ? raw : [...new Set(raw.map((x) => x.toUpperCase()))].sort();
      if (vals.length) {
        this.examSelections.set(from, vals);
        this.examAnswered.add(from);
      } else {
        this.examSelections.delete(from);
        this.examAnswered.delete(from);
      }
    }
    if (seconds != null) this.examSeconds.set(from, Math.max(0, Math.floor(Number(seconds)) || 0));
    if (flagged !== undefined) {
      if (flagged) this.examFlags.add(from); else this.examFlags.delete(from);
    }
    return this._examQuestionAt(c, target);
  }

  examReview() {
    const c = this._load();
    if (!this.running || this.mode !== "exam") throw new CoreError("LOOP_IDLE", "No exam in progress.");
    const reviewable = this.examItems.map((_, i) => i).filter((i) => !this.examItems[i].series);
    const unanswered = reviewable.filter((i) => !this.examAnswered.has(i));
    const flagged = [...this.examFlags].filter((i) => !this.examItems[i].series).sort((a, b) => a - b);
    const out = st.armExamReview({
      root: this.root,
      cert: c.code,
      review: { unanswered, flagged, total: this.examItems.length, answered: this.examAnswered.size, seriesCount: this.examSeriesCount, caseCount: this.examCaseCount, reviewable: reviewable.length },
      meta: { exam: { total: this.examItems.length, index: this.examIndex, seriesCount: this.examSeriesCount, caseCount: this.examCaseCount, deadline: this.examDeadline, minutes: this.mockMinutes }, note: "review before finishing" },
    });
    this.last = "exam review";
    st.appendStatus(this.root, c.code, `exam review: ${this.examAnswered.size}/${this.examItems.length} answered · ${unanswered.length} unanswered · ${flagged.length} flagged`);
    this._emit(out);
    return out;
  }

  examFinish() {
    if (this.mode !== "exam") throw new CoreError("LOOP_IDLE", "No exam in progress.");
    return this._finishExam();
  }

  _finishExam() {
    const c = this._load();
    this.running = false;
    this._clearTimers();
    const rows = [];
    for (let i = 0; i < this.examItems.length; i++) {
      const item = this.examItems[i];
      const q = this._findQuestion(c, item.qid);
      if (!q) continue;
      const selected = this.examSelections.get(i) || [];
      let ev;
      try {
        ev = core.evaluateAnswer(q, selected);
      } catch {
        ev = { correct: false, answer: q.answer || [], selected: [], explanation: q.explanation || "", source: q.verification?.source_url };
      }
      rows.push({ index: i, qid: q.id, stem: q.stem, node: q.node, domain: q.domain, selected: ev.selected, answer: ev.answer, correct: selected.length ? ev.correct : false, explanation: ev.explanation, source: ev.source, flagged: this.examFlags.has(i), answered: selected.length > 0, seconds: this.examSeconds.get(i) ?? null });
    }
    const correct = rows.filter((r) => r.correct).length;
    const byDomain = {};
    for (const a of rows) {
      const id = a.domain || "unclassified";
      byDomain[id] ??= { domain: id, total: 0, correct: 0 };
      byDomain[id].total++;
      if (a.correct) byDomain[id].correct++;
    }
    const exam = c.meta?.exam || {};
    const passing = Number(exam.passing_score) || null;
    const scale = Number(exam.score_scale) || null;
    const answered = rows.filter((r) => r.answered).length;
    const score = rows.length ? correct / rows.length : 0;
    const pass = passing && scale ? { passing, scale, score: Math.round(score * scale), passed: score * scale >= passing } : null;
    const missed = rows.filter((r) => !r.correct).slice(0, 25).map((r) => ({ qid: r.qid, stem: r.stem, domain: r.domain, node: r.node, selected: r.selected, answer: r.answer, explanation: r.explanation }));
    const mock = {
      parts: { requested: this.mockPlan?.requested ?? this.mockSize, planned: this.mockPlan?.total ?? this.mockSize, quotas: this.mockPlan?.quotas || {}, available: this.mockPlan?.available || {}, shortfall: this.mockPlan?.shortfall || 0 },
      byDomain: Object.values(byDomain).sort((x, y) => y.total - x.total),
      pass,
      missed,
      requested: this.mockSize,
      completed: rows.length,
      total: rows.length,
      correct,
      score: rows.length ? Number((correct / rows.length).toFixed(4)) : 0,
      answered,
      flagged: this.examFlags.size,
      unanswered: rows.length - answered,
      startedAt: this.examStartedAt,
      deadline: this.examDeadline,
      timedOut: this.examTimedOut === true,
      elapsedMs: this.examStartedAt ? Date.now() - this.examStartedAt : null,
      answers: rows,
    };
    const out = st.armMockSummary({ root: this.root, cert: c.code, mock, meta: { note: "exam complete · progress.json was not modified", readiness: undefined } });
    this.last = `exam complete ${correct}/${rows.length}`;
    st.appendStatus(this.root, c.code, `exam complete → ${correct}/${rows.length} · progress untouched`);
    this._emit(out);
    return out;
  }

  /* ── prediction before teaching ─────────────────────────────────────────────
   * The loop owns state, so the predict flow is a loop method: pose one item
   * before the step is taught, record the pick without boxing, then hand back
   * the teaching card that resolves it.
   */
  async predictStart({ node, step } = {}) {
    const c = this._load();
    const pick = core.predictItem(c, { node, step });
    if (!pick || !pick.q) {
      const state = st.armIdle({ root: this.root, cert: c.code, meta: { note: "No item to predict on for this step yet." } });
      this.last = "predict: no item";
      this._emit(state);
      return state;
    }
    const card = core.toCard(c, pick.q);
    const state = st.armPredict({
      root: this.root,
      cert: c.code,
      runId: this.runId,
      q: card,
      predict: { node: pick.node, title: pick.nodeTitle, step: pick.step, stepCount: pick.stepCount, claim: pick.claim, check: pick.check, theory: pick.theory },
      meta: { note: "predict before teaching — recorded, not boxed" },
    });
    this.last = `predict ${pick.q.id}`;
    st.appendStatus(this.root, c.code, `predict ${pick.q.id} · step ${pick.step + 1}/${pick.stepCount} · ${pick.node}`);
    this._emit(state);
    return state;
  }

  predictSubmit(params = {}) {
    return this._submitChain.then(async () => {
      const c = this._load();
      const prev = st.readState(this.root, c.code);
      if (!prev || prev.phase !== "predict" || !prev.q?.id) throw new CoreError("INVALID_STATE", "No prediction is open.");
      const q = this._findQuestion(c, prev.q.id);
      if (!q) throw new CoreError("INVALID_ANSWER", "The predicted question is no longer in the bank.");
      const selected = Array.isArray(params.selected)
        ? params.selected.map(String)
        : params.selected != null
          ? [String(params.selected)]
          : [];
      const res = core.recordPrediction(c, q, {
        selected,
        confidence: params.confidence,
        seconds: params.seconds,
        dontKnow: params.dontKnow === true,
        step: prev.predict?.step,
      });
      const node = String(prev.predict?.node || q.node || "");
      this.drillNode = node || null;
      this.taughtNodes.add(node);
      const teachState = st.armTeach({
        root: this.root,
        cert: c.code,
        teach: {
          ...core.teachingCard(c, node, "the step that resolves your prediction"),
          step: prev.predict?.step ?? 0,
          stepCount: prev.predict?.stepCount ?? 0,
          claim: prev.predict?.claim || "",
          theory: prev.predict?.theory || core.stepTheory(c, node, prev.predict?.step ?? 0),
          prediction: res,
        },
        meta: { node, note: "the teaching step that resolves your prediction" },
      });
      this.last = `predict resolved ${q.id}`;
      st.appendStatus(this.root, c.code, `prediction ${res.correct ? "HIT" : "MISS"} ${q.id} · not boxed`);
      this._emit(teachState);
      return teachState;
    });
  }

  async _gradeAndFeedback(state, q, sub) {
    const c = this._load();
    let g;
    try {
      g = core.gradeAnswer(c, q, {
        selected: sub.selected,
        confidence: sub.confidence ?? undefined,
        seconds: sub.seconds ?? undefined,
        note: sub.note || undefined,
        mode: this.mode,
        answerId: sub.answerId,
      });
    } catch (e) {
      this.error = e.message;
      st.writeState(this.root, c.code, {
        meta: { ...(state.meta || {}), note: `grading failed: ${e.message}` },
      });
      throw e;
    }

    this.graded++;
    const readyNow = `${(g.readiness.value * 100).toFixed(1)}%`;
    const feedback = {
      correct: g.correct === true,
      selected: g.selected || [],
      answer: g.answer || q.answer || [],
      explanation: g.explanation || "(no explanation in bank — verify against the source before teaching)",
      source: g.source,
      box: g.box,
      due: g.due,
      confidence: sub.confidence ?? null,
      duplicate: g.duplicate === true,
    };
    const fbState = st.armFeedback({
      root: this.root,
      cert: this.certCode,
      feedback,
      meta: {
        readiness: readyNow,
        box: g.box,
        due: String(g.due || "").slice(0, 10),
        probe: this.mode === "probe" ? { answered: this.asked, total: this.probeSize, done: this.asked >= this.probeSize } : undefined,
        note: "graded by the server via core.gradeAnswer — progress.json written",
      },
    });
    this.last = `${g.correct ? "correct" : "miss"} ${q.id}`;
    st.appendStatus(
      this.root,
      this.certCode,
      `graded ${q.id} → ${g.correct ? "CORRECT" : "MISS"} · box ${g.box} · due ${String(g.due || "").slice(0, 10)} · readiness ${readyNow}`
    );
    this._emit(fbState);

    const reason = this._teachGateDecision(q.node, g.correct === true, g.readiness?.value);
    if (reason) {
      const node = String(q.node || "");
      this.taughtNodes.add(node);
      this.drillNode = node || null;
      const teachState = st.armTeach({
        root: this.root,
        cert: this.certCode,
        teach: core.teachingCard(c, node, reason),
        meta: { readiness: readyNow, node, note: reason },
      });
      this.last = `teach ${node}`;
      st.appendStatus(this.root, this.certCode, `teach gate fired → teaching ${node} (${reason})`);
      this._armNextTimer(teachState.rev);
      this._emit(teachState);
      return teachState;
    }
    this._armNextTimer(fbState.rev);
    return fbState;
  }

  _teachGateDecision(node, correct, readinessValue) {
    if (!this.teachGate || !node) return null;
    if (correct) {
      this.nodeStreak.set(node, 0);
      return null;
    }
    const streak = (this.nodeStreak.get(node) || 0) + 1;
    this.nodeStreak.set(node, streak);
    this.sessionMisses++;
    if (this.taughtNodes.has(node)) return null;
    if (this.teachMisses > 0 && streak >= this.teachMisses) return `${streak} misses in a row on ${node}`;
    if (this.teachThreshold > 0 && readinessValue != null && readinessValue < this.teachThreshold) {
      return `readiness ${(readinessValue * 100).toFixed(0)}% < ${Math.round(this.teachThreshold * 100)}%`;
    }
    return null;
  }

  next(params = {}) {
    const task = async () => {
      if (!this.running) throw new CoreError("LOOP_IDLE", "The loop is not running. Start it first.");
      const s = st.readState(this.root, this.certCode);
      if (!s) throw new CoreError("LOOP_IDLE", "No page state.");
      if (params.runId && s.runId && String(params.runId) !== String(s.runId)) {
        throw new CoreError("STALE_RUN", "This tab belongs to an older server run. Reload the page.");
      }
      if (!["feedback", "teach"].includes(s.phase)) {
        throw new CoreError("PHASE", `Next is not available in phase ${s.phase}.`);
      }
      if (Number(params.rev) !== Number(s.rev)) throw new CoreError("STALE_REV", "This feedback has already moved on.");
      if (this._nextTimer) clearTimeout(this._nextTimer);
      this._nextTimer = null;
      this._nextQueued = false;
      if (this.mode === "probe" && this.asked >= this.probeSize) {
        this.running = false;
        this.probeDone = true;
        const out = st.armIdle({
          root: this.root,
          cert: this.certCode,
          meta: { note: `probe complete (${this.asked}/${this.probeSize}) — open Path to plan the next phase`, probe: { answered: this.asked, total: this.probeSize, done: true } },
        });
        this.last = "probe complete";
        st.appendStatus(this.root, this.certCode, `probe complete (${this.asked}/${this.probeSize}) — plan next`);
        this._emit(out);
        return out;
      }
      st.appendStatus(this.root, this.certCode, "learner asked for the next question");
      return this._askNext();
    };
    const run = this._nextChain.then(task, task);
    this._nextChain = run.catch(() => {});
    return run;
  }

  // ── the probe sheet (the one batched surface) ─────────────────────────────
  // Teaching stays one question at a time; this is the named exception
  // (docs/plan-2026-11-25/01, "the rule amendment"). Each answer is graded and
  // committed as it lands — the same path practice uses (core.gradeAnswer) — so
  // boxes and coverage move live and the sheet can be left and resumed.

  async probeSheetStart({ size } = {}) {
    const c = this._load();
    this._clearTimers();
    this.error = null;
    this.mode = "probe";
    const total = Math.max(1, Math.floor(Number(size) || this.probeSize || 20));
    const plan = core.planProbe(c, total, { includeUnverified: this.includeUnverified });
    if (!plan.items.length) {
      this.running = false;
      const out = st.armIdle({ root: this.root, cert: c.code, meta: { note: "no gradeable questions to probe" } });
      this.last = "probe sheet empty";
      st.appendStatus(this.root, c.code, "probe sheet could not start: no gradeable questions");
      this._emit(out);
      return out;
    }
    this.probeSheet = { at: new Date().toISOString(), ids: plan.items.map((x) => x.qid), answered: {} };
    this.running = true;
    this.startedAt = Date.now();
    this.last = "probe sheet";
    st.appendStatus(this.root, c.code, `probe sheet: ${this.probeSheet.ids.length} question(s) across ${Object.keys(plan.quotas).length} area(s)`);
    const out = st.armProbeSheet({ root: this.root, cert: c.code, sheet: this._probeSheetPayload(c), meta: { note: "probe sheet · every answer graded by the server" } });
    this._emit(out);
    return out;
  }

  /** The whole sheet as the browser sees it: no answer key until answered. */
  _probeSheetPayload(c) {
    const s = this.probeSheet || { at: null, ids: [], answered: {} };
    const items = [];
    for (const id of s.ids) {
      const q = this._findQuestion(c, id);
      if (!q) continue;
      const card = core.toCard(c, q);
      const a = s.answered[id];
      if (a) {
        card.answered = true;
        card.correct = a.correct === true;
        card.dontKnow = a.dontKnow === true;
        card.selected = a.selected || [];
        card.answer = a.answer || [];
        card.explanation = a.explanation || "";
        card.source = a.source || "";
        // On a miss the topic's theory comes with the sheet, so a reload still
        // shows it and the browser never needs a second round trip.
        if (!a.correct) card.theory = core.teachingCard(c, q.node, "probe miss");
      }
      items.push(card);
    }
    return { at: s.at, size: s.ids.length, answered: Object.keys(s.answered).length, items };
  }

  async probeSheetAnswer({ qid, selected, confidence, seconds, dontKnow, runId } = {}) {
    const c = this._load();
    if (!this.probeSheet) throw new CoreError("LOOP_IDLE", "No probe sheet open. Start one first.");
    if (runId && String(runId) !== String(this.runId)) throw new CoreError("STATE_MOVED", "This sheet belongs to another run.");
    const id = String(qid || "");
    if (!this.probeSheet.ids.includes(id)) throw new CoreError("NO_QUESTION", `Question ${id} is not in this sheet.`);
    const q = this._findQuestion(c, id);
    if (!q) throw new CoreError("NO_QUESTION", `Question ${id} is no longer in bank.json.`);
    const picked = Array.isArray(selected) ? selected.map(String) : [];
    if (!picked.length && !dontKnow) throw new CoreError("INVALID_ANSWER", 'Select an option, or use "I don\'t know".');
    // One answer id per (run, question): a double click or a re-sent request is
    // the same attempt, never two.
    const answerId = `probe-${this.runId}-${id}`;
    const g = core.gradeAnswer(c, q, { selected: picked, confidence, seconds, mode: "probe", answerId, dontKnow: dontKnow === true });
    this.probeSheet.answered[id] = {
      correct: g.correct === true,
      dontKnow: dontKnow === true,
      selected: g.selected || [],
      answer: g.answer || [],
      explanation: g.explanation || "",
      source: g.source || "",
    };
    this.last = `${g.correct ? "correct" : "miss"} ${id}`;
    st.appendStatus(this.root, c.code, `probe sheet graded ${id} → ${g.correct ? "CORRECT" : "MISS"} · box ${g.box} · due ${String(g.due || "").slice(0, 10)}`);
    const out = st.armProbeSheet({ root: this.root, cert: c.code, sheet: this._probeSheetPayload(c), meta: { note: "probe sheet · every answer graded by the server" } });
    this._emit(out);
    return {
      graded: { qid: id, correct: g.correct, answer: g.answer, selected: g.selected, box: g.box, due: g.due, duplicate: g.duplicate === true },
      readiness: g.readiness,
    };
  }

  /** Finish the sheet: an area summary, one study-log line, and the run history. */
  probeSheetFinish() {
    const c = this._load();
    const s = this.probeSheet;
    if (!s) {
      const idle = this.getState();
      if (idle.phase === "probe_sheet") return idle;
      throw new CoreError("LOOP_IDLE", "No probe sheet open. Start one first.");
    }
    const byArea = {};
    let correct = 0;
    for (const [qid, a] of Object.entries(s.answered)) {
      const q = this._findQuestion(c, qid);
      const area = q?.domain || "(unmapped)";
      byArea[area] ??= { ok: 0, total: 0 };
      byArea[area].total += 1;
      if (a.correct) { byArea[area].ok += 1; correct += 1; }
    }
    const total = Object.keys(s.answered).length;
    const run = { at: s.at || new Date().toISOString(), total, size: s.ids.length, correct, byArea };
    const prev = this.getState();
    const runs = [...(prev.meta?.probeRuns || []), run].slice(-10);
    core.appendStudyLog(c, `- ${run.at} | probe sheet | ${correct}/${total} correct of ${s.ids.length} drawn | ${Object.entries(byArea).map(([d, a]) => `${d} ${a.ok}/${a.total}`).join(", ")}`);
    this.probeSheet = null;
    this.running = false;
    this._clearTimers();
    this.last = `probe sheet finished ${correct}/${total}`;
    st.appendStatus(this.root, c.code, `probe sheet finished: ${correct}/${total} correct`);
    const out = st.armIdle({ root: this.root, cert: c.code, meta: { lastMode: "probe", probeRuns: runs, probeRun: run, note: `probe finished · ${correct}/${total} correct — open the Map for the per-area read` } });
    this._emit(out);
    return out;
  }

  stop(reason = "stopped") {
    this.running = false;
    // An explicit stop abandons an open sheet: what was answered is already
    // committed, and the runs so far stay in the page state.
    this.probeSheet = null;
    this._clearTimers();
    this._nextQueued = false;
    const s = this.getState();
    let out = s;
    if (s.phase !== "idle") {
      out = st.armIdle({
        root: this.root,
        cert: this.certCode,
        // `reason` is a diagnostic for the log ("stopped by client", "server
        // SIGINT"); the idle card is learner-facing, so it gets a sentence.
        meta: {
          ...(s.meta || {}),
          note: humanStopNote(reason),
          lastMode: this.mode,
          // Keep the probe counter across the stop: `asked` is memory-only.
          ...(this.mode === "probe"
            ? {
                // `asked` includes the question currently on screen; the probe
                // counter must resume from what was actually ANSWERED, otherwise
                // a stop costs the learner a question.
                probe: { answered: Math.max(0, this.asked - (s.phase === "question" ? 1 : 0)), total: this.probeSize, done: false },
              }
            : {}),
        },
      });
    }
    this.last = reason;
    st.appendStatus(this.root, this.certCode, reason);
    this._emit(out);
    return out;
  }

  async waitForPhase(phase, timeoutMs = 5000) {
    const started = Date.now();
    for (;;) {
      const s = this.getState();
      if (s.phase === phase) return s;
      if (Date.now() - started >= timeoutMs) {
        throw new Error(`timed out waiting for phase ${phase}; current ${s.phase}`);
      }
      await sleep(20);
    }
  }
}
