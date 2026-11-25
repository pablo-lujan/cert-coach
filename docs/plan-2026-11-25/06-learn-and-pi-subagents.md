# Document 06 — the two external systems: `learn`, and `pi-subagents`

origen: ai · 2026-11-25 · plan folder `docs/plan-2026-11-25/` · status: **research synthesis, no changes made**

**Why this document exists.** Your point 7: study `github.com/amosblomqvist/learn` in depth — how it works, what can be adapted to our flow in a scripted way that avoids AI all the time; document each process and component. Your point 8: study `github.com/amosblomqvist/pi-subagents` — how pi subagents work, whether atomic low-context tasks can run on the MSI GPU models (big models kept for thinking/planning), and what the Hermes equivalent is.

**Method.** Two deep-research passes were commissioned with self-contained briefs (`Ω/00.llm/state/dr-coach-2026-11-25/brief-2-learn.md`, `brief-3-pi-subagents.md`); their full deliveries live in the vault at `Ω/00.llm/out/dr-coach-2026-11-25/delivery-2-learn.md` and `delivery-3-pi-subagents.md` (copies under `notes/` in this folder). Both were read in full for this document. Spot checks done here: the port's `.pi/` really contains no `agents/` folder (matches delivery-2's drift finding); the MSI model list in delivery-3 matches a live query of the Ollama endpoint.

---

## Part A — `learn`

### What it is

`amosblomqvist/learn` is not an app — it **is a pi configuration**: a `.pi` directory with two **skills** (`teach` = the teaching philosophy and the probe → plan → teach loop; `visualize` = when a diagram earns its place), four **extensions** (`quiz`, `ask-user-question`, `md-log`, `visual-tools`), and three **agent definitions** (`researcher`, `mermaid-maker`, `svg-maker`) that a subagent implementation spawns. It is the upstream of the "Eero layer" already ported into this repo (`EERO_PORT.md`).

### The one load-bearing observation

**The instruments are deterministic; only the loop is model-driven.** Three of the four extensions contain no model call anywhere — the popup, the shuffle, the grading, the session mirror, the exact-match edit and the renderers are plain TypeScript. The models in the system are (a) whoever *authors* the content the instruments carry (question text, key, explanation, prose, diagram source) and (b) the persona subagents the skills dispatch. Consequences for us: the instruments are portable into a scripted, AI-free console; the teaching loop is not.

### Components (condensed; full table in delivery-2)

| Part | What it is | Needs an LLM? |
|---|---|---|
| `skills/teach` | Prompt: the probe → plan → teach loop, written for one learner | yes (a prompt) |
| `skills/visualize` | Prompt: when to add a diagram, how to brief a maker | yes (a prompt) |
| `extensions/quiz.ts` | Graded single/multi-select MCQ popup: shuffle, grade, reveal explanation; **"I don't know" as a first-class never-correct answer** | no |
| `extensions/ask-user-question.ts` | Non-graded popup (free text / single / multi, always an "Other") | no |
| `extensions/md-log.ts` | `/md-log <file>` session mirror into Obsidian-callout markdown; questions written in *display order and without the answer* | no |
| `extensions/visual-tools` | write/edit/render Mermaid and SVG; render PNG back inline so the maker can *look* at it; publish to `viz/` | no (render only) |
| `agents/researcher.md` | Isolated web-researcher child; fixed deliverable shape (Summary/Findings/Sources/Gaps) | yes |
| `agents/mermaid-maker.md`, `agents/svg-maker.md` | Diagram-maker children; "not done when it renders, done when you have looked at it" | yes |

### Processes (six; detail in delivery-2 §Processes)

1. **A teaching session — probe → plan → teach.** Probe = *mapping the learner's edge* with graded questions (escalate sharply on a hit, narrow on a miss; you need a floor AND a ceiling per strand; **"all-correct means the questions were too easy"**). Plan = the highest-leverage step: scope with a researcher, lay out the motivated path as **prose + a small DAG and stop for the learner's go-ahead**. Teach = per node: motivate → establish → connect → quiz-check.
2. **A graded quiz interaction.** Deterministic end to end once the model supplies the item: shuffle for display *before* resolving indices, grade by value, reveal correct answer + explanation.
3. **A preference question** — no right answer, no grading.
4. **Session mirroring** — an event tap that turns a session into a readable markdown note; quiz Q&A appended as callouts; answers never written next to unanswered questions.
5. **Diagram authoring** — write/edit/render → *look at the PNG* → iterate → publish; the look-and-iterate is the only model part.
6. **Researcher delegation** — one isolated child per question, sourced, fixed shape.

### What cert-coach can adapt — ranked for our plan

1. **Session logs that render nicely (~small).** A scripted generator (`build_session_log.mjs`-style) that reads the session's records and emits an Obsidian-flavoured markdown note per session — no AI. Fits your "session logs" want and costs one generator; the format already exists in the ported `md-log.ts`.
2. **The AI-free console by precomputation (core plan).** Grading is already a pure function server-side; the one AI touchpoint is the opt-in teaching chat. Precompute the authored content (map, priming, probes, theory, explanations) at build time and the runtime stays clean. This is exactly your "web UI must be AI free" requirement, confirmed feasible.
3. **Discriminators as diagnosis (~small + authoring).** Upstream builds each wrong option as *the correct claim under one specific misconception*, so choosing it reveals which gap to repair. Our explanations already carry "why the others are wrong" prose; what's missing is an optional **tag per distractor** so the system can route the repair (and group mistakes by misconception, not just by node). This is the mechanical version of your "learn the discriminants" ask. Tags are authoring work — batch-friendly for the local-model pipeline (document 02).
4. **The map-before-probing welcome (~small).** `learn` presents the DAG *first* and waits for a go-ahead before any probe. Our map data already exists; the honest limit: scripted, this buys orientation (your complaint about being probed on unknown services) — it does not reproduce the upstream "force the reasoner to lay out the path" benefit, which only exists when a model plans. Say it as orientation, not as pedagogy magic.
5. **The 20-at-once probe — with one design refinement.** Your batch ask is right; take the warning with it: a flat batch **maps breadth but does not locate the edge**, and "all correct" is a failure signal, not a pass. Refinement for the probe design: spread the 20 across strands (every domain, and every node with enough items) so the batch yields a per-area floor/ceiling reading, and present it as a map, not as "your level". (This sharpens drill question 3 of the flow plan.)
6. **"I don't know" as a first-class option (~trivial).** Never correct, never treated as a guess — it cleanly separates "not taught yet" from "wrongly understood". Candidate for the probe and practice views.

### What the port already took (and left)

Near-verbatim: `quiz.ts`, `ask-user-question.ts`, `md-log.ts` (import-path diffs only), `teach`/`visualize` skills (subagent mentions rewritten to the port's prompt-template mechanism), `visual-tools` (renderer swapped to resvg; Windows/Linux paths). Structural: no tmux (plain child process), no persona files (prompt templates instead), visual tools registered directly. **One doc/disk drift found:** `EERO_PORT.md` names a `.pi/package.json` that does not exist on disk — the description is stale (a doc fix, nothing blocks).

---

## Part B — `pi-subagents` and the MSI question

### How it works (from the clone, full detail in delivery-3)

One tool (`subagent {agent, task, cwd?}`). Agents are markdown files with frontmatter: `name`, `description`, `tools`, `model`, `thinking`, `subagent_agents` (spawn allowlist). Each call spawns a **fresh pi process** (`--no-session`, no inherited context — isolation by construction), with the agent's model forwarded as `--models`, an explicit tool allowlist, and the agent body as system prompt. Concurrency: a semaphore, default 4 per process. Depth is capped by allowlists, not counters: `worker` may spawn `scout`/`researcher`, and since neither of those can spawn anything, the chain stops at depth 2. Output is text only (head-truncated past a byte cap). Shipped `safe_bash` wraps bash with 16 dangerous-pattern rejections.

**Status note:** this clone is not what runs on this machine (the machine runs `pi-interactive-subagents` + `pi-durable-subagents`), and the clone imports a retired package namespace — treat it as a **reference design**, not something to install.

### Model routing on pi, and where the MSI fits on the pi side

pi can point an agent at any OpenAI-compatible endpoint through a `models.json` provider entry (Ollama example in pi's own docs). This machine's pi already uses that form for a llama.cpp router at `msi-ws:8080` — which was **down** at measurement time. The live MSI endpoint is Ollama on `:11434`, which pi is *not* configured for. If we ever want pi-side children on the MSI, the route is a `models.json` entry (document 02 keeps this as a reference recipe; the Hermes route is the one in use).

### The Hermes equivalent — what we get natively

| Feature | pi-subagents | Hermes (this profile) |
|---|---|---|
| Isolation | Fresh pi process, no context | Fresh child conversation; only goal+context arrive; own terminal |
| Model per child | **Per-agent** `model:` frontmatter | **Global pin only** (`delegation.model` / `delegation.provider` / `delegation.base_url`); no per-task parameter |
| Parallel fan-out | Several calls in one turn | `delegate_task(tasks=[…])` runs the array in parallel |
| Concurrency cap | Semaphore, default 4 | `delegation.max_concurrent_children`, default 10 (set 4 for one local GPU) |
| Depth cap | Spawn allowlist, stops at depth 2 | `delegation.max_spawn_depth`, default 1 (flat) |
| Tool allowlist | Per-agent `tools:` | Children inherit the parent's toolsets (fixed strip-list only) |
| Per-call pin | — | **`hermes -z -m MODEL --provider PROVIDER`** — verified |

### The MSI recipes (verified vs not — kept honest)

- **A. Per-call, no config change — VERIFIED.** `hermes -p coach -z "<task>" -m qwen3.5:9b-64k --provider custom` returned `pong` in 9 s at $0.00, on `qwen3.5:9b-64k` — confirmed via its usage file. Cost nuance that matters: even that trivial call carried **14,685 input tokens of system prompt**. "Atomic low-context" is relative: on the local endpoint it is free in money but not in GPU time; a genuinely small context needs a bare profile (untested).
- **B. Pin delegation to the MSI, keep the main model big — READ FROM DOCS, NOT EXERCISED.** In the profile config: set `model.default` back to the frontier model (openrouter/deepseek flash), and set `delegation.model: qwen3.5:9b-64k`, `delegation.provider: custom`, `delegation.base_url: http://100.113.248.17:11434/v1`, `max_concurrent_children: 4`, `max_spawn_depth: 1`. Every `delegate_task` child then runs on the MSI; planning stays on the big model. This is the config expression of your "reserve bigger context models to thinking and planning". Prove it with one real batch before trusting it (open item in document 02).
- **C. pi-side MSI route (reference only, not created):** a `~/.pi/agent/models.json` provider for Ollama. For completeness; not needed if we route via Hermes.
- **The idea worth borrowing from pi-subagents regardless:** the **per-agent spawn allowlist** — a supervising child that may only spawn named specialists. Hermes has the depth cap but not per-name allowlists; if we ever run an MSI batch orchestrator, we enforce the allowlist in the brief instead.

### Context facts (for document 02)

- The `coach` profile today: main default = `qwen3.5:9b-64k` on the MSI (Ollama `:11434`), all `auxiliary.*` slots on the same, fallback chain starts at the MSI then the paid floor; its **desktop session runs on openrouter/deepseek-v4.1-flash** (the surface you read). The MSI serves five models: `gpt-oss:20b-64k` (20.9B, 131k ctx), `qwen3.5:9b-64k` (9B, 262k ctx, vision), `gpt-oss:20b`, `qwen3.5:9b`, `gemma-e4b` (7.5B).

---

## What this changes in the plan

- **Probe (doc 01):** add the per-strand spread rule (every domain covered; floor/ceiling reading per area); add optional "I don't know"; keep the batch-as-map framing in the UI copy.
- **Discriminant learning (docs 01/03):** the per-option "why" is already authored; the *tag* layer (misconception per distractor) is the upgrade path — authoring batch belongs in doc 02.
- **Welcome (doc 03):** map-first is supported by the upstream pattern; frame as orientation.
- **Console/standalone (docs 01/05):** session-note generator is a cheap, high-value add; remain AI-free by precomputation (confirmed feasible).
- **MSI routing (doc 02):** recipes A/B above are its backbone.
- **Doc drift:** `EERO_PORT.md`'s missing `.pi/package.json` mention — cosmetic fix to fold into any future doc pass.

## Open decisions for the drilling

1. Add **"I don't know"** to probe + practice? — default: yes.
2. Adopt the **session-note generator** (readable markdown per study session, no AI)? — default: yes, small.
3. Adopt **distractor tags** (misconception routing) after the pilot? — default: yes, authoring batched later.
4. Probe spread: enforce **per-domain, and per-node where items allow**, floor/ceiling reading? — default: yes.
5. MSI via **Hermes only** (skip pi's `models.json` route)? — default: yes.

## Sources

- Full deliveries (vault): `Ω/00.llm/out/dr-coach-2026-11-25/delivery-2-learn.md`, `delivery-3-pi-subagents.md`; briefs: `Ω/00.llm/state/dr-coach-2026-11-25/`.
- Clones: `learn` @ `7cfd8942…`; `pi-subagents` @ `1f541897…` (scratch folder `plan-2026-11-25/repos/`).
- Repo evidence: `.pi/` tree, `EERO_PORT.md`, `docs/archive/TRANSCRIPT - How I Use AI to Learn Things.md`.
- Config evidence: `~/.hermes/profiles/coach/config.yaml`, `~/.pi/agent/{settings,models-store}.json`; live Ollama `:11434` on the MSI.
- Not re-verified here: pi runtime behaviour, renderers, subagent plumbing, the delegation pin (B) — listed as unverified in their respective deliveries.
