# Document 10 — applying the LearnHarness method to cert-coach, for SAP-C03, exam 2027-01-13

origen: ai · 2026-12-28 · plan folder `docs/plan-2026-12-28/` · **status: spec, ready to build**
Audience: the coding agent that works in this repository. Read `AGENTS.md` first, then this.

**Naming rule.** No two-character alphanumeric codes anywhere a human reads. Changes below are named
in words (`edges-and-roots`, not a letter plus a digit), because the owner reads them in chat and a
bare code is an errand, not an answer.

**Why this document exists.** The owner asked for the theory of
`github.com/amosblomqvist/learnharness` to be applied to `cert-coach`, for the SAP-C03 exam **booked
for 2027-01-13** (16 days from this spec). `cert-coach` already names that project's predecessor as
its provenance (`.pi/skills/certification-coach/SKILL.md` §9, "Eero Alvar, How I Use AI to Learn
Things"). This document is the delta between the theory and what the code does, stated as changes
with acceptance tests.

**Constraint that governs every decision here:** 16 days, one learner, one exam. Ship what raises
the pass probability; defer what only improves the architecture.

---

## 0. The theory, compressed to what binds the code

From `learnharness/docs/teaching-methodology.md` (owner theory, 2026-09-24) and the teaching agent's
prompts (`src/agent/prompts/teacher/*`).

| Claim (named, not coded) | The code requirement it creates |
|---|---|
| Understanding is a **graph**: propositions are nodes, reasoning steps are edges | The DAG must have real `deps`, roots and sinks. A flat list of tasks is not a graph |
| Teaching moves **one reasoning step at a time**, each checked before anything is built on it | A node must decompose into steps, each with exactly one check, in order |
| Every unit is **predict → teach → check**; the teaching resolves the prediction | A question type posed before the explanation and gated by it |
| The terminal condition is the goal **feeling obviously true**, not recall | Checks must apply knowledge; a check answerable by reciting the section above it is copywork |
| The lesson is the **minimal tree**: nothing held is re-taught, nothing off-path is taught | A planner that prunes by probe evidence and orders by dependency |
| The learner's **own words** are the primary data | Capture reasoning on every answer, not only confidence |
| The learner's effort goes into the **material**; the system absorbs logistics | Item repair and verification run out of band, never in front of the learner |
| Foundations are **unconditional truths** — caveat-free, accepted as-is | Roots are typed data, not prose in a study plan |

---

## 1. What the repository already does right (do not rebuild)

- **The verified bank is the honesty layer.** `verification.status = confirmed|corrected` before an
  item is gradeable is a stronger rule than LearnHarness has.
- **Priming exists** (`<CERT>/priming.md`, `PRIMING.md`, `GET /api/prime`), compiled from the bank
  with no model call. That is the theory's "start from what is held".
- **Leitner boxes, retention, readiness, weighted mock** in `engine/core/cert-core.mjs`.
- **Two surfaces, one owner of state** (`web/server/loop.mjs` owns `progress.json`; the lock keeps
  the terminal out). Keep it.
- **Pass mark re-verified today.** AWS raised the SAP-C03 minimum passing score from **720 to 750**;
  `SAPC03/cert_meta.json` now carries 750 with `verified_at: 2026-12-28`. Recorded in `CHANGELOG.md`
  entry 204. Nothing else here depends on the old number.

---

## 2. The gaps, in priority order

### edges-and-roots — `SAPC03/dag.json` has no dependency edges

Measured 2026-12-28: 21 nodes, **21 of 21 with `deps: []`**, all typed `unconditional_truth`.
`SAAC03` is identical (14 of 14 flat). Only `AWSCORE` has edges (20 of 21).

Consequence: no minimal tree, no roots, no sinks, no order except the blueprint weight order in
`STUDY_PATH.md`. The five roots that `STUDY_PATH.md` §Phase 1 already argues for are **prose, not
data**, so no code can use them.

**Build this.** `dag.json` schema 2:

```jsonc
{
  "schema": 2,
  "nodes": [
    { "id": "root_effective_permission", "domain": "security_gov", "role": "root",
      "type": "unconditional_truth", "deps": [],
      "title": "Effective permission = SCP ∩ IAM ∩ boundary ∩ session",
      "anchor": "root_effective_permission",
      "steps": [ { "id": "s1", "claim": "...", "check": "q_<md5>|null" } ] },
    { "id": "identity_security", "role": "task", "type": "derived",
      "deps": ["root_effective_permission"], "...": "..." }
  ]
}
```

- Add the five roots as nodes: `role: "root"`, `deps: []`, `type: "unconditional_truth"`.
- Give every one of the 21 task nodes at least one `deps` entry; every node must reach a root.
- `type` becomes honest: `unconditional_truth` only for the five roots, `derived` for the rest.
- The five roots, in the owner's own words in `STUDY_PATH.md`:
  1. effective permission = SCP ∩ IAM ∩ boundary ∩ session; SCPs only subtract, never grant;
  2. placement is decided by where the data must physically be and who manages the metal;
  3. a cache is chosen by API compatibility first, latency second;
  4. governance scales by policy at the org root, never by repetition per account;
  5. agent identity is delegation with consent, not secret storage.

### step-decomposition — teaching is section-granular

`SAPC03/theory.md` is 398 lines: 21 `###` sections, each 6–10 bullet rules. The coach teaches the
section, then quizzes — five to nine unchecked landings per section, and a miss on the following
quiz cannot say which one failed. That is why the 2026-12-10 post-mortem had to reconstruct the
defect by hand.

**Build this.** `steps[]` per node, and a teaching loop that advances one step at a time:

1. `GET /api/theory?node=&step=` returns one step's prose.
2. `POST /api/teach/advance` records `{node, step, verdict}`, refused while the step's check is open.
3. A node is `taught` only when all its steps passed at confidence ≥ 2.

**Order, decided by the owner:** the **eight highest-weight nodes first**, then the remaining
thirteen. Write steps for `arch_cloud_design`, `identity_security`, `hybrid_integration`,
`network_arch`, `data_storage_db`, `multiaccount_governance`, `encryption_kms`, `iac` in that order;
then the other thirteen, before the exam if the schedule holds. A node with empty `steps[]` still
teaches at section granularity — the validator warns (`NO_STEPS`) rather than fails.

### servable-pool — coverage measures a bank the learner cannot be served

`SAPC03/study_log.md`, 2026-12-10: *"of the 851 verified gradeable items only 129 read cleanly
enough to serve (scan damage from the SAP-C02 dump: `E8S`, `SOL Server`, `Bot03`, glued words)"*.
Coverage ≥ 80 % against 851 is out of reach; against 129 it is 104 items.

**Build this.**

- `readable: true|false` on the bank item, set by `engine/scripts/audit_material.mjs` from the
  existing scan-damage detectors — never by hand.
- `computeReadiness()` uses `readable && gradeable && verified` as the coverage denominator.
- `GET /api/status` returns `pool: { verified, servable }`, so the console can say "129 items can be
  served; 722 need repair" instead of scoring against a phantom bank.
- The exam gate reads `servable`, not `verified`.

### prediction-before-teaching

`cert_ask({mode})` supports practice, probe and drill; `probe` is diagnostic. Nothing is posed before
an explanation and resolved by it.

**Build this.** A `predict` role: `POST /api/predict {node, step}` serves one item whose answer is
the next step's claim, logged but **not boxed** (no Leitner effect, no readiness effect), and the
teaching step that follows opens by resolving the learner's pick by name. In the console it is one
card above the theory panel; `web/public/spa-question.js` needs a `kind: "predict"` branch with no
verdict styling.

### learner-reasoning-capture

`progress.json` sessions carry `selected`, `correct`, `confidence`, `seconds` — no free text.
`study_log.md` has rich reasoning, but a human wrote it and it is not machine-readable.

**Build this.** Optional `why` on every submission (`POST /api/answer {why}`), stored in the session
record and appended to `study_log.md`. Plus a teach-back action: once per session the console asks
"explain this node in your own words", stores the text, and the coach probes the weakest sentence
with one quiz item — already doctrine in `SKILL.md` §3.5, never implemented.

### readiness-denominators

`computeReadiness()` returns bare numbers. `SKILL.md` §5 says the label must travel with its
denominator ("readiness is 72 %, but coverage is 31 %, so the number is provisional").

**Build this.** Return `{weighted, coverage, coverageDenominator, pool, label}` and render the
denominator beside every label.

### defer-knowledge-graph

Do **not** build the LearnHarness proposition-and-chain graph, its extractor, or its identity
auditor in these 16 days. `study_log.md` plus `steps[]` is the minimal version of the same idea; the
graph is a post-exam project.

---

## 3. The 16-day plan the code should serve

Measured baseline: 2026-12-10 probe, 13/20 = 65 %, blueprint-weighted ≈ 650/1000, now against a
**750** pass mark — the shortfall is the same 100 points it always was, the target label changed.
The four confident misses were product identity (Transfer Acceleration, Detective, Application
Discovery, Application Migration); overconfidence was named the highest-value defect.

| Days | What | Built on |
|---|---|---|
| 0 (today) | `edges-and-roots`, `servable-pool`. Done: pass mark re-verified. | `dag.json`, `cert-core.mjs` |
| 1 | `prediction-before-teaching` plus `step-decomposition` for the eight high-weight nodes; validate and `npm test` green | `build_theory.mjs`, `loop.mjs` |
| 2–3 | The five roots, one concept check each, taught as step chains | step loop |
| 4–11 | Breadth by weight (architecture 25 → security 25 → operations 20 → cost 15 → resilience 15), one node a day, predict → teach → check, a variant on every miss | prediction + capture |
| 12–14 | Two full mocks (180 minutes, 75 delivered, pass 750); every miss diagnosed into the four categories of `SKILL.md` §6 | exam loop (exists) |
| 15 | Repair only. Re-probe the four confident misses. No new material. | servable pool |
| 16 | Rest. Read the traps in `theory.md`, nothing else. | — |

**Effort allocation.** Repairing the 722 damaged items is the system's job and runs in the
background between days 0 and 6 — never in front of the learner, never as a study task.

---

## 4. Acceptance criteria (all must be shown)

1. `node engine/scripts/validate.mjs SAPC03` exits 0 with the new invariants: every `deps` entry
   resolves, no cycles, every node reaches a root, exactly five `role: "root"` nodes, every
   `steps[].check` is `null` or an id present in `bank.json`.
2. `SAPC03/dag.json` schema 2 has five roots, 21 task nodes, at least 21 dependency edges, and a
   topological order exposed as `GET /api/plan`.
3. `GET /api/status` reports `pool.verified` and `pool.servable`; the coverage denominator equals
   `pool.servable`; `tests/core.test.mjs` covers it.
4. A predict card renders above the theory panel for a step with a check; its answer is recorded and
   leaves `box` untouched.
5. `POST /api/answer` accepts `why`; the value survives a restart in `progress.json`.
6. `npm test` green (the 32 files in `package.json`'s `test` script) and `steward --fast` 0 findings.
7. No new dependency, no new process, no second writer of `progress.json`.

---

## 5. What must not change

- One writer of state (`web/server/loop.mjs`), one core (`engine/core/cert-core.mjs`).
- Grade only `confirmed|corrected`, and only `readable` items count toward readiness.
- Lock semantics; mocks stay isolated from progress.
- Generated STATUS blocks stay generated (`npm run status`), never hand-edited.
- No model call on the practice path; the only runtime model call stays `web/server/chat.mjs`.

---

## 6. Decided by the owner (2026-12-28) — do not re-ask

1. **Exam date:** the booked date is **2027-01-13**.
2. **Pass mark:** re-verified. The guide says **750**; AWS raised it from 720 in late 2026, and the
   guide's own archive shows 720 on 2026-11-09 and 750 by 2026-12-07.
3. **Step order:** the **eight highest-weight nodes first**, then the remaining thirteen.
