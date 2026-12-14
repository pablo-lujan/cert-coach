# Cert Coach — Handoff

**Current state only.** Rewritten in place; this file is the truth about where things stand.

- The append-only session log lives in **`CHANGELOG.md`**. Add a new numbered entry there, never here.
- The binding rules live in **`AGENTS.md`** ("Non-negotiables"). This file links to them instead of copying them.
- The folder-by-folder architecture audit lives in **`docs/ARCHITECTURE_AUDIT.md`**.

Last verified: **2026-12-14** · **9 workspaces** — eight `validate` PASS, **MLAC02 scaffolded (empty
bank, `validate` FAIL by design)** · **265 unit tests** ·
steward `--fast` **0 findings** · `npm run audit` **REVIEW FAILED — DP600 only, pre-existing**
(19 answers outside the options; 18 gradeable items with <2 options) ·
9 coach exports built · `cert-coach-web@0.1.2` on npm (code only).
Workspace: `C:\palujan\10_projects\certs` (moved 2026-11-16 from `C:\palujan\files\projects\10_projects\cert-coach`).

---

## 1. What this is

A local certification coach: a verified question bank plus an official-docs DAG turned into
a study loop that is honest about what it does not know.

- **Product**: `web/` — the study console (Path, Practice, **Theory**, **Test**, optional chat/logs).
- **Deterministic core**: `engine/core/cert-core.mjs` — selection, grading, Leitner boxes,
  readiness, retention. No I/O beyond the progress file; every surface calls it.
- **Pipeline**: `engine/scripts/` (ingest → validate → verify → theory) and `engine/tools/`
  (one-shot dump repair and bank authoring — nothing in the runtime imports them).
- **Portable**: `engine/scripts/build_coach.mjs <CERT> <outdir>` **packs** one self-contained
  `.html` (data + `export/coach/` assets, progress in `localStorage`). It is a packer now, not an
  author — see §1.1.
- **Published**: `cert-coach-web@0.1.2` on npm — **code only**, banks never ship.

### 1.1 The single-file coach is a build artefact

| Path | Lines | Role |
|---|---:|---|
| `engine/scripts/build_coach.mjs` | 192 | builds the data payload, asserts every placeholder is replaced, parses the emitted `<script>`, writes `dist/<CERT>-coach.html` |
| `engine/scripts/build_prime.mjs` | 91 | compiles the priming payload: domain intros from `<CERT>/priming.md`, per-node rules from the bank's own `The tell:` / `Rule to remember:` lines — no model |
| `export/coach/shell.html` | 31 | page skeleton, 5 placeholders |
| `export/coach/app.css` | 109 | stylesheet |
| `export/coach/app.js` | 426 | helpers, state (schema v2 + forward migration), grading predicates, Leitner, metrics, markdown |
| `export/coach/app-views.js` | 611 | Map (landing), Priming, Probe (20-at-once sheet), Practice, Theory, Test, ribbon, boot |
| `tests/coach-export.test.mjs` | 9 tests | builds the page, parses the data back out, boots it in jsdom; map landing, probe sheet, theory-on-miss, schema migration, Databricks pilot |

Why this exists: the client used to be ~1 400 lines inside a JavaScript template literal with no
test that ever ran it, and a one-character escape shipped blank pages for every cert (log 125).
The extraction was proved lossless — the emitted HTML was `cmp`-identical for AWSCORE and SAPC03
before anything else changed (log 130). `build_standalone.mjs` was deleted: it was a strict subset
of the coach.

The flow (log 160): the page lands on the **map** (all nodes, foundations first, seen/accuracy/due
badges), then **Priming** (discriminators to expect, compiled from the bank), then the **probe** —
a single sheet of 20 with per-answer reveal and theory on a miss. Progress lives under one stable
key per cert (`cc_<CERT>_coach_v1`); newer builds read older data and migrate it forward (schema
v2), with a Save/Load progress kit for carrier moves (file moved, browser changed).

### 1.2 The eight workspaces

**The live counts are generated, not stored here.** `AGENTS.md` holds a STATUS table produced by
`audit_material.mjs --write-status` (`npm run status`), and each `<CERT>/CONTEXT.md` carries its own
block; steward's `docs-drift` check fails when one is stale. Read that table instead of a copy in
this file — that is the whole point of the block.

What is true independent of counts: the coach only ever serves **verified + gradeable** items, so
the number shown in the app is the `Verified` column, not `Items`. Only PL-300, DATABRICKS-DA and
DP-700 still have a verification queue (see §7).

### 1.3 Where the last session stopped

- **The console runs the same flow now (2026-11-25, logs 161–162)** — it lands on the **Map**
  (foundations first, per-node badges, "no questions yet"), **Priming** is its own tab reading
  `/api/prime` (compiled from the bank, no model), and **Probe** is a sheet of 20 on one page with
  per-answer reveal and theory on a miss, resumable across a reload or a restart. `tests/spa-boot.test.mjs`
  boots the real SPA in jsdom against a real server and walks the journey; the browser specs
  (`web/e2e`) are aligned but need a real browser (this host's Chromium lacks its system libraries).
  **Priming is authored for all eight workspaces** (log 163) — one short intro per scored area, from
  each cert's own official skills outline.
- **The Databricks standalone travels with the repo (log 163)** — `dist/DATABRICKSDA-coach.html` is
  the one build output not ignored (`dist/*` + `!dist/DATABRICKSDA-coach.html`). Rebuild with
  `node engine/scripts/build_coach.mjs DATABRICKSDA dist`; a new build with the same filename in the
  same folder keeps the learner's progress.
- **The browser-shaped work runs on its own box (log 164)** — CT **202 `certs`** (192.168.1.35) on
  `pve`: the console on :8920 (unit `cert-coach-web@<CERT>`, one cert at a time), Chrome + Playwright,
  node 22; **`certs.pablolujan.com` is live** through the tunnel `certs` (log 165). See
  `deploy/certs-lxc/README.md`.
- **The box's ownership is the fragile part, and it has now broken the console twice (2026-12-14, log 202)**
  — anything under `/opt/cert-coach` left owned by `1001:1002` (the hub's uid, which does not exist in
  the container) is read-only to the service user `cert` = `999:991`, so the console cannot create its
  lock, arm a probe sheet, or save a graded answer. The sync recipe carries the `chown` that fixes it;
  `zt-pkg/bin/cert-coach-publish.sh` did not, and is the reason it came back. Its timer
  (`cert-coach-publish.timer`, every 15 min) is **disabled** while its direction is decided: it carries
  hub→box state, and since 2026-12-10 the box is where the state is born. Undo:
  `systemctl --user enable --now cert-coach-publish.timer`.
- **The AWSCORE console is public through a Cloudflare quick tunnel (log 173)** — unit
  `cert-coach-tunnel.service` (user scope, enabled, `Restart=always`) runs
  `cloudflared tunnel --url http://192.168.1.27:8920` because the console binds that LAN address, not
  loopback. The URL is a `*.trycloudflare.com` name printed into
  `~/.hermes/profiles/coach/cache/scratch/cc-tunnel.log` and **changes on every restart**;
  `zt-pkg/bin/cert-coach-url.sh` prints the current one with the token. No Cloudflare API token or
  `cert.pem` exists on any node, so a permanent hostname (`certs`-style) still needs one dashboard
  step. Edge check: `401` without the token, `200` with it, `cf-ray … MAD`.
- **Direction (owner, 2026-11-25): the standalone distribution is the preferred surface** — *"i like it
  more the standalone distribution than the online dashboard app style"*. The console stays as the working
  surface (state owner, Playwright harness); the single-file HTML is the product to hand out. Consequence:
  the plan's export/backend item (`docs/plan-2026-11-25/05`) is the one to push first, standalone-first; the
  box could serve the built standalones instead of the console.
- **Corrected 2026-12-02: the console is the study surface; the standalone is the share artefact.** Owner:
  *"i use the console and use the standalone to share to other internal users"* — and his "remove the command
  option" meant the **Studio / Command layout toggle inside the console**, not the console itself. So the
  console keeps its place on the door (`/` still links `/console`), and the console itself now: (a) has **no
  Command option** — one layout, the triptych, with `#command-strip` and all the command-center code gone;
  (b) carries a **⤓ Download** button in its header that opens the downloads page (`/`) so a standalone can be
  grabbed and handed to someone else. Log 187.
- **Priming reviewed for DP-600 (2026-12-02, log 188).** `build_prime.mjs` caps raised 6/4 → 10/8 (a node was
  losing tips to truncation) and the eight DP-600 items that stated the same rule in different words now share
  one identical rule/tell line, so the compiled list dedupes. DP-600: 38/38 nodes with content, 76 rules /
  76 tells, none truncated. 36 DP-600 items are verified but keyless (interactive) and so contribute no tip —
  they need a key-recovery pass, not an invented rule.
- **Confusors on Priming (2026-12-03, log 189).** Priming now carries a second list per topic — the *confusors*
  (each wrong option, as "<option> — why it loses"), compiled from the bank's own "Why the others are wrong:"
  block, key excluded, deduped by option label, cap 20. DP-600: 38 nodes · 76 rules · 76 tells · 219 confusors,
  nothing truncated. Fixing this exposed a **latent extraction bug**: the tell/rule/confusor regexes carried
  `/m`, so `$` matched at every line end and each capture stopped after its first line — multi-line tells were
  cut and only the *first* wrong option of each question was read (that is why the count went 80 → 219).
- **The missing Prepare-data sub-skills authored (2026-12-03, log 190).** V-Order, enrich, views, data types,
  duplicate detection, null filling and stored procedures had no question — Priming could say nothing about them.
  Eight mcq items authored, each grounded in a named Microsoft Learn page, entering through
  `DP600/raw/generated_subskills_2026-12-03.json` + the md5→node map in `overrides.json`. DP-600 gradeable
  81 → 89; Priming 84 rules / 84 tells / 242 confusors. Caveat: agent-authored + doc-checked, **not** human-reviewed.
- **22 of the 23 interactive Prepare-data questions are now gradeable (2026-12-03, log 191).** Their answer
  areas live only in exhibit images; a vision pass rebuilt each structure (18 dropdown, 2 yes_no_table, 1
  build-list, 1 drag-drop) with the option lists transcribed verbatim. Two findings: one **recorded key was
  wrong** (`q_a1faf58c`'s join predicate is `A.AddressID = CA.AddressID`, not `C.CustomerID = A.CustomerID` —
  corrected) and **one item is held** (`q_bb0e80`: exhibit and note disagree). DP-600 gradeable 89 → 111.
  The recovered items still carry dump prose, so they add no Priming tip yet.
- **The standalone coach v2 is built and green (2026-11-25, log 160)** — map → priming → probe +
  version-proof progress; built for DATABRICKSDA (pilot, 97 items + 91 priming rules) and AWSCORE
  (63 + 63). No bank, no `progress.json` touched by either slice.
- **AWS-CORE stands at 46 of 63 items answered (2026-11-23)** — **73.0 % coverage**, **86.4 %
  readiness**. Every fundamentals node (`p0_*`, `p1_*`) plus the first design-pattern topic
  *Multi-AZ, multi-Region, HA vs fault tolerance vs DR* (3/3) is answered. The course resumes in the
  design-pattern layer — next node *Loose coupling: queues, topics, event buses* (3 items), then
  encryption/KMS, the 7 Rs, IaC/CI-CD/observability/cost, governance, and advanced identity (17 items
  open in total). Console is **stopped** — `cert_state.py lock` finds no `.cert-coach/web.lock`.
- **The learner's Udemy SAP-Pro self-assessment is the SAPC03 probe map (2026-11-23).** Result
  **91/200, "Intermediate"** is recorded as `SAPC03/CONTEXT.md` §5d: the 30 decision rules the sheet
  marks correct, and the **19 services it named that live outside AWSCORE**. SAPC03 probes weight
  those rules first. Owner's ask, verbatim: *"dont forget to use the info about the test on udemy to
  shape the testing on SAPC03"*.
- **The console no longer prints node or domain codes (2026-11-23).** `cert-core.toCard` now emits
  `nodeTitle` (from `dag.json`) and `domainName` (from `cert_meta`); the question header renders those
  instead of `p0_2` / `fundamentals`. Owner's ask, verbatim: *"i dont like seeing the wiring p0_2, cant
  i be hidden?"* Detail in log 153.
- **Coached sessions need a longer idle window.** The loop's default `--answer-timeout` is 1800 s and it
  paused a run with a question outstanding, losing the answer. Start the console with
  `--answer-timeout 14400 --next-timeout 14400` when a human is answering through an agent's turns.
- **The Udemy Business course is wired in (2026-11-16):** `SAPC03/UDEMY-PLAN.md` (protocol + dated
  blocks to Dec 11), `SAPC03/research/udemy-mapping.md` (generated: 170 lectures → 21 nodes, and the
  21 SAP-C03 additions the course does not teach — it is a SAP-C02 course). Extraction is a **pasted
  DevTools script** (`engine/tools/authoring/udemy-extractor.js`) because Cloudflare loops the driven
  browser on that host; `udemy_import.mjs` + `udemy_map.mjs` do the rest. Detail in log 132–133.
- **Structural work done this session** (details in `CHANGELOG.md` 128–130): architecture audit
  written, `SAPC02/`/`dist/`/`_backups/`/`tmp/`/`sim/runs/` deleted, `HANDOFF.md` split from its
  log, `engine/scripts` split from `engine/tools`, counts made generated, and the coach export
  turned into a packer with tests.
- **Next structural work**, in order: (5) a conformance test proving `cert-core` and the export app
  agree on the same item — the export is now testable, so this is finally possible; (6) split
  `web/server/loop.mjs` (1 182 lines = practice + mock + exam + teach-gate); (7) JSON Schemas +
  a migration step. See `docs/ARCHITECTURE_AUDIT.md` §7.

## 2. Rules that must not bend

The binding list is `AGENTS.md` → **Non-negotiables** (7 rules). They are not repeated here on
purpose: two copies of the truth means one of them will be edited and the other will lie.

Two of them matter most when reading this file: `progress.json` has exactly one owner (the
extension in the TUI, `StudyLoop` in the console, separated by `.cert-coach/web.lock`), and only
`verification.status = confirmed | corrected` may be graded.

## 3. How to run everything

```bash
npm test                 # 199 tests + steward --fast
npm run audit            # read-only review of every workspace; exit 1 on a structural defect
npm run audit -- SAPC03  # one cert
npm run status           # regenerate the STATUS blocks in AGENTS.md + each CONTEXT.md
npm run steward          # full T1 (9 checks); --selftest proves the detectors fire
```

```powershell
# study console — ALWAYS from Windows PowerShell (the WSL shim rewrites /mnt/c into C:\mnt\c)
node web/bin/cert-coach-web.mjs --cert DATABRICKSDA --workspace . --port 5605 --no-open
# stop it before using cert_ask on the same cert:  Stop-Process -Id <pid from .cert-coach/web.lock>
```

```bash
# pipeline
node engine/scripts/ingest.mjs <CERT>            # merge raw/ + classify + build bank.json
node engine/scripts/validate.mjs <CERT>          # exit 1 = blocked
node engine/scripts/verify_queue.mjs <CERT>      # what is gradeable and still pending
node engine/scripts/apply_verification.mjs <CERT> <batch.json>
node engine/scripts/build_theory.mjs <CERT>      # theory.md from dag.json
node engine/scripts/build_prime.mjs <CERT>       # preview the priming compile (build_coach imports it)
node engine/scripts/build_coach.mjs <CERT> dist  # pack export/coach/ + data -> one .html
```

`build_coach.mjs` writes nothing but the artefact: edit `export/coach/*` (the page) or the
builder (the data + honesty rules), never the generated HTML.

`engine/scripts/` is what the product and the pipeline need. `engine/tools/` is one-shot
archaeology: `dump-repair/` fixes a damaged dump, `authoring/` edits a bank once. Both are kept
because they encode hard-won knowledge, but nothing in the runtime imports them.

```bash
# dump repair / hygiene
node engine/tools/dump-repair/repair_sql_text.mjs <dump.json> [--dry]   # fused SQL, OCR glyphs, sentence boundaries
node engine/tools/dump-repair/stabilize_ids.mjs <dump.json>             # content-hash ids (stable overrides)
node engine/tools/dump-repair/recompute_community_keys.mjs <dump.json>  # re-derive examprepper keys from stored comments
node engine/tools/dump-repair/salvage_examprepper.mjs <dump.json>       # repair a pre-v10 crawl (stem cut, threads)
node engine/tools/dump-repair/repair_scan_text.mjs <CERT> [--apply]     # PDF-scan damage: deterministic half
node engine/tools/dump-repair/msi_repair_scan.mjs <CERT> --propose [--limit N]  # …the MSI model half
node engine/tools/dump-repair/msi_repair_scan.mjs <CERT> --apply <proposals.json>
node engine/tools/dump-repair/apply_manual_repairs.mjs <CERT> [--apply] # PDF-scan damage: the hand half (origen: ai)
```

**Scan-damage repair (2026-12-10, log 200; hand half 2026-12-11, log 201).** A PDF-digitised dump
arrives with spaces lost between words, sentence stops missing and characters misread (`I` for `1`,
`NL B` for `NLB`). `repair_scan_text` applies the deterministic rules to the bank **and** to the raw
dumps it was built from; `msi_repair_scan` sends what is left to `qwen3.5:9b-64k` on the MSI and keeps
only the edits that a scanner could physically have made — spacing, punctuation, case, OCR character
confusion, or a word the corpus spells this way far more often. A paraphrase, an added clause or a
pluralisation is refused and the original words stand; every accepted and refused edit is written to
`<CERT>/SCAN_REPAIRS.json`. It never reads or writes an answer key.

What the judge refuses is edited **by hand**, one exact substring at a time, from
`<CERT>/MANUAL_REPAIRS.json` (`{ id, field, from, to, why }`): `apply_manual_repairs` applies each
entry to its own field, replays the safe text into the raw dumps, and writes the list into
`SCAN_REPAIRS.json` with `origen: "ai"` and its state in the bank. It is idempotent (a second run
reports *already in place*) and refuses an ambiguous `from`. A dictionary-only resolver that proposed
the nearest corpus word was tried as a stage 2 and **deleted on measurement** — 230 proposals, mostly
wrong in ways that change meaning (`redelivery→delivery`, `unreplicated→replicated`, `fibre→five`);
do not resurrect it.

A residue count is **not** a damage count. The detectors flag legitimate identifiers
(`CodeDeployDefault.OneAtATime`, `Target.FailedHealthChecks`, `costCenter`, `enableDnsSupport`,
`waitForTaskToken`, `Aurora.Overview`) and joins across fields, so read the 14 remaining SAP-C03 items
as the detector's false positives, not as work.

`npm run reset -- <CERT> --apply` clears attempts (dry run without `--apply`, backs up first).
`npm run index` regenerates `docs/SCRIPTS.md` — steward fails if it is stale.

## 4. Where the questions come from

`ingest` records every file an item was seen in (`source.files`) and a priority kind:
**freecram (published key) > generated (we authored + doc-checked) > examprepper (community votes) > other**.

| Workspace | freecram | examprepper | generated | other |
|---|---:|---:|---:|---:|
| AWSCORE | — | — | 63 | — |
| SAPC03 | — | — | 123 authored | 444 continuing from a SAP-C02 dump; 15 excluded as out of scope |
| SAAC03 · CLFC02 | 490 · 460 | — | — | — |
| DATABRICKSDA | 60 | 67 | 46 | — |
| DP600 | 105 | — | 19 | — |
| DP700 | 75 | — | 16 | — |
| PL300 | 436 | 152 | 4 | — |

**Examprepper has no answer key.** Its "Show Answer" opens a comments thread; the only evidence is
`Selected Answer: X` / `Correct Answer: X`. Keys are **derived** (`Selected` ×1, `Correct` ×2,
plurality, recording `agreement` and the raw tally), never assumed. Items whose thread is weak stay keyless.

## 5. Examprepper extractor — current version and why

`engine/examprepper-extractor.js` (v13) is a **pasted browser console script**, because automated
browsers are blocked ("Code 21"). Newest-first lessons, each paid for by a real failed run:

| Failure | Fix |
|---|---|
| `fetch` + `DOMParser` never revealed answers (an inert document cannot be clicked) | drive a live document |
| one question per URL / one reveal per page — both wrong | page-based walk, one reveal per item |
| **iframes** — the auth guard redirects them (`… to login page`) | never iframes |
| **stale nodes** — clicking a pre-collected button list reveals only the first | click one, re-query, repeat |
| a 429 that replaces the document killed the run and lost 12 pages | per-page state, `try/finally`, error handlers, `Download now` |
| in-document pagination bounced through `/login` and landed on the wrong page | crawl in a **popup** (full document loads) |
| interactive items (HOTSPOT/DRAG DROP) counted as parse failures and stopped the crawl | classify them; stop only after two consecutive empty pages |
| `cert=UNKNOWN` on Databricks pages | title→workspace-folder patterns |
| steady 429 rhythm every ~5 pages | cooldown 45s + delay ×1.6 after each 429, decays on clean pages |
| a page rendering 1 of 5 items accepted as finished | treat short pages as throttled and retry |
| `ans=B [0% of 1]` — a letter scraped from prose, labelled like a vote | prose only when nobody voted |
| comments are fetched after the reveal | `waitForThreads()` polls for `N points` |

Run order: open `/exam/<id>/1` signed in → F12 → paste → **Start crawl** (the click is required for
the popup). `MAX_PAGES = null` walks the whole exam; `3` re-runs the smoke test.

## 6. Text quality pipeline (added 2026-11-10)

Dumps arrive damaged in ways that are invisible until someone reads a question. `engine/core/text-repair.mjs`
is shared by `ingest` and the dump script, so both apply the same rules:

- **fused SQL** — `number_of_ordersFROM` → space before uppercase SQL keywords, only inside SQL-looking text
- **OCR glyphs** — `customerjiame → customer_name`, `Workspace! → Workspace1`, `tha1 → that`; a substitution
  is accepted **only when the corrected token already exists in the same corpus**
- **sentence boundaries** — `SQL.Which` → `SQL. Which`, with guards for URLs, `Amazon.com`, `report.csv`,
  `3.14`, `AWS.S3`, and IAM actions like `backup:DeleteRecoveryPoint`
- **flattened tables** — `Doe388Zhang` → `Doe 388 Zhang` (needs ≥2 lowercase letters, so `S3`/`EC2` are safe)

Never rewritten: Capitalised entity names (`Workspace1`, `Lakehouse1`, `Table1`), ordinary English with `!`.

## 7. Knowingly unfinished

1. **Verification backlog** — PL-300 152; DATABRICKS-DA 50; DP-700 28 (all interactive).
   Nothing here is graded until a doc quote backs it.
2. **Vision pass** — PL-300 124 items and DP-600 48 need an exhibit image; some are gradeable and the coach
   drops them. DP-700 has 37 flagged `needs_vision`.
3. ~~**Parked dumps** — `SAPC02/raw/…`~~ — **removed 2026-11-13.** `SAPC02/` held only an
   extractor and 4.6 MB of `raw/`, with no `cert_meta.json`, so no tool could ever see it. Deleted
   rather than half-supported (log 128). If that dump is wanted back, it arrives through
   `engine/tools/dump-repair/` like any other.
4. **Domain skew** — SAP-C03 is 53% `arch_cloud` against a 25% weight; SAA-C03 34% high-performing against 24%.
   Warnings, not blockers: readiness is still blueprint-weighted.
5. **Multiple-response coverage** — SAP-C03 now has 86 multi-select items (the SAP-C02 merge added them) and SAA-C03 has 43; the real exams weight formats differently, but both now carry them.
6. **One retired item** — SAP-C03 `q_6b4e1204…` (duplicate options, content lost) is `unverifiable` with a reason.

**Closed earlier:** the explanation restyle — every verified-gradeable explanation uses the
structured template in `docs/EXPLANATION_STYLE.md`, with each letter re-derived from option text
(0 mismatches), which also exposed and fixed 38 corrupted answer fields (PL300 20, SAP-C03 14,
SAA-C03 3, DP600 1; log 122–124).

Not a defect, but worth knowing when reading the numbers: **verified may exceed gradeable**,
because verified interactive items (hot-area, drag-drop, dropdown) are curated but not auto-graded.

## 8. Traps that have already bitten

- **Ingest used to overwrite verified answers.** Merging the PL-300 dump rewrote 48 `confirmed` answers while
  keeping the status. Now `confirmed` and `corrected` are both protected; the report lists `answer_protected`.
- **Ingest used to delete verified work.** SAP-C03's authored items existed only in `bank.json`; a rebuild
  removed 103. Now it **refuses to write** when verified items would disappear, unless `--force`.
- **Unmapped ids made overrides useless.** Dumps without `md5` got `q_idx_<index>` ids. `stabilize_ids.mjs`
  fixes that; 83 of PL-300's 235 "new" items turned out to be already in the bank.
- **Pending items broke the exam gate.** Coverage divided by every gradeable item, including items that can
  never be served — capping coverage below the 80% gate. Now it counts practice-eligible items only.
- **A "one letter off" spell rule rewrote entity names** (`Lakehouse1 → Lakehousel`, `Table1 → Tablet`).
  Removed; only tokens carrying a known OCR artifact are candidates.
- **`file://` storage**: Chrome shares one origin across local files (a new build at a different filename
  keeps progress); Firefox/Safari isolate per file. The coach therefore has *Save my progress…* / *Load progress…*.
- **Run `pi`, `npm`, `gh` from Windows PowerShell**, not WSL bash — otherwise `/mnt/c` becomes `C:\mnt\c`.

## 9. Definition of done for the next iteration

- [x] CLF-C02 verification queue driven down (460 → 0 pending; 440 confirmed, 14 corrected, 6 unverifiable).
- [x] SAA-C03 verification queue driven down (490 → 0 pending; 475 confirmed, 12 corrected, 3 unverifiable).
- [x] SAP-C03 verification queue driven down (443 → 0 pending; 540 confirmed, 23 corrected, 4 unverifiable).
- [ ] Vision pass for PL-300 (124) and DP-600 (48) so exhibit items stop being dropped from the coach.
- [x] Decide the parked SAP-C02 dump → deleted with `SAPC02/` (log 128).
- [x] Rebuild all eight coaches (8 `dist/<CERT>-coach.html`, 4.5 MB total, log 130);
      `npm run audit` stays REVIEW OK.
- [ ] Keep `docs/SCRIPTS.md` current (`npm run index`) and the STATUS blocks current
      (`npm run status`) — steward fails otherwise.

## 10. Map

```
<CERT>/cert_meta.json   blueprint, weights, exam facts, verified_at
<CERT>/dag.json         concept nodes + keywords (the classifier's vocabulary)
<CERT>/theory.md        generated from dag.json by build_theory.mjs
<CERT>/bank.json        normalized items + verification ledger
<CERT>/overrides.json   md5 → node (and {"exclude":true,"why":…})
<CERT>/progress.json    attempts, boxes, due dates — one owner, never hand-edited
<CERT>/CONTEXT.md       who the learner is + a generated STATUS block
<CERT>/GLOSSARY.md      decodes every short code used in that workspace
<CERT>/raw/             dumps (gitignored) · <CERT>/incoming/ parked dumps
engine/                 core/ (cert-core, text-repair)
  scripts/              runtime + pipeline: ingest, validate, verify, theory, coach, steward, audit
  tools/                one-shot: dump-repair/ (fix a damaged dump), authoring/ (edit a bank once)
  examprepper-*.js      browser extractors (not runtime)
export/coach/           the single-file page as real files: shell.html, app.css, app.js, app-views.js
web/                    console: bin/, server/ (StudyLoop), public/ (SPA), e2e/
tests/                  164 tests, including tests/coach-export.test.mjs (builds + runs the export)
docs/SCRIPTS.md         generated index · ARCHITECTURE_AUDIT.md · EXPLANATION_STYLE.md
                        LEARNING_RESEARCH.md · STEWARD.md
dist/                   generated coach artefacts (gitignored)
CHANGELOG.md            append-only session log (was HANDOFF Part 2)
```

## 11. Where the human is

- **AWSCORE is the active workspace.** The owner has no prior AWS certs, so the prerequisite course
  comes first and `SAPC03/STUDY_PATH.md` orders it; `SAPC03/CONTEXT.md` explains why prerequisites are
  a separate workspace instead of a domain.
- **Priming is done, and the pattern layer is underway**: AWSCORE stands at 46/63 (**73.0 %**
  coverage, **86.4 %** readiness) as of 2026-11-23. All fundamentals nodes are answered; the course is
  now in the design-pattern layer (first topic *Multi-AZ/multi-Region/HA vs FT vs DR* complete), which
  is exactly where teaching was meant to start. The learner's Udemy SAP-Pro self-assessment (**91/200**)
  is recorded in `SAPC03/CONTEXT.md` §5d as the probe/gap map.
- **SAP-C03** remains the eventual target and is study-ready (563 eligible items). Its video path is
  now mapped: `SAPC03/UDEMY-PLAN.md` + `SAPC03/research/udemy-mapping.md` (SAP-C02-era Udemy course;
  21 C03 task additions have no lecture, so the docs carry those).
- **DP-700** is prepared for an internal colleague, not the owner.
- The console opens on a question; the Test tab stays locked under 80 % coverage of
  practice-eligible items.
- **A live console for AWSCORE** holds `.cert-coach/web.lock` at the 2026-11-13 handoff (`127.0.0.1`,
  pid 14220 in that file). `cert_ask` for AWSCORE is blocked until it is stopped:
  `Stop-Process -Id <pid>`. Other certs are unaffected.
  **2026-11-16 18:19: no lock exists any more** (`cert_state.py lock` → none under the workspace), so
  AWSCORE's `cert_ask` is free. Check the lock, never this paragraph.
- **MLAC02 (MLA-C02) is scaffolded, not studiable (2026-12-14, log 203).** A ninth workspace built on
  request — the official MLA-C02 blueprint (four areas 28/24/24/24), a 20-node DAG, generated theory and
  priming, and `dist/MLAC02-coach.html` (Map + Priming + Theory, **0 questions**). MLA-C01 English was
  retired 2026-09-28; MLA-C02 is the live exam (beta, English only). The blocker is the **dump** — the one
  step only the owner can run (`engine/freecram-extractor.js` → `MLAC02/raw/`). Until then `validate` fails
  on four "no questions" errors, on purpose.

