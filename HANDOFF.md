# Cert Coach — Handoff

One file, two parts, **two different lifecycles**.

- **Part 1 — current state.** Rewritten in place. If it disagrees with Part 2, Part 1 wins.
- **Part 2 — log.** Append-only. Never edit a past entry; add a new numbered one at the end.

They live together so there is one file to open, and stay separate sections because
history you are allowed to rewrite is not history. (Merged 2026-10-27 from the old
HANDOFF/HANDSOFF pair: one was the state sheet, the other the log.)

Last verified: **2026-11-03** · 123 tests · steward clean · all four certs `validate` PASS ·
`cert-coach-web@0.1.2` on npm · 15 sim runs · PL-300 375 answer-verified · 0 gradeable pending ·
38 real-exam hotspot items recovered from the simulator (authentic screenshots + keys; all 38 doc-confirmed) ·
hot-area + active-screen authored (Power BI UI mockups) · case-study exhibits inlined into scenario tabs.
Workspace: `C:\palujan\files\projects\10_projects\cert-coach`.

---

# Part 1 — Current state

## 1. What this is

A local certification coach. It turns a verified question bank + an official-docs
DAG into a study loop, and it is honest about what it does not know.

- **Product**: `web/` — a study console (Study, **Exam**, Path, Dashboard, Theory, Logs, optional chat)
  backed by a server-owned loop, plus a TUI/agent layer in `.pi/`.
- **Deterministic core**: `engine/` — ingest, validate, verify, readiness, Leitner boxes.
- **Published**: `cert-coach-web@0.1.2` on npm, **code only** (banks never ship).
- **Portable**: `npx cert-coach-web --cert <CODE>`.

Four certifications are live:

| Cert | Items | Gradeable + verified | verified ledger | DAG nodes | Readiness now |
|---|---:|---:|---|---:|---|
| `DP600` | 124 | 117 | 112 confirmed · 5 corrected · 7 unverifiable | 38 | 0.212 (cov 0.581) |
| `PL300` | 532 | 375 | 370 confirmed · 5 corrected · 157 unverifiable · 0 pending | 27 | 0.000 (clean) |
| `DATABRICKSDA` | 106 | 91 | 88 confirmed · 3 corrected · 15 unverifiable | 36 | not started |
| `SAPC03` | 111 | 110 | 110 confirmed · 1 unverifiable | 21 | 0.488 (cov 0.13) — floor, see `SAPC03/CONTEXT.md` |

The DP600 numbers above are **contaminated**: they come from clicking through
the UI to test it, not from studying. PL300's `progress.json` was re-seeded (0 attempts),
so its readiness is clean at 0.000. `npm run reset -- <CERT> --apply` clears a cert
(dry run by default, backs up to `_backups/`). `DATABRICKSDA`, `PL300` and `SAPC03` are clean.

---

## 2. The rules that must not bend

1. **Official docs are truth; dumps are signal.** Only `verification.status = confirmed | corrected` is graded. `unverifiable` = study-only.
2. **Never read `bank.json` to answer a question** during a study session. `cert_ask` asks the user through the UI.
3. **Never answer for the learner.** One question, stop, wait.
4. **`progress.json` has one owner**: the extension in the TUI, `StudyLoop` in the web console. Never hand-edit it.
5. **Never reset real progress.** Simulations and tests work on copies.
6. **Verify before asserting.** Two facts changed mid-project because someone re-fetched the source: SAP-C02 retires 2026-11-16 (owner chose SAP-C03, whose guide restructures the exam to five domains and a 720 pass mark), and 75 exam questions = **65 scored + 10 unscored**, not 75 scored.

---

## 3. How to run everything

```bash
npm test                     # 114 tests + steward --fast (index, paths, secrets)
npm run test:e2e:playwright  # 4 browser E2E (1 real-model spec skipped)
npm run test:colleague       # keyless install → study session, end to end
npm run test:package         # pack, install, exercise every script
```

```bash
# study console (opens a token URL; loopback only)
node web/bin/cert-coach-web.mjs --cert DATABRICKSDA --workspace . --no-open

# operator scripts
npm run reset -- DP600 --apply        # clear a cert's attempts (dry run without --apply)
npm run index                         # regenerate docs/SCRIPTS.md
npm run steward                       # full Tier-1 audit
npm run steward -- --seed             # freeze today's state as the accepted baseline
npm run steward -- --selftest         # prove each detector fires on a planted defect
npm run steward -- --selftest

# simulation (no model, no network, no cost)
npm run sim:b                         # persona B, 60 learners
node sim/run.mjs --persona b --learn 0.40 --seeds 20 --questions 80 --sessions 3
```

**No API key is needed to study.** Chat is the only key-gated feature; without a key
the console says so and everything else works (`web/server/provider-key.mjs`).

---

First-run model setup (optional — chat only, study never needs a key):

```bash
node engine/scripts/configure-openrouter.mjs --key sk-or-v1-...   # free OpenRouter key
```

`pi` is auto-installed on first run if missing (bundled npm dependency; the server
runs the install and retries).

## 4. Distribution — three tiers

| Tier | Contents | Command |
|---|---|---|
| **Public** | `.pi/` + `engine/` + `web/` + docs (**no banks**) | `npm pack` → `cert-coach-web-0.1.2.tgz`, 73 files |
| **Internal** | public + docs + sim + steward + all four cert workspaces (raw + vision_assets) | `powershell -File engine/scripts/export_private.ps1 -Out <path>.zip` → 1575 entries, 96 MB, progress reset |
| **Owner-only** | `progress.json` (reset on export unless `-KeepProgress`), `.cert-coach/`, keys | never |

The internal export is shareable inside the organisation (it contains the banks). It
asserts that `AGENTS.md` landed in staging and aborts otherwise, because a silent empty
archive is worse than a failed export. Verify an archive with: entry count, zero
backslashes in entry names, `progress.json` present-but-reset in all four certs, and no
`.cert-coach/`, `node_modules/`, `sim/runs/`, `tmp/`.

Npm returns `PUT 202` and the registry lags ~2.5 min; poll
`registry.npmjs.org/cert-coach-web/<version>` before concluding a publish failed.
Banks and raw dumps must never enter the public package.

## 5. The four agents, and the one lesson that unifies them

Each is trustworthy only as far as the **oracle** it can check itself against:

| Agent | Oracle | May claim |
|---|---|---|
| **coach** (`StudyLoop`) | none | an estimate; unproven against humans |
| **sim** (`sim/`) | latent ground truth **we authored** | internal consistency only |
| **verifier** (`cert_verify`, `verify_queue`) | official docs + quoted evidence | truth by citation; canary-tested |
| **steward** (`engine/scripts/steward.mjs`) | none — manufactured as a frozen baseline | non-regression, not quality |

Corollary used throughout: **a detector that has never been shown to fire is a detector
you do not have.** The verifier has planted wrong answers; the steward has `--selftest`.

---

## 6. Simulation: what it found (and what it cannot say)

Persona B = Databricks analyst with Spark/SQL/PySpark background. Answers come from a
BKT-shaped cognitive model (`sim/brain.mjs`), a referee that owns the answer key turns
intent into an option (`sim/referee.mjs`), and **0 LLM calls** are made — so 14,400
graded answers cost €0 and ~33 min.

| Run | Bias (coach − truth) | MAE | Coverage | Reached gate | Truth at gate |
|---|---:|---:|---:|---:|---:|
| 100 q/learner | −0.033 | 0.066 | 0.638 | 0/60 | — |
| 240 q/learner (learn 0.13) | −0.038 | 0.045 | 0.882 | 0/60 | — |
| learn 0.25 | −0.058 | 0.060 | 0.891 | 0/20 | — |
| learn 0.40, **before fix** | −0.060 | 0.065 | 0.876 | 3/20 | 0.819 |
| learn 0.40, coverage fix | −0.038 | 0.051 | 0.883 | 4/20 | 0.823 |
| learn 0.40, **recency + Wilson gate** | −0.035 | **0.065** (vs seen) | 0.88 | **0/20** | none false |
| learn 0.55 (two samples) | −0.050 | 0.060 (vs seen) | ~0.87 | **1/20 each** | 0.836 / 0.847 |
| learn 0.70 | −0.065 | 0.069 (vs seen) | 0.882 | **1/20** | 0.833 |

### What the gate does vs bank size (measured, 20k trials each)

| bank size N | false-ready, point estimate | **false-ready, Wilson gate (shipped)** | **announced, true 0.90 learner** |
|---:|---:|---:|---:|
| 20 | 32.8% | **0.66%** | **12.1%** |
| 40 | 19.1% | 1.46% | 42.2% |
| 60 | 11.9% | 0.42% | 43.8% |
| 91 | 4.5% | **0.22%** | **57.2%** |

**The mistake I nearly shipped into this doc:** "a 20-item bank gives a false ready 32% of the time, so we need N >= 60." That is true of a *point-estimate* gate and false of the gate we actually built — the Wilson bound holds false-ready at or below 1.5% at every bank size. Thin banks are therefore **not** a safety problem. They are a **sensitivity** problem: a genuinely capable learner on a 20-item bank is told "ready" only 12% of the time, and even a 91-item bank announces a true-0.90 learner 57% of the time. The gate errs toward silence, which is the safe direction, but a coach that never says ready is a coach whose most valuable sentence is unavailable.

Two things this established:

1. **The learning-rate sweep was necessary.** At the authored `learn=0.13` the gate
   looked unreachable; at 0.40 it is reached. With one fixed learner family, *product
   behaviour* and *prior choice* are indistinguishable — you must perturb the prior.
2. **Readiness charged coverage twice.** It divided by the weight of *all* domains, so an
   unvisited domain scored 0% accuracy. Normalising over covered domains cut low-coverage
   bias from −0.109 to −0.029 and MAE by 21%.

Simulation **cannot** say a human who reads 85% will pass. Ground truth is a model we
wrote; there is no real-human anchor (the only candidate data was random clicking).

---

## 7. Knowingly unfinished

| # | Open item | Why it matters | Next step |
|---|---|---|---|
| 1 | Residual **−0.055 bias** (vs seen items) | down from −0.078; still worst at 40%+ coverage | items frozen at their first observation need a per-node state estimate, not per-item |
| 2 | Gate **sensitivity is too low**: 12% at N=20, 57% at N=91 for a true-0.90 learner; still ~1 pt early when it does fire | safe-but-silent: strong learners never hear "ready", so the most valuable sentence is mostly unavailable | **persistence** (K consecutive crossings), not a higher bar. Acceptance test = the two columns above: false-ready stays <=1.5% while announced-sensitivity rises |
| 3 | `purpose` / `size` / `fn-size` / `orphan` **do not block** | `quiz.ts` is 1,063 lines; the legibility checks only advise | agree to promote, then re-seed the baseline |
| 4 | **Steward ledger has no writer** | dispositions are read but never recorded, so `wontfix` cannot stick | add `steward/mark.mjs` |
| 5 | Personas **A (PL300)** and **C (SAPC03)** unbuilt | the dense/medium/thin comparison does not exist yet | C first: 20 items is where sensitivity collapses (see §6) |
| 5b | **No learning-gain experiment** | the sim measures whether the *number* is honest, never whether the *policy* teaches faster | A/B the real `selectQuestion` against random selection, endpoint = mastery after K sessions, 0 LLM calls. Caveat: the learner model is ours, so it can reject a bad policy, not prove a good one |
| 6 | ~~SAP-C03 blueprint unverified~~ **done** | the C03 guide was fetched 2026-11-04: five domains 25/25/15/15/20, pass 720; workspace converted from C02 (DAG rebuilt to 21 tasks, 20 questions re-mapped) | deepen theory per task + per-node labs; ingest a dump |
| 7 | 10 medium-confidence Databricks items | usable, not doc-backed crisply | targeted docs pass |
| 8 | **Bulk status changes mis-classify** | marking 46 blocked items `unverifiable` also swept a correctable one (`q_078b3ab4`); it was caught and re-verified, but the pattern will recur | after any bulk `apply_verification`, re-check the counts and spot-check items whose stem matched the exclusion rule |
| 9 | ~~Exam interactive types: hot-area + active-screen unauthored~~ **done** | hot-area + active-screen are full question types (schema, validation, grading, rendering, exam nav); 5 authored as Power BI UI mockups, plus **38 real-exam hotspot items recovered from the simulator** (authentic screenshots + keys, all 38 doc-confirmed) | author more diagram items; the only remaining fidelity gap is click-region coordinates, which the static dump never contained |
| 10 | ~~Case-study exhibits missing~~ **fixed (was stale)** | the exhibits were never missing — all 13 case-study items had them in `vision_assets/`; the gap was presentation (unlabelled "01/02…" figures detached from the "following table" text) | the exam now inlines each exhibit into the scenario tabs at its reference; recover per-table labels if the source simulator ever exposes them |

---

## 8. Traps that have already bitten

- **Extractor sentinel**: the cert code is injected by replacing every `{{CERT}}`. The guard must test for unreplaced braces (`!INJECTED_CERT.includes("{")`), never compare to the literal — that bug silently disabled cert auto-detection everywhere.
- **`sessions` is an array.** Grading calls `.find()` on it. Two new state paths wrote `{}`, and a unit test had enshrined the wrong shape; only the end-to-end run caught it.
- **Atomic rename on Windows** intermittently throws `EPERM`. `writeJsonAtomic` retries then falls back; without it a fast harness (and a timer-driven server) crashes.
- **A generated artifact must not be its own input.** `docs/SCRIPTS.md` counted itself as a reference (hiding 4 orphans), and the steward baseline sat in the orphan corpus. Both dirs are now excluded from scans.
- **Thin banks fail silently.** A 45-question mock on a 20-item bank asked 45 questions with 28 repeats. The mock now draws without replacement.
- **freecram is behind Cloudflare Turnstile** — scripted fetch returns 429. Only a real logged-in browser can run `extractor.js`.
- **`npm publish` returns `PUT 202` and the registry lags ~2.5 min.** A 404 right after publishing is not a failure; poll `registry.npmjs.org/cert-coach-web/<version>`.

---

Also:

- `cert_status` must stay read-only; `progress.readiness` is persisted only by grading.
- `cert_next` / `cert_answer` are for scripted, mock and TUI use — web chat must not call them.
- `cert_ask` refuses while `.cert-coach/web.lock` is live (the lock is cert-scoped).
- Answer keys must never appear in `/api/state` before feedback.
- Page state is disposable; `progress.json` is the source of truth.
- The plugin is auto-discovered from `.pi/`; `eero-port/` and `.agents/` installs are gone.
- Old `study_console` lives under `docs/archive/legacy/`; do not wire it back.
- AWS exam facts drift: re-fetch the guide before asserting a blueprint, and check
  `cert_meta.lifecycle` (SAP-C03 in use from 2026-11-17).
- Bank hygiene: `consolidate_overrides.mjs` persists phantom node mappings into `overrides.json`.
- **`cert_verify` is not parallel-safe.** Several `cert_verify` calls in one turn race on `bank.json` (last-write-wins): only the last of each batch persisted (18 of 21 were silently dropped while each reported success). Verify one target at a time, or use `apply_verification.mjs` with a batch file.

## 8b. Distribution traps (2026-10-27)

- **A prefix-relative path rots silently when a script moves.** `export_private.ps1` computed
  its repo root as `$PSScriptRoot/..`, which was correct at the repo root and wrong after the
  move to `engine/scripts/` — it resolved to `engine/`, staged nothing, and still exited 0
  printing an archive path. Fixed to `../..` **and** guarded by an assertion that `AGENTS.md`
  is in staging. Lesson: any script that answers "where am I?" must fail loudly, not quietly
  produce an empty result.
- **`Compress-Archive` and .NET Framework's `ZipFile` write `\` as the entry separator**, so
  the archive looks fine on Windows and extracts as literal `folder\file` names on macOS and
  Linux. Use `%SystemRoot%\System32\tar.exe -a -c -f out.zip *` (writes `/`), with the .NET
  call only as a fallback.
- Check the artifact, not the exit code: entry count, separator, that forbidden paths are
  absent, and that the reset actually happened.

## 9. Definition of done for the next iteration

- [ ] `npm test` green (currently 114).
- [ ] No real progress reset.
- [ ] All four certs `PASS` `engine/scripts/validate.mjs`.
- [ ] Public npm package still contains no banks / raw / vision assets.
- [ ] Internal export resets `progress.json` unless `-KeepProgress`.
- [ ] Browser smoke: 10 questions, chat, Path, Dashboard, Theory, Logs, Exam (intro → case study → series → standalone → score), cert switch.
- [ ] New questions added only as `pending`, then verified, then graded.

## 10. Map

```
AGENTS.md          rules + current certs (short)
HANDOFF.md         this file: §Part 1 state (rewrite), §Part 2 log (append)
REVIEW.md          living review: what is good, what is weak
docs/STEWARD.md    Tier-1 audit spec (checks, baseline, canaries, triage cap)
docs/SCRIPTS.md    generated index of every script: purpose, class, refs
engine/            core logic + operator scripts (+ steward, scripts_index)
web/               server (loop/http/chat/provider-key) + SPA (13 ES modules, no build)
sim/               personas, brain, referee, runner, runs/<stamp>/metrics.json
.pi/               plugin: cert-coach extension, skills, prompts
<CERT>/            cert_meta, dag, bank, theory, progress, overrides, verification batches
```

Every file's purpose is in `docs/SCRIPTS.md`; execution class says whether it can reach
a model (`deterministic` / `llm-backed` / `agent-tool` / `ui`).

## 11. Where the human is (learning state)

Written for whoever picks this up: the owner is learning AI-agent engineering *by
building this*, so his conceptual state is part of the handoff.

Verified by grilling on 2026-10-27 (7 graded questions, 2 right):

- **Solid:** blueprint/asymmetry reasoning, the fail-safe argument, test-before-fix discipline (he twice asked "how do you know that?", which killed two wrong hypotheses), and the σ = √(p(1−p)/n) computation.
- **Was wrong, now corrected:** he believed estimate noise is a *diligence* problem — "study more and it converges". He held that while computing σ correctly, i.e. the formula was disconnected from what generates the number. The distinction that landed: **coverage fraction buys representativeness, item count buys precision**; you cannot manufacture items by studying them.
- **Second misconception, still fresh:** that moving a threshold (0.95) fixes a spread. Correct framing given: a fixed threshold on a noisy statistic is a *hidden assumption about the noise*; a decision rule must consume the estimate **and** its uncertainty.
- **Known bias to watch:** he reaches for volume/effort as the explanation for statistical problems. When he proposes "just do more of X", ask what noise source X attacks.
- **Who studies what (2026-11-03):** the owner is **not** the PL-300 candidate. He built the PL-300 bank and the Test so an internal colleague can sit a timed test; the owner's own certs are DATABRICKSDA and SAP-C03. So for PL-300, "does the learner pass" is answered by the colleague, not by him, and his PL-300 `progress.json` (21 attempts, from UI testing) is contamination, not study.

---

# Part 2 — Log (append-only)

Newest last. Add `### 19.` on the next change.

### 1. **Generated-question review** — done (2026-10-26): all 16 authored gap questions (12 DP600 + 4 PL300) human spot-checked and confirmed. Each item's ledger now carries `reviewed_by: "human"` + `reviewed_at` (survives re-ingest). Mark future batches with `node engine/scripts/mark_reviewed.mjs <CERT> --from-generated`.

### 2. **Chat v2** — implemented and E2E-verified (2026-10-26): added `read`, `web_search`, `web_fetch`, `cert_verify` to the chat allowlist (`web/server/chat.mjs`) and rewrote `web/prompts/web-coach.md`. Real-pi Playwright smoke passed (teaching answer streams, allowlist accepted).

### 3. **New cert creation (browser)** — done (2026-10-26): the header **+ New** button scaffolds `<CERT>/raw/` + `extractor.js` via `POST /api/certs`; the workspace appears in the selector once research writes `cert_meta.json`. Research/ingest still run through the agent/TUI.

### 4. **npm publish** — `0.1.0` published 2026-10-26. **`0.1.1` published 2026-10-26 and verified against the registry** (`npm view cert-coach-web version` → 0.1.1, `dist-tags.latest` → 0.1.1): downloaded the published tarball and confirmed 65 files, `web/public/spa-logic.js`, `web/public/spa-render.js`, `web/server/chat.mjs`, the `cert-coach-web` bin with its shebang, and **no jsdom files** (dev-only; `devDependencies` is metadata, not installed for consumers). It codifies the SPA markdown renderer as a testable module, the `cert_meta.readiness` coverage gate, chat context compaction, and refreshed prompts. **`0.1.2` published 2026-10-26 and verified against the registry** (`dist-tags.latest` → 0.1.2, `time['0.1.2']` → 17:18:46Z): downloaded the registry tarball and confirmed **73 files**, all 12 public ES modules, and that **every relative `from "./x.js"` import resolves inside the tarball**; no jsdom. Note the publish returns `PUT 202` and the registry took ~2.5 min to serve 0.1.2 — a fresh `npm view` in that window still reports the old version, so poll `registry.npmjs.org/cert-coach-web/0.1.2` before concluding it failed. Dry-run detail that preceded it: version bumped, 73 files (up from 65), and the *extracted tarball* was checked directly — all 12 public ES modules parse, the generic `/name.js` route is in the shipped `http.mjs`, and **every relative `from "./x.js"` import resolves inside the tarball** (that is the check that would catch packaging dropping a module). `tests/package-smoke.mjs` still passes. Pre-publish gates that caught real risk: `npm pack --dry-run` (contents) and `tests/package-smoke.mjs` (installs the tarball and exercises 7 scripts). Publish needs the passkey step in a **real terminal** — a non-TTY publish fails with `EOTP`. Cert banks still do **not** ship (internal export only).

### 5. **Extension slimming** — conservative pass done (2026-10-26): removed dead code in `cert-coach.ts` (`readJson`, `execFileAsync`, `promisify`); `quiz.ts` / `ask-user-question.ts` / `md-log.ts` have none. Remaining lever: ~43 lines of identical UI helpers (`createEditorTheme`, `addWrapped`, `getSharedUiLock`/`withUILock`) duplicated in `quiz.ts` + `ask-user-question.ts`; extracting needs a structural merge into a directory-based multi-file extension (pi's documented pattern) — deferred because the risk to interactive tools outweighs the ~2.5% line saving.

### 6. **Databricks DA (P0)** — bootstrap done (2026-10-26): `DATABRICKSDA/` with `cert_meta` (9 domains 11/8/5/20/15/16/12/5/8), **33-node DAG + a hands-on `lab` per node**, deep theory (all anchors), **24 doc-verified starter questions**, thin-bank gate `minCoverage: 0.5`, and a **45/90 mock** option. The freecram extractor is generic (DOM-based), so it should work on the Databricks page. **Dump ingested 2026-10-26** (free half, 12/24 pages): 60 new items merged with the 24 starter items = **84 total, 80 gradeable**, 0 unmapped, 36-node DAG (33 used). Mapping the dump needed **3 new nodes** (`jobs_workflows`, `git_repos`, `descriptive_statistics`) — the starter DAG had no home for Jobs/Repos/statistics. Next: docs pass on the 60 pending items (only confirmed/corrected are graded), then deepen theory. Full bank needs a paid freecram account + `MAX_PAGES`.

   **Docs pass done 2026-10-26**: 56 pending gradeable items verified in 4 parallel batches against official Databricks docs → 42 confirmed, **3 corrected** (`q_aed0c455` B→C: `INSERT INTO t TABLE src` is valid and additive; `q_5a063720` B→D: medallion's "intended user" table puts data analysts on **Silver**, not Gold; `q_fe13c550` E→D: "last mile ETL" is the documented term), 11 unverifiable; the 4 image-only interactive items were marked unverifiable too. Final: **69 gradeable, all verified, 0 pending**. The 3 corrections were re-checked against the primary docs by the agent, not just the verifiers.
   **Coverage gap-fill done 2026-10-26**: +22 authored, doc-grounded questions (`generated_gap1.json`, `generated_gap2.json`) targeting the blueprint's thin domains — genie 3→9 gradeable (4.8%→9.9%), importing_data 2→7, dashboards 9→13, analyzing_queries 5→9 — plus `marketplace`, `ingest_methods` and `data_sharing_security`, so **all 36 nodes now have questions**. Final: **106 items, 91 gradeable, 88 confirmed · 3 corrected · 15 unverifiable, 0 pending, 0 unmapped**; every domain within ~±5 pts of blueprint. Fresh doc fetches also showed the rebrand: Delta Sharing → **OpenSharing**, Genie → Genie One / Genie Agents / Genie Code.

### 7. **AWS Solutions Architect Professional (P0)** — bootstrap done (2026-10-26): `SAPC02/` with `cert_meta` (four domains **26/29/25/20**, verified against the fetched exam guide; 180 min, **75 delivered = 65 scored + 10 unscored**, pass 750/1000, $300, 3-yr), **31-node DAG + a hands-on AWS `lab` per node**, deep theory (all 31 anchors), **20 doc-verified scenario questions**, thin-bank gate `minCoverage: 0.5`. `validate` PASS (warnings only for the thin starter bank). **⚠️ Time-critical: SAP-C02's last test day is 2026-11-16 and SAP-C03 registration opens 2026-10-27** — `cert_meta.lifecycle` records this; confirm which version is booked before deepening. Next: ingest a dump → verify → deepen theory.

   **⏸ Paused by user 2026-10-26** — AWS work stops here; priority is finishing the Databricks DA dump ingestion first. On resume: re-decide C02 vs C03 **before** any further study work (C02's last test day is 2026-11-16, so this decision has a hard deadline).

### 8. **Chat context compaction (done 2026-10-26)** — `web/server/chat.mjs` now rotates the pi child after `maxTurns` (default 12, override with `CERT_COACH_CHAT_MAX_TURNS` or the `maxTurns` constructor option) and injects a bounded recap (6 earlier learner turns + where the conversation left off) into the fresh session, so continuity survives the reset. If the child dies with a context-limit error mid-session, the same compaction runs immediately and the chat stays usable instead of showing a dead error — `chat.error` is emitted with `recoverable: true` and `error` stays null. `status()` now reports `turns`/`maxTurns`/`rotations`/`lastRotateReason`; the SPA renders a dashed *session compacted* line on the `chat.rotated` SSE event. Tests: 2 new in `tests/chat.test.mjs` (69 total).

### 9. **SPA module split (done 2026-10-26)** — `web/public/app.js` went from 1,042 lines to **219 lines of wiring** across **11 unbundled ES modules** (still no build step): `spa-dom.js` (element handles), `spa-store.js` (session store + pure helpers), `spa-ui.js` (notice/layout/log/connection), `spa-api.js` (fetch wrapper), `spa-mermaid.js` (markdown + Mermaid), `spa-question.js` (the five study cards + timer), `spa-chat.js` (chat panel), `spa-views.js` (Path/Dashboard/Theory/Logs/command strip), plus the existing `spa-logic.js`/`spa-render.js`/`preview.js`. `http.mjs` now serves any top-level `/name.js` module with one pattern instead of a hardcoded route per file (traversal-safe: the pattern forbids slashes and inner dots). The rule that makes the split safe is **one-way imports** — leaves never import features. Guards added: 7 unit tests for the extracted pure helpers (`tests/spa-store.test.mjs`), a server test that fetches **every module and every relative import** (a missing route would otherwise kill the console silently at load), and Playwright now clicks Theory and Logs too. 76 tests + 4 E2E green; tarball 73 files; `tests/package-smoke.mjs` still passes.

---

### 10. **Colleague story (done 2026-10-26)** — a keyless internal user can now study end to end, proven by `tests/fresh-install-smoke.mjs` (`npm run test:colleague`): packs, installs into an empty dir, points `PI_CODING_AGENT_DIR` at an empty folder so no key is findable, boots the installed server and drives start → answer → feedback → theory with **no model calls**. Three real bugs fell out of writing it:

    - `loadCert` refused to start without `progress.json` — but progress is per-learner and stripped on export, so **every internal handoff was broken**. Now `seedProgress()` rebuilds a zeroed ledger from the bank.
    - `/api/bootstrap` reported `chat.enabled: Boolean(cliPath)` while `/api/health` correctly said disabled → the composer was enabled for a keyless user. Bootstrap now uses `chat.status().enabled`.
    - `sessions` must be an **array** (grading calls `.find`), but both new state paths (`seedProgress`, `resetProgress`) wrote `{}`. One unit test had enshrined the wrong shape; the end-to-end run caught it.
   Also: `provider-key.mjs` detects a key (env or `~/.pi/agent/models.json`) so chat is gated with an actionable message; README leads with "no API key needed"; `docs/SCRIPTS.md` is generated (76 files, 4 execution classes, `--check` for drift).

### 11. **Steward T1 (done 2026-10-26)** — `engine/scripts/steward.mjs`, 8 checks (`index`, `paths`, `secrets`, `purpose`, `size`, `fn-size`, `orphan`, `spawn`). Split by cost, as agreed: **`npm test` runs `--fast`** (index/paths/secrets) so a regression blocks every change; **`npm run steward`** runs the full set; `--seed` freezes the baseline (`steward/baseline.json`, 51 findings / 40 keys); `--selftest` proves each detector fires on a planted defect. Mandatory negative and the 5-item triage cap are implemented. The ledger is honoured but has no writer yet. Full spec: `docs/STEWARD.md`.

    Three bugs it found in itself, all instructive: the generated index **counted itself** as a reference (output flipped each regeneration, hid 4 orphans incl. `reset_progress.mjs`); the baseline landed in the orphan check's corpus so **the audit fed on its own output**; and the Windows-path detector was an over-escaped regex that **matched nothing** — caught only by deliberately planting a violation and watching the run pass. Hence `--selftest`.

### 12. **Sim run #1 — pool exhaustion (done 2026-10-26)** — the first `cert_sim` finding, done as direct loop tests (`tests/pool-exhaustion.test.mjs`, 6 tests). Measured, not assumed:

    - **probe with 0 unseen items silently served a seen question** and kept counting `probe N/20`. `selectQuestion` now returns `fallback: "no-unseen"`; the loop treats it as probe completion and reports `meta.probe.exhausted` with an honest note.
    - **drill with nothing due served a box-3 (mastered) item** with no signal. Now `fallback: "no-gaps"`.
    - **a 45-question mock on the 20-item SAP bank asked 45 questions but only 17 distinct (28 repeats)** — the "score" was not a sample. Mock now draws without replacement (excluding every qid already asked in that mock) and finishes early: 20 asked / 20 distinct / requested 45 · completed 20. Two bugs stacked: the exclusion list only had the *last* qid, and a retry line (`if (!chosen) chosen = selectQuestion(c, opts)`) re-opened the whole pool; that retry is now scoped so an exhausted mock ends instead of reusing items.
    Lesson: thin banks do not fail loudly — they fail by quietly repeating, which inflates every downstream number.

### 13. **Sim run #2 — persona B, 240 questions each (done 2026-10-26)** — `sim/run.mjs`, 60 learners × 3 sessions × 80 questions = up to 14,400 graded answers, **0 LLM calls**, ~33 min wall clock, €0. Artifacts: `sim/runs/2026-10-26T21-19-01-b/`.

    - Bias (coach − truth) **−0.038 ± 0.052**, MAE **0.045**, coverage **0.882** — consistently *pessimistic*, worst at low coverage (−0.075), stable after 60%.
    - **Still 0/60 learners reached the "ready" gate**: coverage cleared 0.8, but `readiness.value` (0.685) never reached `minAccuracy` 0.85 while true expected accuracy was 0.723.
    - Two explanations remain indistinguishable with one synthetic learner family: (a) the 0.85 gate genuinely needs ~800 answers on a 91-item bank, or (b) my authored learning-rate prior (0.13/exposure) is too pessimistic. **Next: a sensitivity sweep over `learn`** (the EDM-2013 best-case/worst-case protocol) before concluding anything about the product.
    Lesson: a single parameterised learner family cannot separate product behaviour from prior choice — that is an identifiability limit, not a bug.

### 14. **Sim sweep — learning rate (done 2026-10-26)** — `--learn` override added; 3 values × 20 seeds × 3 sessions × 80 questions, run in parallel, 0 LLM calls.

    | learn | coach | truth | bias | MAE | coverage | reached gate | truth at gate |
    |---|---|---|---|---|---|---|---|
    | 0.13 (authored) | 0.686 | 0.724 | −0.037 | 0.047 | 0.889 | 0/20 | — |
    | 0.25 | 0.730 | 0.787 | −0.058 | 0.060 | 0.891 | 0/20 | — |
    | 0.40 | 0.771 | 0.831 | −0.060 | 0.065 | 0.876 | **3/20** | **0.819** |
    - **Explanation (2) wins**: the gate IS reachable — at learn=0.40 three learners crossed it. The earlier "unreachable gate" was mostly my pessimistic prior, which is exactly what a sensitivity sweep exists to expose.
    - **Bias is conditional, not constant**: globally conservative (−0.04 → −0.06) and growing with learning speed, yet the 3 runs that reached the gate did so with true accuracy 0.819 < the 0.85 claimed. Mechanism: `readiness` averages *all seen items*, so a rapidly improving learner crosses 0.85 on a hot streak before true mastery catches up. n=3 — a signal, not a rate.
    - Open: quantify the false-ready rate with a bigger learn=0.40 run; consider recency weighting so readiness tracks improvement instead of lagging it.

### 15. **Readiness fix + A/B (done 2026-10-26)** — decomposed the bias before changing anything (coach vs truth-over-seen vs truth-over-all at 240 q, learn=0.40): the coach was **above** both at the end, so the "recency lag" hypothesis was wrong. The real defect was structural: `computeReadiness` divided by the weight of **all** domains, so an unvisited domain scored 0% accuracy and dragged early readiness down — coverage was being charged twice (once in the numerator, once by the gate).

    Fix: normalise over **covered** domains; `coverage` and the gate stay as the separate breadth check. Method string now `..._over_covered_domains`, and readiness exposes `domains_covered` / `domains_total`.
    | learn=0.40, 20 learners | bias | MAE | coverage | gate | truth@gate |
    |---|---|---|---|---|---|
    | before | −0.060 ± 0.058 | 0.065 | 0.876 | 3/20 | 0.819 |
    | after | **−0.038 ± 0.051** | **0.051** | 0.883 | 4/20 | **0.823** |
    - Low-coverage bias collapsed: **−0.109 → −0.029**. Mid/high coverage barely moved (−0.062/−0.062/−0.045 vs −0.068/−0.066/−0.051) → the residual **−0.04 is a second, separate defect**, not coverage coupling.
    - Gate optimism persists (truth 0.823 < 0.85 claimed), now reproducible against a baseline.

### 16. **Residual-bias diagnosis: two opposite errors, one cause (done 2026-10-27)** — added `trueAccuracySeen` (expected accuracy restricted to asked items) so the coach is compared like-for-like; recorded at every checkpoint.

    | coverage | bias vs ALL items | bias vs SEEN items |
    |---|---|---|
    | 0-40% | −0.031 | −0.086 |
    | 40-60% | −0.068 | −0.094 |
    | 60-80% | −0.074 | −0.086 |
    | 80%+ | −0.055 | −0.060 |
    - Against like-for-like truth the coach is **pessimistic by ~7.8 pts**, worst at mid coverage. Cause: `lastCorrect` is an *event*, not a current-state estimate — for items asked once early, it records the learner at an older, lower mastery and never updates (mean exposures 2.6 over 91 items).
    - **Yet at the gate it is optimistic**: announces 0.85 at true 0.801. Both are true because the gate is a single noisy threshold on a Bernoulli estimate — to hit 0.85 when your mean is 0.78 you need +1.5σ, so *crossing selects upward noise*. Binomial sd ≈ √(0.78·0.22/80) ≈ 0.046. Not a bias bug: a **variance** bug.
    - Proposed fixes, both with this run as baseline: (a) gate on a Wilson lower bound instead of the point estimate; (b) smooth `lastCorrect` per node (recency or Bayesian) to stop under-reporting one-shot items.

### 17. **The pair shipped: recency model + confidence-bound gate (done 2026-10-27)** — three mechanisms in `computeReadiness`/`gradeAnswer`: per-item `ewma` (recency), node shrinkage (thin items borrow from siblings), Wilson lower bound for the gate (`wilsonLower`, z=1.28, gate now on `lower` not `value`).

    | learn=0.40, 20 learners | coach | bias(all) | bias(seen) | MAE(seen) | gate | truth@gate |
    |---|---|---|---|---|---|---|
    | baseline (`lastCorrect`) | 0.776 | −0.059 | −0.078 | 0.088 | 3/20 | **0.801** |
    | pair v1 (ewma, neutral 0.5 seed) | 0.753 | −0.034 | −0.054 | 0.067 | **0/20** | — |
    | pair v2 (ewma seeded by outcome) | 0.762 | −0.035 | −0.055 | **0.065** | **0/20** | — |
    - **False-ready: 3/20 → 0/20.** The gate is now unreachable at a true accuracy of ~0.83, which is the correct behaviour when the claim is "85% with confidence".
    - Bias vs seen items improved 30% (−0.078 → −0.055) and MAE 26%; low coverage went from **−0.086 to −0.018**.
    - **Correction to my own proposal**: node shrinkage is *mean-preserving* — it de-noises but cannot remove bias (the unit test now pins this). Only recency removed bias. Smoothing was the intuitive fix and it was the wrong tool for bias.
    - Bug caught by bucketing, not by the aggregate: seeding ewma at a neutral 0.5 made every mastered item read 0.875, costing 1.5 pts at 80%+ coverage while *improving* the mean. Fixed by seeding with the first outcome.
    - Residual **−0.055 at 40%+ coverage**: items still frozen at their first observation. Recency can only move evidence that exists.

### 18. **Does the gate still fire for strong learners? (done 2026-10-27)** — safety check on the Wilson gate; two 20-seed samples at learn 0.55 plus one at 0.70.

    | learn | coach | truthAll | bias(seen) | MAE(seen) | gate | truth@gate |
    |---|---|---|---|---|---|---|
    | 0.40 | 0.762 | 0.830 | −0.055 | 0.065 | 0/20 | — |
    | 0.55 A | 0.792 | 0.858 | −0.054 | 0.064 | 1/20 | 0.8358 |
    | 0.55 B | 0.798 | 0.858 | −0.046 | 0.056 | 1/20 | 0.8469 |
    | 0.70 | 0.808 | 0.872 | −0.065 | 0.069 | 1/20 | 0.8334 |
    - **The gate is not silently disabled**: it fires for strong learners, ~1 in 20 at 240 questions. A safety fix that turns the feature off forever would have been a different bug.
    - It still announces **~0.3–1.7 pts early** (truth 0.834–0.847 vs 0.85 claimed), down from 4.9 pts early before the Wilson bound. Same root cause: a hot streak lifts even a lower bound, because the bound is a function of the spiking point estimate.
    - Remaining fix is **persistence**, not a higher bar: require the condition to hold for N consecutive checkpoints (or across two sessions) before announcing. A single threshold crossing is a sample; a sustained crossing is evidence.

### 19. **The gate's real problem is sensitivity, not thin banks (2026-10-27)** — the grilling session forced a claim to be checked, and the claim was wrong. I had told the user "a 20-item bank yields a 32% false ready, so N >= 60 is required". That figure is the *point estimate*; the shipped gate uses a Wilson lower bound and holds false-ready at <=1.5% at every N (20k trials per row): N=20 → 0.66%, N=40 → 1.46%, N=91 → 0.22%. So thin banks are safe. The cost shows up elsewhere: a true-0.90 learner is announced only **12.1%** of the time at N=20 and **57.2%** at N=91.
    - Consequence for the roadmap: a "bank-size-aware gate" was proposed and is **not needed** — the bound already does it. The next gate work is **persistence** (require K consecutive crossings), with the acceptance test stated as two numbers: keep false-ready <=1.5% while raising announced-sensitivity.
    - Lesson: check whether the mechanism you are reasoning about is the mechanism you shipped. A 30-second simulation of the *actual* decision rule would have saved a wrong recommendation.
    - Also recorded in §11: the owner's two conceptual corrections (coverage vs count; threshold vs spread), so a future session does not re-grill from zero.

### 20. **Honest accounting of what the simulation has bought (2026-10-27)** — the owner asked what the sim does for the *learning experience*. Written down rather than argued:
    - **Improved, learner-visible:** no repeat-question mocks; probe/drill report exhaustion instead of serving seen items; readiness no longer charges a diligent learner for uncovered domains (−0.109 → −0.029 bias at low coverage); recency stops one early wrong answer from being a permanent zero; the gate no longer announces on luck (3/20 at true 0.801 → ~1/20 at 0.834–0.847).
    - **Not improved at all:** question selection, explanation quality, theory, session feel. The sim measures whether the *number* is honest; it has never measured whether the *choice of question* teaches faster.
    - Rough split: ~1/3 of the effort produced learner-visible fixes, ~2/3 produced knowledge about our own assumptions (two falsified hypotheses). That second third is engineering value, not learning value, and should be described as such.
    - Next experiment that would pay: **policy A/B on learning gain** (real `selectQuestion` vs random, mastery after K sessions, 0 LLM calls), with the stated caveat that our own learner model limits what it can prove.

### 21. **Handoff document consolidated (2026-10-27)** — The HANDOFF/HANDSOFF pair were merged into one file with two sections holding different lifecycles: Part 1 = current state (rewritten in place, wins any disagreement), Part 2 = log (append-only). While merging: the log was found **out of order** (entry 18 above 17 above 16 — each new entry had been prepended to a marker), stale counts were unified (89/76 tests, 65/73 files, 0.1.1/0.1.2), three duplicate "run" and two duplicate "trap" sections were merged, and one dangling reference to the deleted file was reworded. 404 lines → 335. `AGENTS.md` now points at Part 1 first.

### 22. **DP-600 blueprint re-checked; theory gained three sections (2026-10-27)** — the owner suspected the exam changed after 2026-10-19. The official study guide confirms skills measured **as of 2026-10-19** (page updated 2026-09-18) with a published change log: *Prepare data* no change, *Query and analyze data* minor; weights unchanged (25-30 / 45-50 / 25-30). Our `cert_meta.json` already described that version, so no weight work was needed. What the bullet-by-bullet diff did find were **three genuinely uncovered objectives**:
    - **OneLake integration and OneLake availability** (new node `onelake_integration`): OneLake availability publishes KQL/Eventhouse data to OneLake as Delta; OneLake integration writes Import-mode semantic model tables to Delta in OneLake without changing the storage mode. Zero mentions before.
    - **Direct Lake refresh is framing** (new node `direct_lake_refresh`): metadata-only refresh, automatic updates replacing refresh schedules, "default fallback" = `DirectLakeBehavior = Automatic`, guardrail breach failing on OneLake but falling back on SQL, plus the SKU guardrail table and the region/My-workspace/no-gateway/32,764-character constraints.
    - **Reusable assets** (new node `reusable_assets`): `.pbip` (text folder for Git) vs `.pbit` (template, model + queries, no data) vs `.pbids` (one-source connection stub, no credentials, no tables) vs shared semantic model (**Build** permission). `.pbit` and `.pbids` had zero mentions in theory *and* bank.
    - Seven doc-grounded questions added (one per section, three for reusable assets) with official source URLs; all applied as `confirmed` at high confidence. The classifier re-assigned four of them to better keyword matches and left `.pbids` unmapped, which is expected for authored text: pinning via `overrides.json` (md5 → node) fixed all seven and took node coverage to **38/38, 0 unmapped**. Their answers were then shuffled at source (they had all landed on "A", which is guessable).
    - Bank 117 → **124 items, 117 gradeable, 117 verified (112 confirmed, 5 corrected), 7 unverifiable, 0 pending**. Own mistake caught by `validate`: I replaced three section *headings* instead of inserting before them, orphaning three theory sections under the wrong headings; restored and re-verified (38 headings, no duplicates).
    - Distribution: the internal export was rebuilt as a **shareable colleague tier** (docs, sim, steward, all four certs) and two real defects were fixed — the stale `../` repo root above, and backslash entry names. Artifact: 1088 entries, 41 MB, four certs with reset progress, no `.cert-coach/`, `node_modules/`, `sim/runs/`, `tmp/`, and no keys (only `sk-or-v1-...` documentation placeholders).

### 23. **PL-300 simulator imported; the console grew a real Test report (2026-11-03)** — the owner dropped `PL-300_Simulador_con_imagenes.html` (43 MB) into `PL300/raw`. It is not HTML questions: it is one `{"bank":[...]}` JSON blob inside a `<script>`, with 525 base64 exhibits inline in the stems, 187 keyed items and 108 HOTSPOT items with no key at all.
    - New reusable tool `engine/scripts/import_embedded_bank.mjs`: parses the blob, writes exhibits to `vision_assets/<bank id>/NN.png` (the layout `resolveImages` actually reads — my first attempt used `/assets/CERT/sim/...`, which nothing would have found), emits plain-text stems (the console renders stems as text, so a raw `<br/>` would have been visible), and **skips stems already present in another raw source** — the dump's md5 is not reproducible, so 21 duplicates would otherwise have doubled their readiness weight. Result: 166 keyed + 108 study-only + 303 exhibits, `PL300/raw/PL300_simulador.json` only 496 KB.
    - Two defects surfaced and were fixed rather than papered over. **Stable ids**: ingest only accepts a source `md5`, so the first pass produced 293 `q_idx_*` ids; computing `md5(normStem(stem))` in the importer restored the invariant. **Stale progress**: that first pass had seeded 293 ids into `progress.json`; ingest now prunes ids that are not in the bank (it previously only ever added).
    - **99 unmapped items** blocked validation. Diagnosis split them cleanly: 64 were Spanish study-only rows (no key, English twin present) and the rest were English case-study questions whose vocabulary the PL300 keyword lists do not carry. Fixed by reusing the 234 already-labelled items as a training set — nearest-neighbour on content words mapped 17 with high confidence, 16 were assigned by hand after reading the stems, and the 64 Spanish rows were excluded with a reason recorded in `overrides.json`. Bank: **440 items, 317 structurally gradeable, 0 unmapped, PL300 validate PASS**.
    - **Honest limit**: only **155** items are doc-verified, so only those can be graded. The 162 new keyed items are `pending` and must pass a docs check first (project rule 1). The dumps' answers were not verified — they are study material, not truth.
    - **App: the mock became a Test.** The server record now keeps each answered stem, and the summary carries `byDomain`, `pass` (from `cert_meta.exam.passing_score`/`score_scale`, so 700/1000 for DP-600 and PL-300, `null` for Databricks which publishes none) and `missed` (stem + your answer + correct answer + explanation). The SPA renders a per-domain table before the misses, because a single total hides which domain sank the run. Labels now say Test, with 45-question/100-minute options matching the real exam shape.
    - Tests 99 → **102** (per-domain attribution, pass mark, missed review, and the no-pass-mark degradation), all four certs `validate` PASS, steward clean.

### 24. **The Test now has fixed parts, and PL-300 verification started (2026-11-03)** — the owner asked for a test that is graded, broken into parts and shaped like the real exam, then to verify the new items.
    - **Parts are allocated, not drawn.** `selectQuestion` weighted each *question* by domain, so with a finite verified pool the mix drifted and a 50-question test could come out lopsided. New `core.planMock(c, size)` allocates quotas by largest remainder (capped by each part's verified pool, remainder redistributed) and `StudyLoop._nextMockQuestion` consumes them, so every part appears in proportion. PL-300 at exam length: **50 questions -> 14 / 14 / 14 / 8** across the four domains, from a pool of 163 verified items.
    - **Exam-shaped by default.** `core.examDefaults(meta)` reads `cert_meta.exam`: PL-300 and DP-600 become 50 questions / 100 minutes / pass 700 of 1000, Databricks gets no pass mark, SAP-C02 750. The UI gained an "exam length" / "exam time" option; the previous UI always sent `mock_size`, so the server-side default could never apply.
    - **Bug found by the tests, not the UI.** `POST /api/start {mock_size:3}` set `loop.mockSize` directly while the auto-shape flag stayed on, so start() overwrote it with 45 and a 3-question test ran for 45. Fixed with `loop.setTestShape()` — one owner for the shape.
    - **Verification batch 1 (relationships + dax_measures_calculate, 12 items).** 8 confirmed against Microsoft Learn with the quoted reasoning stored in the ledger: four USERELATIONSHIP/role-playing items against the relationships doc and the USERELATIONSHIP reference, two cardinality items (the doc states that reversing the direction gives many-to-one), CALCULATE for a filtered AVERAGE, DISTINCTCOUNT for counting orders. **4 left pending on purpose** — a case study whose full text is not in the stem, a two-table item whose key contradicts its own explanation, and a RANKX item whose answer depends on a result table that is not in the bank. Verified 155 -> **163**, pending 154 across 24 nodes. Guessing "confirmed" for those four would have been the exact failure rule 1 exists to prevent.
    - Tests 102 -> **107** (quota allocation, pool capping, unverified exclusion, exam defaults, part coverage in a run). All four certs `validate` PASS, steward clean.

### 25. **PL-300 verification: 155 -> 192 verified in four batches (2026-11-03)** — worked the queue node by node, one doc cluster per node, storing the quoted reasoning in the ledger. Batches: relationships + dax (8), connectors_parameters (7), power_query_engine + RLS (12), workspaces_apps (10).
    - Docs used and what each settled: relationships doc + USERELATIONSHIP reference (one active path, role-playing dimensions); `merge-queries-overview` (join kinds, fuzzy matching is opt-in); `power-query-ui` (reference a query, Enable load, merge, Advanced Editor); `dealing-with-errors` (**Remove errors removes rows**, Replace errors substitutes a value, and DataSource.NotFound means inaccessible credentials or a moved source — that one item was previously unanswerable from memory); `service-roles-new-workspaces` (Members can add lower-permission users but cannot change roles; publish an app to distribute); the RLS doc (roles defined in Desktop, members added in the service, Viewer-only enforcement); Build permission doc.
    - **37 items confirmed, 0 corrected, 0 rubber-stamped.** Still pending on purpose: case studies whose full text is not in the stem, exhibit-dependent items (dashboard timestamps, model diagrams, result tables, join-kind exhibits), a two-answer item whose key contradicts its own explanation, and a fuzzy-match item where the key says "disable" while the data is described as unsanitised.
    - Remaining **96** across 22 nodes (221 verified; 47 plain, 49 exhibit/case-study). The honest split: most are verifiable in the same batched way (date_table 8, storage_mode_selection 7, gateway_refresh 7, rls_security 7, calculated_columns_tables 7, transformations 9, visual_selection 9, report_design 8), but a real subset are **exhibit-bound and can never be confirmed from docs** — those belong in `unverifiable` (study-only), and that is a policy call, not a lookup.
    - Effect on the product: the Test's eligible pool rose 170 -> **192** verified items, so a 50-question exam-length run still fills its 14/14/14/8 quotas with headroom.

### 26. **PL-300 verification continued: 203 -> 211, and the yield curve is the lesson (2026-11-03)** — batches 5-8 added storage mode + gateway (11), transformations + calculated columns (1), rls_security + workspaces_apps (5), sensitivity labels (2).
    - Docs: `desktop-storage-mode` (composite model = tables in more than one mode; DirectQuery queries the source so results are near real-time; Import caches a snapshot), `service-gateway-onprem` (standard vs personal mode; the gateway is what the service uses when it cannot reach data over the internet), `dealing-with-errors` reused, the RLS doc (USERNAME vs USERPRINCIPALNAME differ between Desktop and service — that single fact settled an item), Build permission doc, and `fabric/governance/information-protection` (labels are the classification mechanism; a labelled .pbix is access-controlled).
    - **Measured yield collapse: 37 confirmed in the first four batches, 11 in the fifth, then 1 out of 16.** The cause is not effort: the remaining items are *particulars* (an exhibit, a case study, a result table) rather than *principles*, and one doc page no longer settles a dozen items. Recorded so the next agent does not read a small batch as slow work.
    - Remaining **106**: 44 carry an exhibit we do not have the source for, 13 are case studies whose scenario text is not in the stem, and **56 are plain and still doc-settleable** (visual_selection 6, report_design 6, connectors_parameters 8, analytics_features 5, report_interactions 4, power_query_engine 4, transformations 3, table_design_load 3, workspaces_apps 3, and singles). Owner's decision on 2026-11-03: **leave the exhibit-bound items pending** rather than marking them unverifiable, and keep working the plain ones.
    - Three items flagged as probably-wrong keys rather than unverifiable: `q_ada8ebd9` (calculated column/table in a live-connection report), `q_078b3ab4` (COUNTA to count orders), `q_4b87460a` (disable fuzzy matching with unsanitised data). Each needs its exhibit before a `corrected` can be justified.

### 27. **PL-300: 215 -> 221 via the visuals doc; two doc URLs dead (2026-11-03)** — the report/visual cluster (17 plain items) yielded 6, all from `visuals/power-bi-visualizations-overview`: line chart + forecasting for trends, key influencers for "which factors affect success", smart narrative for auto-generated trend text, **custom themes export as JSON** (PBIVIZ is the custom-visual package), paginated report for print/Excel/Word/PDF output, and conditional formatting for web URLs in tables.
    - Two pages could not be read: `create-reports/desktop-analytics-pane` and the accessibility *detail* pages both 404 (the overview is only a landing page). Those two pages block the remaining 11 items in this cluster (anomaly-detection sensitivity, median reference line, alt text, tab order, marker shapes). **Next step is a search for the current paths rather than another guess** — this session has now logged six 404s from guessed URLs, so the rule is: search, then fetch.
    - Running totals: **221 verified · 96 pending · 47 plain**. Cumulative yield: 37 (batches 1-4) → 11 → 1 → 11 → 4 → 6 per batch, tracking how many *principles* remain versus particulars.

### 28. **PL-300 sweep to 243 verified; first key correction (2026-11-03)** — search-then-fetch replaced guess-then-404. Confirmed 22 items across six batches using: visuals overview, analytics pane, accessible-reports, R visuals (**150,000-row plotting limit**), slicers (**Sync vs Visible columns; a synced-but-hidden slicer still filters**), dashboard tiles (**a tile is a snapshot, so re-pin after changing the visual**), export data settings (settled **three** items in two nodes), Azure DevOps data connector (Boards only), conditional table formatting, implicit measures, data profiling tools (Column distribution/Column profile give distinct/unique; **Group by text length**), workspaces roles, deployment pipelines.
    - **First correction to a dump key** (`q_9eb0a9d6`): keyed *data bars* for a requirement that includes hiding the numeric value; the icons dialog explicitly supports "show only the icon", so the answer is *icons*. Recorded as `corrected` with the quote, which is the case the truth rule exists for.
    - **Remaining 28 plain items** (74 pending total): transformations 3, table_design_load 3, connectors_parameters 3, power_query_engine 3, calculated_columns_tables 2, gateway_refresh 2, visual_selection 2, and twelve singles (distribution, calculation_groups, time_intelligence, report_design, analytics_features, report_interactions, storage_mode_selection, date_table, workspaces_apps, model_performance). Each needs one page; the search-then-fetch cadence is the only reliable way and yields ~3-5 items per page now.
    - Not achieved in this pass: clearing all four sweeps. One sweep completed (profiling + lifecycle, 5 items); the rest is queued with named blockers rather than attempted guesses.

### 29. **PL-300 verification phase: 155 -> 249 verified, the Test shipped, and a shareable build for a colleague (2026-11-03)** — the owner handed over a 43 MB Spanish PL-300 simulator HTML and asked for (a) it adapted into the bank, (b) a graded, part-weighted, timed Test in the console, and (c) a build another person could run. All three exist now.
    - **Data**: `engine/scripts/import_embedded_bank.mjs` converts single-file HTML simulators (one `{"bank":[...]}` blob in a `<script>`, exhibits as base64) into `raw/*.json` + `vision_assets/<bank id>/NN.png`. It writes plain-text stems (the console renders stems as text), computes `md5(normStem(stem))` for stable ids, and skips stems already present in another raw source (21 skipped; the dump's own md5 is not reproducible). 166 keyed items + 108 hotspot items with no key (study-only) + 303 exhibits. Bank 234 -> 440.
    - **The Test** (`core.planMock` + `StudyLoop._nextMockQuestion` + `setTestShape`): quotas per blueprint part by largest remainder, capped by the verified pool and redistributed; PL-300 exam length = **50 questions / 100 minutes**, quotas 14/14/14/8; report carries `byDomain`, `pass` (700/1000), `missed` with explanations. Two bugs found by tests: the auto-shape flag overwrote an explicit `mock_size` (a 3-question test ran for 45), and the UI always sent a size so the exam default could never apply.
    - **Verification**: 249 doc-verified from 155. Method that worked: **search first, then fetch** — eight guessed URLs 404'd (`desktop-privacy-levels`, `desktop-connection-parameters`, `service-export-data`, `connectors/azure-devops`, `desktop-analytics-pane`, accessibility detail, `service-dashboard-pin-tile`, one more). Yield by batch: 37, 11, 1, 11, 4, 6, 5, 2 — principles cluster, particulars do not.
    - **Four corrections and one demotion** now in the ledger: `q_9eb0a9d6` data bars -> icons ("show only the icon" hides the number), `q_4b87460a` disable -> enable fuzzy matching ("data is not sanitized" + fuzzy is opt-in for text columns), `q_078b3ab4` COUNTA -> DISTINCTCOUNT (orders have multiple lines), plus an earlier one; `q_7125f0a6` and `q_ada8ebd9` marked `unverifiable` because no offered answer (resp. no single reading) is supported by docs. 46 exhibit-bound/case-study items marked unverifiable after the owner chose to stop carrying them.
    - **Deliverable**: `cert-coach-internal-<date>.zip` on the Desktop (92 MB, 1566 entries, sha256 `57a59069…1d4f0`), containing all four certs, the simulator HTML, 733 exhibits, `Start-CertCoach.ps1` (checks Node >= 22.19, workspace files, installs deps, launches). A colleague runs `.\Start-CertCoach.ps1 -Cert PL300`, leaves "exam length", and gets a timed 50-question test graded against 700/1000. **Rebuild the zip after any bank change** — it was rebuilt at 247 verified and the bank is now 249.
    - Numbers at handover: PL-300 440 items / 270 gradeable / **249 verified** (245 confirmed, 4 corrected) / 50 unverifiable / 21 pending; DP600 124/117; DATABRICKSDA 106/91; SAPC02 20. 107 tests, steward 0 findings, four certs PASS.

### 30. **PL-300 verification backlog cleared (21/21) and the shareable zip rebuilt (2026-11-03)** — the last 21 plain pending items (§7 row 8) are all doc-verified, and the internal export was rebuilt against the changed bank.
    - **21 items verified: 20 confirmed + 1 corrected.** The correction is `q_488b50dc` (DirectQuery rolling-year filter): keyed D "Power Query relative date filtering", but the DirectQuery model guidance says verbatim "Don't use Power Query relative date filtering ... translates to an inefficient native query" and recommends "relative time columns in the date table" — so the answer is C (add a Relative Year column to the Date table). Recorded `corrected` with the quote.
    - **Docs per cluster**: `refresh-excel-file-onedrive` (OneDrive files refresh via SharePoint folder + Web connectors), ODBC connector (no native Cassandra connector), `sharepoint-folder` connector (Transform + filter folder path), optimization guidance (limit visuals per page — settles both 550 MB / 25-visual items), `end-user-comment` (comments = discussion), hierarchy training (drill via Axis fields in order), `power-query-query-parameters` (Suggested Values > Query list), `service-q-and-a-create-featured-questions` (featured Qs live under Datasets), DAX `INTERSECT`/`DATEADD`/`DATESBETWEEN` refs, `desktop-calculated-columns` (concat columns for a legend), `service-dashboard-themes` (dark theme + Use destination theme), ExpressRoute private connectivity, `q-and-a-data-sources` (AAS live-connection Q&A enabled in the service), Report Server unsupported-visual list (R visual + breadcrumb excluded), `dataflows-directquery` (Import + daily refresh), `service-new-workspaces` (classic app workspace = O365 group).
    - **Bank now**: PL-300 440 items / **346 answer-verified** (341 confirmed · 5 corrected) / 50 unverifiable / 44 pending (all non-gradeable study-only) / **0 gradeable pending**. `validate` PASS, 3 unchanged warnings.
    - **Trap found — `cert_verify` is not parallel-safe.** Issued 8 `cert_verify` calls in one turn; they race on `bank.json` (last-write-wins) and only the last of each batch persisted (18 of 21 silently dropped, each still reporting success). Recovered via `verification_batch22.json` + `apply_verification.mjs`, which reads-modifies-writes once. Rule: verify one target at a time, or use the batch script.
    - **Deliverable rebuilt**: `cert-coach-internal-20261103.zip` on the Desktop (96.1 MB, 1568 entries, sha256 `90f6cafe…0f2e8`). Verified, not just exit-0'd: 0 backslash entry names, 0 forbidden paths (`.cert-coach/`, `node_modules/`, `sim/runs/`, `tmp/`, `_backups/`), `progress.json` present-and-reset in all four certs (attempts 0 · sessions 0 · readiness null), active `study_log.md` stripped.

### 31. **PL-300 medium-confidence items firmed to high; zip rebuilt again (2026-11-03)** — the validate warning "6 verified item(s) have medium/low confidence" is cleared: all 346 answer-verified items are now high confidence (high 346 · medium 0 · low 0 · none 0), validate warnings 3 → 2.
    - The six were: the two "Logged" CSV date items (split-on-`at` and column-by-example — same requirement, two option sets), the two dev/prod workspace lifecycle items, the incremental-refresh gateway Yes/No, and the already-`corrected` fuzzy-match item.
    - Two citations sharpened: the gateway Yes/No now cites `incremental-refresh-overview` ("refreshing only the most recent import partitions … significantly reduces the amount of data that has to be refreshed"), and the column-by-example item cites `power-query/column-from-example`.
    - Method note: these were already verified at the right answer, so I did **not** re-run `apply_verification` (re-applying `corrected` would have overwritten `legacy.answer_before_verification` on `q_4b87460a`). `PL300/firm_confidence.mjs` surgically updated only `verification.confidence/source_url/note/checked_at`, preserving status/answer/legacy/flags.
    - Zip rebuilt again: `cert-coach-internal-20261103.zip` (96.1 MB, 1569 entries, sha256 `8ec7f9ba…e71d5`), 0 backslash entries, 0 forbidden paths.

### 32. **Simulated-exam tab with the real PL-300 exam shape (2026-11-03)** — a new `Exam` tab reproduces the experience of sitting the exam, grounded in deep research of the official format.
    - **Research** (official — PL-300 exam page + "What to expect on your Microsoft exam"): **100 min** to answer + ~20 min for instructions/comments/score (seat 120 min); **35–50 questions** that vary per delivery; **scaled 0–1000 score, pass ≥ 700** (not a raw %; harder sets need fewer correct); no penalty for guessing; some items worth >1 point; unscored pilot items; **flag-for-review + a per-section review screen**; case-study and problem-solution sections lock once left. Types: multiple-choice, multiple-select, build-list, drag-and-drop, hot-area, active-screen, dropdown, case-study, problem-solution.
    - **Shipped**: `Exam` tab → intro screen (time / Q count / formats / scoring rules), a global countdown timer, a question palette (answered / flagged / current / unanswered), Previous / Next, mark-for-review, an end-of-section review list (unanswered + flagged), and a score report with a per-domain bar chart + the scaled-score caveat. Feedback is withheld until the end; `progress.json` is never mutated.
    - **Server**: new `exam` mode on `StudyLoop` (`examBegin / examStart / examNav / examReview / examFinish / _finishExam`) — the exam is planned up front (random-access, not drawn lazily); `page-state.mjs` gained `exam_intro` / `exam_review` phases; `http.mjs` gained `/api/exam/begin|start|nav|review|finish`. New SPA module `web/public/spa-exam.js` + exam DOM in `index.html` + `styles.css`.
    - **Data**: `PL300/cert_meta.json` exam block rewritten with the researched facts (`question_count "35-50"`, `sim_size 50`, `seat_minutes 120`, full `formats` list, a `notes` field). `examDefaults` now prefers `sim_size` over parsing the range.
    - **Honest limits** (documented in the intro + meta, not hidden): the simulator draws single-section standalone MCQ/multi-select items because the 115 interactive (hotspot / drag-drop) and the case-study items are exhibit-bound / study-only; the scaled score is approximated as raw% × 1000 with the caveat shown. Authoring interactive item types is the natural next pass.
    - **Tests**: 109 (2 new in `tests/exam.test.mjs`: state machine + HTTP flow). Steward 0 findings. Four certs validate PASS. Zip rebuilt: `cert-coach-internal-20261103.zip` (96.2 MB, 1572 entries, sha256 `8a216e4e…01805`).

### 33. **Exam tab gained the "cannot return" question-series section (2026-11-03)** — the simulator HTML (`PL300/raw/PL-300_Simulador_con_imagenes.html`) and the real exam both carry a problem-solution series whose stem warns "after you answer a question in this section, you will NOT be able to return to it … these questions will not appear in the review screen." The bank has 31 gradeable items with that preamble (all A/B problem-solution), and the exam now honours it.
    - `StudyLoop._isSeries` detects them; `examBegin` sorts the drawn items so the series questions lead the exam as a locked, linear section (`examSeriesCount`); `examNav` throws `SECTION_LOCKED` (HTTP 409) on any attempt to go back into it; `examReview` excludes them (only standalone indices are reviewable); they still count toward the score.
    - The SPA shows a red banner with the canonical wording, hides Previous and mark-for-review on series questions, renders their palette cells as a distinct non-clickable "series" state, and states the rule on the intro and review screens.
    - Real-data smoke: a 50-question PL300 exam drew 7 series + 43 standalone; back-navigation returned 409; the review listed only the 43 standalone.
    - Tests 110 (added "series questions lock once answered and are excluded from review"). Steward 0 findings.

### 34. **Case-study section added to the exam; 13 case-study items verified and graded (2026-11-03)** — the user asked for the case study too. The simulator HTML and the real exam both carry case studies (a business scenario with several questions) that lock once you leave.
    - **Data**: the 13 case-study items (4 cases — Litware, Contoso 2, Northwind, Contoso 4) were marked `unverifiable` because their answers were assumed to depend on missing exhibits. On inspection the decisive cues are in the *text* ("5-minute latency → DirectQuery", "drill-down → hierarchy", "filtered by sales and ship month independently → role-playing date dimension", "analysts may build from P&L but not balance sheet → separate datasets"). All 13 verified `confirmed` against official docs (`verification_batch23.json`); their `gradeable` flag was restored (the old `unverifiable` marking had set it false and re-confirming didn't flip it back — a latent `apply_verification` gotcha worth noting). Bank: 270 → **283 gradeable**, 354 confirmed · 5 corrected · 37 unverifiable.
    - **Exam**: `StudyLoop` classifies each drawn item as series / case-study / standalone; case-study items form a **locked section after the series and before standalone** that allows free navigation within the case but throws `SECTION_LOCKED` (HTTP 409) once you leave it. A case study is now **guaranteed** when the bank has one (the real exam always has one) — the draw swaps one in if none came up. The SPA shows a case-study banner, a distinct clickable palette state, and labels each case (`case-study: Contoso Ltd`).
    - **Tests 111** (added "case studies allow free navigation within the case and lock on leave"). Steward 0 findings.

### 35. **Case-study scenario rendered as tabs (2026-11-03)** — the case-study scenario now appears as clickable tabs (Overview / Existing Environment / Requirements) with the question shown below, matching the real exam's tabbed case-study layout.
    - `parseCaseStudy` (in `spa-store.js`, pure + unit-tested) splits a case-study stem into the scenario (grouped into tabs by section header) and the question. The split keys on the *last* "You need to …" (the goal sentence that opens the question) and falls back to the interrogative ("What should you …" / "Which two types …" / "What is the minimum …") for questions without a goal sentence.
    - `spa-exam.js` renders the tabs (`#exam-case`), keeps the active tab across within-case navigation, and shows only the question as the stem. 2 new unit tests (113 total). Steward 0 findings.

### 36. **Exam review pass: case study opens the exam + lock bug fixed (2026-11-03)** — audited the exam against the official PL-300 format and closed two fidelity gaps: (a) the real exam opens with the case study, so the section order is now case study → question series → standalone (was series → case → standalone); (b) the case-study lock had a real bug — the `lockedEnd` check treated both locked sections as one region, so from the series you could navigate back into the case. Now a case-study target is rejected once `examIndex >= examCaseCount`, and a series target is rejected once you leave the locked region or move backward. Case test updated to assert the fixed behavior. 113 tests; steward 0 findings.

### 37. **Interactive question types authored: build-list, drag-drop, dropdown (2026-11-03)** — closed the last format gap: the exam now draws the real exam's interactive formats, not just multiple choice.
    - **9 doc-grounded items** (`PL300/add_interactive.mjs` → bank): 3 build-list (order: scheduled refresh, create a measure, configure RLS), 3 drag-drop (match: storage modes, workspace roles, DAX functions), 3 dropdown (fill-blank: Cassandra ODBC, DirectQuery vs Import, INTERSECT/DATEADD). Each carries an explicit node/domain and a `confirmed` high-confidence verification with the doc URL.
    - **Model**: these types grade an `answer = ordered array` by position (no sort); drag-drop uses a `targets` list (right-hand descriptions) with `answer` aligned to `options` (left items); dropdown replaces `[n]` blanks in the stem.
    - **Core**: `evaluateAnswer` + `toCard` branch on the new types (the card exposes `type` + `targets`, never the answer); `loop._normalizeSubmit` accepts ordered arrays and validates against `targets` for drag-drop; `validate.mjs` recognises the new gradeable types and checks drag-drop answers against `targets`.
    - **UI**: new `web/public/spa-interactive.js` (shared by study + exam) renders ▲▼ reorder for build-list, a match dropdown per item for drag-drop, and inline `<select>`s for dropdown blanks; submit collects the ordered array.
    - **Tests 114** (added `evaluateAnswer grades build-list / drag-drop / dropdown by position`). Real-data smoke: a 50-question exam drew dropdown 2 + build-list 1 + drag-drop 1. Steward 0 findings.

### 38. **hot-area + active-screen authored; case-study exhibits inlined (2026-11-03)** — closed the last two exam-format gaps from §7 items 9 and 10.
    - **Correction to the plan first**: the §7 item 10 premise was **wrong** — the case-study exhibits were never missing. All 13 case-study items had their tables/diagrams in `vision_assets/<id>/` (the `import_embedded_bank.mjs` importer had materialised them); `resolveImages` serves them. The real defect was *presentation*: the scenario text said "…shown in the following table" while the tables rendered as unlabelled "01/02/03…" figures in a separate strip, so the two were never connected. No re-ingest or re-verification was needed.
    - **Case-study fix (render-time only)**: `parseCaseStudy` now records an exhibit anchor after each "following table/image/exhibit/diagram/chart/graph/columns" line (in reading order, matching the importer's numbering); `spa-exam.js` inlines each exhibit image into the scenario tab at its reference with an "Exhibit N" caption and hides the standalone strip for case-study items. `body` stays a plain string for backward compat; unit-tested.
    - **hot-area + active-screen as full types**: `evaluateAnswer` (hot-area = set compare, active-screen = ordered compare, both lowercase-normalised since region ids are author-chosen strings, not A/B/C); `toCard` exposes `svg` + `areas`/`actions` and never the answer; `validate.mjs` admits the types (requires an `<svg>`, answer ⊆ areas/actions); `loop._normalizeSubmit` accepts them; `spa-interactive.js` gained a sanitising SVG injector (strips `<script>` and `on*=`), single-select hot-area, and ordered click-for-sequence active-screen with a "Clear sequence" readout.
    - **Bug found while wiring it — `examNav` sorted and uppercased every submitted selection.** That silently destroyed the order for the already-shipped build-list/drag-drop (and would have for active-screen), and uppercased hot-area's lowercase ids so the seed never re-highlighted. Fixed: ordered/diagram formats now round-trip verbatim; only mcq/multi get the canonical uppercase+sort+dedupe. Regression test asserts a non-alphabetical build-list order and a lowercase hot-area id both survive navigation and score correct (this also repairs the pre-existing build-list/drag-drop exam-grading bug).
    - **5 doc-grounded items** (`PL300/add_hotarea_activescreen.mjs` → bank): 3 hot-area (storage modes → DirectQuery; workspace roles → Member; gateway → the gateway) + 2 active-screen (publish: File → Publish → Publish to Power BI service, verified against `desktop-upload-desktop-files`; RLS membership: Security → Add member → Save). All use clearly-labelled **schematic SVGs, not exam screenshots** — the note is on every item and in the exam intro/meta. Bank 449 → **454** (297 gradeable, 368 confirmed · 5 corrected · 37 unverifiable · 44 pending study-only).
    - **Tests 114 → 123**: `evaluateAnswer grades hot-area/active-screen`, `toCard exposes diagram fields but never the answer`, `parseCaseStudy anchors exhibits`, 5 jsdom tests for the SVG renderer (sanitisation, selection, order, seed restore), and the examNav order/case regression. `spa-interactive.test.mjs` added to the `npm test` glob. Steward 0 findings; all four certs `validate` PASS. `docs/SCRIPTS.md` regenerated (92 files).
    - **Honest limits (unchanged by design)**: the diagrams are schematics, so they test the *concept*, not the *screenshot recognition* the real hot-area/active-screen items exercise; the exam intro and `cert_meta.exam.notes` say so. Upgrading to real screenshots is future work.

### 39. **hot-area / active-screen diagrams redrawn as Power BI UI mockups (2026-11-03)** — the previous pass drew abstract "labelled box" schematics, which the owner correctly called out as testing the *concept* rather than the *screenshot recognition* the real formats exercise. `PL300/upgrade_diagrams.mjs` replaced the five diagrams in place (same ids, stems, answers and source citations — only the SVG + region/control lists changed) with simplified but recognisable Power BI UI mockups: Desktop **Model view + Properties pane** (storage-mode dropdown), the service **Manage access** dialog (role dropdown), **Manage connections and gateways** (gateway cluster + data-source list), the Desktop **File ▸ Publish** menu, and the semantic model **Security** page (Add member / Save). The answer keys are untouched, so nothing re-verified.
    - Region/control ids changed to match the mockups: storage-mode areas are now `import/directquery/dual` (Direct Lake dropped — it is not a Desktop storage-mode option), and the gateway areas are `gateway/sql_source/excel_source`. `validate.mjs` still checks answer ⊆ areas/actions and the `<svg>` requirement, and it passes.
    - Selection highlight switched from a fill to a **stroke**, so filled buttons (blue "Add member"), dark ribbon tabs and white rows all keep their real look while showing a cobalt target outline on hover/selection.
    - Wording updated everywhere "schematic" had been used: item verification notes, the exam intro, `cert_meta.exam.notes`, and this handoff. The honest limit remains and is stated as such: these are *simplified UI mockups, not pixel-perfect screenshots* — they now test where-in-the-UI recognition, but not the exact pixel layout of the shipped product.
    - Tests still 123 pass; steward 0 findings; all four certs `validate` PASS. `docs/SCRIPTS.md` regenerated (now indexes `upgrade_diagrams.mjs`).

### 40. **Real screenshots recovered from the simulator (2026-11-03)** — the owner asked "aren't there screenshots in raw/?" and was right: I had wrongly claimed the captures weren't available. `PL300/raw/PL-300_Simulador_con_imagenes.html` (43 MB) contains 525 base64 exhibits and a `{"bank":[...]}` blob with **108 "hot" items** (92 real hotspot questions + 7 case-studies + 9 misc). Their answer keys live in the dump's `orig`/`mine` fields as `"Box N: VALUE — …"` / `"Recuadro N: VALUE — …"` prose, and every item's screenshot was already extracted to `vision_assets/<id>/`.
    - **`PL300/extract_hotspots.mjs`** parses the blob and reports the keyed subset: **38 items have a parseable key** (4 English + 34 Spanish); the other ~70 hot items have empty `orig`/`mine` (no key → unrecoverable without inventing answers) and the interactive **click-region coordinates were never in the dump** (it is static HTML + images, the hotspot JS is gone).
    - **`PL300/add_recovered_hotspots.mjs`** converts the 38 into `dropdown` items — the real exam's "select the appropriate options in the answer area" format — with authentic stems (Spanish translated to English, Power BI terms preserved), authentic screenshots (already in `vision_assets`), and authentic keys. To support questions where each box has its own menu (e.g. Box 1 = Merge/Append, Box 2 = Enable/Disable load), the **dropdown type gained per-blank option lists** (`q.blanks`), wired through `toCard`, `renderDropdown`, `validate.mjs`, and `_normalizeSubmit`.
    - **`PL300/verify_recovered_hotspots.mjs`** + `apply_verification` marked **34 confirmed** (doc-grounded; two new facts verified live against `performance-analyzer` and `power-bi-visualization-kpi`) and **4 unverifiable** (Q174/Q252/Q261/Q268 depend on reading a screenshot exhibit — the numeric/Yes-No answers aren't in the stem). Bank 454 → **492** (331 gradeable, 402 confirmed · 5 corrected · 41 unverifiable · 44 pending study-only).
    - Tests still 123 pass; steward 0 findings; `docs/SCRIPTS.md` regenerated (now indexes `extract_hotspots.mjs`, `add_recovered_hotspots.mjs`, `verify_recovered_hotspots.mjs`, `upgrade_diagrams.mjs`).
    - **Honest limit, restated**: the 38 recovered items carry real screenshots as exhibits but grade via per-box dropdowns, not free pixel-clicking — the region coordinates are unrecoverable from this dump. The 5 UI-mockup hot-area/active-screen items remain the only place where the diagram is hand-drawn.

### 41. **All 38 recovered hotspot items confirmed — the four "exhibit-bound" ones settled online (2026-11-03)** — the owner asked to look up the answers in official documentation. Web research (examtopics discussions, the Microsoft Fabric community, and the official Learn docs) settled all four items I had marked `unverifiable`, and exposed a defect in two of my authored stems.
    - **Q174** (column distribution): the official data-profiling doc defines *distinct* (all different values incl. nulls) vs *unique* (appear once); the exhibit reads **69 distinct / 4 unique**, corroborated by examtopics and Knowt. Confirmed.
    - **Q261** (key influencers): the official `power-bi-visualization-influencers` doc distinguishes *Explain by* (fields analyzed for influencers) from *Expand by* (segmentation); the ratio 0.30 ÷ 0.10 = **3**. Confirmed.
    - **Q252** (basket analysis) and **Q268** (Orders model): my authored stems had *guessed* the Yes/No statements. The real statements (from examtopics) are specific — Q252 = "SalesRowID/AuditID can be removed" (Yes), "both OrderDateKey and OrderDate are necessary" (No), "TaxAmt must keep decimal precision" (No); Q268 = "summarize by CustomerID/OrderID/OrderDate" (No), "remove CustomerID" (No), "remove UnitPrice/Discount" (Yes). `PL300/fix_recovered_exhibit_items.mjs` rewrote both stems to the real statements and re-confirmed all four.
    - **Lesson recorded**: `apply_verification` *replaces* the whole `verification` object, so the `pass: "recovered-hotspot"` marker (and any custom field) is wiped — a follow-up fix script keyed on `pass` found nothing. Match on the note's `[recovered Q####]` pattern instead.
    - Bank unchanged in count (492): the 4 `unverifiable` became `confirmed` and the superseded unverifiable copies were removed. **PL-300: 492 total / 335 gradeable / 411 answer-verified (406 confirmed · 5 corrected) / 37 unverifiable / 44 pending study-only.** Tests 123 pass; steward 0 findings.

### 42. **Keyless-hotspot recovery started (2026-11-03)** — the ~70 keyless hot items' answers are recoverable from examtopics (not official docs), then doc-verified. First batch (`PL300/add_keyless_batch1.mjs`) banked 3 with clear, non-disputed answers: Q171 (drag-drop → build-list: load both tables → append → remove duplicates), Q182 (command timeout 10 min + "Navigate using full hierarchy" cleared shows only tables with data), Q183 (a single Text parameter to switch dev/uat/prod). PL-300 now **495 items / 338 gradeable / 414 answer-verified** (409 confirmed · 5 corrected). Tests 123 pass; steward 0 findings.
    - **Pace reality**: ~1-3 items per search round, and roughly a third of the remaining items have DISPUTED answers on examtopics (e.g. Q181 transpose-vs-unpivot, Q182 "all tables" vs "only tables with data") that need doc-grounded judgment. The 54 Spanish items also need translation before searching. This is a multi-session grind, not a quick batch.
    - **build-list constraint hit**: build-list requires the answer to be a FULL permutation of its options, so a "select 3 of 5 actions in order" question can't carry distractor options — Q171 was reduced to its 3 correct actions.

### 43. **Keyless recovery continued — batches 2-3 (2026-11-03)** — 6 more keyless items banked and doc-confirmed. Batch 2 (`add_keyless_batch2.mjs`): Q184 (replace-errors sequence: select column → decimal type → Replace Errors 0.05), Q185 (custom-column error = mismatched data types / result A1), Q190 (Folder connector + delete the Content column for metadata-only). Batch 3 (`add_keyless_batch3.mjs`): Q201 (Column quality + Replace errors), Q208 (Web connector + Basic auth for a JSON API), Q220 (CALCULATE + SAMEPERIODLASTYEAR + 'Date'[Date]). PL-300 now **501 items / 344 gradeable / 420 answer-verified** (415 confirmed · 5 corrected). Tests 123 pass; steward 0 findings.
    - Remaining keyless: 7 English (Q181 disputed transpose-vs-unpivot; Q187/Q196/Q199/Q205/Q222/Q230 not yet found) + 54 Spanish (need translation before search).

### 44. **Keyless recovery — batch 4 (2026-11-03)** — Q196 (fact table = Test Result, surrogate key = Patient key), Q222 (denormalize via 3 inner-join merges), Q199 (remove CustomerID + split PurchaseDateTime to Date). PL-300 now **504 items / 347 gradeable / 423 answer-verified** (418 confirmed · 5 corrected). Tests 123 pass; steward 0 findings.
    - **English keyless queue is now exhausted of clear answers.** Remaining 4 English items are each stuck: Q181 (transpose-vs-unpivot, exhibit-dependent + disputed), Q187 (drag-drop storage mode for "separate report and dataset" — question recovered, answer uncertain), Q205 (customer-data hotspot, answer not surfaced in search), Q230 (Teacher-vs-Class dimension, disputed on examtopics). Do not guess these; leave pending.
    - **54 Spanish keyless items remain** — each needs translation → search → doc verification, a large multi-session effort with real translation risk.

### 45. **Spanish keyless recovery — 28 items banked (2026-11-03)** — `PL300/spanish_keyless.json` holds the 54 Spanish keyless items; 41 carry their solution in the dump's `mine` field, which made most recoverable by translation without a web search. Three batches (`add_spanish_batch1/2/3.mjs`) banked 28 doc-grounded items: GENERATESERIES, join types (left-outer/inner), RANKX-Dense/ISINSCOPE, relationship cardinality, JSON import, remove-columns/date-type, on-premises gateway steps, ALLEXCEPT duplicate-email flag, Word Cloud custom visual, remove-rows/header, bookmark navigator, RLS role steps, DATESYTD+SAMEPERIODLASTYEAR, mobile dashboard layout, RLS+Build case study, donut/bar visuals, unpivot, IF calculated column, CALENDAR MIN/MAX, SWITCH, tile insights, percent-of-total (ALL), visible/hide/remove columns, LASTDATE semi-additive, column-profile text length, licensing (Pro/Pro/Pro), Analyze in Excel + implicit measures, and YOY DIVIDE ratio.
    - **PL-300: 532 items / 375 gradeable / 451 answer-verified** (446 confirmed · 5 corrected · 37 unverifiable · 44 pending study-only). Tests 123 pass; steward 0 findings; all four certs `validate` PASS.
    - **Remaining 26 Spanish keyless are exhibit-bound**: their `mine` is a hint ("Comprueba en la imagen…") or empty, and the answer is a specific reading of a screenshot (profiling counts, field-pane icons, cardinality diagrams, error types, case-study Yes/No). These cannot be settled from docs alone — do not guess them.
    - **Overall recovery total**: 78 authentic exam items recovered and doc-confirmed (38 hotspot + 12 keyless English + 28 Spanish), on top of the original 373.

### 46. **Shareable zip rebuilt (2026-11-04)** — `engine/scripts/export_private.ps1` run against the 532-item bank. Archive: `cert-coach-private-20261104-1811.zip` on the Desktop (96.3 MB, **1592 entries**, sha256 `AD66E63C1828334F810BCF5E9DD168EF589A9C9038B04F12FC10F2361D1F5EB8`).
    - Verified, not just exit-0'd: 0 backslash entry names; 0 forbidden paths (`node_modules/`, `.cert-coach/`, `sim/runs/`, `tmp/`, `_backups/`, `.git/`); `progress.json` present-and-reset in all four certs (DP600 124 · PL300 532 · DATABRICKSDA 106 · SAPC02 20 items, all 0 sessions, readiness null); `study_log.md` stripped; PL300 `bank.json` in the archive carries the full **532 items / 451 answer-verified**; and 0 files contain a real-looking API key.

### 47. **SAP-C02 → SAP-C03 conversion (2026-11-04)** — the owner chose SAP-C03. The C03 guide (fetched 2026-11-04) restructures the exam substantially: **five domains 25/25/15/15/20** (C02 had four 26/29/25/20) and the **pass mark drops 750 → 720**. `SAPC03/convert_c02_to_c03.mjs` renamed the workspace, rewrote `cert_meta.json` (5 domains, 720, lifecycle, comparison + 5 domain-page sources), rebuilt `dag.json` to the **21 C03 tasks** (summaries from the task/skill outline), re-mapped the 20 starter questions via an old-node→new-task map (20/20, 0 unmapped), regenerated a `theory.md` scaffold, and reset `progress.json`. `validate` PASS (thin-bank warnings: 8 of 21 tasks have no question yet).
    - **Blueprint deltas worth remembering**: new AI/ML content across domains (Bedrock, SageMaker AI, AgentCore, Guardrails, RAG, responsible-AI); new in-scope services (VPC Lattice, Cloud WAN, Security Lake, Verified Permissions, Resilience Hub, FIS, CDK); IoT/EUC/Media Services dropped; "Design for New Solutions" split into Domain 1 + Domain 2 + Domain 5.
    - **Re-mapping is a mechanical first pass**: the 20 questions keep their content but move domains/tasks; a content review (and per-node `lab`s + deep theory) is the next research pass, followed by dump ingestion.
    - References updated: `AGENTS.md`, `README.md`, `REVIEW.md`, `HANDOFF.md` Part 1, `engine/scripts/export_private.ps1`, `tests/fresh-install-smoke.mjs`; stale `.cert-coach/state/SAPC02.json` removed. Steward baseline re-seeded after the rename.

### 48. **PL-300 hygiene cleanup + progress re-seed (2026-11-04)** — evaluation surfaced 76 `type:"interactive"` items marked `confirmed` with an EMPTY answer (the 2026-10-21 `vision` pass wrote a prose note but no structured answer/options). They could never be graded, so `confirmed` was misleading. `PL300/hygiene_demote_studyonly.mjs` demoted them to `unverifiable` (study-only, prose note preserved). Progress was then re-seeded from the bank (532 items, 0 sessions), clearing both the "progress tracks 440/532" warning and the owner's UI-testing contamination.
    - **Result — numbers now consistent**: PL-300 **532 items / 375 gradeable / 375 answer-verified** (370 confirmed · 5 corrected · 113 unverifiable · 44 pending study-only). `answer-verified` now equals `gradeable`, exactly. `validate` down to **1 warning** (freecram free-half). Tests 123 pass; steward 0 findings.

### 49. **Full page test pass + zip rebuilt (2026-11-04)** — before zipping, ran the whole matrix and fixed one stale assertion.
    - `PL300/exam_smoke.mjs` (new): a real-bank 50-question exam — drew case 4 + series 3 + standalone 43, answered **50/50 correct** (score 1000/1000), types drawn mcq/multi/dropdown/build-list, and **progress.json not mutated**.
    - Playwright E2E: 4 passed, 1 skipped (real-chat needs a key). One failure was a **stale assertion** — `study.spec.mjs` still expected "Mock score" after the mock→Test rename; updated to "Test score". `test:colleague` and `test:package` both pass.
    - Steward baseline re-seeded (60 findings) after the new scripts; `npm test` 123 pass, steward 0 findings.
    - Zip rebuilt and verified: `cert-coach-private-20261104-1842.zip` (1595 entries, 0 backslash, 0 forbidden paths, progress reset in all four certs, PL300 bank = **532 items / 375 gradeable / 375 answer-verified**). sha256 `C5531D88BEA451B4D78D459F96AE212C1A2ABE79840592CCD1978EDAAD42FFFF`.

### 50. **PL-300 pending-item docs pass closed + prose counts refreshed (2026-11-04)** — the user asked to run the pending-item docs pass and fix the stale prose counts ahead of handing the workspace to another internal user.
    - **Finding:** the docs pass was already complete for everything gradeable — `verify_queue` reported **0 gradeable items pending** (375/375 gradeable answer-verified). The 44 "pending" in the ledger were all **non-gradeable study-only shells**: 37 `interactive` items (empty answer, no screenshot asset) + 7 `broken` no-key drag-drop items. A docs pass cannot grade them; only re-extraction could.
    - **Action:** `PL300/verification_batch_studyonly.json` (44 entries) marked them `unverifiable` via `apply_verification.mjs`, so the ledger is honest — **pending 0 · unverifiable 157** (was 113). Gradeable pool unchanged (375/375 verified). `validate` PASS (1 warning: the free-half note).
    - **Prose refreshed to match `validate`:** `PL300/cert_meta.json` research.notes, `PL300/theory.md` bank note, `README.md` status table + caveat, `AGENTS.md` PL300 bullet, and `HANDOFF.md` Part 1 (summary + table + contamination note). The stale 2026-10-22 `study_log.md` practice entries are pre-rebuild history; left as-is.
    - **Note:** `bank.json`'s ledger changed after entry #49's zip; the gradeable pool (375/375) is unchanged, but rebuild the private zip if the pending/unverifiable split must be exact in the handoff.

### 51. **Private zip rebuilt with the tidied PL-300 ledger (2026-11-05)** — ran `engine/scripts/export_private.ps1` after #50 so the handoff archive carries the honest PL-300 ledger (0 pending).
    - Archive: `cert-coach-private-20261105-1252.zip` on the Desktop (96.3 MB, **1596 entries**, PL300 = 532 items / 375 gradeable / 370 confirmed · 5 corrected · 157 unverifiable · 0 pending; progress reset 0 attempts across all four certs, `study_log.md` removed, `README-TRANSFER.txt` + `Start-CertCoach.ps1` present). sha256 `1130194ed439acc43167dfba1bb35eedcb24fbcb4bd5cecb1a07be7e2592624a`.

### 52. **Web console bug sweep: exam was broken end-to-end, 51 dropdown items unanswerable (2026-11-05)** — the owner reported three symptoms while trying the handed-over build: "Exam → HTTP 404", "mark for review doesn't work", "this question is completely broken". All three were real; the exam had never been usable from the UI.
    - **1. Exam API called with GET.** `api()` in `spa-api.js` defaults to GET when no body is passed, and `examBegin/examStart/examReview/examFinish` all omitted the body. The server routes are POST-only, so Begin/Review/Finish fell through to `404 not found` — the literal "HTTP 404" the owner saw. Fixed by passing `{}`.
    - **2. The exam view never wrote `store.state`.** Only `spa-question.js` assigned it, so in exam mode `store.state` was null/stale. Consequences: the countdown timer never started (`mode !== "exam"`), the flag button returned early (dead click, no request), and `examNext/examPrev` read `index` as 0 every time, so **Next always jumped to question 2**. This is the root cause of "the exam doesn't behave". Fixed: `renderExamState` now assigns `store.state = s` first.
    - **3. "Mark for review" was hidden on every locked question** (`el.examFlag.hidden = !!ex.locked`) — and the exam opens on the case study, which is locked, so the button was absent exactly where the owner looked. Now always shown; enabled for case-study and standalone questions, disabled with a tooltip for series questions (which genuinely cannot be revisited).
    - **4. Palette lost the state of the current cell.** The server marked the current question `current` only, so a flagged or answered question showed no flag/answer colour while you were on it. `_examQuestionAt` now emits `answered`/`flagged` booleans per cell and the UI applies both classes.
    - **5. Review list dropped case-study flags and could not show two tags.** Review now includes case-study questions (only the linear series is excluded), and a row shows `unanswered` and `flagged` together. `tests/exam.test.mjs` updated to the new contract (case + standalone reviewable; series not).
    - **6. 51 gradeable dropdown items were unanswerable.** Validation uppercased the selection but compared it to case-sensitive option values ("Auto Date/Time", "The relationship"), so any text-valued dropdown failed with `Unknown option(s): AUTO DATE/TIME, THE RELATIONSHIP.` Fixed in `web/server/loop.mjs` (ordered + generic branches) and `engine/core/cert-core.mjs#normalizeSelected` by upper-casing the allowed set / canonicalizing through a case-insensitive map.
    - **7. The hint was hardcoded** `A-H select · Enter submit` for every question type. Now set per type (`#q-hint`) — "Choose a value for every blank", "Click the correct area on the image", etc.
    - **Verification (browser, Chrome):** all seven gradeable types exercised through the real DOM (mcq, multi, dropdown, build-list, drag-drop, hot-area, active-screen) — control renders, submit enables after interaction, answer accepted and graded; exam audited end-to-end (intro → case study first → series locked → flag/unflag on case and standalone → palette states → review → finish → results → new exam), zero page/console errors. `npm test` 123/123, steward 0 findings.
    - Zip rebuilt: `cert-coach-private-20261105-1343.zip`; the existing extract was patched in place (8 files) and its stale `web.lock` removed.

### 53. **The UI audit became permanent Playwright specs (2026-11-05)** — the bugs in #52 shipped because 123 unit tests never touch the DOM. Two specs now do.
    - `web/e2e/ui-types.spec.mjs` — one test per gradeable type (mcq, multi, dropdown, build-list, drag-drop, hot-area, active-screen). Each seeds practice onto a node that holds exactly that type, then asserts the right control renders, the hint is type-specific, Submit enables after interaction, the answer is accepted, and feedback appears. Fails on page/console errors.
    - `web/e2e/ui-exam.spec.mjs` — intro (case-study section advertised, Begin enabled) → question 1 is the case study → timer counts → flag visible/enabled/toggles on the case study and standalone, **disabled with a reason** on series → palette shows flagged + answered → Next advances exactly one → selection survives navigation → review lists both tags → finish renders the score → New exam starts clean.
    - `tests/fixtures.mjs` gained `makeTypesWorkspace()` (7 nodes, one item per type, text-valued dropdown, `<g data-area>` regions so label clicks hit the region) and `makeExamWorkspace()` (2 case + 2 series + 2 standalone, `sim_size: 6`). Both are synthetic: banks never ship in the npm package, so specs cannot depend on `PL300/`.
    - **Negative-verified:** reverting `store.state = s` fails `ui-exam`; reverting the case-insensitive option lookup fails `dropdown` and `drag-drop`. Restored, all pass.
    - `npm run test:e2e:playwright`: 12 passed, 1 skipped (real-model chat needs a key), 15.7 s. `npm test` 123/123, steward 0 findings.
    - Zip rebuilt: `cert-coach-private-20261105-1343.zip` re-cut with the specs; the extract was updated in place.

### 54. **Study view stranded on "Loading..." when an exam owned the session, and no way to abandon an exam (2026-11-05)** — after an exam was begun (in testing, or by clicking Exam), the Study tab showed the `#loading` placeholder forever.
    - **Cause:** state routing was global — exam phases rendered into the exam view, so nothing ever replaced the study view's `#loading` placeholder, and bootstrap always called `setView("study")` even when the active state was an exam. The view was simply never populated.
    - **Fix:** `isExamState()` now classifies states by **phase** (`exam_intro`, `exam_review`, or `question`/`feedback`/`mock_summary` with `mode: "exam"`). `mode` alone is not enough — after a stop/finish the loop keeps `mode: "exam"` with `phase: "idle"`, which previously hid the Study view with nothing rendered (`study hidden`, empty intro). Bootstrap now lands on the view that owns the state; clicking **Study** during a live exam re-renders the exam and explains "An exam is in progress".
    - **New control: "Abandon exam"** in the exam nav row. Before this, the only way out of a 50-question exam was to finish it. It calls `/api/stop`, returns to Study and confirms "progress.json was not modified".
    - **Spec:** `ui-exam` gained a second test — begin an exam, click Study (asserts you are returned to the exam with the notice), abandon, and assert Study is usable again with `#loading` hidden. `npm run test:e2e:playwright`: 13 passed, 1 skipped. `npm test` 123/123.

### 55. **"stopped by client" leaked into the learner's idle card (2026-11-05)** — leaving an exam (or any stop) made the Study tab read *"Ready when you are · stopped by client"* with no explanation of what happened.
    - **Cause:** `http.mjs` calls `loop.stop("stopped by client")`, and `stop()` reused that same string for both the diagnostic log line *and* `meta.note`, which `renderIdle` prints verbatim. An HTTP-layer token was being shown as learner-facing copy.
    - **Fix:** `stop()` now separates the two — the raw reason still goes to `study_log.md`/status, while `humanStopNote()` maps it to a sentence ("Session stopped — nothing was scored or saved.", "Session closed because the certification changed.", "…the console shut down."). `renderIdle` additionally refuses to print a bare internal reason (`client`, `SIGINT`/`SIGTERM`) from older persisted state.
    - **Spec:** the abandon test now asserts `#idle-note` never matches `/client|sigint|sigterm/` and reads as a sentence.
    - `npm test` 123/123 · e2e 13 passed / 1 skipped · steward 0 findings. Zip rebuilt: `cert-coach-private-20261105-1520.zip`.

### 56. **LAN mode: `--host` for the server and `-BindHost` for the launcher (2026-11-05)** — the owner asked to use the console from other machines. The bind address was hardcoded to `127.0.0.1`, so it was unreachable off-box by design.
    - `web/server/main.mjs` gained `--host <ADDR>` (default `127.0.0.1`). On a non-loopback bind it prints a WARNING naming the address and the exposure (the question bank goes with it), because the token is the only auth.
    - `lanAddresses()` picks the URL to advertise: real LAN ranges first (`192.168/10/172.16-31`), and virtual-switch adapters (vEthernet/WSL/Hyper-V/VMware) are ranked last — the first version advertised WSL's `172.19.128.1`, which no colleague can reach. All candidates are printed with their interface names.
    - `Start-CertCoach.ps1` gained `-BindHost` (not `-Host`, which is a PowerShell automatic variable) and prints the exact `New-NetFirewallRule` line the admin needs.
    - Operator notes from the live run: Windows profile was **Public**, so inbound was blocked; `New-NetFirewallRule` needs an elevated shell. Verified `0.0.0.0:5601` answers on `192.168.114.57` locally (200); opening it to the LAN is one elevated command. Token for the LAN instance is a generated 24-char value, not the old `pl300`.

### 57. **LAN mode broke every POST, and a repeat probe ended before question 1 (2026-11-05)** — after moving the console to `--host 0.0.0.0`, the Study tab showed *"Cross-site request rejected."* and "Start 20-question probe" appeared broken.
    - **Bug A — the CSRF guard was loopback-only.** `originAllowed()` accepted just `127.0.0.1`/`localhost` origins, so a page served from `http://192.168.114.57:5601` had *every* POST (start, answer, next, exam/*) rejected with 403. Fixed by allowing the request's own `Host` as an origin: a browser cannot forge `Origin`, so this stays a genuine cross-site check while letting the LAN page work. Added a unit test in `tests/web.test.mjs` covering LAN same-origin (allow), foreign host / other port / https (reject), and `cross-site` (reject).
    - **Bug B — `loop.asked` was never reset between runs.** It only started at 0 in the constructor, so a second probe began at "questions already asked" and the `asked >= probeSize` guard armed "probe complete" *before asking anything* (and any practice run's questions counted toward it). `start()` now resets `asked = 0`; a resume still restores the persisted count from page state.
    - **Copy:** the answer-timeout note read "paused: no answer in time" → "Paused — no answer for a while. Start again when you are ready."
    - **New spec `web/e2e/ui-start.spec.mjs`:** each of the three idle-card buttons (practice / 20-question probe / test) must POST `/api/start` with a 2xx, render a question whose meta matches its mode, contain no "Cross-site request rejected", and then accept an answer (feedback for practice/probe; the next question for a test, which withholds feedback). Fails on any page error.
    - Verified live over the LAN origin: probe → `202`, question `… #1 … probe 1/20`; practice → `#1`; test → `mock 1/…`. `npm test` 124/124 · e2e 16 passed / 1 skipped · steward 0 findings.

### 58. **SAP-C03 deep pass: theory scaffold → 21 sourced sections, bank 20 → 111 items (2026-11-05)** — the owner asked to focus fully on SAP-C03. Starting state: blueprint verified, 20 items, **9 of 21 nodes empty**, domain share skewed (cost 5% vs 15), and `theory.md` an explicit scaffold ("deep theory is a follow-up research pass").
    - **Blueprint re-read from source:** all five domain pages fetched, capturing the ~120 skill statements. Also fetched AWS's official **in-scope services** list (104 services) into `SAPC03/research/in-scope-services.md` as a coverage checklist; confirmed the exam has **two response types** (4-option multiple choice and 2-of-5+ multiple response).
    - **Five research agents, one per domain**, each authoring `research/domain<N>.md` (per-node theory: unconditional truth → mechanism → decision rules → traps → source) and `research/domain<N>.questions.json` (scenario items, each with `source_url` + a verbatim `doc_quote`). 91 items: 20/20/16/15/20.
    - **Merge tool `SAPC03/merge_research.mjs`** folds them in: rewrites `theory.md` as a `<!-- DEEP_PASS -->` (21 anchors, 1:1 with the DAG) and appends bank items with stable `md5` ids (`md5(node|stem)`, idempotent), refusing any item without an official `https://docs.aws.amazon.com` source or an answer outside its options.
    - **Verification gate `SAPC03/verify_quotes.mjs`** re-fetches all 86 unique cited pages and checks each `doc_quote` still appears (punctuation-insensitive). First run: 74/91 — but 17 were matcher artefacts (inline tags inject spaces); after squashing punctuation, **89/91**. The two genuine misses: a Guardrails sentence the doc renders with a typo ("irrelevant to to"), fixed by quoting an exact fragment; and a data-residency item whose whitepaper URL now redirects to a marketing page — **demoted to unverifiable, study-only**. A third was re-cited to the live page that actually carries the sentence.
    - **Result:** 111 items (110 confirmed · 1 unverifiable · 0 pending), 21/21 nodes used, shares 24.3/22.5/15.3/18/19.8 vs 25/25/15/15/20, `validate` PASS with **0 warnings**, progress re-seeded to 111 items (0 attempts).
    - **Known gaps for the next pass:** no multiple-response items yet; 13 in-scope services appear only in theory, 11 not at all.

### 59. **SAP-C03 prerequisite layer + study path + local labs (2026-11-05)** — the owner reported he had never sat CLF-C02 or SAA-C03, had only used EC2/S3/VPC, and was "guessing constantly". That reframes the probe: the misses are missing prerequisites, not Professional-level gaps.
    - **`SAPC03/prereqs/`** — three research agents wrote the assumed knowledge in 16 sections (`layer0.md` cloud literacy at CLF-C02 depth, `layer1a.md` core building blocks, `layer1b.md` design patterns at SAA-C03 depth) with **48 concept checks** carrying `source_url` + `doc_quote`. `merge_prereqs.mjs` folds them into `PREREQS.md` + `questions.json`, tagging each section with the SAP-C03 nodes it feeds (20 of 21 nodes; `responsible_ai` is Professional-specific and has none).
    - **Deliberate design choice:** prerequisites are **not** in `bank.json`/`dag.json`. `validate.mjs` requires every domain `weight_min > 0` and weights summing to 1.0, so a "foundations" domain would break the invariant or distort blueprint-weighted readiness — and AWS does not test this material at Professional level. They are taught and checked separately.
    - **`SAPC03/STUDY_PATH.md`** — the ordered route: Phase 0 prerequisites (with the section→node map and a minimum gate), Phase 1 the five roots (SCP∩IAM, placement, cache-by-API, org-root governance, delegation≠storage), Phase 2 blueprint breadth in weight order, plus the session loop and the four readiness metrics.
    - **`SAPC03/labs/FLOCI_LABS.md`** — eight 10-minute exercises against **Floci** (free MIT AWS emulator, no account, port 4566): role vs user + cross-account AssumeRole, Organizations/SCP, tag policy vs SCP, S3 versioning + Object Lock, DynamoDB key/GSI, SQS FIFO + DLQ, Step Functions `waitForTaskToken`, CloudFormation StackSets. **Status: draft, untested** — Docker Desktop's service is stopped on this machine and there is no AWS CLI, so L0 is a smoke test and each lab states what to observe rather than asserting emulator behaviour. Floci documented limits are listed explicitly (inert autoscaling, FIS no-fault, canned Bedrock, unverified SCP enforcement).
    - `validate` PASS · steward 0 findings · `bank.json` and `dag.json` untouched by this pass.

### 60. **Skill Builder plans captured through the owner's own session, and mapped to the DAG (2026-11-05)** — the owner wanted the AWS exam-prep/learning plans used, but every Skill Builder URL is login-walled; anonymous fetches return the sign-in shell.
    - **Method:** `tmp/sb-capture.mjs` launches a **visible** Chrome with a dedicated persistent profile (`~/.cache/cert-coach-sb-profile`), waits for the owner to sign in himself (never sees the password), requires both a real Cognito session cookie **and** a non-login plan page before proceeding, then reads the four URLs into `SAPC03/research/skillbuilder-plan.md` (48 KB, checked for PII: none). First attempt failed honestly — a loose "signed in" heuristic matched hidden nav text and captured the login screen; detection now demands the session cookie.
    - **What the plans contain:** the **SAP-C03 exam prep plan has no teaching content** — 16 items that are Exam Prep Overview, one Official Practice Question Set, and per-domain Review/Practice/SimuLearn (two SimuLearn entries are SAP-C02, retiring 2026-11-17). All instruction sits in the two **Associate-level** Solutions Architect plans (36 and 25 trainings, with labs). That independently corroborates the prerequisite gap the owner reported.
    - **`SAPC03/research/skillbuilder-mapping.md`** maps every module to our nodes: Associate plan → prereq sections P0/P1/P2; Advanced plan → the five roots and the nodes the probe missed (multi-account → R1, peering vs TGW → R2, hybrid → Outposts miss, responsible AI → the confident-wrong node). `STUDY_PATH.md` now names the plan as the external spine for Phases 0 and 1.
    - **Labs:** three Advanced-plan labs cannot be reproduced locally (VPC logging/troubleshooting, HA with real traffic, DMS with a real source) — those need AWS lab access; Floci labs L1–L8 cover the rest. Service Catalog appears in the plan but is outside the SAP-C03 task list, so it is deliberately not modelled.
    - Security note recorded: the capture profile holds Skill Builder session tokens; nothing was copied into the repo, and the directory can be deleted at will.

### 61. **Session context is now persisted per cert; codes are decoded for the learner (2026-11-05)** — the owner made two corrections: (a) I had been speaking in internal codes (`P0.1`, `R1`, `L1`, node ids, `box 1`) that he never invented and cannot decode, and (b) nothing carried the *reasoning* of a session forward, so a new session would re-litigate decisions.
    - **`<CERT>/CONTEXT.md`** (new convention, SAPC03 is the first) — who the learner is (no prior AWS certs, EC2/S3/VPC only, so a confidence-1 miss is a missing prerequisite), the current numbers, the priming map, **every decision taken with its reason** (prerequisites unscored because `validate.mjs` forbids a 0-weight domain; teaching order roots-then-breadth; teach-back on the four experience-dependent topics; Floci instead of a real account; the Skill Builder capture method), the honest open gaps, and the next actions in order.
    - **`<CERT>/GLOSSARY.md`** — decodes every code used in the workspace: the 16 prerequisite sections, the five roots, the eight labs, `box 1/2/3`, readiness/coverage, the four verification statuses, the five tool names, and all 21 concept nodes in plain language. Rule added: never say an undecoded code to the learner; a new code goes in the glossary in the same edit.
    - **Wiring so it cannot be skipped:** `AGENTS.md` *Start here* now requires reading the cert's `CONTEXT.md` + `GLOSSARY.md`; the certification-coach skill §2 Resume does the same, with "do not re-litigate a recorded decision without new evidence"; `HANDOFF.md` Part 1's SAPC03 row was stale (still "20 items") and now reads 111 items / readiness 0.488 at 13% coverage.
    - **Humanised the study artefacts:** `STUDY_PATH.md` tables now lead with plain names ("What the cloud actually is") and keep the code as a secondary column; the labs table likewise ("Roles vs users, cross-account AssumeRole" · L1).

### 62. **`Start-Study.ps1` — one command to open the study agent (2026-11-05)** — the owner asked how to start the agent when he sits down to study.
    - New launcher. It verifies the workspace is complete, loads `.pi/extensions/cert-coach.ts`, and passes an initial prompt that forces the resume contract: *read this cert's `CONTEXT.md` + `GLOSSARY.md`, run `cert_status`, report in plain language, then ask which resume action to take*. `-Resume` continues the last session; `-DryRun` prints the command; `-Model` overrides the model.
    - It also surfaces the one-surface rule: if `.cert-coach/web.lock` names a live console for this workspace, it warns that `cert_ask` will refuse until that console is closed.
    - **Bug found and fixed in both launchers:** `Start-Study.ps1` was written as UTF-8 without a BOM and contained an em dash; Windows PowerShell 5.1 reads `.ps1` as ANSI, so the file failed to parse ("string is missing the terminator"). Both launchers are now **ASCII-only** and verified with `[Parser]::ParseFile` (both "parses clean"). Non-ASCII in `.ps1` is now a known trap for this repo.
    - `AGENTS.md` documents the two surfaces (terminal = teach/quiz, browser = read/practice/test) and the lock rule; `SAPC03/CONTEXT.md` §8 carries the exact command, the phrases to type, and the browser alternative.

### 63. **Full web-console UI audit: every control, card transition, option type and SVG diagram (2026-11-05)** — the owner asked for an exhaustive evaluation of buttons, card transitions, option controls and the rendered diagrams. Delegated to an audit subagent with a fixed inventory; it ran a Playwright harness over deterministic fixtures plus the real PL-300 SVG items.
    - **Result: 59 checks — 58 PASS, 0 FAIL, 1 SKIP** (SKIP = SAP-C03 has no diagram items). Report: `docs/UI_AUDIT.md` (evidence column quotes the observed state per check).
    - **HIGH bug found and fixed — `#exam-review-back` was a dead end.** `loop.examNav()` rejected phase `exam_review` with `PHASE: Exam navigation requires an open question`, so "Return to exam" stranded the learner on the review screen. Now accepts `question` **and** `exam_review`; verified returning restores index 0 and that locked case/series re-entry is still refused with `SECTION_LOCKED`.
    - **LOW fixed — stale phase pill.** `renderExamState` never updated `#phase-pill`, which showed the last study phase during an exam. Added `setExamPhase()` (exam intro / exam / exam review / exam results).
    - **LOW fixed — chat Stop looked inert.** `abortChat()` only POSTed `/api/abort` and waited for the `chat.done` event, leaving Send disabled and the status on "thinking" for ~2.4 s. It now clears `busy`, resyncs controls and shows "stopped" immediately.
    - **Adjudicated, not a bug:** `#submit` enabling after 1 of 2 answers on a multiple-response item is intended — the exam requires the full set for credit, but a learner must be able to submit a subset; the server accepts any non-empty subset.
    - **Diagrams:** 5 SVG items exist only in PL300 (3 hot-area, 2 active-screen); SAP-C03/DP600 have none. Verified render, no clipping (640×360 box inside the container), sanitisation (0 scripts, 0 on* attributes, `data-area` intact), selection styling (3× stroke), label-`<text>` clicks selecting the region, server accept (HTTP 202), and that exam navigation preserves the selection.
    - **New permanent spec `web/e2e/ui-controls.spec.mjs`** (10 tests) encodes the passing checks. Suites: `npm test` 124/124 · e2e 26 passed / 1 skipped · steward 0 findings.
    - Following the subagent's recommendation, the next audit pass should walk a *real* case-study exam end-to-end on PL300 (locked re-entry, series flag disable) and test `#chat-stop` against a real model rather than a fake child.

### 64. **The console can now show the cert's own material — new Plan tab (2026-11-05)** — the owner asked whether the Skill Builder material was "there", since the console only showed the exam path and the 21 theory topics. It was not: the prerequisites, study path, captured plans, mapping, in-scope list and labs were reachable only as files.
    - **Server:** `GET /api/docs` lists the documents that exist for the active cert; `GET /api/doc?path=…` returns one as markdown (400 KB cap). Both are driven by `DOC_FILES`, a hard **allowlist** — an unlisted path is a 404, so a crafted request cannot walk out of the cert folder.
    - **Client:** a seventh side-nav tab, **Plan**, built like the Theory view (list on the left, rendered markdown on the right, using the existing `renderMarkdownInto` so tables and code fences render). Documents are grouped: Start here (study path, context, glossary) · Learning (prerequisites, theory) · Skill Builder (mapping, captured plan) · Reference (in-scope services) · Practice (labs).
    - **Verified live** on the SAP-C03 console: 9 documents listed, default renders the study path, the prerequisites render ("What the cloud actually is…"), and the Skill Builder map renders with real module names ("Fundamentals of Architecting…", "Multi-Account…", "Transit Gateway…"); no console errors.
    - **Spec:** `ui-controls` now includes `plan` in its tab sweep and asserts the doc list renders and a document loads (fixtures ship only `theory.md`, enough to prove the route).
    - `npm test` 124/124 · e2e 26 passed / 1 skipped · steward 0 findings. `AGENTS.md`, `SAPC03/CONTEXT.md` and `GLOSSARY.md` document the new surface and the "add new artefacts to the allowlist" rule.

### 65. **Prerequisites became a real course (AWS-CORE); Plan tab removed; exam gated; console opens on a question (2026-11-05)** — the owner asked why the prerequisites weren't part of the learning path, and proposed making them a separate reusable course while keeping SAP-C03 clean. All four changes are in.
    - **`AWSCORE/` (code AWS-CORE) is a first-class workspace**: 16 nodes (cloud fundamentals / core building blocks / design patterns), **48 doc-verified questions**, its own `dag.json`, `theory.md` (16 anchors), `progress.json`, and `build_course.mjs` which generates the whole workspace from `AWSCORE/source/` (the three researched layers). `validate` PASS with **0 warnings**. `SAPC03/prereqs/` and `merge_prereqs.mjs` are deleted; `SAPC03/STUDY_PATH.md` Phase 0 now points at the course; `CONTEXT.md`, `GLOSSARY.md` and `AGENTS.md` updated.
    - **Why a workspace, not files:** the engine weights readiness by the cert blueprint, so a foundations domain inside SAP-C03 either breaks `validate` (every domain weight must be > 0 and sum to 1.0) or corrupts the readiness score. A separate workspace also gets its own spaced repetition and is reusable by anyone else lacking the Associate layer. `cert_meta.notes` states plainly that this is an internal course, that 33/33/34 is *our* weighting, and that 70/100 is a study threshold, not an AWS score.
    - **Plan tab removed** (client nav + view + loaders, and the `/api/docs` + `/api/doc` routes with their `DOC_FILES` allowlist). Side-nav is back to six tabs.
    - **Exam tab gated at 80% coverage.** `planSnapshot` reports `examUnlocked` + `examGate` (env override `CERT_COACH_EXAM_GATE=off` for tests); the SPA hides the tab, refuses the click with an explanatory notice, and refreshes the gate after every answer.
    - **The console now opens on a question**: bootstrap auto-starts practice when the loop is idle. The idle menu stays reachable mid-session by stopping the loop (SSE, no reload) — specs were updated to reach it that way rather than by reloading.
    - **UI re-audit (subagent, passes A–G): 35 checks, 35 PASS, 0 FAIL.** `docs/UI_AUDIT.md` rewritten with the re-audit section plus the preserved baseline; all five changes verified as intended, AWSCORE included.
    - **Bug from the re-audit, fixed:** the SSE `state` handler re-rendered the open question with no revision guard, so a status flush could wipe a selection made just after first paint (seen as a 1-in-5 drag-drop flake). Now an incoming state describing the same open question at the same revision is ignored.
    - Suites: `npm test` 124/124 · e2e **27 passed / 1 skipped** · steward 0 findings.

### 66. **Teaching chat and Logs tab retired to opt-in (2026-11-05)** — the owner is studying the AWS-CORE course, said it is going well, and asked to retire the two surfaces he never uses.
    - **Server:** new `--with-chat` and `--with-logs` flags; **both default to off**. `/api/bootstrap` now reports `ui: { chat, logs }` so the SPA has one source of truth. The library entry point (`createStudyServer`) keeps them enabled by default, so nothing that embeds the server changes behaviour.
    - **Client:** `applyUiPrefs()` sets `data-ui-chat` / `data-ui-logs` on `#app`; CSS collapses the right rail and widens the study column to `76px minmax(0,1fr)` (1142 px measured live, from ~780), hides the Logs tab, and `setView("logs")` silently falls back to study so a hidden tab is unreachable by code too.
    - **Launcher:** `Start-CertCoach.ps1` gained `-WithChat` / `-WithLogs`. `Start-Study.ps1 -Cert AWSCORE` works as before (the TUI was never affected).
    - **Tests:** `study.spec` now spawns with `--with-chat --with-logs` because it exercises those surfaces, proving the opt-in still works; `ui-controls` gained a default-UI test asserting `.rail` hidden, `data-ui-*="off"`, Logs tab hidden and `bootstrap.ui === {chat:false,logs:false}`, and its tab sweep no longer expects Logs.
    - **Live:** SAP-C03 console restarted on :5602 — opens on a question, rail gone, Logs hidden, no console errors. Also killed four stale test servers (ports 3994/3996/3997/3998) left over from earlier debugging, and restarted the PL-300 instance so it runs current code.
    - Suites: `npm test` 124/124 · e2e **28 passed / 1 skipped** · steward 0 findings.

### 67. **Two Practitioner PDFs read and filed; the `pi update` path error explained (2026-11-09)** — the owner dropped two PDFs in `SAPC03/raw` and asked to read them, and separately hit a `MODULE_NOT_FOUND` on `pi update --extensions`.
    - **The PDFs are CLF-C02 material, not SAP-C03.** `Copia de AWS SpeedRun2.pdf` (164 pp) is "AWS Cloud Practitioner SPRINT" — third-party Practitioner study notes across EC2 / S3 / databases / IAM / billing / support / architecting. `Copia de Cloud Practitioner Dictionary.pdf` (31 pp) is a glossary with keyword associations and exam tips. Both moved to **`AWSCORE/raw/`**, which is the course they serve; text extracted to `AWSCORE/raw/text/*.txt` (236 K and 69 K chars) so it is greppable.
    - **Analysis written:** `AWSCORE/research/pdf-source-notes.md` — what each is, which of our 16 topics each section supports, the 29 service names they raise that no course topic covers, and the six SAP-C03 in-scope services they confirm as exam-relevant but absent from our Professional theory (QuickSight, Beanstalk, DocumentDB, Directory Service, Timestream, OpenSearch). Five more absent services get **0 mentions** in the PDFs and must be authored from official docs.
    - **Rule recorded:** these are third-party notes, so they are a **signal, never truth** — searchable for keywords, but every fact must be confirmed on `docs.aws.amazon.com` before it can be graded. Two risks named: breadth-over-depth, and staleness (the dictionary predates renames we have already corrected elsewhere, e.g. Application Migration Service → AWS Transform MGN).
    - **The `pi` error:** in WSL, `pi` resolves to the **Windows** npm shim at `/mnt/c/.../node-v24.16.0-win-x64/pi`, which computes `basedir=/mnt/c/...` and then execs the Windows `node.exe` on `.../cli.js`; Windows resolves `/mnt/c/...` against the current drive, producing `C:\mnt\c\...` → `MODULE_NOT_FOUND`. **`pi` must be run from Windows PowerShell, not WSL bash.** The repo's launchers already do this (they invoke `pi` through PowerShell).
    - `validate` PASS for AWSCORE and SAPC03 · steward 0 findings.

### 68. **SAP-C03 gained its six missing services; AWS-CORE gained Practitioner breadth; the app now serves AWS-CORE (2026-11-09)** — following the PDF read (entry 67), the owner asked to author the six missing in-scope services into SAP-C03, add "all the info" to AWSCORE, and run the app on AWS-CORE.
    - **SAP-C03: 111 → 123 items.** One research agent authored theory + 12 questions for QuickSight, Elastic Beanstalk, DocumentDB, Directory Service, Timestream and OpenSearch — every distractor the *nearest rival* (Beanstalk vs CloudFormation; Timestream vs DynamoDB; DocumentDB vs DynamoDB; OpenSearch vs CloudWatch Logs; QuickSight vs Athena; Directory Service vs IAM Identity Center). `merge_research.mjs` gained two changes: it **appends** to a node's section instead of overwriting (several services share a node), and it includes the new `domain6-extra` batch. Shares afterwards 30.1 / 22 / 13.8 / 16.3 / 17.9, all inside the ±25% band, `validate` PASS with **0 warnings**.
    - **Learner state preserved twice:** the 16 probe attempts were kept (progress entries were *merged*, never re-seeded), and **102/103 quotes re-verified**. Two live-page drifts were fixed rather than ignored: the Prescriptive-Guidance `cloud-design-patterns/strangler-fig` page is gone (404 — the guide was retired) so the item was re-cited to the live `modernization-decomposing-monoliths/strangler-fig.html`; and two Well-Architected items cited an `architecture.html` that now redirects to an index stub, re-cited to `framework/welcome.html`.
    - **Renames/retirements the agent found and stated plainly:** QuickSight → **Amazon Quick** (QuickSight is now a feature, "Quick Sight"), and **Timestream for LiveAnalytics is being wound down** in favour of Timestream for InfluxDB. Both are in the theory text, not glossed over.
    - **AWS-CORE: 16 → 21 nodes, 48 → 63 items.** Five Practitioner-breadth sections added to `AWSCORE/source/` (edge and global services; analytics and ML; migration tooling; governance and support; advanced identity) — sourced from official docs, with the PDFs used only as a topic list. `build_course.mjs` was fixed first: it used to **reset** `progress.json`; it now keeps every recorded attempt and only adds entries for new items (10 answered kept, 15 added). `validate` PASS, **63/63 quotes verified**. Same renames recorded (Snowball Edge closed to new customers → Data Transfer Terminal; SageMaker → SageMaker AI; AMS → Transform MGN; Support plans change 2027-01-01).
    - **App now serves AWS-CORE** on the same URL (:5602, same token). Verified live: cert line `AWSCORE · probe`, opens on a question, 21 theory nodes, all three domains visible in Path, chat rail and Logs hidden, no console errors.
    - `AGENTS.md`, `SAPC03/GLOSSARY.md` and `AWSCORE/CONTEXT.md` updated to the new counts; steward 0 findings.

### 69. **Repository is now on GitHub (private), 2026-11-09** — `https://github.com/pablo-lujan/cert-coach`, branch `main`, first commit `f24d8e2` (1273 files, 69 MB).
    - **Tooling:** `gh` 2.103.3 installed as a portable binary at `C:\palujan\software\gh\gh.exe` (not on PATH). Authorised by device flow through the owner's existing browser session (`gh auth login --web`), so no token was pasted into the chat. `gh auth setup-git` wires the token into git's credential helper.
    - **What is tracked:** all five cert workspaces' `bank.json`/`dag.json`/`theory.md`, the 945 exhibit images under `<CERT>/vision_assets/`, the engine, web console, pi skills and docs.
    - **What `.gitignore` excludes, and why:** `node_modules/`, `tmp/`, `test-results/`, `playwright-report/`, `*.log` (generated); `.cert-coach/`, `*/progress.json`, `*/study_log.md`, `_backups/` (owner-only learner state — the same thing `export_private.ps1` strips, and per-machine, so it would conflict constantly); `*/raw/` (third-party scraped dumps: the 44 MB PL-300 simulator HTML and the two Practitioner PDFs — the repo's own rule is that they are not redistributed); `*.zip` (exports).
    - **Policy note for the next session:** the repo is **private on purpose** — it contains question banks. Nothing here changes the rule that the npm package ships code only and that banks stay inside the org. If a public mirror is ever wanted, it must be generated code-only (strip every `<CERT>/bank.json`, `raw/` and `vision_assets/`), not by flipping this repo's visibility.

### 70. **An interrupted probe restarted from question 1 — fixed (2026-11-09)** — the owner was mid-probe in AWS-CORE when the run stopped; afterwards the probe began again at 1/20, so he was re-answering questions he had already done. He asked to "remove the idle option", but the clarification showed the idle menu was not the problem — **nothing was removed**.
    - **Two root causes.** (a) The probe counter (`this.asked`) lives in memory only; `stop()` persisted nothing about it, so the number died with the run. (b) The **mode** was not persisted either: a restarted server always constructed the loop with `--mode practice`, so an interrupted probe silently became a practice run — which is why it looked as if it had "reset".
    - **Fix in `web/server/loop.mjs`:** `stop()` now writes `meta.lastMode` plus `meta.probe = { answered, total, done }`, where `answered` is `asked` minus the question still on screen (so a stop costs nothing). `start()` adopts the mode recorded in page state unless the caller pinned one (`modePinned`), deliberately excluding `mock` because its answer list is memory-only and resuming it would be a lie. The open-question resume branch also restores the counter.
    - **Fix in `web/public/app.js`:** the console's auto-start resumes an unfinished probe (`meta.lastMode === "probe"` && `probe.answered > 0` && not done) instead of starting practice.
    - **Verified** with two simulations: stop mid-probe then a fresh process → mode `probe`, next label 3/5; kill mid-question then a fresh process → mode `probe`, same label 4/20 (continues, does not restart). `npm test` 124/124 · e2e 28 passed · steward 0 findings.
    - **Honest limit:** the counter that was lost before this fix cannot be reconstructed — the answers themselves are recorded in `progress.json`, but the "probe 7/20" position was memory-only.
    - **Separately confirmed:** the Exam tab is not gone, it is **gated at 80% coverage** (owner's own earlier request). AWS-CORE currently shows 25/63 items = 39.7%, so the tab unlocks at 51 items.

### 71. **Practice served the same question repeatedly — the selection policy ignored due dates (2026-11-09)** — the owner reported "questions on AWSCORE are being repeated". The log confirmed it: `q_217873548ef1` was served three times in 48 minutes and two others twice, all well before their due dates.
    - **Root cause:** `selectQuestion` filtered for `probe` (unseen only) and `drill` (box 1, or box 2 that is due), but **`practice` applied no filter at all** — a weighted draw over the entire bank. An item answered minutes earlier, or a review due in three days, could come straight back. `lastQid` exclusion only prevented an immediate repeat.
    - **Fix in `engine/core/cert-core.mjs`:** practice now prefers never-seen (coverage), then items actually due (retention), and only when neither exists falls back to anything — reporting `fallback: "all-seen"` so the repeat is visible rather than silent.
    - **Test contract updated:** `tests/pool-exhaustion.test.mjs` had asserted the old intent ("practice never claims a fallback (repeats are the point)"). Replaced with two tests: practice prefers unseen while any remain, and falls back honestly with `all-seen` once everything is seen and nothing is due.
    - **Verified:** against the real AWS-CORE progress (30 of 63 seen), 30 practice draws returned **0 already-seen items**; five consecutive live draws were five distinct questions.
    - **Self-inflicted damage, cleaned up:** the live verification answered 5 questions in the owner's real workspace. All five were previously unseen, so their entries were reset to box 0 and the five `study_log.md` lines removed — answered items back to 30, `validate` PASS. Backups kept at `/tmp/awscore-before-cleanup.json` and `/tmp/awscore-log-before-cleanup.md`.
    - `npm test` 125/125 · e2e 28 passed · steward 0 findings.

### 72. **Standalone shareable DP600 test: one HTML file, no install (2026-11-09)** — the owner asked to analyse the DP600 material and make a web version he can hand to another person to try.
    - **New builder `engine/scripts/build_standalone.mjs <CERT>`** emits `dist/<CERT>-standalone.html`: practice + timed test over the verified bank, with **no server, no Node, no npm, no network**. Data is embedded; the file opens by double-click and is ~100 KB.
    - **DP600 analysis it encodes:** 124 items in the bank, **81 gradeable and answer-verified**, of which **72 are usable offline** (9 dropped because their exhibits are remote URLs that are not stored in `vision_assets`). Mix of the 72: prepare_data 41.7% (blueprint 45-50), semantic_models 25.0% (25-30), maintain_solutions 33.3% (25-30); 37 of 38 DAG nodes covered; 10 multi-select, 62 single-answer.
    - **Behaviour:** Test mode draws once without repeats (50 / 40 / 20 questions, time scaled from the official 100 minutes), palette navigation, finish-and-score with per-section percentages and a review of every miss including the explanation and the source URL. Practice mode gives immediate feedback, prefers unseen questions, and remembers what you have seen in `localStorage`.
    - **Two bugs found while building it:** options were rendered in bank order (answer positions were learnable — now shuffled once per question instance, stable across re-render), and multi-select items were rendered single-answer because the builder read a `multi` flag that the bank does not set — it is decided by `answer.length > 1`. That made 10-12 items impossible to answer.
    - **Honesty baked into the page:** the footer states that the answers are inside the file (anyone can read them), that only doc-confirmed answers are included, which items were dropped and why, and that a raw percentage cannot reproduce Microsoft's scaled 700/1000 score — the 70% line shown is a study target.
    - Copied to the Desktop as `DP600-standalone.html`; `dist/` added to `.gitignore` as a generated artifact.

### 73. **Portable coach: one HTML file with probe, path, readiness, boxes and theory (2026-11-09)** — the owner asked whether the shareable DP600 file had the probe and the personalised path. It did not: it was a test + practice drill with a `localStorage` "seen" set. He asked for the full coach, theory included.
    - **New builder `engine/scripts/build_coach.mjs <CERT>`** emits `dist/<CERT>-coach.html` (~178 KB for DP600): **Path** (probe → readiness/coverage → per-section table → weakest topics with a drill button), **Practice** (Leitner boxes with real intervals — 1/3/14/30 days, preferring unseen then due), **Theory** (all 38 sections embedded, rendered by a 40-line markdown converter, with the node's official source link and a "drill this topic" button) and **Test** (50/40/20 with a scaled timer, palette, per-section score and a miss review). State lives in `localStorage`; nothing leaves the machine.
    - **Same rules as the console:** only confirmed/corrected items; items whose exhibits are not stored locally are excluded (9 for DP600); readiness is blueprint-weighted **accuracy over attempted items** with domains you have not touched excluded and the rest renormalised; coverage is attempted ÷ total; the **test stays locked until 80% coverage** and says how many questions are left; a Reset button clears the browser state.
    - **Two bugs found by testing it:** theory headings are `### anchor — Title`, so keying on the whole line left all 38 sections unmatched (now split on the spaced dash), and node titles resolved to ids because the payload carries `title` as `t`.
    - **Verified in Chrome from file://**: full 20-question probe completes and flips the Path to "done"; readiness 26% / coverage 28% after it; box + due recorded and surviving a reload; test locked at 0% coverage and unlocked once 58/72 (81%) were seen; the timed test then runs (40:00 timer, 20-cell palette). No console errors.
    - **Honest limits kept in the footer:** the answers and theory are inside the file (anyone can read them), README-style honesty about dropped items, and that Microsoft's 700/1000 is a scaled score a raw percentage cannot reproduce.
    - Both files are on the Desktop (`DP600-coach.html`, `DP600-standalone.html`); `dist/` stays gitignored as generated output.

### 74. **Portable coach built for SAP-C03 as well (2026-11-09)** — `node engine/scripts/build_coach.mjs SAPC03` → `dist/SAPC03-coach.html` (233 KB), copied to the Desktop.
    - **Contents:** 122 of 123 bank items included (1 excluded as unverifiable), **0 dropped for missing exhibits** (the SAP-C03 bank has no image items), 21 theory sections (the DEEP_PASS, each keyed by its DAG anchor), probe / path / readiness / boxes / gated test as for DP600.
    - **Mix inside the file:** arch_cloud 30.3% (blueprint 25) · security_gov 21.3% (25) · cost 13.9% (15) · resilience 16.4% (15) · ops 18.0% (20). Slightly architecture-heavy because the six extra in-scope services were authored into that domain.
    - **Format gap, stated plainly:** **0 multiple-response items** — every item is single-answer, while the real SAP-C03 has 2-of-5+ questions. The coach cannot rehearse that format until the bank gains some.
    - **Gating:** test unlocks at 80% coverage = **98 of 122** questions seen, which is deliberately strict for a 2.5-hour exam that expects breadth.
    - **Verified from file://**: tabs and locked test at 0% coverage, 21 theory nodes with "Unconditional truth" text and source links, probe runs (question 4 of 20 after three answers), practice feedback with a 587-character explanation and a source link, no console errors.

### 75. **Andragogy study read, appraised, and three of its ideas implemented in the portable coach (2026-11-09)** — the owner asked for an in-depth analysis of Knapke et al. 2024 (*Br J Biomed Sci* 81:12651, "Andragogy in Practice") and what to take from it.
    - **Analysis written:** `docs/LEARNING_RESEARCH.md` — what they did (26 workshops, 363 surveys, 605 comments, 6 andragogical principles), what they found (85% of comments fit; positives clustered on readiness-to-learn and problem-based orientation; **complaints** clustered on the role of experience and self-direction; one inductive theme was biological needs), and a critical appraisal: **the dependent variable is satisfaction, not learning** — no pre/post test, no delayed retention, no control, deductive coding inflates the fit, single institution. Treated as strong evidence about learner friction and weak evidence about outcomes.
    - **Implemented (coach builds):** (1) a **"Why the exam asks this"** line — blueprint section + its weight, derived from `cert_meta` (never invented) — in the Theory tab and under every wrong answer; (2) **self-direction after each answer**: *Same topic · Anywhere · Read the theory* instead of a single forced "Next"; (3) a **history echo**: "You last saw this N days ago — you got it wrong", which is the solo analogue of the paper's "role of experience".
    - **Verified in Chrome from file://**: SAP-C03 shows "Architecture Design … is 25% of the scored content, and this topic is one of the tasks it tests"; post-answer offers the three choices and "Read the theory" navigates; DP600 shows its own Prepare-data 45–50% line; no console errors.
    - **Ranked list left open** (in the doc, with cost/impact): retention measured ≥14 days after mastery (highest value — the data already exists in Box 3, we just never report it), a real needs assessment at onboarding, session shape with breaks, surfacing the learner's own written misconception notes, revisiting dialogue for topics that fail twice, and de-emphasising score-led framing.
    - Not taken deliberately: peer/team learning (structural — one learner), cohort simulation, and turning breaks into a software feature.

### 76. **Retention metric (delayed recall) + PL300 "data analyst" portable coach (2026-11-09)** — the owner asked for the retention metric, then for a standalone coach for the Data Analyst cert.
    - **Retention, defined and implemented in the engine.** `gradeAnswer` now records, per item, whether an answer came back after a real gap (`CERT_COACH_RETENTION_DAYS`, default **3** — the point where the Leitner ladder's +3/+14-day reviews begin, so a same-session repeat cannot flatter it). Counters `delayed`/`delayedCorrect`/`lastGapDays` live in `progress.json`; `core.retention(c)` aggregates overall **and per domain**, reporting `rate: null` when there are no delayed re-tests — a measured 0% and "no data yet" are deliberately different numbers.
    - **Surfaced in three places:** `/api/status → plan.retention`, the console's Path line ("retention X% (n/m re-tests after 3+ days)"), the TUI `cert_status` output, and the portable coach's Path stats (fourth tile, with an honest empty state). Tests: `tests/retention.test.mjs` (6 cases — no-data vs zero, same-session excluded, retained/forgotten, per-domain, 2-day vs 3.5-day threshold), registered in `npm test`.
    - **Portable coach now renders every question format**, which is what the Data Analyst bank needs: `build_coach.mjs` gained dropdowns (per-blank menus injected into `[n]` placeholders), build-list (arrow reordering), drag-drop (row→target matching), hot-area and active-screen (sanitised inline SVG with clickable regions and a visible click order). Grading follows the source semantics: positional for ordered formats, set-based otherwise; answers are displayed with their **text labels**, not option keys.
    - **Three bugs found while doing it:** every regex inside the builder's template literal had lost its backslashes (`[\s\S]` shipped as `[sS]`, breaking the page with "invalid regular expression"); the theory node list rendered **blank buttons** because the payload field is `t` and the list read `title`; and the `.nodebtn`/weakest-topic buttons shared that mistake.
    - **PL300 coach built:** `dist/PL300-coach.html` (562 KB) — **329 of 375** verified items; **46 dropped** because their exhibit images are remote URLs not stored locally (a real limitation of the offline format). All six types verified end-to-end in Chrome: mcq/multi, dropdown (graded Correct), build-list (answer shown as labels), drag-drop, hot-area, active-screen — Submit enabled only once complete, no console errors. 27 theory sections, 27 labelled nodes, why-line reads "Prepare the data is 25–30% of the scored content".
    - All three coaches (PL300, SAPC03, DP600) rebuilt and copied to the Desktop. `npm test` 131/131 · e2e 28 passed · PL300 `validate` PASS · steward 0 findings.

### 77. **Databricks Data Analyst (DA-ASSOC) portable coach built and verified (2026-11-09)** — the owner asked three times for "the dataanalyst coach"; the ambiguity was real (PL-300 *is* a Data Analyst cert), and he confirmed he meant **Databricks**.
    - `dist/DATABRICKSDA-coach.html` (161 KB, copied to the Desktop): the coach generator worked unchanged, because this bank is **all 91 single-answer MCQs** — no dropdowns, no build-lists, no SVGs, and nothing dropped for missing exhibits beyond **1** remote-image item. That is why it is 161 KB against PL-300's 562 KB.
    - **Why it looks different from the others:** 9 domains (so the Path table has nine rows), 45-question / 90-minute exam, and **no published pass mark** — Databricks scores 1–1000 with a scaled cut, so the file says "no published pass mark" instead of inventing 700. Its theory is a `DEEP_PASS` in a different house style ("Exam angle:" / "Lab:" instead of "Unconditional truth"), so the why-line and source links work but the unconditional-truth line is absent — a content difference, not a code path.
    - **Verified from `file://` end to end:** 90 verified questions, 36 labelled theory nodes with sources, full 20-question probe (readiness 26% / coverage 22% after it), practice grading with a box recorded and **persisting across reload**, the test locked at low coverage and unlocked at exactly 80%, then a real timed run (Question 1 of 50, 90:00 timer, 50-cell palette), no console errors.
    - Two self-inflicted test errors worth recording so the next session does not repeat them: the storage key is `cc_<DATA.cert>_coach_v1` and `DATA.cert` is **`DATABRICKS-DA`**, not the folder name; and `DATA` is a lexical `const`, so it must be referenced bare inside `page.evaluate`, not as `window.DATA`.
    - Known infidelity to note when sharing: `cert_meta.exam.question_count` is 45 and no `sim_size` is pinned, so the Coach offers 50/40/20 lengths; the full 50 in 90 minutes is slightly longer than the real 45-question paper, so the full-length rehearsal runs 50 in 90 minutes.

### 78. **DP-700: DAG written, dump ingested, 0 unmapped, validate PASS (2026-11-10)** — continuing the DP-700 bootstrap the owner started with the scraper.
    - **Dump is real:** `DP700/raw/DP700_questions.json` — 75 questions from 15 of 31 pages (free half), exam version `DP-700 V15.35`, all 75 carry answers, 37 have images, 28 are interactive.
    - **`dag.json`: 10 nodes** over the three published domains — workspace settings, lifecycle/version control, security and governance, orchestration; loading patterns, batch ingest/transform, streaming; monitoring, error resolution, performance optimisation. Every `doc_url` was fetched and returned **HTTP 200 before being attached** (six of my first guesses 404'd, so they were replaced rather than shipped). Dependencies give one root (`workspace_settings`) and no cycles; all 10 nodes end up used.
    - **Classification was the real work.** The first ingest left **38 items unmapped**, and 27 of those had *no domain at all* — which `validate` treats as a hard error, not a warning. Two causes: `ingest`'s STOP list ignores generic words ("workspace", "tenant", "sql"), so those keywords did nothing, and Microsoft's long scenario stems rarely contain a diagnostic phrase. Fixed the sanctioned way: read every unmapped stem and wrote `DP700/overrides.json` (38 md5 → node mappings, each with a comment). **Unmapped is now 0.**
    - **`validate` PASSES** with 75 items / 47 gradeable. Honest gaps recorded in `DP700/REVIEW.md`: analytics_solution 46.7% and ingest_transform 41.3% against a 30–35% blueprint while **monitor_optimize is 12% with only 6 gradeable items** (the dump is light there and 28 interactive items are not gradeable without a vision pass); 24 items have no explanation; one duplicate stem; and **all 75 items are still `pending` verification**.
    - One truncated stem (`b7a07054…`, requirement missing) was mapped only so validation could run, and is flagged in `REVIEW.md` — it is interactive and ungradeable, so no study decision depends on it.

### 79. **DP-700 theory written: 10 anchored sections, 2 547 words, 27 verified Learn pages (2026-11-10)** — the last artefact blocking teaching.
    - **Structure is exact by construction:** first line `<!-- DEEP_PASS -->`, then exactly **10 `###` sections whose anchors are byte-identical to the DAG node ids, in DAG order** (checked programmatically: 0 missing, 0 extra). `build_theory.mjs` now refuses to overwrite it — verified, that refusal is the gate for a deep pass.
    - **Content:** each section carries an unconditional truth, the mechanism, the discriminators the exam actually tests, and 1–2 named traps. Discriminators covered include workspace role vs item permission vs row-level security, deployment pipeline vs Git integration, pipeline vs notebook, Copy activity vs dataflow vs notebook, shortcut vs mirroring vs ingestion, eventstream vs Spark structured streaming vs KQL, and V-Order vs compaction vs partitioning.
    - **Verification:** 27 distinct Microsoft Learn URLs cited, **all 27 fetched and live**. The quoted numbers were spot-checked against their pages rather than trusted: the eventstream "1 MB message cap / 90-day retention / F4 minimum", Query Insights' 30 days of history, and the pipeline activity defaults ("Retry … Defaults to 1", "interval … default is 30 s", "timeout … default is 12 hours, maximum seven days") all appear verbatim on the pages the sections cite.
    - **Deliberately left out** where the docs did not settle it: KQL `hop()`/`session_start()` window syntax (the page fetched covered serialized row-sets, not time windows), so the streaming section asserts only `bin()` + `summarize` tumbling buckets. No SKU prices, capacities or question counts were invented; the mirroring free-storage-per-CU figure and the workspace item cap were dropped as inventory noise.
    - `validate` PASSES with 26 warnings, all pre-existing bank issues (free-half coverage, empty explanations, thin `monitor_optimize`, one duplicate stem) — none about theory.

### 80. **DP-700 docs pass: 47 gradeable items checked, 4 answer keys corrected, 0 gradeable pending (2026-11-10)** — the gate that was blocking study.
    - **Method:** three verification agents, one per domain, each reading every stem and option against Microsoft Learn pages it fetched. Batch format only (`DP700/verification_batch_*.json`), 47 per-item `q_…` targets, **no `node:` targets** (which would have rewritten whole nodes), no non-Learn URLs.
    - **Outcome:** **32 confirmed · 4 corrected · 11 unverifiable**. `cert_status` now reads *75 total · 36 gradeable · 36 answer-verified*; `verify_queue` reports **0 gradeable items pending**. The 28 remaining `pending` items are the interactive shells that were never gradeable.
    - **The four corrections, each independently re-checked by me against the cited page before applying:**
      | Item | Was | Now | Evidence on the page |
      |---|---|---|---|
      | `q_878b7257…` | an Azure DevOps pipeline | **a deployment pipeline** | Eventhouse appears in the deployment-pipelines supported-items list |
      | `q_72e8a32d…` | included Dashboard1 | **Lakehouse1, Model1, Report1 only** | "any Fabric or Power BI item **except Power BI dashboards** can be promoted" |
      | `q_f1cbc8d3…` | move the parameters cell to cell 1 | **move `%%configure` to cell 1** | "if it's not set in the first code cell, the pipeline run fails" |
      | `q_8e5f98f0…` | Drop statistics | **Disable V-Order** | "disabling V-Order can be useful for write-intensive warehouses … staging data" |
    - **11 unverifiable, all for the same structural reason:** the item depends on a case-study scenario or exhibit that the extractor could not capture (MAR1/Litware/medallion requirements, KQL code segments, DAG definitions, shortcut-cache tables). They are study-only, not graded, and each reason is recorded in `REVIEW.md`.
    - **Cost of honesty made visible:** gradeable items fell 47 → 36, and `monitor_optimize` now has only **4** gradeable items. That is the true state of this bank; inflating it would have been the alternative. The verify agent supplied concrete gap-question targets for that domain (retry vs fault tolerance; `project` vs `extend`; Query Insights schema views vs the Query activity UI; V-Order defaults).
    - `validate` PASSES with 24 warnings, all known bank issues.

### 81. **DP-700 `monitor_optimize` topped up: 4 → 20 gradeable items (2026-11-10)** — the thinnest domain could not measure anything, so 16 questions were authored from Microsoft Learn against the gaps the verification pass had named.
    - **Bank now 91 items · 52 gradeable · all 52 answer-verified**; `verify_queue` reports **0 gradeable pending**. `monitor_optimize` is **27.5%** of the bank (was 12%), split monitoring 8 / error resolution 5 / performance 7. Domain shares 38.5 / 34.1 / 27.5 — all inside validate's ±25% band.
    - **Two real defects caught in the authoring, both of the kind that quietly ruins a question set:** (a) **every answer was "A"** because keys were written in place instead of shuffled — options are now positioned so the key cycles (6 A · 4 B · 3 C · 3 D), verified programmatically; (b) the items were first minted as **`q_idx_N`** because the raw source carried no `md5`, so node overrides could not bind to them — fixed by giving each authored stem a content hash, making ids stable across re-ingest.
    - **They went through the normal pipeline** (raw source → `ingest` → overrides → verification batch), not hand-edited into `bank.json`, so a future re-ingest keeps them. Their 16 quotes were re-checked against their pages: one initially failed only because the page interleaves a table label with its description.
    - **Caveats recorded, not hidden:** the fault-tolerance item rests on the **Azure Data Factory** page (Fabric's docs have no equivalent page) — flagged in `REVIEW.md`; and eventstream/eventhouse monitoring had only one cleanly sourceable question, so that gap is thinner than the rest.

### 82. **DP-700 portable coach built for an internal user (2026-11-10)** — the owner asked for the shareable HTML; DP-700 is for a colleague, not for him.
    - `dist/DP700-coach.html` (118 KB) copied to the Desktop with a companion **`DP700-coach-README.txt`** written for the recipient (what it is, the four tabs, that progress lives in the browser, what is missing and why, and the caveats about answers being inside the file).
    - **49 of the 52 gradeable items embedded.** 3 were dropped because they depend on an exhibit image (a scenario table) the file does not carry; two are `loading_patterns`/`batch_ingest_transform` singles and one is a multi-select. 10 theory sections, why-line per section, test gated at **40 of 49** items (80% coverage).
    - **Verified from `file://` in Chrome:** meta line reads "49 verified questions · 10 theory sections · pass mark 700/1000"; four tabs; probe runs (question 6 of 20 after five answers); theory lists 10 labelled nodes with content and a blueprint why-line; practice grades and offers *Same topic / Anywhere / Read the theory*; no console errors.

### 83. **README refreshed to the current state and pushed (2026-11-10)** — the status table was from 2026-10-26 and every number in it was wrong (it still listed three certs, DP-600 at 117/74 and Databricks at 24 items).
    - **Status rebuilt from `validate.mjs`, not from prose:** six workspaces with items / gradeable / DAG nodes / full verified ledger / readiness — DP-700 91·52·10, DP-600 124·81·38, PL-300 532·375·27, Databricks 106·91·36, SAP-C03 123·122·21, AWS-CORE 63·63·21. Every gradeable item in every workspace is answer-verified; all six `validate` PASS (re-checked while writing it).
    - **Green figures corrected:** 131 unit tests and 28 Playwright E2E (1 skipped), replacing "83 tests + 4 E2E".
    - **Two new sections:** *Launching the coach* (the two launchers, `-BindHost`, `-WithChat`/`-WithLogs`, the one-grading-surface lock, opens-on-a-question, the 80% exam gate, retention on the Path view) and *Share it: one-file coaches* (both generators, all six question formats, and the three things it honestly cannot do: dropped exhibit items, answers inside the file, a raw percentage cannot reproduce a scaled score).
    - **Also added:** a "what lives in a cert workspace" block naming `CONTEXT.md`, `GLOSSARY.md`, `STUDY_PATH.md` and `labs/` — the files that make a new session productive — and the cert-specific tooling (`merge_research`, `verify_quotes`, `build_course`) in the Commands section.
    - **Honest caveats rewritten** to state the coverage numbers per workspace (DP-700 15/31 pages, DP-600 21/43, PL-300 47/95), that DP-700 is the newest and thinnest, that `unverifiable` ≠ unknown and is never graded, that readiness is not a probability of passing, and that retention reads `null` (not 0%) until a delayed re-test exists.

### 84. **Answer positions were all "A" in two workspaces; AWS extractors generated (2026-11-10)** — the owner reported that every correct answer in AWS-CORE was "A". It was true, and worse than reported.
    - **Measured before fixing:** AWSCORE **100% A** (63/63), SAP-C03 **88% A** (107/122). DP-700 was already 31%, and the three dump-based banks were normal (DP-600 16%, PL-300 18%, Databricks 13%). Both broken banks were **authored by agents that wrote the key first** — the same defect found in the DP-700 top-up.
    - **New tool `engine/scripts/shuffle_answers.mjs <CERT> [--apply] [--sources=glob]`** repositions options so the key spreads, **without changing what is correct**: correctness is matched by option TEXT, never by letter. Ordering is deterministic and seeded on the **stem only**, so `bank.json` and the authoring sources of the same item land on the same order — the first attempt seeded on `node`, which differed between bank (`node`) and source (`prereq`), and a rebuild silently reshuffled.
    - **Result:** AWSCORE A15 B19 C13 D16 (24/30/21/25 %) and SAP-C03 A29 B31 C35 D27 (24/25/29/22 %), stable across a rebuild. Verified the correct **text** is identical for **63/63** and **123/123** items against pre-change backups, and that AWSCORE's 45 answered items survived the rebuild untouched (ids derive from node|stem, never from option order).
    - **Two things worth remembering:** the *letter* recorded in older `study_log.md` lines may now point at a different text (boxes, due dates and the ledger are unaffected); and re-running `verify_quotes.mjs` afterwards surfaced **3 genuine doc-drift failures** — QuickSight/SPICE pages had been rebranded to "AWS Quick". Two were re-cited to the sentence the page now carries, and the third to "Quick includes the following features: AWS Quick Sight – Interactive data visualization and business intelligence". Quote check back to **102/103** (the one remaining is the deliberately demoted item).
    - **AWS extractors generated** with `cert_setup`: `SAPC02/` (SAP-C02), `SAAC03/` (SAA-C03), `CLFC02/` (CLF-C02) — extractor-only folders with no `cert_meta.json`, so `resolveCert` ignores them and they never appear as study workspaces. `AWS-DUMPS.md` records which dump feeds which course (SAP-C02 → SAPC03; SAA-C03 and CLF-C02 → AWSCORE), the freecram DOM dependency, the free-half limit, and that every dumped item still has to be verified before it can be graded.
    - **Bug found in bootstrap tooling:** `cert_setup` injected `SAPC02` / `CLFC02` / `SAAC03` because its normaliser only handled letter-plus-three-digits codes (DP-600, AZ-104). Fixed to preserve a typed dash, so `SAP-C02` stays `SAP-C02`; the three generated files were corrected. Existing extractors were unaffected.
    - **Also ported to the shared template:** the empty-bank guard and the item-type census, which until now existed only in DP-700's copy — every future extractor inherits them. `npm test` 131/131 · AWSCORE/SAPC03/DP700 `validate` PASS · steward 0 findings.

### 85. **Second extractor for examprepper.co — one question per URL, probe-first (2026-11-10)** — the owner asked for another way to pull all pages from examprepper, where he is signed in as pablo.lujan@nter.es.
    - **The site is shaped nothing like freecram.** Anonymous fetches are blocked (HTTP 429 / 403), so the structure was inferred from indexed copies of its pages: the URL is `/exam/<examId>/<questionNo>[/<discussionPage>]` — `44/41/5`, `4/111/4`, and the owner's `34/106`. That means **one question per URL**, not a paginated list; "all pages" = walk question ids 1..N. Community notes say its content mirrors examtopics.
    - **`engine/examprepper-extractor.js`** therefore works differently from the freecram one: it reads the exam id and current question number from the URL, **probes the live DOM first** (is the answer visible? which reveal button? is a total count discoverable? how many images?), then fetches `/exam/<id>/<n>` for every question with the session cookies, parses stems/options/answer/explanation/discussion, and emits the same ingest-compatible JSON as the freecram extractor.
    - **Deliberately diagnostic:** if the markup differs from its expectations it prints the probe line and downloads nothing — the same lesson as the empty-bank guard. Answer visibility is reported explicitly, because unless the answer is in the fetched HTML a plain `fetch` cannot see it (the fallback is a slower live-page walk, and the script says so rather than pretending).
    - `AWS-DUMPS.md` gained a comparison table (freecram = pages with `.qa` blocks; examprepper = question ids with click-to-reveal answers) and the limits: discoverable total or `MAX_QUESTIONS`, account-limited pages, and that every item still arrives `pending` until verified.
    - **Not yet validated against the live site** — anonymous access is blocked, so the first real run doubles as the probe. If it reports 0 questions, the probe line identifies the selectors to adjust.

### 86. **Examprepper extractor v2 — the reveal click was not really handled, and traversal needed a total (2026-11-10)** — the owner asked whether the Show Answer button and full traversal had been accounted for. They had not, and the v1 flaw was serious enough to record as a trap.
    - **v1's defect:** it clicked reveal only on the page the user had open, then used `fetch` + `DOMParser` for every other question. A DOMParser document is **inert** — clicking a node inside it executes nothing — so with click-to-reveal answers v1 would have produced a bank of questions with **no answer keys** and reported success. It also required a printed total ("Question 12 of 355") or a manual `MAX_QUESTIONS`, bailing otherwise.
    - **v2's reveal handling:** three strategies, tried in order of fidelity and selected by `MODE = auto` — **iframe** (loads the question same-origin in a hidden iframe, clicks the reveal *inside that iframe*, then polls up to 6 s for the answer markers), **popup** (same flow when CSP blocks iframes), **fetch** (accepted only when the answer is already in the HTML; a keyless fetch result is discarded). Keyless items are never silently accepted if a later strategy produced a key.
    - **v2's traversal:** follows the site's own **Next** control when present, otherwise walks question numbers upward and stops after **4 consecutive failures**. No total is needed. `START_AT` resumes, `MAX_QUESTIONS` caps, and a **"Stop & save what we have"** button writes out what was captured — so a long exam can be collected across sittings.
    - **Diagnostics:** every page logs `ok · options=4 · answer=B · clicked "Show Answer"`, so a run that reveals nothing is visible per line; keyless items land in `skipped` and `census.withoutAnswer`; `AWS-DUMPS.md` documents the three strategies and the DOMParser trap.
    - **Still unvalidated against the live site** — anonymous access is blocked (429/403). The first real run is the probe: if it reports no reveal control, the log names what it found instead of guessing.

### 87. **Examprepper blocks automated browsers (Code 21); probe script added (2026-11-10)** — the owner asked whether I could "connect by me" using his session. Tried it with the same Playwright persistent-profile approach that worked for Skill Builder.
    - **It failed, and the failure is informative:** the automated window reached every question URL but never received content — the log shows `len=110`, `len=120` for four minutes, i.e. the bot-challenge page. The owner saw **"Failed to verify your browser — Code 21"**. That is Cloudflare-style protection refusing a DevTools-driven session, so the console-paste path is the only viable one: it runs in his own Chrome, where the session is already trusted and no automation is involved.
    - **Refused to evade it.** Defeating bot protection on a site being scraped is unreliable and against its terms; the honest route is the script that runs in the real browser.
    - **`engine/examprepper-probe.js` (new, 40 lines):** reads one question page and prints a single `EPPROBE {...}` JSON line — answer markers, container classes, button labels, exam links, control/image counts — copied to the clipboard, changing nothing. This is the missing piece: the DOM has never been inspected, so the extractor's selectors are informed guesses and a blind 300-question crawl could silently collect questions without keys.
    - **Order pinned in `AWS-DUMPS.md`:** probe first, paste the `EPPROBE` line back, pin the selectors, then run the extractor.
    - Cleaned up the stray probe process and its waiting window.

### 88. **Examprepper extractor v3 — built from the probed DOM; two prior inferences were wrong (2026-11-10)** — the owner pasted the `EPPROBE` line from `/exam/34/1`, which settled the site's real shape.
    - **What the probe proved, correcting both earlier guesses:** `/exam/34/106` is **page 106, not question 106**; a page holds **five questions** paginated by buttons (`1 2 3 4 5`, `Next`, `Last`); each question is a **`div.chakra-accordion__item`** with its **own "Show Answer"** button and the answer absent from the DOM until clicked; options are **plain text lines** (no radios, no option classes — `optionish: 0`); and **exam 34 is SAP-C02**, not SAP-C03.
    - **v3 is therefore page-based:** it walks `PAGE_FROM … PAGE_TO`, loads each page in a hidden same-origin **iframe**, clicks every "Show Answer" **inside that iframe** (a parsed document cannot be clicked — the v1/v2 trap), then parses each accordion item's text into stem / `A. …` options / `Correct Answer: X` / `Explanation: …`.
    - **Self-validating by design:** it logs one line per page — `p1: items=5 revealed=5 parsed=5 · first answer=B` — keeps a `perPage` diagnostic array, flags keyless items, and ships with **`PAGE_TO = 2`** so the first run is a two-page smoke test rather than a 106-page crawl that might parse nothing.
    - `AWS-DUMPS.md` now documents the probed structure, the Code 21 block, and the smoke-test-then-crawl order; `engine/examprepper-probe.js` stays available for probing any other site shape.
    - Still untested end-to-end: the smoke run's log line is the next thing to read.

### 89. **Examprepper smoke run: parsing 3/5 and iframes blocked by the auth guard (2026-11-10)** — the owner ran v3 on two pages and pasted the console output.
    - **What worked:** cert detection (`cert=SAP-C02`), page-1 extraction (`items=5 revealed=5`), and the per-page log line that made the failure legible.
    - **Defect 1 — parsing:** only **3 of 5** items parsed, and one of those had no answer (`census {"mcq":2,"multi":1,"withoutAnswer":1}`). The option/answer text patterns are wrong for at least two item shapes.
    - **Defect 2 — iframes:** page 2 came back `iframe empty/blocked`, and the site's own log explains it: `redirecting exam/[[id]]/[[page]] to login page… sessionStorage {redirectTo:'/exam/34/2'}`. The SPA's auth guard runs inside each iframe and bounces it, so **the iframe strategy cannot be used** — page 1 only worked because it was already warm.
    - **Also learned:** the site reports `totalPages 106` and `currentPage 1` in its own console, so the page count is 106 (not a guess), and exam 34 is SAP-C02.
    - **Next probe (`engine/examprepper-probe2.js`)** answers both in one paste, from the top window where auth is valid: (A) clicks Show Answer and dumps the real text tail of two accordion items, so the option/answer/explanation patterns can be pinned exactly; (B) does one authenticated `fetch` of `/exam/34/1` and `/exam/34/2` to see whether the questions and answers are already in the server HTML or `__NEXT_DATA__` — if they are, the extractor becomes a plain fetch loop with no clicks and no iframes, which sidesteps the auth redirect entirely.

### 91. **Examprepper v5 — the reveal bug was stale DOM nodes, not the site (2026-11-10)** — the v4 smoke run (3 pages / 15 questions) gave the evidence: page 1 found 3 of 5 answers, **page 2 found 0 of 5**, page 3 found 4 of 5, and option counts of **10 and 16** where 4–5 are real.
    - **Root cause:** `revealAll()` collected every "Show Answer" button and then clicked them in a loop. Each click re-renders the Chakra accordion, so every button after the first was a **detached node** and its `.click()` did nothing — page 2 "clicked 5, revealed 0". The site was behaving correctly; the extractor was clicking ghosts.
    - **Fix 1 — re-query after every click:** loop `while (button without data-epClicked)` → mark → click → wait → re-query. One click can no longer invalidate the rest.
    - **Fix 2 — options from the DOM, not from text lines:** `optionsFromDom()` takes elements whose text starts `A. / B) / C:` and stops at the first gap in the letter sequence. The inflated counts came from explanation paragraphs being parsed as further options.
    - **Fix 3 — three-place answer lookup:** explicit `Correct Answer: B`, then any descendant flagged `class*=correct` / `data-correct` / `aria-label*=correct`, then the text parser.
    - **Diagnostics:** a per-page summary line now prints `page 2: items=5 revealed=5 parsed=5`, so the stale-node regression would be obvious at a glance; per-question lines still carry a `raw=` snippet when an answer is missing.
    - `AWS-DUMPS.md` now keeps a version-history table (v1 inert DOM, v2 wrong shape, v3 iframe auth, v4 stale nodes) so the next person does not rediscover them.

### 94. **Examprepper v8 — pagination cannot happen inside one document; crawl in a popup (2026-11-10)** — the console log from the owner's next attempt identified the real blocker.
    - **The log:** `currentPage 2` → `redirecting exam/[[id]]/[[page]] to login page…` → `/login` → `signed in!` → `currentPage 2` → `currentPage 1`. The site's auth guard bounces **every client-side page change** through `/login`, and after the bounce it lands on the wrong page. This is the same guard that killed the iframes in v3, one level up.
    - **Therefore:** in-document pagination (clicking Next, re-navigating with page buttons) can never work. **v8 crawls in a single popup**, pointing it at `/exam/34/1`, `/exam/34/2`, … Each navigation is a full document load — identical to a manual visit — so the guard runs from scratch and resolves, and the right page renders. The owner's tab is never navigated, so the script survives; the popup is same-origin, so its DOM is readable and its buttons clickable.
    - **Popup must be opened inside a click handler** (`Start crawl` button): browsers only permit popups from a real user gesture. If blocked, the panel says so.
    - **The `/login` detour is retried after 10s**, not mistaken for the end of the exam — that misreading was one of two bugs fixed in v7 (`429` during navigation, and a throttled Next re-crawling the same page).
    - **Recovery confirmed possible:** the log shows `sessionStorage { redirectTo: '/exam/34/2', ep_state_34: '{…"nextPage":1…}' }`, i.e. the v6/v7 persistence is holding the questions from the interrupted run. `engine/examprepper-recover.js` extracts them.
    - Kept from v5/v7: reveal-one-then-re-query (the stale-node fix), options from the DOM, answer in three places, 429 detection that ignores "429" inside a question stem, exponential cooldown, per-page persistence, `try/finally`, error handlers, dedupe-by-stem download.

### 95. **Examprepper v8 works — 14 pages clean in a popup run (2026-11-10)** — the owner's run reported `items=5 revealed=5 parsed=5` on **every** page from 1 to 14, 70 questions collected, 5 keyless. The popup strategy is settled: full document loads per page, auth guard resolves, no 429 so far at 4–5s pacing.
    - **Resume works:** the panel opened with `resumed from previous run: 5 questions already collected (next page was 1)` — the interrupted run's state survived, and the download dedupes by stem so re-crawling page 1 was harmless.
    - **New defect caught in the data:** `p14 q1: opts=4 ans=F` — an answer letter that cannot exist among four options, taken from an "F." in the prose. Unfiltered this would have been **graded against a non-existent option**.
    - **Guard added:** answer letters are filtered against the parsed option values; anything dropped is logged (`(dropped F)`) and recorded in `debug` with the reason. A fully-invalid answer becomes keyless (study-only) instead of silently wrong — the correct failure direction for a bank that ships as graded material.

### 96. **Examprepper has NO answer key — the "answers" are community votes (2026-11-10)** — the owner pasted the full text of a page (Questions 346–350) after every Show Answer was clicked. It settles what the site actually reveals, and it invalidated the assumption the extractor was built on.
    - **What the page contains:** question stem, options, then a **comments thread**. The only "answers" are other users' `Selected Answer: A` (their own pick) and the occasional `Correct Answer: A` (a commenter asserting the key). There is no site-provided key, no highlighted option, no explanation field.
    - **What that meant for the dump:** `answerFromDom()` matched the **first** comment containing `Selected Answer: X` and recorded it as the key. That is why 213 of 223 items "had answers" — they were one stranger's guess, not consensus, and it explains the stray `ans=F` (an "F." inside prose) and the 208 empty explanations (no "Explanation:" label exists).
    - **v9 derives the key instead:** `votesFromText()` tallies `Selected Answer` ×1 and `Correct Answer` ×2, `pickAnswer()` takes the plurality (letters within 30% of the leader survive, so "Choose two" items work), restricts votes to letters that actually exist among the parsed options, and refuses to answer with fewer than 2 votes or under 50% agreement. `agreement` and the raw `communityVotes` tally are written into the JSON with `answerSource: "community-vote"`.
    - **Explanations now come from the thread:** `bestComment()` picks the longest comment body, stripping the `[-]` marker, username, "N points" and "… ago" lines — 208 empty explanations become community explanations, clearly labelled as such.
    - **Provenance contrast worth remembering:** the freecram-style dump in `SAPC02/raw/SAPC02_questions.json` **does** carry a site key (`.correct-answer`, rendered at the head of each explanation). So freecram = keyed source; examprepper = community-voted source with recorded confidence.
    - **Tests:** `tests/examprepper-parse.test.mjs` (8 cases) slices the marked `PURE TEXT PARSING` block out of the browser IIFE and exercises it in Node against a fixture derived from that pasted page, so the code the browser runs is the code under test. Wired into `npm test`: **139 pass**.

### 97. **The full crawl finished (530 items) — discussions were never stored, stems were polluted; salvage + v10 (2026-11-10)** — the owner asked whether the dump keeps the page's discussions. It did not.
    - **What the first full crawl produced:** 107 pages, **530 questions**, 33 keyless, 497 with a key, and only 37 with an explanation.
    - **Defect A — stems swallowed the thread:** `parseQuestionText` cut the stem only at a `Correct Answer`/`Explanation` line, and the thread has none, so **162 of 530 stems (31%)** ended with usernames, "N points", "X ago" and whole comments. The `[-]` marker was the missing cut.
    - **Defect B — discussions were not a field:** only fragments leaked into 35 explanations. The page's comments — the only reasoning the site offers — were otherwise thrown away.
    - **Defect C — the key was the first comment, not the consensus:** comparing against the salvaged threads, the stored key differs from the community plurality on **85 of 157** items.
    - **`engine/scripts/salvage_examprepper.mjs`** repairs an existing dump without a re-run: cuts each stem at the first `[-]`, parses the tail into structured comments (`user`, `points`, `ago`, `text`), rebuilds explanations from the longest comment, marks every key `answerSource: "first-comment-heuristic"` / `keyConfidence: "low"`, and drops letters that are not among the options. On the real file: **162 stems cut, 157 threads recovered, 850 comments, 495 keys kept, 0 stems left polluted**. It borrows the browser extractor's parser by slicing the `PURE TEXT PARSING` block, so the two can never drift.
    - **v10 of the extractor** (for any future crawl, including PL-300) stores `discussion` (bounded to 40 comments × 1200 chars), cuts the stem at the first `[-]`, strips the reveal button label from stems and bodies, parses single-line comment blocks, and derives the key from a vote tally with recorded `agreement`.
    - **How trustworthy is a vote key?** Of 157 items with a stored thread, only **85 reach ≥50% agreement with ≥2 votes**; 72 have a single vote and become keyless. Agreement clusters at the extremes (73 items ≥75%, 72 items <25%), so a confident vote key is a real signal and a weak one is honestly nothing.

### 98. **SAP-C02 corpus decision data (2026-11-10)** — two dumps of the same exam are now in `SAPC02/raw/`, and they are not interchangeable.
    - `SAPC02_questions.json` (freecram): **459 items, site key on every one, explanation at the head of each, 87 multi-select**. This is the only source with an actual key.
    - `SAPC02_examprepper_questions (5).json`: **530 items**, community-vote keys at best, 258 of which are **not present in freecram** (real new coverage).
    - On the ~272-item overlap the two sources **disagree 96 times** (agree 156) — more evidence that the first-comment heuristic is not a key.
    - Dry ingest of the freecram file into a **copy** of SAPC03 (never the real one): `validate` FAILS with **383 of 459 items unmapped to a concept node**, domain skew (security_gov 58% vs 25% blueprint), and five nodes getting zero questions. Node/domain mapping is therefore a prerequisite, not a detail.
    - Also confirmed in `cert-core.mjs`: `readyCandidates()` excludes unverified items unless `includeUnverified` is set, so **pending items are never quizzed** — a 459-item pending import is invisible to the learner until verified.

### 99. **PL-300 broke the extractor twice: interactive items and the page-16 stop (2026-11-10)** — the owner's PL-300 run (exam 118, 74 pages / 370 questions) died at page 16 with `parsed=0` and saved only 46 questions.
    - **Root cause 1 — interactive items were discarded.** PL-300 is **~42% HOTSPOT / DRAG DROP / BUILD LIST**: no A–D options by nature. `options.length >= 2` treated them as parse failures, so 34 of the first 80 items were thrown away.
    - **Root cause 2 — the stop rule.** Page 16 held five interactive items, so `parsed=0`, and the loop read that as the end of the exam. The stop signal is now **two consecutive pages that render no items at all**; a page of interactive items is a normal page.
    - **v11 additions:** `interactiveType()` / `stripInteractiveLabel()` (pure, tested), interactive items kept as `type: "interactive"` with stem, full body text, images and discussion, `answerSource: "none (interactive)"`; `imagesIn()` records absolute URLs for hotspot exhibits; `optionsFromDom()` now splits an element that carries several choices (`A. Excel Workbook\nB. Text/CSV\nC. Folder` used to become one giant option A).
    - **Expected shape of a full PL-300 crawl:** ~215 gradeable MCQs (community-keyed, `agreement` recorded) + ~155 interactive items as study-only — the same treatment PL-300 already applies to its 44 study-only shells.
    - **Dump parked, not merged:** `PL300/raw/PL300_examprepper_questions.json` was moved to `PL300/incoming/`. `ingest` merges everything under `raw/`, and unmapped items make `validate` fail — so incoming dumps wait outside until node mapping exists.
    - Two 429 cooldowns were absorbed mid-run (`p10`, `p15`) with no data loss, which is the v7 backoff working in the wild.

### 100. **v11's interactive detection silently matched nothing on real data (2026-11-10)** — the owner's PL-300 run continued past page 16 (so the stop-rule fix worked) but every HOTSPOT and DRAG DROP still logged `FAILED opts=0`.
    - **Cause:** `INTERACTIVE_PREFIX` was anchored at the start of the string, but the real item text begins with `Question 41 HOTSPOT - …`. My unit tests used `HOTSPOT - …` and passed, so the bug survived a green test suite — a test that does not use the production shape is not a test.
    - **Fix:** the regex now tolerates an optional leading `Question N`, and `stripInteractiveLabel()` strips it with the label.
    - **Regression test:** `interactiveType` is now asserted on the exact failing strings (`Question 41 HOTSPOT - …`, `Question 77 DRAG DROP - …`, padded spaces), plus `stripInteractiveLabel` on the same shape.
    - **Simultaneous good news:** the crawl no longer dies on an all-interactive page — page 16 (`parsed=0`) was followed by page 17, and the run reached page 60 with 189 items and absorbed eight 429 cooldowns.
