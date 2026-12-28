# Document 11 — review of document 10, and the build decisions

origen: ai · 2026-12-28 · plan folder `docs/plan-2026-12-28/` · status: decision record, build in progress
Audience: the coding agent that works in this repository. Read `AGENTS.md`, then document 10, then this.

> **Marker — this folder is an accident.** `docs/plan-2026-12-28/` was created by mistake. The owner keeps
> his textual and planning material in another place (the vault), not in the repository. This folder is
> kept here for one reason only: the SAP-C03 method work has to travel with the code it changes, so the
> builder on the other machine sees the same spec. Treat it as a temporary build folder, not as the home
> for the owner's notes, and do not move other documents into it.

## 1. The verification pass

Every factual claim in document 10 was checked against the workspace before building. The claims that hold:

- `SAPC03/dag.json` and `SAAC03/dag.json` are flat — 21 of 21 and 14 of 14 nodes with `deps: []`, every
  node typed `unconditional_truth`. Only `AWSCORE` carries edges (schema 2, 20 of 21).
- `SAPC03/theory.md` is 398 lines with 21 `###` sections — teaching is section-granular.
- The pass mark in `SAPC03/cert_meta.json` is 750, `verified_at` 2026-12-28; `CHANGELOG.md` entry 204
  records the raise. Nothing depends on the old 720.
- `SAPC03/study_log.md` (2026-12-10) records 851 verified gradeable items, of which 129 read cleanly.
- `cert_ask` / `cert_next` offer probe, drill and practice only — no predict role exists.
- `progress.json` session records carry `selected`, `correct`, `confidence`, `seconds` — no free text.
- The five roots are the owner's own words in `SAPC03/STUDY_PATH.md` Phase 1.
- `/api/prime`, `/api/theory`, `/api/answer`, `/api/status` exist; `/api/teach`, `/api/predict`,
  `/api/plan` do not.

## 2. Corrections to document 10 (carried into the build)

1. **The scan-damage detectors are not in `audit_material.mjs`.** That script only renders the report
   tables. The detectors live in `engine/core/scan-repair.mjs` (the judge) and
   `engine/tools/dump-repair/repair_scan_text.mjs` (the deterministic half). The `readable` flag must be
   computed from those, and must carry a false-positive guard, because `SKILL.md` §6.1 records that a
   dictionary-based scan score "called 722 SAP-C03 items broken and was mostly counting AWS jargon" and
   that "a residue count is not a damage count".
2. **`computeReadiness()` does not return bare numbers.** It already returns `value`, `lower`, `label`,
   `coverage`, `domains_covered`, `by_domain`, `gate`. Only `coverageDenominator` and `pool` are missing;
   the change is additive.
3. **"The eight highest-weight nodes" is a judgement, not a measurement.** Weights live on domains, not
   nodes. The eight in document 10 are taken as given (the owner decided the order), but they are labelled
   as a chosen order, not as a computed ranking.
4. **Some proposed validator invariants already exist.** The validator already resolves `deps`, detects
   cycles, and warns when a node has no path to a root. Genuinely new: exactly five `role: "root"` nodes,
   and validating that each `steps[].check` is `null` or an id present in `bank.json`.
5. **The total node count must be stated.** Five roots plus 21 task nodes is 26 nodes; each root needs a
   `domain` or the per-domain readiness loop mis-handles it.

## 3. Decided by the owner (2026-12-28) — do not re-ask

1. **Exam gate denominator:** the exam unlocks at **80 % of the servable pool** (the ~129 clean items,
   ~104 served), not of the full verified bank. The console shows the servable/needs-repair split as
   information; the gate reads `servable`.
2. **Day-0/1 scope:** build the **full day-0/1 package as written** — `edges-and-roots`, `servable-pool`,
   `prediction-before-teaching`, and `step-decomposition` for the eight named nodes, with `validate` and
   `npm test` green.

## 4. The serving-pool finding — the "~129" figure has no sound basis

Document 10 (and the 2026-12-10 study-log note it quotes) says only **129 of 851** verified items
"read cleanly enough to serve", blaming scan damage (`E8S`, `SOL Server`, `Bot03`, glued words). Checked
against the workspace, that number does not survive:

- The maintainer detector `detectScanDamage` (`engine/core/scan-repair.mjs`, deliberately narrow) calls
  **838 of 851** items clean; only 13 carry a damage family. The tokens named in the study log
  (`E8S`, `SOL Server`, `Bot03`) live in those 13.
- **851 − 722 = 129**, and 722 is exactly the figure `SKILL.md` §6.1 flags as a false positive: "a
  dictionary score called 722 SAP-C03 items broken and was mostly counting AWS jargon."
- The other candidate, 122, is the count of items *without* the `explanation_noise` flag — but that flag
  is **stale**: it was set at ingest from the raw text, and all 729 flagged items already have the marker
  removed from their stored explanation (0 of 851 still contain it). So 122 measures a leftover, not the
  current bank.
- Sampled stems read cleanly (full, grammatical questions); the real damage is sparse and local
  (`Muit-AZ`, one glued sentence).

**Consequence for the owner's decision.** "80 % of the ~129 clean items" cannot be built honestly: no
sound, reproducible detector in the repo yields 129, and the two figures near it are a disowned
false-positive score and a stale flag. The sound serving pool is **≈838**. The gate mechanism is sound
and worth building; the *number* it divides by needed the owner's call — **decided 2026-12-28: the pool
is the repaired bank, the 851 verified gradeable items** (see §4b).

### 4b. The repair pass, and its outcome (2026-12-28)

The owner's instruction was to repair and inspect first, then gate on the repaired pool. Done:

- **Inspected the 729 flagged items:** all read in clean house style; the `explanation_noise` flag is
  stale (0 of 851 stored explanations still contain the marker it records). Nothing to repair there.
- **Found the real damage class:** OCR glue and ligature that neither `detectScanDamage` nor a dictionary
  score catches — `ROS`→RDS, `Muit-AZ`→Multi-AZ, `Amazcyl`→Amazon, `PostgreSOL`→PostgreSQL, `frorn`→from,
  `prornote`→promote, `theseparate`/`thefollowing`/`thecost-`/`thecompany`/`theshared`/`therelevant`/`themaximum`,
  `thQRDS`→the RDS, `AccessPointNetworkOngin`→`AccessPointNetworkOrigin`, `asnapshot`/`anAmazon`/`saleevent`/
  `EventBridgerule`/`toroute`/`toaccess`, `"compliance".The`.
- **Repaired 44 tokens** across 14 items, by hand through `apply_manual_repairs.mjs` (`origen: ai`), the raw
  dumps fixed alongside so a re-`ingest` reproduces it.
- **Verified:** 0 fixed tokens remain; 0 structural fields moved (862 items unchanged); `validate` PASS;
  `npm test` 265/265.
- **The repaired pool:** with the damage gone, the servable pool is the whole in-house bank — **851 verified
  gradeable items**. The "129" was a stale figure, not a filter. The gate decision therefore reduces to
  *"80 % of the verified bank"* (≈681 items seen), which is what the product already does; the change, when
  built, is to *label* it honestly (show `pool.verified` / `pool.servable`) rather than to shrink the pool.

## 5. What the build changes (the day-0/1 package)

- `SAPC03/dag.json` → schema 2: five `role: "root"` nodes, 21 task nodes with `role: "task"`, at least one
  `deps` entry each, every node reaching a root, and `steps[]` (empty on non-teaching nodes; authored for
  the eight named nodes).
- `engine/scripts/validate.mjs` → new invariants (five roots, `steps[].check` resolves or is null).
- `engine/core/cert-core.mjs` → `readable` on the item, readiness `coverageDenominator` + `pool`, and a
  servable-aware coverage count.
- `engine/scripts/` → a `mark_readable.mjs` that sets `readable` from the existing scan-damage signal,
  never by hand.
- `web/server/http.mjs` → `pool: { verified, servable }` on `/api/status`; the exam gate reads `servable`;
  `GET /api/theory?node=&step=`; `GET /api/plan`; `POST /api/teach/advance`; `POST /api/predict`.
- `web/public/spa-question.js` → a `predict` card with no verdict styling.

Everything else in document 10 stands.
