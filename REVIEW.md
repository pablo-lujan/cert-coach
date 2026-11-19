# Certification Coach — Full Project Review

Date: 2026-10-26 · Reviewer: coding agent · Scope: whole repo, measured against the stated objective.

---

## 0. The objective (restated in your words)

> Pass certifications using a learning system, as software with **understandable code and simple design**. Sources: **question dumps**, **official sources** for theory, and **community-gathered info**, to **maximize approval odds for any certification** — especially **Databricks, Microsoft, and AWS**.

Everything below is scored against that sentence. The verdict up front:

> **The engine and the learning loop are a strong, honest match to the objective. The system is Microsoft-only today, the dump pipeline is source-specific, and the "simple design" bar is met at the core but stretched by the TUI extensions and the browser SPA.**

---

## 1. What the project is (measured)

Published on npm as `cert-coach-web@0.1.1` (verified live: `dist-tags.latest = 0.1.1`; the published tarball was downloaded and inspected — 65 files, spa-render/spa-logic included, no jsdom). **~13k LOC** total (core 898 · scripts 1,773 · plugin 4,259 · web 3,816 · tests 2,076). The SPA is 11 unbundled ES modules: `app.js` is 219 lines of wiring, and the study cards, chat, views, store and markdown renderer are their own files.

Five layers:

| Layer | Files | LOC | Role | Understandable? |
|---|---|---:|---|---|
| **Core engine** | `engine/core/cert-core.mjs` (+ `run-script`, `extractor`) | 898 | Selection, grading, Leitner, readiness, theory cards. **Zero deps in core.** | ✅ very |
| **Engine scripts** | `engine/scripts/*.mjs` | 1,773 | ingest, validate, verify-queue, theory, gap-queue, verification, export | 🟡 mostly, `ingest` is dense |
| **pi plugin** | `.pi/skills/` + `extensions/` + `prompts/` | 4,259 | The brain (skills 673), interactive tools (ext 3,478), delegation prompts (108) | 🟡 skills ✅, extensions large |
| **Web console** | `web/server/` (2,372) + `web/public/` (2,237) | 4,609 | Server-owned study loop + SPA (Study/Path/Dashboard/Theory/Logs/chat) | 🟠 the SPA is the heaviest part |
| **Tests** | `tests/*.mjs` | 1,513 | 67 deterministic tests (incl. SPA logic + ingest) | ✅ |
| **Data** | `DP600/`, `PL300/` | — | cert_meta, dag, bank, theory, progress, raw dumps, vision_assets | n/a (data) |

Distribution is three-tier: **public** npm (no banks) · **internal** (data as-is via `export_private.ps1`) · **owner-only** (`progress.json`, keys).

---

## 2. How the implementation serves the objective

### 2.1 "Maximize approval odds" — this is the strongest part

The design is genuinely built to *pass*, not to feel productive:

| Mechanism | Where | What it does |
|---|---|---|
| **Docs-verified-only grading** | `isVerified()` (`cert-core.mjs`) | Only `confirmed`/`corrected` answers are graded. A dump answer is invisible until a human/agent checks it against an official source. **This is the core trust mechanism.** |
| **Blueprint weighting** | `domainWeights()`, `computeReadiness()` | Readiness is weighted by the official domain percentages, not raw counts. |
| **Explicit ready gate** | `computeReadiness()` | `ready` = weighted last-answer accuracy **≥ 85%** **and** gradeable coverage **≥ 80%**. You can't "feel ready" while ignoring half the bank. |
| **Probe-first calibration** | `selectQuestion(mode:"probe")` | Diagnostic targets *unseen* items, weighted by domain — finds the edge before teaching. Capped at 20 (loop config). |
| **Spaced retrieval** | `gradeAnswer()` Leitner boxes 1–3 | Wrong → box 1 (tomorrow). Correct → box 2/3 with 3/14/30-day intervals; **confidence 1 shrinks the interval** ("right but fragile" stays in review). |
| **Drill the gaps** | `selectQuestion(mode:"drill")` | Prefers box-1 and due box-2 items. |
| **Teach on miss** | `assertQuizSurface` + teach gate in `loop.mjs` | A miss can pause and drill the specific node instead of moving on. |
| **Timed mock** | `StudyLoop` mock mode | 10/20/65 Qs, untimed/90/130 min, feedback withheld to the end, **never touches progress**. |
| **Answer never leaks** | `toCard()` + `/api/state` sanitization | The card sent to the browser omits the answer key; tests assert this. |

**Verdict:** the learning loop + trust boundary is a real, defensible answer to "maximize approval odds." This is the part to protect.

### 2.2 "Three source types" — partially explicit

| Source | How it enters | Explicit in the model? |
|---|---|---|
| **Question dumps** | `raw/*.json|html` → `ingest.mjs` → bank items | 🔴 `source.kind` is hardcoded `"freecram"` for **every** item (even the ones we authored) and `source.file` is the merged file list — per-item provenance is lost |
| **Official sources (theory)** | researcher skill + `web_fetch` → `theory.md`, `dag.json`, `cert_meta.json`; `cert_verify` records `source_url` per item | ✅ every node has `doc_url`; every verified item has `source_url` |
| **Community info** | dumps (community-made) + `gaps.md`/`authoring_queue.json` + community blueprint re-checks in `cert_meta.research.community_sources` | 🟠 **implicit** — community data is not tagged or weighted differently from official |

**Gap:** the model cannot tell a community dump row from an authored row from an official check — `source.kind` is literally `"freecram"` on all 351 items, and `source.file` is the same merged string on all of them. The only provenance is `verification.source_url` (official check) and `reviewed_by` (human pass). For maximizing odds this matters: a community answer is a *hypothesis*, an official source is *truth*. The system enforces this at grading time (`verification.status`) but loses it at the data layer — a lightweight `source.origin` (`dump` | `generated` | `official`) + `source.url` would make it visible and auditable.

### 2.3 "Understandable code + simple design" — met at the core, strained elsewhere

- **Core is excellent:** one file, no deps, single progress writer (`gradeAnswer`), pure `evaluateAnswer`, atomic writes, sanitized cards. A reader can understand the whole learning model in 15 minutes.
- **The scripts are mostly simple** and single-purpose (`validate`, `verify_queue`, `apply_verification`, `consolidate_overrides`, `mark_reviewed`). `ingest.mjs` (459 lines) is the exception — it merges multiple sources, classifies, dedupes, and preserves the ledger; it is the densest, least-tested file.
- **The TUI extensions are large** (`quiz.ts` 1,062, `ask-user-question.ts` 669). This is *feature* size (custom TUI, shuffle, multi-select, note field, "I don't know"), not dead code — we verified. It is not "simple," but it is contained.
- **The SPA is the heaviest layer** (`app.js` 1,155 + `styles.css` 486 + `index.html` 195 + preview; + vendor Mermaid 5.5 MB). If "simple design" is a pillar, the browser app is the part that most strains it. The TUI is the lean path.

---

## 3. What the tests actually check (67 tests)

Grouped by area:

| Area | # | Coverage notes |
|---|---:|---|
| **Core correctness** | ~14 | `isVerified` accepts confirmed/corrected; `selectQuestion` modes + domain/node + exclude; `gradeAnswer` idempotent by answerId; Leitner transitions; multi-select set equality; single-select rejects multiples; `computeReadiness` read-only; `evaluateAnswer` pure; `toCard` strips answer; image resolution; theory extraction. |
| **Loop state machine** | ~11 | start→question→submit→feedback→next; serialized submits commit once; stale run/rev/qid rejected; restart from each phase; no answer/next files; teach gate; probe stops at 20; answer timeout; surface lock. |
| **HTTP + security** | ~13 | 5 & 10-question flows; assets; stale runId; stop/start; create-cert endpoint; token/cookie auth; security headers; path traversal blocked; remote-proxy blocks loopback/private; cross-site POST rejected; SSE sanitized; dashboard/theory/dag/log answer-free; bootstrap exposes no bank/key. |
| **Chat bridge** | ~4 | streams deltas + tool cards + final + history; no-CLI error; HTTP chat prompt/history/health/SSE; chat unavailable. |
| **Mock** | ~2 | never mutates progress; time limit ends run. |
| **SPA logic** | 2 | `safeHttpUrl` accepts only http(s) (rejects `javascript:`/`data:`/`file:`/relative — the XSS guard), `imageSrc` proxies remote and passes local `/assets`. Extracted to `web/public/spa-logic.js`. |
| **Ingest pipeline** | 7 | real `ingest.mjs` on temp fixtures: option-prefix normalization, answer preservation, classification, duplicate-stem marking, interactive quarantine, multi-select, verification-ledger preservation on re-ingest, overrides (node / exclude / distinct), progress seeding without reset. |
| **Validation gate** | 5 | real `validate.mjs`: a valid workspace exits 0; weight-sum, duplicate id, node-not-in-dag, and missing-file errors exit 1. |

**What is NOT unit-tested (important):**

1. **`ingest.mjs`** — now covered by `tests/ingest.test.mjs` (7 integration tests on temp fixtures): option normalization, answer preservation, classification, duplicate-stem marking, interactive quarantine, multi-select, verification-ledger preservation, overrides (node/exclude/distinct), progress seeding.
2. **`validate.mjs`** — now covered by `tests/validate.test.mjs` (5 tests): valid workspace exits 0; weight-sum, duplicate id, node-not-in-dag, and missing-file errors exit 1.
3. **The pi extensions** (`cert-coach.ts`, `quiz.ts`, `ask-user-question.ts`, `md-log.ts`) — no tests; the `cert_*` tools are only exercised in the TUI.
4. **The SPA** (`app.js`) — the pure logic (`safeHttpUrl`, `imageSrc`) is now unit-tested in `tests/spa.test.mjs` via `web/public/spa-logic.js`; the DOM/glue and flows are covered by Playwright (`web/e2e/study.spec.mjs`), which needs Chrome + a real pi.
5. **"Is the answer correct"** — by design, not a code test; it's the human/agent verification pass.

**Test honesty:** the 53 are strong on regressions in core/loop/HTTP, the ingest pipeline, and SPA logic; the *TUI extensions* remain smoke-level (no unit tests). Real-model E2E exists (`web/e2e/real-chat.spec.mjs`) and passed, but needs `CERT_COACH_REAL_PI`.

---

## 4. Fit to "any certification (Databricks, Microsoft, AWS)"

**The architecture is cert-agnostic** — a cert is just a folder with `cert_meta.json`, `dag.json`, `bank.json`, `progress.json`, `theory.md`. Nothing in `core`/`loop`/`http` is Microsoft-specific.

**But the *intake* is Microsoft-only today:**

| Requirement | State |
|---|---|
| Databricks / AWS workspaces | 🟢 Databricks DA **fully ready 2026-10-26**: dump ingested, verified, and gap-filled — 106 items, 91 gradeable, all answer-verified, 0 pending, all 36 nodes used; AWS SAP-C03 bootstrapped, dump not ingested |
| Dump extractor | 🟠 `engine/freecram-extractor.js` is **Freecram-specific** (freecram, Microsoft *and* AWS exam pages; it auto-detects the code and covers the AWS codes that the old per-cert copies mislabelled) |
| Official study guides for Databricks/AWS | 🟠 researcher skill is generic (`web_fetch` the study guide) but no per-vendor source list |
| Dump formats | 🟠 `ingest` handles JSON/Freecram HTML; Databricks/AWS dumps come from different sites/formats and aren't mapped |
| Community blueprint re-checks | 🟠 done per-cert manually; not a reusable vendor source map |

**This is the single biggest gap vs. your stated objective.** The learning loop doesn't care what the cert is; the *acquisition* pipeline is Microsoft-shaped.

---

## 5. Risks / weaknesses (ranked)

1. **Ingest is the trust weak point.** Everything downstream depends on `ingest` producing a clean, correctly-classified, answer-preserving bank. It has no unit tests and the most conditional logic. A silent mis-merge or mis-classification would survive to the grader.
2. **Verification is the throughput bottleneck.** Only verified answers are graded — correct by design, but the per-bank docs pass is manual/agent effort. For a new cert this is the long pole.
3. **Databricks/AWS intake missing** (see §4).
4. **"Community vs official" is not first-class** in the data model (see §2.2).
5. **Simplicity drift at the edges** — the TUI extensions are still large; a newcomer's understanding cost is concentrated there. The SPA was split into 11 ES modules (2026-10-26) so `app.js` is now 219 lines of wiring instead of 1,042 lines of everything.
6. **Session-lifetime context** — ~~the teaching chat accumulates context in one pi session; small-context free models hit "context too big".~~ **Fixed 2026-10-26**: `ChatBridge` rotates the pi session after `maxTurns` (default 12, `CERT_COACH_CHAT_MAX_TURNS`) and injects a bounded recap of earlier learner turns into the fresh session; a real context-overflow exit mid-session is detected and compacted the same way instead of dead-ending the chat. Guarded by 2 tests in `tests/chat.test.mjs`.
7. **Single-user, local-only** — fine for your goal, but it's not multi-tenant and has no cloud sync.

---

## 6. What I would change / add (prioritized)

### P0 — Serve the stated objective (Databricks + AWS done 2026-10-26)
- **Databricks DA — dump ingested, verified, gap-filled**: `DATABRICKSDA/` — `cert_meta` (9 domains 11/8/5/20/15/16/12/5/8), **36-node DAG (all used)** with a hands-on `lab` per node, theory (all anchors), thin-bank gate `minCoverage: 0.5`, **45/90 mock**. Dump ingested 2026-10-26 then verified: **106 items, 91 gradeable, 88 confirmed · 3 corrected · 15 unverifiable, 0 pending, 0 unmapped**; +22 authored doc-grounded items closed the thin domains (genie 3→9, importing 2→7, dashboards 9→13, analyzing 5→9) and covered the last 3 empty nodes. Remaining: 10 medium-confidence items; full bank needs a paid account.
- **AWS SAP-C03 — done**: `SAPC03/` bootstrap — `cert_meta` (4 domains **26/29/25/20**, fetched + verified 2026-10-26; 180 min, **75 delivered = 65 scored + 10 unscored**, pass 750/1000, $300), 31-node DAG with a hands-on AWS `lab` per node, theory (all anchors), **20 doc-verified scenario questions**, thin-bank gate `minCoverage: 0.5`. `validate` PASS. Remaining: ingest a dump, verify/deepen. ⚠️ SAP-C03 last test day **2026-11-16**; SAP-C03 registration opens **2026-10-27** — confirm the booked version.
- **Generic intake strategy**: extract the "dump → JSON bank" contract from the Freecram extractor so each vendor can have its own small extractor (Databricks docs/community, AWS exam dumps) that emits the **same** `{ cert, examVersion, questions[] }` shape. `ingest` already consumes that contract.
- **Vendor source map**: a small `vendors.json` (or per-cert `cert_meta.sources`) listing the official study-guide URL + known dump sources per vendor, so the researcher skill has a starting point for any cert.
- **Prove it end-to-end on one non-Microsoft cert** (a Databricks or AWS exam) with a tiny bank + verified answers, to validate the cert-agnostic claim.

### P1a — Harden the SPA (done 2026-10-26)
- Extracted the DOM-free, security-relevant helpers (`safeHttpUrl`, `imageSrc`) into `web/public/spa-logic.js`; wired the `/spa-logic.js` route; added `tests/spa.test.mjs` (2 tests) to `npm test`. Playwright already covers study/feedback/next/Path/chat/tool-cards/Mermaid/cert-switch/mock/layouts. **jsdom tests done (2026-10-26)**: extracted `inlineNodes`/`markdownFragment` to `web/public/spa-render.js` + `tests/spa-render.test.mjs` (5 tests: headings/lists/quotes, fenced code + mermaid class, http-only links, raw-HTML-as-text).

### P1b — De-risk the pipeline (done 2026-10-26)
- **`ingest.mjs`**: `tests/ingest.test.mjs` (7 tests) — option normalization, answer preservation, classification, duplicate-stem marking, interactive quarantine, multi-select, verification-ledger preservation, overrides (node/exclude/distinct), progress seeding.
- **`validate.mjs`**: `tests/validate.test.mjs` (5 tests) — valid workspace exits 0; weight-sum / duplicate id / node-not-in-dag / missing file exit 1. Suite is now **67 tests**.

### P2 — Make "three sources" explicit at the data layer
- Replace the hardcoded `source.kind = "freecram"` with a real per-item origin: `dump` | `generated` | `official`. Add `source.url` for the official reference (complements `verification.source_url`). Surface it in `toCard`/audit so an unverified community answer is visibly a hypothesis and an official-verified one is clearly trusted.

### P3 — Protect the simplicity you value
- Decide the canonical surface: **TUI (lean) vs SPA (heavy)**. If the SPA is the product, that's fine — but treat `web/public/app.js` as the file to keep simple, and consider moving the SPA to a lighter framework or splitting it.
- Keep `.pi/extensions` as-is (real features); only revisit if you'll maintain them long-term.

### P4 — Verification throughput
- A `/verify` flow or a batched `verify_queue` → `apply_verification` loop that makes the docs pass fast, because it is the real bottleneck to "more certs."

### Coverage levers (raise the gradeable denominator directly)
- **Vision pass on quarantined interactive items**: **38** DP-600 + **78** PL-300 items are non-gradeable because they need an exhibit/code image reconstructed. Recovering them grows the gradeable bank — exactly what the ≥ 80% coverage gate measures.
- **Full-page extraction**: both banks are the free half (21/43, 47/95 pages); a paid source account + `MAX_PAGES` completes them.
- **`audit_answers.mjs`** (underused): compares each stored answer with what its own explanation claims and surfaces contradictions — the exact class of bug we hit twice (Python visual A→C, join A→B). Run it on every new bank before the docs pass.

### Optional (already scoped, not blockers)
- Chat-history cap for small-context free models.

---

## 7. Open questions for our joint review

1. **Which cert is next** — a Databricks or AWS one? That determines whether P0 is a new extractor, a new source map, or both.
2. **Is the SPA the product, or the TUI?** This decides where "simple design" must be enforced.
3. **How much verification effort per cert are you willing to spend?** If low, P4 (throughput) jumps in priority.
4. **Do you want community-vs-official visible** in the UI? (P2)
5. **Is "local, single-user" the final shape**, or do you want multi-cert dashboards / cloud sync later?

---

## 8. Bottom line

- **Learning engine + trust model:** genuinely good, simple, and aligned to "pass the exam." Protect it.
- **Code understandability:** excellent at the core, acceptable in scripts, strained by the SPA/TUI size.
- **Sources:** dumps + official + community are all *present*, but community-vs-official is implicit.
- **Vendor coverage:** the design is cert-agnostic, but only Microsoft is actually wired. **This is the top gap.**
- **Test health:** 44 green, strong on core/loop/HTTP, thin on ingest/TUI/SPA.
- **Distribution:** published and three-tiered; no banks leak.
