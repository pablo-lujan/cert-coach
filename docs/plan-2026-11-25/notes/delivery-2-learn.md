origen: ai · 2026-11-25 · mode1 academic

# Delivery 2 — `amosblomqvist/learn`: how the system works, and what cert-coach can adapt in a scripted way that avoids AI

Commissioned by the `coach` profile (brief-2). Objective served: **efficiency** — "every token counts. The right model for each task, the right amount of context, and what does not contribute leaves before an agent pays for it." The AI-free console is that objective applied to the study flow (precompute the model's authoring work so the runtime pays nothing). The teaching-philosophy half of this brief only brushes the objective **taught** ("one short fragment per week, with the mental model it hooks onto"); it is not a clean fit and I say so rather than borrow it.

Sources read: the clone at `/home/pi-vault/.hermes/profiles/coach/cache/scratch/plan-2026-11-25/repos/learn` (git `HEAD` = `7cfd8942f82ab9476e63572387e1fe9bcea5082c`, `origin` = `github.com/amosblomqvist/learn.git`); the video transcript at `/home/pi-vault/cert-coach/docs/archive/TRANSCRIPT - How I Use AI to Learn Things.md`; the port `/home/pi-vault/cert-coach/.pi/…` and `/home/pi-vault/cert-coach/EERO_PORT.md`. `/home/pi-vault/cert-coach` was read-only; nothing in it was modified. No web page was fetched (the disk answered every question the brief asked).

---

## Answer

`amosblomqvist/learn` is a `.pi` directory — a pi configuration — with three kinds of part: two **skills** (`teach` = the teaching philosophy and the probe → plan → teach loop; `visualize` = when and how to add one diagram), four **extensions** (`quiz`, `ask-user-question`, `md-log`, `visual-tools`), and three **agent definitions** (`researcher`, `mermaid-maker`, `svg-maker`) that a subagent implementation spawns (README.md:17, :32).

The load-bearing observation: **three of the four extensions are 100 % deterministic TypeScript with no model call anywhere in them** — the popups, the grading, the shuffling, the session mirror, the exact-match edit and the two renderers (grep for `fetch(|openai|anthropic|openrouter|completion` over `quiz.ts`, `ask-user-question.ts`, `md-log.ts` returns nothing). The only model in the system is (a) the model that *authors* the content those instruments carry — question text, options, the correct key, the explanation, lesson prose, diagram source — and (b) the persona subagents the skills dispatch.

So *learn* is a **model-driven teaching loop wearing a set of deterministic instruments**. The instruments are portable to a scripted, AI-free console; the loop is not.

The single strongest scriptable idea: **the graded-MCQ instrument is exactly the shape of a cert-coach bank item.** A `quiz` call takes `question`, `options[{label,value}]`, `correctAnswer` (by `value`), `explanation`; the extension shuffles, grades by value→index, marks ✓/✗ and reveals the explanation (quiz.ts:92-121, :917-919, :176-195). A `bank.json` item carries `stem`, `options[{value,text}]`, `answer[]`, `explanation` — the same fields with different names. Precompute the item once and the "quiz" becomes a pure function with no model at runtime.

---

## Components

Every file in the clone (`find . -not -path './.git/*'`; 5 dirs, 16 files + thumbnail). "Needs an LLM?" = does the file's *code/content* require a model at runtime.

| Path (in the clone) | What it is | Needs an LLM? | Evidence (file:line or quote) |
|---|---|---|---|
| `README.md` (39 lines) | Manifest: "This repo **is** a `.pi` directory"; lists the parts and requirements | no (doc) | `README.md:21-27` `git clone … .pi`; `:9-17` parts list; `:32` needs a subagent implementation (recommends `pi-interactive-subagents`, tmux) |
| `skills/teach/SKILL.md` (146) | The teaching philosophy + the probe → plan → teach loop, written for one learner | **yes** — this is the prompt that steers the model | frontmatter `description:` "Use ANY time you're explaining…" (`:3`); "Run all three phases in order, every time" (`:69`); the two principles (`:26`, `:47`) |
| `skills/visualize/SKILL.md` (78) | When a visual earns its place and how to brief a maker; embed the returned file | yes (steers the model to dispatch a subagent) | `:41-50` "Dispatch the maker with the `subagent` tool" |
| `extensions/quiz.ts` (1062) | Graded single/multi-select MCQ popup: shuffle, grade ✓/✗, reveal correct + explanation, "I don't know" as a distinct non-guess signal, optional free-text note | **no** — pure TUI + grading. The *inputs* are authored by a model | tool registered at `:876`; grading `isCorrect` `:217-222`; shuffle `:144-151`; "I don't know" never correct `:44-50`, `:272-273`; the model only fills the params (`:92-121`) |
| `extensions/ask-user-question.ts` (669) | Non-graded question popup: free-text / single / multi with an always-present "Other" | **no** | tool at `:568`; text mode uses `ctx.ui.editor` `:603`; no model in the path |
| `extensions/md-log.ts` (443) | `/md-log <file>` mirrors the session (user prompts, assistant prose, quiz/ask Q&A) into a markdown file for Obsidian | **no** — pure event→text | handlers `:200-277`; callout builders `:84-196`; design note "no rendering work here" `:1-8` |
| `extensions/visual-tools/index.ts` (74) | Registers the six maker tools with `interactive-subagents` via `globalThis.__pi_interactive_subagents`, deferred to `session_start` | no | `:48-73`; registration idempotent `:62-67` |
| `extensions/visual-tools/tools/_common.ts` (148) | Shared helpers: subprocess runner, per-pid managed source file, exact-match edit (pi-edit semantics), publish PNG to `<cwd>/viz` with a timestamped unique name | no | `applyEdit` `:99-118`; `publish` `:134-146`; macOS-only Chrome candidates in-ext (`:26-29`) |
| `extensions/visual-tools/tools/mermaid_tools.ts` (197) | `write_mermaid` / `edit_mermaid` / `render_mermaid` — shells to the bundled `mmdc` + Chrome; returns the PNG **inline** so the maker can look at it | no (renders; the *source* is model-authored) | `run(MMDC_BIN, …)` `:156-160`; inline image `:176-194` |
| `extensions/visual-tools/tools/svg_tools.ts` (192) | `write_svg` / `edit_svg` / `render_svg` — shells to `rsvg-convert`, falling back to `magick` | no | `renderSvg` `:47-61` |
| `extensions/visual-tools/package.json` (18) | Dep `@mermaid-js/mermaid-cli ^11.4.2`; devDep `@earendil-works/pi-coding-agent` via an absolute macOS path | no | `:8`, `:11` (the `file:/Users/amos/…` path is a portability landmine) |
| `agents/researcher.md` (51) | Subagent persona: web researcher; `model: openrouter/z-ai/glm-5.3`; `tools: web_search, web_fetch, safe_bash` | **yes** — an agent that runs a model | frontmatter `:4-5`; fixed deliverable shape `:36-51` |
| `agents/mermaid-maker.md` (61) | Subagent persona: author + render + **look at** one Mermaid diagram, iterate, publish; `model: anthropic/claude-sonnet-5`; tools `write_mermaid, edit_mermaid, render_mermaid, read` | **yes** | `:4-5`; "verify by looking" `:19-21`; `RESULT:` block `:36-51` |
| `agents/svg-maker.md` (65) | Same loop for spatial/geometric SVG; tools `write_svg, edit_svg, render_svg, read` | **yes** | `:4-5`; "exact control" `:19-21` |
| `assets/thumbnail.png` | Video thumbnail (the README links the YouTube video) | no | `README.md:3-5` |
| `extensions/visual-tools/.gitignore`, `package-lock.json` | Dep hygiene | no | — |

External dependency, not in the clone: a subagent implementation (`README.md:32`). Upstream recommends `pi-interactive-subagents` (tmux-only); the cert-coach port replaces it with `@eggmasonvalue/pi-subagent` (`EERO_PORT.md:11`, `:49`).

---

## Processes

Each user-facing flow, end to end: which steps are deterministic, which call a model, where results land. ("Deterministic" = no model involved.)

### 1. A teaching session — probe → plan → teach
Defined in `skills/teach/SKILL.md:67-137`. The moment the user asks to learn or be explained something, the `teach` skill loads (`:3`). Shape is fixed; only the *size* of each phase varies with the topic (`:69`).

- **Phase 1a — Probe his level (`quiz`).** A mapping job, not a spot check (`:88`). The model binary-searches the edge of understanding along every strand the lesson will lean on: escalate difficulty *sharply* on a right answer, narrow in on a miss, and require **both** a floor (a right answer) and a ceiling (a wrong one or "don't know") before the edge is located (`:90-94`). "All-correct is not done — it means the questions were too easy" (`:92`). All-correct never advances; a single miss is "one coordinate", not a cue to teach (`:94`). → **Deterministic:** the `quiz` popup, the shuffle, the grading, the feedback. **Model:** which questions to ask, and adapting each to the last.
- **Phase 1b — Probe his goal (`ask_user_question`).** Only for genuine no-right-answer forks (`:99`; boundary stated `:62`). → **Model** picks and phrases the question; the popup is deterministic.
- **Phase 2 — Plan.** Highest-leverage step (`:101-120`). Scope the field first with a `researcher` subagent (`:105`). Identify the unconditional truths the plan rests on, stress-test each root ("is it genuinely caveat-free, or a disguised theorem?" `:118`), build the motivated discovery path, then **present prose + a mermaid DAG and stop for go-ahead** (`:113-120`). → **Model** plans; the DAG is rendered as a ```mermaid``` fence by `md-log` + Obsidian (no renderer in `learn` itself). **Model+subagent:** the researcher.
- **Phase 3 — Teach (the loop, per node).** motivate → establish → connect → quiz-check, once per node, foundations included (`:122-137`). Socratic vs expository chosen per topic/energy (`:59-65`); a Socratic step with a gradable answer is still posed with `quiz`, not `ask_user_question` (`:62`, `:131`). → **Model** authors each node; `quiz` confirms; results land in the transcript and (if linked) the md-log file.

Accuracy is a hard rule: "the moment you are even slightly unsure of any fact … stop and confirm it with a quick `researcher` subagent before you say it" (`:71`). This is the video's "trust is engineered, not earned over time" (transcript 85-95).

### 2. A graded quiz interaction
`quiz.ts`, mechanics fully deterministic once the model supplies the call. Normalize options and reject duplicate `value`s (`:123-139`) → shuffle for display, default on, *before* resolving indices (`:915-919`) → emit the true post-shuffle order via `onUpdate` before blocking (`:927-930`) → resolve `correctAnswer` value(s) to 1-based indices (`:176-195`) → UI block under a shared mutex (`:849-874`) → grade and render ✓/✗ with the correct answer and explanation (`:312-378`, `:992-1060`) → return a structured result (`:224-309`). "I don't know" is exclusive and never graded as a guess (`:44-50`, `:662-680`). **Model:** none at run time; it authored the item. **Lands in:** the transcript, plus the md-log file when linked (see §4).

### 3. A preference question
`ask-user-question.ts`. No right answer, no grading; text/single/multi, with a free-text "Other" row always present (`:103-105`, `:210-213`). **Model:** authors the question; UI deterministic.

### 4. Session logging / mirroring
`md-log.ts`. `/md-log <existing file>` links and backfills the active branch (`:281-321`, `:340-442`); from then on it appends, on each `message_end`, the user prompt and assistant prose (`:200-227`), and on each `tool_call`/`tool_result` the quiz and ask Q&A (`:232-277`). A **quiz question is written before the answer**, in the true *post-shuffle* display order (captured from `tool_execution_update`, `:251-266`), and never contains the correct answer or explanation (`:15-18`). Output uses Obsidian callouts — `> [!quote] YOU`, `> [!abstract] PI`, `> [!question]`, `> [!success]`/`[!failure]`, `> [!example]` (`:84-196`) — and leaves `$…$` math and mermaid for Obsidian to render (`:1-8`). Answers land as appended callouts. **Model:** none; it is an event tap.

### 5. Diagram authoring and rendering
`skills/visualize` → dispatch `mermaid-maker`/`svg-maker` via `subagent` (`visualize:43-50`). The maker (a model) writes source with its three tools, renders a **preview**, **looks at the returned PNG**, iterates, then publishes with `save_as` into `viz/` and returns a `RESULT:` filename/path (`mermaid-maker.md:23-44`; `svg-maker.md:27-38`). The caller embeds `![[viz-<slug>-<timestamp>.png|500]]` and `md-log` mirrors the prose verbatim (`visualize:62-70`). → **Deterministic:** the write/edit/render/publish loop and the tree of system binaries (`mmdc`+Chrome; `rsvg-convert`/`magick`). **Model:** the authoring and the *look-and-iterate* correctness gate ("you are not done when the diagram renders, you are done when you have looked at it", `mermaid-maker.md:19-21`).

### 6. Researcher delegation
`agents/researcher.md` via `subagent`. The child runs in an isolated context with `web_search/web_fetch/safe_bash` (`:4-5`), and its final message must stand alone in a fixed shape — Summary / Findings / Sources / Gaps (`:36-51`). Used to verify facts the loop is not sure of (`teach:71`, `:105`). → **Model:** yes (child model). **Lands in:** the parent's context as a brief.

---

## Deterministic vs LLM

The split, stated plainly:

- **Deterministic (no model at runtime):** all UI and input handling (`quiz`, `ask-user-question`), all **grading** and **shuffling** and **"I don't know" semantics** (`quiz.ts`), the **session mirror and its callout formatting** (`md-log.ts`), the **exact-match edit + publish** and both **renderers** (`visual-tools`). Evidence: the four extension files import only `pi-coding-agent` / `pi-tui` / `typebox` / node stdlib / `@mermaid-js/mermaid-cli`; a grep for any model or HTTP client over the three pure-UI extensions returns nothing.
- **LLM:** (a) everything the model *authors* — question text, options, the correct key, the explanation, lesson prose, diagram source; and (b) the two persona subagents (`researcher` and the two makers). The `teach` and `visualize` skills are *prompts* — they steer a model, they are not code.

Strongest candidates for "same idea, no AI":
1. **The graded-MCQ instrument.** A `bank.json` item already has the `quiz` params. UI + grading + shuffle + diagnostic distractors need no model.
2. **The session mirror (`md-log`).** A pure event tap over state the console already owns. Directly reusable.
3. **The rendering half of the maker loop.** `write/edit/render/publish` are deterministic; only the "look and iterate" needs eyes or a model.
4. **Multi-select exact-set grading + shuffle-by-value.** A grid-invariant rule ("correct only if their selection matches this set exactly", quiz.ts:889), not a judgement.

---

## Adaptation candidates for cert-coach

Ranked by value against the five criteria the brief names: (a) a map-before-probing welcome, (b) per-area discriminators/priming, (c) 20-questions-at-once probes, (d) an AI-free console, (e) session logs that render nicely. The brief weighs (d) and (e) most ("an AI-free console", "session logs that render nicely"), so they lead. Each: idea → what it replaces/improves → scripted sketch (files/data/generator) → cost → risks.

**Rank 1 — Session logs that render nicely (`md-log` → a per-session note + the console Logs view).**
- *Idea:* an event tap that writes user prompt, lesson prose and every quiz Q&A into a markdown note, using Obsidian callouts, questions written with the *display* order and never the answer.
- *Replaces/improves:* cert-coach keeps a one-line ledger `study_log.md` and a separate console Logs view (`certification-coach/SKILL.md:61`, `:334`). The `md-log` callout format plus `![[…|500]]` embeds turns a session into an Obsidian-rendered record with its diagrams inline — "persistence artifacts from each learning session" (transcript 207-208).
- *Scripted sketch:* a generator `engine/scripts/build_session_log.mjs` (new) reading `progress.json` + the session's event stream and emitting `study_logs/session-YYYYMMDD.md` with the exact callout shapes copied from `md-log.ts:84-196`. No AI. The port already carries `md-log.ts` verbatim (4-line import diff), so the format is proven.
- *Cost:* small — one generator; the format already exists in the ported file.
- *Risks:* in a precomputed console the question order is fixed at build time, so the `tool_execution_update` timing subtlety (`md-log.ts:251-266`) disappears — simpler, not harder. Risk is only that a session's live branching must be serialised to the event stream first.

**Rank 2 — An AI-free console (precompute the model's authoring work).**
- *Idea:* since the instruments are deterministic, move the *authoring* (stems, options, keys, explanations, prose) to a build step and ship a static bundle that grades offline.
- *Replaces/improves:* the console already grades deterministically server-side (`web/server/loop.mjs`) and the export already renders offline (`export/coach/`), but teaching chat still calls pi (`web/server/chat.mjs`). Grading is `core.evaluateAnswer` (`engine/core/cert-core.mjs:510`), pure. Removing the chat leaves a fully AI-free surface.
- *Scripted sketch:* extend `engine/scripts/build_bundle.mjs` to emit static JSON from `bank.json` / `dag.json` / `theory.md` that the SPA reads; grading via the existing `core.*` functions. (This is the same target delivery-4 measured: one AI touchpoint, the opt-in teaching chat.)
- *Cost:* medium — a new build target, reusing the existing export path.
- *Risks:* generated variants must be pre-authored or dropped; distractor quality becomes a build-time authoring responsibility rather than a live one.

**Rank 3 — Per-area discriminators / priming (the `quiz` construction procedure + distractor-as-diagnosis).**
- *Idea:* build each distractor as "the correct claim under one specific misconception, in the same skeleton", so *which* wrong option is chosen reveals which nuance is off. The procedure is spelled out upstream (`teach:73-82`) and in the tool (`quiz.ts:893-899`: "make it a specific, believable mistake … the choice tells you exactly which gap to teach into").
- *Replaces/improves:* cert-coach §4 already restates the construction rules (`certification-coach/SKILL.md:230-241`) — the port took them. What is missing is *consuming* the distractor choice as a discriminator to route repair: the console shows ✗ but does not yet tag the misconception.
- *Scripted sketch:* add an optional `distractor_tag` per option in `bank.json`; on a wrong answer `engine/core/cert-core.mjs:gradeAnswer` (around `:582`) writes `MISCONCEPTION: <tag>` to `study_log.md` and the Path view groups by tag. Files: `bank.json` schema + `gradeAnswer` + the Path view.
- *Cost:* small — one schema field plus logging.
- *Risks:* requires authoring the tags per item; untagged banks fall back to today's node-level diagnosis. No behaviour loss.

**Rank 4 — A map-before-probing welcome (the Plan DAG, drawn and awaited before teaching).**
- *Idea:* show the small roots→sink mermaid graph *before* probing, as a checkpoint; it both orients the learner and (the video's stated real reason) forces the reasoner to lay out the path — "it can't just cheat and wing it" (transcript 138-144; `teach:113-120`).
- *Replaces/improves:* cert-coach renders a DAG in Priming (`certification-coach/SKILL.md:172`) and in the Path view. What `learn` adds: presenting it *first* and stopping for the learner's go-ahead before any probe.
- *Scripted sketch:* the DAG already exists in `dag.json`; the console's welcome screen renders the small graph via the existing `web/public/spa-mermaid.js`. No AI. Cost: small.
- *Risks:* without a model the *reasoning-forcing* benefit is lost; the value degrades to orientation only. Do not oversell it as a pedagogy mechanism once scripted.

**Rank 5 — 20-questions-at-once probes.**
- *Idea:* the console's probe is a fixed batch of 20 (`web/server/loop.mjs:58`, `--probe-size`, default 20, resumable). `learn`'s probe is *adaptive and serial* — one graded question, branch on the answer, escalate sharply on a hit, narrow on a miss (`teach:88-97`).
- *What `learn` actually teaches here:* the probe is a **mapping** job, and its unit of success is a **bracket** (floor + ceiling) per strand, not coverage. A flat 20-item batch buys breadth but not bracketing — and "all-correct means the questions were too easy; do not advance" (`teach:92`) is exactly the failure a non-adaptive batch invites.
- *Scripted sketch (the honest read):* keep the 20-item batch as the cheap welcome, but precompute it as a **blueprint-weighted, per-strand spread** carrying at least one floor and one ceiling item per strand, and have the Path view turn the per-strand floor/ceiling verdict into the plan. Reuse `engine/core/cert-core.mjs:planMock` (`:441`); add a `probe_plan` field to `progress.json`.
- *Cost:* medium — needs per-item strand tagging (overlaps Rank 3's tagging work).
- *Risks:* a fixed batch cannot binary-search; presenting a flat batch as "the edge located" is the specific error `teach:92`/`:94` warns against. Ship it as a *map*, and let a second, adaptive round (or the learner) sharpen the edge.

---

## What the port already took (and left)

Compared against `/home/pi-vault/cert-coach/EERO_PORT.md` (101 lines) and the `.pi/` copies, against the clone at `7cfd894`.

Ported near-verbatim (only package/host swaps):
- `quiz.ts` and `ask-user-question.ts` — identical except the package names (`@mariozechner/pi-coding-agent`→`@earendil-works/…`, `@mariozechner/pi-tui`→`@earendil-works/pi-tui`, `@sinclair/typebox`→`typebox`). Evidence: `diff` = 10 lines each, all imports; line counts identical (quiz 1062, ask 669).
- `md-log.ts` — identical except imports; `diff` = 4 lines; 443 lines both sides.
- `skills/teach/SKILL.md` — identical except two paragraphs that named the `researcher` **subagent** were rewritten to `/researcher` (the port has no `.pi/agents/` files). `diff` = 2 hunks (`teach:71`, `:105`); 146 lines both sides.
- `skills/visualize/SKILL.md` — the `subagent(agent="…", task=…)` calls rewritten to the port's `subagent({label, tools, task})` shape (no persona files upstream-style). 88 lines.
- `visual-tools/tools/_common.ts` — extended for Windows/Linux: Chrome/Edge candidates incl. `LOCALAPPDATA` lookup; per-OS PATH separator; `shell:true` for `.cmd`. Same `applyEdit`/`publish`.
- `visual-tools/tools/mermaid_tools.ts` — `registerMermaidTools` (direct registration) instead of the `globalThis.__pi_interactive_subagents` hook; `mmdc.cmd` on win32; added `promptSnippet`s.
- `visual-tools/tools/svg_tools.ts` — **renderer swapped**: upstream shells to `rsvg-convert` (fallback `magick`); the port uses `@resvg/resvg-js` (port header; new `renderSvg` `:45-62`).

Left / changed structurally (`EERO_PORT.md:47-54`, verified on disk):
1. **No tmux.** `@eggmasonvalue/pi-subagent` spawns a normal child pi process instead of `pi-interactive-subagents` tmux panes (`EERO_PORT.md:49`).
2. **No `.pi/agents/` files.** The three personas became **prompt templates** `.pi/prompts/{researcher,mermaid-maker,svg-maker}.md` that call `subagent` with a tool allowlist and a self-contained task. Verified: `.pi/agents/` does not exist; `.pi/prompts/` does (`ls .pi`).
3. **Visual tools registered directly**, so the main session and child sessions can both use them (upstream scoped them to `interactive-subagents`).
4. **SVG renderer is resvg.**
5. **Model defaults are DeepSeek**, not `openrouter/z-ai/glm-5.3`.
6. **Doc/disk drift:** `EERO_PORT.md:77` names a `.pi/package.json` in its file map, but there is **no `.pi/package.json` on disk** — `.pi/` holds only `extensions/`, `prompts/`, `skills/`. The description is stale.

Drift/added by cert-coach (not from `learn`):
- `.pi/skills/certification-coach/SKILL.md` (401 lines) — the exam-specific state machine; upstream `teach` is the general pedagogy. The port's own doc says they are complementary and the exam blueprint wins on conflict (`certification-coach/SKILL.md:357`, `:401`).
- `.pi/skills/certification-researcher/`, `.pi/skills/battery-ingester/`, `.pi/extensions/cert-coach.ts` (721 lines) — cert-coach's own; not in `learn`.
- Upstream `researcher` uses `safe_bash` (`agents/researcher.md:4`); the port's `/researcher` uses `web_search, web_fetch, read, write` (`prompts/researcher.md:8`).

---

## Sources kept / rejected

Kept:
- **The clone** at `…/repos/learn` @ `7cfd894` — primary; the code is the evidence. Used for Components, Processes and Deterministic-vs-LLM.
- **`TRANSCRIPT - How I Use AI to Learn Things.md`** (405 lines) — used only for *intent*: why the plan graph exists (138-144), one-to-one as the ideal (40-95), "trust is engineered into the system" (85-95), "keep the struggle in the material, not the logistics" (103-113). Never used as evidence of a behaviour.
- **`cert-coach/EERO_PORT.md` + the `.pi/` copies** — used to answer "what the port took and left".

Rejected (as evidence of behaviour):
- **The clone's `README.md` as a description of the system** — the brief says "do not trust the README alone"; used only for install/requirements facts (`:21-32`).
- **The video URL** (`youtube.com/watch?v=kzcI5F4tGiU`) — not fetched; the disk carried the transcript.
- **Any web source.** None was used: the disk answered every question the brief asked (components, processes, the split, the port). Per the brief, web was allowed only to resolve what the disk cannot — nothing required it.

---

## Could not verify

- **Subagent plumbing.** `agents/*.md` declare `model:` and `tools:` frontmatter for `pi-interactive-subagents` (tmux). I did not run pi or spawn a child; isolation, the tool allowlist and `auto-exit` are read from the frontmatter + `README.md:32`, not measured.
- **Rendering.** I did not run `mmdc` / `rsvg-convert` / `magick`. The bundled `visual-tools/node_modules` exists upstream (`package-lock.json` present) but no render was executed; the port's resvg path is read from the port diff, not run.
- **The port's live behaviour.** `EERO_PORT.md:28-38` records PASS for quiz/ask/md-log/subagent/SVG/Mermaid. I did not re-run any of it.
- **`.pi/package.json`.** Named in `EERO_PORT.md:77`; **not on disk**. The doc and the tree disagree; I did not reconcile (reported as drift above).
- **pi runtime / package identity.** `EERO_PORT.md:3` says pi 1.0.3; the upstream clone imports `@mariozechner/pi-coding-agent` while the port imports `@earendil-works/pi-coding-agent`. I did not check which is current — no web lookup was done.
- **"No model call in the extensions":** verified by reading imports and a grep, not by a runtime trace. A transitive import could reach a model; the grep and the top-of-file imports are strong but not a dynamic proof.
- **The 20-vs-serial probe comparison** is between `learn`'s serial probe (`teach:88-97`) and the cert-coach console's `probeSize=20` (`web/server/loop.mjs:58`); I did not run a console probe to observe the batch behaviour.

Skipped by this turn: everything except this one file. No register line, no `frentes` edit, no vault change; `/home/pi-vault/cert-coach` untouched.
