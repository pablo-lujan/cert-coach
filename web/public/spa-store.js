/**
 * Console session store: the mutable bits that used to be module-level `let`s.
 *
 * Everything lives on one exported object so other modules can mutate fields
 * (`store.state = s`). A module cannot reassign an imported binding, so plain
 * named exports would not work here.
 *
 * The small pure helpers at the bottom are unit-tested in tests/spa-store.test.mjs
 * because they carry the fiddly rules (multi-select toggling, timer labels,
 * which card a phase maps to).
 */

export const store = {
  /** Latest state snapshot from the server. Null until bootstrap. */
  state: null,
  /** Currently selected option values. */
  selected: new Set(),
  /** 1 = guess, 2 = unsure, 3 = confident. */
  confidence: 2,
  /** Epoch ms the current question was first shown. */
  startedAt: 0,
  /** `${qid}:${rev}` of the question the timer belongs to. */
  questionKey: "",
  timerHandle: null,

  eventSource: null,
  theoryNodes: null,
  activeTheoryNode: "",
  activeView: "study",
  // (no activeLayout: the console has one layout, the triptych)

  chat: {
    enabled: false,
    reason: "",
    busy: false,
    /** { div, text } while an assistant answer streams. */
    stream: null,
    /** Echo suppression: the message we already rendered optimistically. */
    pendingUser: "",
  },
  toolCards: new Map(),
};

/** New selection set for a single- or multi-select question. */
export function toggleSelection(selected, value, multi) {
  const next = new Set(selected || []);
  if (!multi) return new Set([value]);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

/** `m:ss` for a non-negative number of seconds. */
export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Timer text for a question. A timed mock counts down to its deadline;
 * otherwise the timer counts up from when the question appeared.
 */
export function timerLabel({ deadline = 0, startedAt = 0 }, now = Date.now()) {
  if (deadline) return `${formatTimer((deadline - now) / 1000)} left`;
  return formatTimer((now - startedAt) / 1000);
}

/** Stem length drives a CSS class so long question text gets a smaller font. */
export function stemClass(text) {
  const len = String(text || "").length;
  if (len > 420) return "stem-xlong";
  if (len > 220) return "stem-long";
  return "";
}

/** Human-readable mock summary, built from the loop's mock payload. */
export function mockSummary(m = {}) {
  const completed = m.completed ?? m.total ?? 0;
  const requested = m.requested ?? m.total ?? 0;
  const score = m.correct || 0;
  const pct = m.score != null ? Math.round(m.score * 100) : null;
  const pass = m.pass || null;
  let title = pct != null ? `Test score: ${pct}%` : "Test complete";
  if (pass) {
    title += ` — ${pass.passed ? "above" : "below"} the pass mark (${pass.passing}/${pass.scale} ≈ ${Math.round((pass.passing / pass.scale) * 100)}%)`;
  }
  const domains = Array.isArray(m.byDomain) ? m.byDomain : [];
  const missed = Array.isArray(m.missed) ? m.missed : [];
  return {
    meta: `${score}/${completed} correct · ${completed}/${requested} completed`,
    title,
    note: `${m.timedOut ? "Time expired. " : ""}Requested ${requested} questions; completed ${completed}. progress.json was not modified.`,
    domains,
    missed,
    pass,
  };
}

/** Which card a server phase maps to (`loading` means nothing to show yet). */
export function phaseCard(phase) {
  if (phase === "question" || phase === "submitted") return "question";
  if (phase === "predict") return "predict";
  if (phase === "feedback") return "feedback";
  if (phase === "teach") return "teach";
  if (phase === "mock_summary") return "mock";
  return "idle";
}

/** True when the server says the current question takes multiple answers. */
export function isMultiSelect(state) {
  return state?.q?.multi === true;
}

/**
 * Split a case-study stem into its scenario tabs and the question.
 * Case-study stems embed the scenario (Overview / Existing Environment /
 * Requirements) followed by the question; the real exam shows the scenario as
 * clickable tabs. Returns { title, tabs:[{id,label,body}], question }.
 */
export function parseCaseStudy(stem) {
  const text = String(stem || "");
  // "You need to ..." is the goal statement that opens the question; the
  // interrogative ("What should you ...", "Which two types ...") follows it.
  let qStart = text.lastIndexOf("You need to");
  if (qStart < 0) {
    for (const m of ["Which two types", "What should you", "What is the minimum"]) {
      const i = text.lastIndexOf(m);
      if (i > qStart) qStart = i;
    }
  }
  const scenario = qStart > 0 ? text.slice(0, qStart) : text;
  const question = qStart > 0 ? text.slice(qStart).trim() : "";

  const TAB = {
    overview: ["overview", "general overview", "business issues", "planned changes"],
    environment: ["existing environment", "data and sources", "data sources", "sales data", "data concerns", "balance sheet data", "product catalog data", "net income projection data", "dynamics 365 business central data", "customer worksheet", "azure sql database"],
    requirements: ["requirements", "report requirements", "reporting requirements", "technical requirements", "security requirements"],
  };
  const sectionOf = (line) => {
    const l = line.trim().toLowerCase().replace(/[.:]\s*$/, "");
    if (!l) return null;
    const first = l.split(".")[0].trim();
    for (const [tab, hs] of Object.entries(TAB)) {
      if (hs.includes(l) || hs.includes(first)) return tab;
    }
    return null;
  };

  const tabs = [
    { id: "overview", label: "Overview", lines: [], segments: [] },
    { id: "environment", label: "Existing Environment", lines: [], segments: [] },
    { id: "requirements", label: "Requirements", lines: [], segments: [] },
  ];
  let current = null;
  let title = "";
  // A case-study scenario references its data tables and diagrams as "the
  // following table/image/exhibit/columns". Those exhibits are stored as
  // separate images (one per reference, in reading order), so record the
  // ordinal after each such line so the renderer can inline the right image.
  let exhibitSeq = 0;
  const refRe = /\bfollowing (table|image|exhibit|diagram|chart|graph|columns?)\b/i;
  for (const raw of scenario.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (/^case study/i.test(line)) { title = line; continue; }
    const sec = sectionOf(line);
    if (sec) { current = sec; continue; }
    if (current) {
      const tab = tabs.find((t) => t.id === current);
      tab.lines.push(line);
      tab.segments.push({ kind: "text", text: line });
      if (refRe.test(line)) tab.segments.push({ kind: "exhibit", exhibit: exhibitSeq++ });
    }
  }
  const used = tabs
    .filter((t) => t.lines.length)
    .map((t) => ({ id: t.id, label: t.label, body: t.lines.join("\n"), segments: t.segments }));
  return { title, tabs: used, question };
}
