# Certification Coach — Agent Entry Point

This repository prepares one learner for one certification at a time. Any coding agent working here must read the **certification-coach** skill (`.pi/skills/certification-coach/SKILL.md`) before doing anything else. It contains the bootstrap, the research protocol, the study loop, the quiz-construction rules, and the schemas.

## Non-negotiables

1. **Official documentation is the truth; question dumps are a signal.** Grade only items whose answer is `verification.status = confirmed | corrected`. Pending items are study material, not truth.
2. **Never read `bank.json` to find an answer during a session.** Use `cert_ask` in normal sessions; it asks the user through the UI, grades, and commits. Use `cert_next` → `cert_answer` only for scripted or mock runs.
3. **Never answer for the learner.** Ask one question, stop, wait.
4. **One reasoning step at a time.** Teach a node, quiz it, then continue.
5. **State has one owner.** In the TUI the extension owns it; in the web console the server-owned `StudyLoop` owns it. Never hand-edit `progress.json`. A live `.cert-coach/web.lock` blocks `cert_ask`.
6. **Banks can be shared.** You can redistribute extracted question banks. Share the certification-coach skill, the tools, and the data.
7. **Verify before asserting.** The moment a fact is uncertain, check the official source. If the check changes what you were about to teach, say so.

## Start here

- **Pick up a session**: read `HANDOFF.md` (current state) before anything else; add a numbered entry to `CHANGELOG.md` when you change something.
- **Then read the cert's own context files**, if present — they carry the learner's situation and the decisions already taken, which the generic workflow cannot know:
  - `<CERT>/CONTEXT.md` — who the learner is, what has been decided and why, what is still open.
  - `<CERT>/GLOSSARY.md` — decode every short code used in that workspace (`P0.1`, `R1`, `L1`, node ids, `box 1`).
- **The console opens on the Map.** If the loop is idle at bootstrap the SPA lands on the **Map** — the whole certification, foundations first — and Priming and the probe are one click away. It deliberately does **not** open on a question any more (plan: `docs/plan-2026-11-25/01` §Step 0). An exam or a question already in flight still owns the screen. The TUI (`Start-Study.ps1`) is unchanged: one question at a time.
- **The probe is the one batched surface.** Teaching stays one question, then the next; the diagnostic probe is a sheet — 20 questions at once, answered at the learner's pace. Same in both surfaces (plan: `docs/plan-2026-11-25/01`, "the rule amendment").
- **The Exam tab is gated at 80% of the servable pool** — the items that are gradeable **and** verified (`plan.examUnlocked`, `plan.examGate.{seen,of}`, `plan.pool`; env override `CERT_COACH_EXAM_GATE=off` for tests). A rehearsal score taken on an unseen bank is noise, and coverage counted over questions the console will never serve is a promise that cannot arrive.
- **Never use an undecoded code with the learner.** Lead with plain names; codes only where a file needs them. If you invent a new code, add it to `GLOSSARY.md` in the same edit.
- New cert: read the certification-coach skill §1, then ask the four onboarding questions.
- Existing cert: read the certification-coach skill §2, run `cert_status`, then ask which of the five resume actions to take.
- First study action is **Priming** (pretest + landscape), not a lecture.
- **Two launchers, two surfaces:** `Start-Study.ps1` (terminal agent: teaches and quizzes via `cert_ask`) and `Start-CertCoach.ps1` (browser console: reading, practice, timed test). **The console's teaching chat and Logs tab are opt-in** (`--with-chat` / `--with-logs`, or `-WithChat` / `-WithLogs`): the learner does not use them, so they are hidden by default and the study column takes the full width. One grading surface at a time: a live console for a workspace blocks `cert_ask` there.

## Workspace

```
<CERT>/
  cert_meta.json        blueprint, weights, sources, verified_at
  raw/                  user-provided dumps (never redistributed)
  (no per-cert extractor.js — one shared engine/freecram-extractor.js,
   pasted into a browser DevTools console; see docs/SCRIPTS.md)
  bank.json             normalized items + verification ledger
  dag.json              concept nodes, deps, anchors, doc URLs
  theory.md             generated scaffold, deepened by research
  progress.json         attempts, boxes, due dates, readiness
  study_log.md          append-only session record
  overrides.json        manual question→node corrections
  legacy/               superseded files (do not teach from these)
```

Scripts:

```bash
node engine/scripts/ingest.mjs <CERT>              # merge + normalize + classify
node engine/scripts/validate.mjs <CERT>            # invariants; exit 1 = blocked
node engine/scripts/build_theory.mjs <CERT>        # theory.md from dag.json
node engine/scripts/verify_queue.mjs <CERT>        # unverified items grouped by node
node engine/scripts/apply_verification.mjs <CERT> <batch.json>
node engine/scripts/build_coach.mjs <CERT> dist    # pack export/coach/ + data -> one .html
npm run status                                     # regenerate the generated STATUS blocks
```

`engine/scripts/` is runtime + pipeline. `engine/tools/` is one-shot archaeology (`dump-repair/`,
`authoring/`) — nothing in the runtime imports it. `export/coach/` is the single-file page as real
files; `build_coach.mjs` only packs it, so never edit a generated `dist/*.html`.

Pi tools: `cert_setup`, `cert_status`, `cert_theory`, `cert_ask`, `cert_next`, `cert_answer`, `cert_verify`, `cert_run`.

Web console: `node web/bin/cert-coach-web.mjs --cert DP600 --workspace . --pi pi` (or `npx cert-coach-web`). Teaching chat v1 is read-only (`cert_status` + `cert_theory`); file/research tools are chat v2. Mock runs do not touch progress.

Optional Eero layer (see `EERO_PORT.md`): `quiz` for concept checks, `ask_user_question` for preferences, `/md-log` for a markdown session mirror, `/researcher` for sourced doc checks, `/mermaid-maker` and `/svg-maker` for diagrams. Use `cert_ask` for bank items; use `quiz` for things the bank does not cover.

Load the extension: `pi --extension ./.pi/extensions/cert-coach.ts`.

## Current certs

<!-- STATUS:BEGIN — generated by `node engine/scripts/audit_material.mjs --write-status` (repo table); do not edit by hand -->
| Workspace | Exam | Items | Gradeable | Verified | Pending | Study-only | Nodes | Theory |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `AWSCORE` | AWS foundation course | 63 | 63 | **63** | 0 | 0 | 21 | 1:1 |
| `CLFC02` | AWS Certified Cloud Practitioner | 460 | 454 | **454** | 0 | 6 | 19 | 1:1 |
| `DATABRICKSDA` | Databricks Certified Data Analyst Associate | 173 | 98 | **98** | 50 | 25 | 36 | 1:1 |
| `DP600` | Microsoft Certified: Fabric Analytics Engineer Associate | 132 | 111 | **125** | 0 | 7 | 38 | 1:1 |
| `DP700` | Microsoft Certified: Fabric Data Engineer Associate | 207 | 97 | **97** | 81 | 29 | 10 | 1:1 |
| `MLAC02` | AWS Certified Machine Learning Engineer - Associate | 0 | 0 | **0** | 0 | 0 | 20 | 1:1 |
| `PL300` | Microsoft Certified: Power BI Data Analyst Associate | 592 | 434 | **283** | 152 | 157 | 27 | 1:1 |
| `SAAC03` | AWS Certified Solutions Architect – Associate | 490 | 487 | **487** | 0 | 3 | 14 | 1:1 |
| `SAPC03` | AWS Certified Solutions Architect – Professional | 862 | 851 | **851** | 0 | 11 | 21 | 1:1 |
| **total** | 9 workspaces | 2979 | 2595 | **2458** | 283 | 238 | 206 | |
<!-- STATUS:END -->

The table above is **generated** from `bank.json`/`dag.json`/`cert_meta.json` — if it disagrees with
anything below, the table is right. The bullets below record **decisions and provenance**, not live
counts: numbers inside them are the snapshot from the day that work was done.

- `DP600/` — Microsoft Fabric Analytics Engineer (DP-600). Blueprint verified 2026-10-21 (skills measured 2026-10-19). Bank: 124 items, 117 gradeable, 117 verified (112 confirmed, 5 corrected), 7 unverifiable, 0 pending, 38/38 nodes; all 23 authored gap questions human-reviewed. Free half: 21/43 pages. `DP600/theory.md` is a manual `DEEP_PASS` (38 sections, anchors 1:1 with the DAG). Blueprint re-checked 2026-10-27: skills measured as of **2026-10-19**, official change log says Prepare data *no change*, Query and analyze *minor*. Direct Lake on OneLake has **no** DirectQuery fallback; only the SQL analytics endpoint variant does. A Direct Lake **refresh is framing** (metadata only).
- `PL300/` — Microsoft Power BI Data Analyst (PL-300). Current **four** domains (25–30/25–30/25–30/15–20). Bank: **532 items, 375 gradeable, all answer-verified** (370 confirmed, 5 corrected), **0 pending**, 157 unverifiable (113 doc-unsettled + 44 study-only shells from the 2026-11-03 Spanish simulator import: 37 empty interactive + 7 no-key drag-drop), 0 unmapped, 27/27 nodes used. Gradeable domain share: prepare 37% / model 26.5% / visualize 20.1% / manage 16.4%. Free half 47/95 pages. "Test" mode in the console reports per-domain score and a missed-question review against the 700/1000 pass mark.
- `DATABRICKSDA/` — Databricks Certified Data Analyst Associate (DA-ASSOC, 45 MCQ / 90 min). Blueprint verified 2026-10-26: nine domains 11/8/5/20/15/16/12/5/8. **Bank 173 items** (36-node DAG): 98 gradeable and **98 verified** (95 confirmed · 3 corrected), 50 pending, 25 study-only. Sources: freecram 60, examprepper 67 (exam 166, keys recomputed from the stored comments), generated 46. **Docs pass 2026-11-10:** 17 gradeable pending items checked against docs.databricks.com — **7 confirmed with quotes**, **10 unverifiable with the reason recorded** (missing exhibit, docs contradict two options, legacy-alert behaviour, a term Databricks does not use, three pages that 404'd). Note the docs have rebranded Delta Sharing → **OpenSharing** and Genie → a family (Genie One / Genie Agents / Genie Code); stems use exam-era wording, keywords carry both.
- `AWSCORE/` — **AWS foundation course (internal, code AWS-CORE)**. The Practitioner + Associate body of knowledge that every AWS Professional exam assumes as given: **21 nodes** (cloud fundamentals 7, core building blocks 7, design patterns 7), **63 doc-verified concept checks**, its own `progress.json`. Breadth sections added 2026-11-09 after the learner compared it to a Practitioner study guide: edge and global services, analytics and ML, migration tooling, governance and support, advanced identity. No official blueprint exists for this material, so the 33/33/34 domain split is ours and is labelled as such in `cert_meta.notes`; the 70/100 "pass" is a study threshold, not an AWS score. Built by `AWSCORE/build_course.mjs` from `AWSCORE/source/`. Study it **before** an AWS Professional workspace when the learner has no Associate background — that is what makes the Professional workspace stay blueprint-pure.
- `SAPC03/` — AWS Certified Solutions Architect – Professional (SAP-C03: 75 delivered = 65 scored + 10 unscored, 180 min, pass **750**/1000 — AWS raised it from 720, verified 2026-12-28, $300, 3-yr). Blueprint verified 2026-11-10 from the official guide: **five** domains 25/25/15/15/20. `theory.md` is a `DEEP_PASS` (21 sections, anchors 1:1 with the 21-task DAG). **SAP-C02 dump merged 2026-11-10**: 444 continuing questions from a freecram-style SAP-C02 dump were ingested as `pending`, **15 items excluded** because AWS's official "Comparison of SAP-C02 and SAP-C03" lists their subject as removed from scope (IoT, WorkSpaces, AppStream, Service Catalog, SES, Batch, App Runner…). Bank is now **567 items** (122 confirmed + 1 unverifiable + **444 pending**), 0 unmapped, 21/21 nodes. The 21 nodes' keyword lists were rewritten (106 → 350 discriminative terms; they had been the literal title words, which left 497 of 582 items unmapped). Domain share is skewed toward `arch_cloud` (53% vs 25%) because SAP-C02's four domains do not cut the same way — a warning, not a blocker.
- `SAAC03/` — AWS Certified Solutions Architect – Associate (**SAA-C03**). New workspace 2026-11-10 from the official guide: 4 domains 30/26/24/20, 65 delivered (50 scored + 15 unscored), 130 min, pass 720/1000, $150. 14-node DAG, `theory.md` generated, **490 items ingested, all `pending`, 0 unmapped**, validate PASS. Domain share is 24/29/34/13 — high-performing is over-weighted because the dump is not blueprint-shaped; warnings only.
- `CLFC02/` — AWS Certified Cloud Practitioner (**CLF-C02**). New workspace 2026-11-10 from the official guide: 4 domains 24/30/34/12, 65 delivered (50 scored + 15 unscored), 90 min, pass 700/1000, $100. 19-node DAG (including the AI/analytics and "other services" task areas), `theory.md` generated, **460 items ingested, all `pending`, 0 unmapped**, validate PASS.

Do not trust counts written in prose; `cert_status` and `validate.mjs` are the source of truth.
