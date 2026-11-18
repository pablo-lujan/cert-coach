# Architecture audit — what this repo is, and how to own it

**Written:** 2026-11-13 · read-only survey · no files changed by this audit.
**Scope:** the whole checkout (8 cert workspaces, engine, web console, pi extension, tools, tests).
**Purpose:** explain every folder, name the load-bearing parts, and separate what must survive a
rewrite from what should be deleted.

---

## 0. Executive summary

Five things matter more than the rest.

1. **This repo is three products, not one.** A deterministic engine (`engine/`), a browser product
   (`web/`), and an agent product (`.pi/extensions/ + .pi/skills/`). They share one core module.
   Most confusion about the repo goes away once you see that split — and most of the waste comes
   from a *fourth*, accidental product nobody chose: the two self-contained HTML builders.
2. **The core is genuinely good.** `engine/core/cert-core.mjs` (817 lines) is the single owner of
   question selection, grading, Leitner boxes, readiness and retention. Everything else calls it.
   That is the part you should keep verbatim and build your project around.
3. **The worst code is the code that renders the product.** `build_coach.mjs` (964 lines) and
   `build_standalone.mjs` (431 lines) each embed a complete single-page app inside a JavaScript
   template literal. They have **zero unit tests**, and they already shipped a bug that rendered
   every exported coach blank. That is 1,395 lines — roughly a quarter of all hand-written code —
   in the one place with no safety net.
4. **The workspaces are the data, and they are schema-less.** Eight folders of 8 files each, with
   no JSON Schema, no migration path, and metrics written into prose that drifts (the AWS-CORE
   glossary still says "16 topics / 48 questions"; reality is 21 / 63).
5. **The good news: the cut is cheap.** About 1,400 lines, 5 MB of dead dumps, 438 MB of optional
   tooling, and 6+ single-use scripts can go without touching the study loop. Nothing that carries
   a verified answer or a learner's progress is at risk.

---

## 1. The three products (mental model)

```
                     ┌──────────────────────────────┐
                     │  engine/core/cert-core.mjs   │   THE CORE (817 lines)
                     │  select · grade · boxes ·    │   no HTTP, no DOM, no pi
                     │  readiness · retention       │
                     └───────┬──────────────┬───────┘
                             │              │
              ┌──────────────┘              └───────────────┐
              ▼                                             ▼
   ┌────────────────────┐                        ┌──────────────────────┐
   │  PRODUCT A · web    │                        │  PRODUCT B · agent   │
   │  web/server/*.mjs   │                        │  .pi/extensions/     │
   │  StudyLoop (state   │                        │  cert-coach.ts       │
   │  machine) + HTTP    │                        │  → cert_* tools      │
   │  web/public/*.js    │                        │  .pi/skills/*.md     │
   └─────────┬──────────┘                        └──────────────────────┘
             │
             ▼
   ┌────────────────────────────────┐        ┌─────────────────────────┐
   │  PRODUCT C (accidental) · files │        │  PRODUCT D · data       │
   │  build_coach.mjs  → dist/*.html │        │  <CERT>/  (8 folders)   │
   │  build_standalone.mjs           │        │  bank · dag · theory ·  │
   │  a THIRD reimplementation of    │        │  meta · progress        │
   │  selection + grading + exam     │        └─────────────────────────┘
   └────────────────────────────────┘
```

- **A and B both write `progress.json`** — but never at the same time: the web console takes a
  lock (`.cert-coach/web.lock`) for its cert, and `cert_ask` refuses to run while that lock lives.
  One grading surface per workspace is a deliberate invariant (rule 5 in `AGENTS.md`).
- **C is the outlier.** It duplicates A's logic instead of reusing it, and its output cannot be
  tested without opening a browser.

---

## 2. Folder-by-folder

### 2.1 Top level

| Path | Size | What it is | Verdict |
|---|---:|---|---|
| `engine/` | 436 K | The deterministic core + all scripts | **Keep** (split scripts) |
| `web/` | 5.7 M | Browser console: server, SPA, vendor, e2e | **Keep** (5.5 M is vendored mermaid) |
| `.pi/` | 438 M | pi extension + skills + prompts + visual tools | **Keep** the 4 TS/9 MD files; 438 M is optional `visual-tools/node_modules` (puppeteer/chromium) |
| `<CERT>/` ×8 | 0.7–102 M | One cert workspace each | **Keep** — this is your data |
| `tests/` | 208 K | 24 files, 160 tests | **Keep** |
| `sim/` | 1.1 M | Synthetic-learner harness + 16 historical runs | Keep `brain/referee/run`, archive `runs/` |
| `docs/` | 572 K | Style specs, research, script index, archive | Keep 5 files, move `archive/` out |
| `steward/` | 4 K | `baseline.json` for the structural guard | **Keep** (add `ledger.jsonl`, gitignored) |
| `dist/` | 8.5 M | 16 generated single-file coaches | **Delete** — gitignored, regenerate on demand |
| `_backups/` | 360 K | progress snapshots from the 2026-11-13 reset | Delete (gitignored) |
| `tmp/` | 1.8 M | handoff backup, two PL300 backups | Delete (gitignored) |
| `viz/` | 240 K | 4 rendered PNGs used in chat/logs | Keep or delete; historical |
| `node_modules/` | 173 M | 4 runtime deps + playwright/jsdom | Regenerable |
| `SAPC02/` | 4.6 M | **Stub**: `extractor.js` + `raw/` only. No meta, no bank | **Delete** — see F4 |
| `test-results/` | 0 | Playwright output dir | gitignored |

Top-level documents:

| File | Size | Owner |
|---|---:|---|
| `HANDOFF.md` | 226 K | Part 1 = live state (read this); Part 2 = append-only log of 127 entries |
| `AGENTS.md` | 13 K | Agent instructions (duplicates much of HANDOFF Part 1) |
| `README.md` | 28 K | Human-facing: quickstart, layout, caveats |
| `REVIEW.md` | 19 K | One-off material review |
| `AWS-DUMPS.md` | 15 K | Provenance of scraped banks |
| `EERO_PORT.md`, `BROWSER_CERT_CREATION.md` | 7 K / 4 K | Historical runbooks |
| `Start-Study.ps1`, `Start-CertCoach.ps1` | ~9 K | The two launchers (agent vs console) |

### 2.2 `engine/` — the deterministic core

| Path | Lines | Role |
|---|---:|---|
| `core/cert-core.mjs` | 817 | **The single source of behaviour.** 20 exports, listed in §4.2 |
| `core/text-repair.mjs` | 170 | Pure repairs for text a scraper destroyed (SQL whitespace, sentence boundaries) |
| `core/cert-core.d.ts` | — | Hand-written types for the core (no TS build) |
| `run-script.mjs` | 50 | Runs a whitelisted script without pi (used by `cert_run` and the package smoke) |
| `scripts/ingest.mjs` | 593 | raw → normalized `bank.json` (merge, clean, classify, dedupe) |
| `scripts/validate.mjs` | 266 | The gate: exit 1 on structural defects, warnings otherwise |
| `scripts/build_theory.mjs` | 87 | `dag.json` → `theory.md` scaffold |
| `scripts/verify_queue.mjs`, `apply_verification.mjs` | 158 | The verification pipeline (pending → confirmed/corrected/unverifiable) |
| `scripts/build_coach.mjs` | **964** | One self-contained HTML app — product C |
| `scripts/build_standalone.mjs` | **431** | A second one — product C |
| `scripts/steward.mjs` | 304 | Structural guard: baseline hashes, secrets, file length, orphans |
| `scripts/audit_material.mjs` | 113 | Read-only material review across all workspaces (`npm run audit`) |
| `scripts/scripts_index.mjs` | 165 | Generates `docs/SCRIPTS.md`; steward fails if stale |
| 8 dump-repair one-shots | ~700 | `repair_sql_text`, `stabilize_ids`, `salvage_examprepper`, `recompute_community_keys`, `import_embedded_bank`, `consolidate_overrides`, `mark_reviewed`, `apply_vision` |
| `extractor.js`, `examprepper-*.js` | ~1 400 | Browser-console scrapers (not part of the runtime) |

### 2.3 `web/` — the browser product

| Path | Lines | Role |
|---|---:|---|
| `server/main.mjs` | 243 | CLI, cert discovery, boot, signal handling, lock |
| `server/http.mjs` | 678 | Router + JSON API + static files + SSE (`/api/events`) |
| `server/loop.mjs` | **1 181** | StudyLoop: the state machine. Practice, mock, full exam, teach gate |
| `server/page-state.mjs` | 183 | Durable phase snapshot so a restart resumes mid-question |
| `server/chat.mjs`, `pi.mjs`, `rpc.mjs` | 575 | Optional teaching chat: spawns pi as a child, streams tokens |
| `server/assets.mjs` | 120 | Guarded image proxy (exhibit download) for the standalone path |
| `server/lock.mjs` | 89 | `.cert-coach/web.lock` — the one-grading-surface rule |
| `server/auth.mjs` | 73 | `?token=` for LAN binds |
| `server/provider-key.mjs` | 61 | Detects an API key so chat can be enabled or hidden |
| `public/app.js` | 466 | Boot + fetch + event stream + listener wiring (the only module that talks to the server) |
| `public/spa-*.js` ×12 | 2 065 | Pure-ish view modules, all reachable, no dead ones |
| `public/vendor/mermaid.min.js` | 4 330 | Vendored diagram renderer (5.5 M with maps) |
| `e2e/*.spec.mjs` ×6 | 948 | Playwright |

### 2.4 `.pi/` — the agent product

| Path | Lines | Role |
|---|---:|---|
| `extensions/cert-coach.ts` | 724 | Registers the 8 `cert_*` tools; imports the core |
| `extensions/quiz.ts` | 1 062 | Graded chat quiz (separate feature, also published) |
| `extensions/ask-user-question.ts` | 669 | Preference questions |
| `extensions/md-log.ts` | 443 | Markdown session mirror |
| `extensions/visual-tools/` | ~590 | Mermaid + SVG makers (needs the 438 M node_modules) |
| `skills/certification-coach/SKILL.md` | — | The protocol: bootstrap, resume, teach loop, quiz rules, readiness |
| `skills/battery-ingester`, `certification-researcher`, `teach`, `visualize` | — | Supporting skills |
| `prompts/*.md` ×3 | — | Subagent prompt templates |

### 2.5 `<CERT>/` — a workspace (the data)

Eight of them: `AWSCORE`, `SAPC03`, `SAAC03`, `CLFC02`, `DATABRICKSDA`, `DP600`, `DP700`, `PL300`.
Canonical shape:

```
<CERT>/
  cert_meta.json     schema 2 · domains + weights + sources + verified_at   ← the contract
  dag.json           schema · nodes[] {id, domain, title, type, deps, summary,
                     anchor, keywords, doc_url}                            ← the concept graph
  theory.md          56–400 K · one section per node, anchor === node id
  bank.json          BARE ARRAY of items (no wrapper)                      ← the questions
  progress.json      schema 2 · items{id → box, attempts, due, ewma}       ← learner state (gitignored)
  study_log.md       append-only session record                            (gitignored)
  overrides.json     optional md5 → node/domain manual corrections
  raw/               scraped dumps — never redistributed                   (gitignored)
  ingest_report.json what the last ingest did
```

Non-canonical extras, all of which are history rather than pipeline:

| Workspace | Extras |
|---|---|
| `AWSCORE` | `build_course.mjs` (271) + `source/` (the researched layer0/1a/1b) + `research/` — this workspace is **generated**, not ingested |
| `PL300` | 10 `add_*.mjs` authoring scripts, `legacy/`, `incoming/`, `questions.json`, `vision_assets/` (48 M), `verify_cards.md`, `authoring_queue.json` |
| `DP600` | `vision_cards.md`, `authoring_queue.json`, `questions.json`, `vision_assets/` (9.6 M) |
| `DP700` | `authoring/`, 4 verification batches, `README-BOOTSTRAP.md`, `REVIEW.md` |
| `SAPC03` | `prereqs/`, `labs/`, `STUDY_PATH.md`, `merge_research.mjs`, `verify_quotes.mjs` |

`AWSCORE` is the one that proves the pipeline is reusable: a whole workspace produced by one
script from three markdown + JSON source pairs.

---

## 3. The data model in one table

| File | Shape | Written by | Read by |
|---|---|---|---|
| `cert_meta.json` | `{schema:2, code, title, domains[{id,name,weight_min,weight_max,skills[],source}], exam, notes, verified_at}` | research phase | core (`domainWeights`), validate, audit |
| `dag.json` | `{schema, cert, generated_at, nodes[]}` | research / `build_course` | `build_theory`, `cert_theory`, SPA Path view |
| `theory.md` | markdown, `## <anchor>` headings | `build_theory` (or a manual DEEP_PASS) | `theorySection`, SPA |
| `bank.json` | **array** of `{id, md5, cert, domain, node, type, gradeable, stem, options[], answer[], explanation, assets[], source{kind,file}, verification{status,source_url,note,...}}` | `ingest` (+ authoring scripts) | core, everything |
| `progress.json` | `{schema:2, cert, items{id → {box, attempts, correct, wrong, streak, due, last_seen, confidence, ewma, lastCorrect}}}` | core `gradeAnswer` only | core, status |
| `overrides.json` | `{md5: node_id}` or `{md5: {domain}}` | a human | `ingest` |

**Four invariants the code depends on** (enforced by `validate.mjs`):

1. `id` = `q_` + md5 of the normalized stem → stable across ingests, so `progress.json` and
   `overrides.json` survive re-ingestion. This is the single best decision in the repo.
2. Only `verification.status ∈ {confirmed, corrected}` may be graded. `unverifiable` = study-only.
   `pending` = inventory, never a quiz item.
3. Each node belongs to exactly one domain; each item's `domain` must equal its node's domain.
4. `dag` must be acyclic and every node must reach a root unconditional truth.

---

## 4. Runtime flows

### 4.1 Browser console (product A)

```
browser ──SSE /api/events──► http.mjs ──► StudyLoop (loop.mjs)
   │  POST /api/answer                  │
   └────────────────────────────────────┴──► cert-core.gradeAnswer()
                                              │
                                              ├─► progress.json  (atomic write + backup)
                                              ├─► page-state JSON (.cert-coach/state/<CERT>.json)
                                              └─► study_log.md
```

`StudyLoop` never grades directly; it calls the core. Its job is *when*, not *what*: deadlines,
timeouts, the mock timer, the exam cursor, the "teach after N misses" gate.

### 4.2 Terminal agent (product B)

```
pi ──► cert-coach.ts tool ──► cert-core ──► progress.json
        cert_ask  = interactive ask + grade + commit (blocks on the learner)
        cert_next/cert_answer = the scripted pair (ticket-based, for mocks)
        cert_verify = writes the verification ledger
        cert_run = spawns a whitelisted engine script
```

The two products differ only in **who collects the answer** (an HTTP request vs the TUI). That is
why one core module is enough — and why a third implementation for the HTML export is waste.

### 4.3 Standalone export (product C) — the exception

`build_coach.mjs` writes an HTML string containing its own copy of selection, grading, exam and
path logic, and stores progress in `localStorage`. It re-implements what `cert-core` already does,
in a string, with no import and no test.

---

## 5. The gates (what stops you shipping nonsense)

| Gate | Command | Fails on |
|---|---|---|
| Tests | `npm test` | 160 tests + `steward --fast` |
| Material audit | `npm run audit` | exit 1 on a structural defect in any workspace |
| Invariants | `node engine/scripts/validate.mjs <CERT>` | errors; `--strict` promotes warnings |
| Steward | `node engine/scripts/steward.mjs` | baseline drift, secrets, files > max length, orphan scripts, stale `SCRIPTS.md` |
| Coverage gate | console Exam tab | locked below 80 % coverage |

`steward` is the most interesting design here: a **ratchet**. `steward/baseline.json` records the
current size of every file, so a file may shrink but not grow without an accepted entry. That is
how a solo project avoids slow rot — worth copying into any project you build.

---

## 6. Findings

Severity: **H** = fix before touching anything else, **M** = costs you every session, **L** = annoying.

> **Status (2026-11-13).** Fixed: **F1** (`build_standalone.mjs` deleted; `build_coach.mjs` is now a
> 182-line packer and the client lives in `export/coach/` as real files, driven by
> `tests/coach-export.test.mjs` — the emitted HTML was proved byte-identical to the old output),
> **F4** (deleted `SAPC02/`), **F5** (log split to `CHANGELOG.md`; counts now generated into
> `AGENTS.md` + each `CONTEXT.md` and gated by steward's `docs-drift`), **F6** (`engine/scripts` →
> `scripts/` + `tools/dump-repair/` + `tools/authoring/`), **F9** (rules exist only in `AGENTS.md`).
> Open: **F2** (conformance test still owed — the app is now *testable*, not yet *compared*),
> **F3, F7, F8, F10**. See `CHANGELOG.md` 128–130.

### F1 · H — A fourth product nobody chose: 1 395 untested lines that render the product

**FIXED 2026-11-13 (log 130).** `build_standalone.mjs` is deleted; `build_coach.mjs` is now a
182-line **packer** (~965 before) that assembles `export/coach/shell.html` + `app.css` + `app.js` +
`app-views.js`. The emitted HTML was proved **byte-identical** to the old output before anything
else changed, and `tests/coach-export.test.mjs` now builds the page, parses the data block back out
(63 verified items, 21 theory sections, every answer must be an option, every item must carry an
explanation) and boots it in jsdom to answer a real practice question.

The finding as originally recorded:

`build_coach.mjs` (964) + `build_standalone.mjs` (431) each embed a whole SPA in a template
literal. **No test imports either** (`grep build_coach tests/` → empty). They already shipped
`dist/*-coach.html` files that rendered blank (HANDOFF entry 125) — the fix was a self-check that
parses the emitted `<script>` at build time, which catches syntax errors but nothing semantic.
Two builders also overlap each other: `-coach` and `-standalone` differ mainly in feature set.
**Cost:** a third of your hand-written behaviour lives where you cannot unit-test it, and it
drifts from `cert-core` silently.
**Fix:** delete `build_standalone.mjs`. Rebuild `build_coach` as a **packer**, not an author: take
the verified bank + theory + `dag`, inline them into a data `<script>`, and serve *the same*
`web/public/spa-*.js` modules with a `localStorage` progress adapter. Same output, a third of the
code, one implementation of grading.

### F2 · H — Three implementations of the same rules
Selection/grading exists in (a) `cert-core.mjs`, (b) `loop.mjs`, (c) the HTML builders.
(b) is justified — it is a state machine, not a second opinion — but you must be able to prove it.
Today nothing asserts that `loop` and the builder agree with `core` on the same item.
**Fix:** one conformance test — feed the same item + answer to all surfaces, assert identical
verdict/box/ewma/due. Then delete (c).

### F3 · M — `loop.mjs` is four machines in one file (1 181 lines)
`start/_askNext/submit` (practice), `_nextMockQuestion/_finishMock` (mock), `examBegin/examNav/
examReview/examFinish` (exam), `_teachGateDecision` (pedagogy). They share fields, which is why
they grew together, but they are strung together and only one is active at a time.
**Fix:** extract `practice.mjs`, `mock.mjs`, `exam.mjs`, `teach-gate.mjs`, each taking the same
context object. `loop.mjs` becomes ~200 lines of dispatch + timers. Do it after F2, not before.

### F4 · M — Workspace drift: 11 folders, HANDOFF documents 8
`SAPC02/` contains only `extractor.js` and 4.6 MB of `raw/`. It has no `cert_meta.json`, no bank,
so `validate` cannot see it and no tool can use it. `DP700/` and `SAPC03/prereqs` are real but only
partly described. **Fix:** delete `SAPC02/` (4.6 MB, zero function), and make `npm run audit`
print the authoritative workspace list so prose cannot drift from it again.

### F5 · M — Documentation sprawl with three competing truths
`AGENTS.md`, `HANDOFF.md` Part 1, `README.md` §Status, each `<CERT>/CONTEXT.md`, and each
`<CERT>/GLOSSARY.md` all restate counts — and they disagree. Concrete: `AWSCORE/GLOSSARY.md` says
16 topics / 48 questions and lists `p0_1…p2_5`; the workspace has **21 nodes / 63 questions**
(`p0_7`, `p1_6`, `p1_7`, `p2_6`, `p2_7` were added 2026-11-09 and never recorded there).
`HANDOFF.md` is 226 K, of which Part 2 (the log) is ~200 K.
**Fix:** (a) move Part 2 to `CHANGELOG.md` — append-only belongs in a changelog, not a handoff;
(b) make counts **generated**: `audit_material --markdown` already computes them, so inject a
`<!-- STATUS:BEGIN -->…<!-- STATUS:END -->` block into `AGENTS.md` and each `CONTEXT.md`;
(c) add a steward check that fails when a `CONTEXT.md`/`GLOSSARY.md` count disagrees with
`bank.json`.

### F6 · M — `engine/scripts/` mixes runtime, pipeline and archaeology
28 files. `docs/SCRIPTS.md` already flags `refs: 0` for 6 of them; another ~8 have `refs: 1` and are
one-shots from a single repair session (`salvage_examprepper`, `repair_sql_text`,
`recompute_community_keys`, `import_embedded_bank`, `consolidate_overrides`, `apply_vision`,
`download_assets`, `shuffle_answers`). They are worth keeping — they encode hard-won knowledge
about destroyed dumps — but they are not part of the product.
**Fix:** three folders: `scripts/` (runtime + pipeline: ingest, validate, build_theory,
verify_queue, apply_verification, steward, audit), `tools/dump-repair/`, `tools/authoring/`
(the per-cert `add_*.mjs` scripts). Keep `SCRIPTS.md` as the index — it already does the
bookkeeping.

### F7 · M — No schema, no migration
`bank.json` is a bare array; `dag.json` and `progress.json` carry `schema: 2` but nothing reads a
schema file. There is no `migrate` step, so a schema bump means hand-editing eight workspaces.
**Fix:** `schemas/{cert_meta,dag,bank,progress}.schema.json` + a 60-line validator, and
`schema` on `bank.json` too (wrap it: `{schema, cert, items[]}` — a breaking change worth doing
once, in the same pass as F1).

### F8 · L — Disk: 438 MB of optional tooling, 102 MB in one workspace, 8.5 MB of build output
`.pi/extensions/visual-tools/node_modules` is puppeteer + mermaid-cli + chromium: 438 MB for the
`visualize` skill only. `PL300/` is 102 MB (`raw/` 49 M gitignored, `vision_assets/` 48 M tracked).
`dist/` holds 16 generated HTML files that are gitignored anyway.
**Fix:** `dist/` → delete, build on demand. `visual-tools` → drop to `optionalDependencies`, or
delete it from this repo and use the published `pi` extension. `PL300/vision_assets` → move to a
sibling asset folder or an object store if the repo is ever published.

### F9 · L — `AGENTS.md` and `HANDOFF.md` duplicate the same rules
Rule 1–7 in `AGENTS.md` and §2 "Rules that must not bend" in `HANDOFF.md` are the same list with
different wording. Two copies of the truth means one will be edited.
**Fix:** rules live in `AGENTS.md` only; `HANDOFF.md` links to it.

### F10 · L — Minor code smells
- `cert-core.d.ts` is hand-maintained next to the `.mjs`; nothing checks they agree.
- `bank.json` key order is `0..62` in AWSCORE (array) but the same file in PL300 is 1.7 MB — worth
  pretty-printing policy being explicit (`writeJsonAtomic` already gives a stable shape).
- `engine/examprepper.txt` is an untracked stray copy (already noted in HANDOFF 127).
- `tests/core.test.mjs` and `tests/exam.test.mjs` report `**missing purpose line**` in
  `SCRIPTS.md` — the generator's own gap.

### What is already right (do not "fix" these)

- **Content-hash ids.** `md5(normStem)` makes re-ingest safe and keeps learner state attached.
- **Verification ledger on the item**, not in a side file. `status` gates grading at the core, so
  no surface can grade an unverified answer.
- **One core, many surfaces**, with the two owners (extension / StudyLoop) separated by a lock file.
- **Atomic writes + automatic backup** before `progress.json` changes (`writeJsonAtomic`,
  `backupProgress`).
- **Steward as a ratchet**, plus `SCRIPTS.md` as a generated index.
- **The frontend is clean**: 12 modules, every one imported, no dead files, one module
  (`app.js`) that talks to the server.
- **Dumps are untracked, banks are tracked.** The redistribution boundary is enforced by
  `.gitignore`, which is exactly right for a shareable tool.

---

## 7. The cut — a concrete, ordered plan

Each step is independently shippable and leaves the study loop working.

| # | Step | Lines/Space removed | Risk |
|---|---|---:|---|
| 1 | Delete `SAPC02/`, `dist/`, `_backups/`, `tmp/`, `sim/runs/` | ~15 MB | none (all gitignored/generated) |
| 2 | Move `HANDOFF.md` Part 2 → `CHANGELOG.md`; `AGENTS.md` becomes the only rule list | −200 K prose | none |
| 3 | Split `engine/scripts` → `scripts/`, `tools/dump-repair/`, `tools/authoring/`; regenerate `SCRIPTS.md` | 0 | low (imports) |
| 4 | ~~Delete `build_standalone.mjs`; rebuild `build_coach.mjs` as a packer over `web/public`~~ — **done 2026-11-13**; the client went to `export/coach/` instead of reusing `web/public` (the export has no server, so its client is legitimately a smaller app; the shared part is the data and the honesty rules) | **−1 200** | done |
| 5 | Conformance test: `core` vs `loop` on the same item (verdict, box, due) | +60 | none |
| 6 | Split `loop.mjs` into practice / mock / exam / teach-gate | 0 (moved) | medium |
| 7 | Add `schemas/*.json` + validator; wrap `bank.json` with a schema field | +150 | medium (touches all 8) |
| 8 | Generate the status blocks in `AGENTS.md` + each `CONTEXT.md`; fix `AWSCORE/GLOSSARY.md` | 0 | none |

After step 4 the repo is roughly **30 % smaller in hand-written code** with no loss of behaviour,
and the only untested surface left is HTML text.

---

## 8. If you rebuild it as your own project

Keep the shape, change the packaging. The load-bearing ideas, in the order they matter:

1. **`core` is pure and synchronous.** Takes a cert object (meta + dag + bank + progress), returns
   decisions. No I/O inside. That is why the web server, the CLI and the tests can share it.
2. **The item carries its own evidence.** `verification.{status, source_url, note, reviewed_by}` on
   every question. "Can I grade this?" is a property of the item, not of a config.
3. **Stable ids from content.** Re-ingest is a merge, never a migration.
4. **Data is a folder, not a database.** `cert_meta / dag / theory / bank / progress` — a workspace
   you can copy to another PC, zip, diff and review. (`README.md` §"Move your own workspace" already
   documents this and it is the project's best feature.)
5. **Two surfaces, one owner.** A lock file is a crude but complete solution to double-writing
   learner state. If you productise this, replace the lock with a single local daemon that owns
   `progress.json` and let both surfaces be clients.
6. **A ratchet instead of discipline.** `steward/baseline.json` turns "keep files small" from a
   resolution into a failing test.

A target layout for "my own project" would be:

```
packages/core/          cert-core, text-repair, schemas/     (0 deps, 100 % pure)
packages/pipeline/      ingest, validate, verify, build_theory, steward
packages/export/        one packer: static assets + data → single HTML
packages/server/        http, loop (split), page-state, lock
packages/web/           spa-*.js, styles.css
packages/agent/         cert-coach extension + skills
workspaces/<CERT>/      cert_meta, dag, theory, bank, progress   ← user data, never code
tools/                  dump-repair, authoring one-shots
```

The one thing worth *changing* as you own it: today each workspace holds its own authoring
scripts (`PL300/add_*.mjs`, `AWSCORE/build_course.mjs`). Those are code in a data folder. Moving
them under `tools/` with the workspace name as an argument makes the "workspaces are data" promise
true and lets you ship a clean template.

---

## 9. Reading order for a new contributor

1. `README.md` §Status + §Layout (10 min) — what it is.
2. `engine/core/cert-core.mjs` (30 min) — read `computeReadiness`, `evaluateAnswer`, `gradeAnswer`,
   `selectQuestion`. Everything else is plumbing around these four.
3. `engine/scripts/validate.mjs` — the invariant list, in executable form.
4. `web/server/loop.mjs` §`start`/`submit`/`_askNext` (20 min) — how a phase moves.
5. `.pi/skills/certification-coach/SKILL.md` — the pedagogy contract the code serves.
6. `<CERT>/cert_meta.json` + one `bank.json` item + its `progress.json` entry — the data model.
