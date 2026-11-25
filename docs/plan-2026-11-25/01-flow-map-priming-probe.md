# Document 01 — the journey: open → map → priming → the 20-at-once probe

origen: ai · 2026-11-25 · plan folder `docs/plan-2026-11-25/` · status: **flow spec closed as defaulted by the owner on 2026-11-25** — planning only, nothing built

**Why this document exists.** Your points 1 and 3, restated and specified: open the URL and land on the selected certification's map, then the priming screen, then the full 20 questions at once; the probe available any time you ask for a calibration; after each answer the discriminators ("why each other option wasn't it"), and on a miss the theory; a side ribbon so the content area stays wide; progress per node; the same journey in the standalone versions; the web UI AI-free by precomputation. The map and priming content have their own document (03); the code and the standalone's persistence have theirs (05). Evidence for every measured claim: `notes/delivery-4-app-operational.md` (read in full) plus direct reads of `web/server/loop.mjs`, `engine/core/cert-core.mjs`, `export/coach/app*.js` — all cited below.

## The nine decisions — closed as defaulted (2026-11-25)

1. **Reveal per question**, immediately on answering — single-choice graded on click; multi-select with a small Check. On a miss the topic's theory renders below the question (collapsible).
2. The probe is **not silent anywhere** — it is calibration + learning in one. The Timed Test remains the only feedback-at-the-end mode.
3. **Sampling**: verified questions only, blueprint-weighted, unseen first; once coverage is high, least-recently-seen. Plus the per-area spread from the `learn` study: every domain represented so the batch reads floor/ceiling per strand.
4. **Re-runnable any time** ("Calibrate"); a small run history (date, score, per-area) lives on the Map.
5. **Map click** → that node's theory + a Drill button; badges show seen/total (+accuracy, due).
6. **Priming content**: per-domain intro written once per cert + node-level "watch for" lines compiled automatically from the bank's tells and rules.
7. **Every open lands on the Map**; a fresh workspace invites Map → Priming → Probe; afterwards both stay one click away.
8. **Standalone version-kit**: same storage key + schema version + boot migration + Save/Load promoted on the Map + "same filename, same folder" rule. (Spec: document 05.)
9. **Build order**: standalone first (it is the tester surface), console immediately after.

## The journey, step by step

**Step 0 — open.** The app lands on **Map** for the selected certification. Never on a question (today's console deliberately opens on one; this flips it). The map carries progress state, a "Continue studying" entry, and the two start points: Priming and Probe.

**Step 1 — Priming** (first visit runs it; re-openable from the ribbon any time). Structure diagram of the certification + per-area discriminators to expect. Content spec in document 03.

**Step 2 — the Probe.** One scrollable sheet: **20 questions, all at once.** No forced stepping — you answer at your own pace, top to bottom or anywhere. Starting it is deliberate (it shows its estimated length and can be paused). Each question: pick an option → it grades and reveals instantly: your pick marked right/wrong, the **structured explanation** (already in every verified item: *The tell* / *Why the others are wrong — per option* / *Rule to remember*), and **on a miss, the topic's theory section below** (collapsed when long). An **"I don't know"** choice is available; it counts as not-right but is never treated as a wrong guess. When you finish (or stop early): a summary — score by area, the misses list, and next moves (Drill this node / read theory / continue). The run is then in the history on the Map. The probe can be run again whenever you want a calibration.

**Step 3 — free navigation.** Ribbon on the side: **Map · Priming · Probe · Practice · Theory · Test** (console keeps Logs as its opt-in extra tab). Content takes the rest of the screen. Practice / Theory / Test behave as today; the Test stays gated at 80% coverage.

**Progress by node.** Every node on the map carries a badge: seen/total, accuracy, due count; a node with no gradeable items is marked **"no questions yet"** rather than "0% known" (pilot reality: two Databricks nodes are in that state today). On re-encounter, the badge echoes history ("last seen 9 days ago — missed") — the role-of-experience touch from document 04.

## What changes against today's code (measured, with anchors)

| Surface | Today (measured) | Change |
|---|---|---|
| Console probe | One at a time; **reveals per item** (it falls through to grading/feedback, `loop.mjs:534-535`); writes progress; may fire the teach gate mid-run (`loop.mjs:1062-1078`); size exactly 20 (`loop.mjs:58`) | Sheet of 20; reveal stays (we unify on the console's behaviour); teach gate no longer interrupts the sheet (theory replaces it inline; deep teaching stays in Practice); summary + history; the rule amendment below |
| Console probe sampling | **Unseen-only** + domain-weighted (`cert-core.mjs:389-392`); when unseen runs out it finishes early ("no-unseen", `loop.mjs:361-374`) | Re-runnable calibration needs a graceful second phase: once unseen is exhausted, draw least-recently-seen; add the per-domain spread so every area appears |
| Standalone probe | One at a time and **deliberately silent** ("does not tell you whether you were right", `app-views.js:193`); offered only until first done (`needProbe = !probe.done`, `app-views.js:14`) | Same sheet + reveal as the console; always available; history |
| Both | `probe N/20` in the question header | New sheet header: "Probe · 20 questions · area spread", per-question state visible |

**One correction against my own drill summary:** I said the probe was silent in both surfaces. Measured: the console probe already reveals per item (it grades like practice); the **standalone** was the silent one. The closed design keeps the console behaviour and brings the standalone up to it, plus theory-on-miss in both.

**The rule amendment (from document 04, defaulted).** The system's teaching rule "one question at a time" stays for teaching: one node, one question, then the next. The **diagnostic probe is the single named exception** — a batch sheet. When this is built, the wording lands in the certification skill and the repo AGENTS notes so no session has to rediscover it.

**Commit semantics (one writer preserved).** Each answer is graded and committed as you answer it — the same sanctioned path practice uses (`core.gradeAnswer`), so boxes and coverage update live and an interrupted probe resumes via the existing page-state mechanism (`loop.mjs:255-261`). "Finish" computes the summary and records the run. Misses enter Box 1 (due tomorrow), hits schedule forward; probe answers count as seen, exactly like today.

## AI-free by precomputation — the actual state

The product has **exactly one runtime model touchpoint**: the opt-in, key-gated teaching chat (`web/server/chat.mjs`, disabled unless a pi CLI + provider key exist; `CERT_COACH_FORCE_CHAT` is the escape hatch). Everything else — questions, explanations, sources, readiness/coverage/retention, Path text, Theory, teach cards, diagrams — is deterministic (delivery-4 §4). So "the web UI must be AI free" is achieved by: (a) keep the chat off in every default build — tester builds ship without it entirely; (b) precompute the **new** screens' content at build time: the map payload and the priming text (document 03), which require no model at runtime; (c) keep probe selection as the existing deterministic algorithm (no model, no precomputation needed — it draws from the embedded bank at runtime).

## Pilot and build order

Pilot = **Databricks Data Analyst** (98 verified gradeable items across 36 nodes; progress was reset 2026-11-13, so the first map opens all-gray — a clean demonstration). Build order (defaulted): **standalone first** — the journey in `export/coach/` files — then the console (SPA + `loop.mjs` changes). The other workspaces follow after the pilot proves the flow.

## Open micro-items (build-time detail, not decisions)

- Sheet layout details (single column; per-question collapse of the explanation after reading).
- Pause/resume wording; exact summary copy; history kept to the last N runs.
- "I don't know" placement per question type; multi-select Check button copy.
- E2E coverage for the sheet flow (Playwright specs exist for the console; the export has none yet).

## Sources

- `notes/delivery-4-app-operational.md` — the measured code audit (probe mechanics, persistence, AI touchpoints, map material, docs-vs-code deltas).
- Direct reads: `web/server/loop.mjs`, `engine/core/cert-core.mjs` (probe filter), `export/coach/app.js` + `app-views.js` (probe + storage), `engine/scripts/build_coach.mjs`.
- `notes/delivery-2-learn.md` (probe-as-map warning + per-strand spread), `notes/delivery-1-andragogy.md` (pacing-control evidence; rule amendment).
- Owner's drill answers: all nine closed as defaults, 2026-11-25.
