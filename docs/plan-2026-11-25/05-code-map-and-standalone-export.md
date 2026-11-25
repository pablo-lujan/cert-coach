# Document 05 — the application from the code side, and the standalone export with version-proof progress

origen: ai · 2026-11-25 · plan folder `docs/plan-2026-11-25/` · status: **spec closed as defaulted 2026-11-25** — planning only, nothing built

**Why this document exists.** Your point 6: *"how is the application status from a code point of view, i want to see what each script does so i can own and decide a new design of the backend and export module to html to testing by others with persistence over new versions of html standalone."* The measurement is `notes/delivery-4-app-operational.md` (independent audit, read-only, every claim with `file:line`); this document condenses it for you and adds the closed decisions (build order; the version-kit from your standalone requirement). Exhaustive generated index remains `docs/SCRIPTS.md`.

## 1. What each script does (measured; condensed)

**The one sentence:** a pure core decides; three surfaces call it — the web console (a Node server + SPA), the pi extension (TUI tools), and the export (a single HTML built from real files). A pipeline of scripts fills and checks the workspaces.

**Engine — core and pipeline**

| File | What it does | How invoked |
|---|---|---|
| `engine/core/cert-core.mjs` (833) | **Single owner** of selection, grading, Leitner boxes, readiness, retention. Pure decisions; its only I/O is the progress file. | imported by loop, http, the extension, tests |
| `engine/scripts/ingest.mjs` (611) | Merge/normalize/classify `raw/` dumps into `bank.json`; seed `progress.json` | `node engine/scripts/ingest.mjs <CERT> [--force]`; `cert_run` |
| `engine/scripts/validate.mjs` (266) | Invariant gate — exit 1 = blocked | `<CERT> [--strict][--json]`; `cert_run` |
| `engine/scripts/build_theory.mjs` (87) | Render the `theory.md` scaffold from the DAG | `<CERT>` |
| `engine/scripts/verify_queue.mjs` (71) | List gradeable items not yet verified, by node | `<CERT> [--node X]` |
| `engine/scripts/apply_verification.mjs` (86) | Apply a reviewed verification batch to `bank.json` | `<CERT> <batch.json>` |
| `engine/scripts/build_coach.mjs` (182) | **Packer** — workspace data + `export/coach/*` → one self-contained HTML | `<CERT> [outdir]` (CLI only) |
| `engine/scripts/audit_material.mjs` (200) | Read-only material review; refreshes the generated STATUS blocks | `npm run audit` |
| `engine/scripts/steward.mjs` (344) | Tier-1 ratchet: baseline drift, secrets, file length, orphan scripts | `npm run steward` |
| `engine/scripts/scripts_index.mjs` (165) | Generates `docs/SCRIPTS.md` | `npm run index` |
| `engine/scripts/reset_progress.mjs` (97) | Zero one cert's attempts (dry-run by default) | `npm run reset -- <CERT> [--apply]` |
| `engine/scripts/build_gap_queue.mjs` (151) | Turn `NO_BANK_ITEM` into an authoring queue; never invents an answer | `<CERT>` |

**Web console**

| File | What it does | Notes |
|---|---|---|
| `web/bin/cert-coach-web.mjs` (7) | Entry point | also `npx cert-coach-web` |
| `web/server/main.mjs` (243) | CLI, cert discovery, boot, lock, signals, chat wiring | `--probe-size` (20), `--answer-timeout` (1800 s), `--with-chat`, `--pi` |
| `web/server/http.mjs` (674) | Router + JSON API + static SPA + SSE (`/api/events`) + guarded image proxy | |
| `web/server/loop.mjs` (1181) | **`StudyLoop` state machine** — practice, probe, mock, full exam, teach gate; owns `progress.json` | driven by http + SPA |
| `web/server/page-state.mjs` (183) | Durable phase snapshot under `.cert-coach/state/`; never grades | enables resume after restarts |
| `web/server/lock.mjs` (89) | `.cert-coach/web.lock` — one live quiz surface per workspace | console blocks `cert_ask` while held |
| `web/server/chat.mjs` (270) | Teaching-chat bridge — spawns pi, streams tokens; key-gated, opt-in | the **only** runtime model call in the product |
| `web/server/pi.mjs` (151), `rpc.mjs` (154) | pi CLI resolution; JSONL RPC for the chat child | |

**Agent + runner**

| File | What it does | Notes |
|---|---|---|
| `.pi/extensions/cert-coach.ts` (721) | Registers the eight `cert_*` tools over the same core | `cert_run` reach below |
| `engine/run-script.mjs` (50) | `cert_run` runner | whitelists exactly seven scripts: `ingest, validate, build_theory, verify_queue, apply_verification, build_gap_queue, build_bundle` — **`build_coach`, `audit_material`, `steward`, `scripts_index`, `reset_progress` are CLI/npm only** |

**Data flow, one line:** `raw/` → ingest → `bank.json` ← verification batches · `bank+dag+meta` → `theory.md`, gap queue · → validate → (gate) → `build_coach` → single HTML · console: `loop/http ⇄ SPA ⇄ progress.json` · TUI: extension ⇄ core ⇄ `progress.json`.

## 2. State and ownership (the rule that keeps it safe)

`progress.json` has exactly one writer at a time: the console's `StudyLoop`, or the TUI extension — guarded by `.cert-coach/web.lock` (a live lock blocks `cert_ask`). The standalone stores its own progress in the browser (never in the repo). Never hand-edit `progress.json`.

## 3. The export module, measured — and the gaps you asked about

**Today:** `build_coach.mjs` is only a packer: it reads `cert_meta/dag/bank/theory` + the real files in `export/coach/` and writes `dist/<CERT>-coach.html` — one file, no server, no network. Payload per item `{id,d,n,t,s,o,a,e,u}`, per node `{id,t,d,s,a,u}`, plus `domains[]`, `theory{}`, per-node `blueprint{section,weight}`, `target{readiness .85, coverage .8}`, `built`, `dropped`. Path/Practice/Theory/Test tabs; Test gated at 80% coverage.

**What already survives a new build:** the storage key is cert-scoped and stable (`cc_<CERT>_coach_v1`, `export/coach/app.js:9`) so a rebuild reads the same store in the same browser; item ids are stable (`q_<md5>`) so records re-attach; Save/Load progress JSON exists (export payload carries `schema:1`).

**What does *not*:** there is **no migration** — the importer checks only that `items` is an object and never branches on `schema` (`app-views.js:104,87`); changing the key version would **silently orphan** everyone's progress; the cross-browser/file-move behavior relies on the documented `file://` quirks (Chrome shares one origin across local files; Firefox/Safari isolate per file — documented, not measured) plus the manual Save/Load. The standalone probe is also silent and one-shot today (fixed by document 01).

**The version-proof kit (closed as defaulted) — the spec:**

1. **Keep the key exactly `cc_<CERT>_coach_v1`** — never rename. The stored object gains `schema: 2` and `built: <YYYY-MM-DD>`; unknown fields are preserved on save (a future build's fields survive an older one? no — *this* build must not drop unknown fields when saving).
2. **Boot migration:** on load, if the stored object has no `schema`, treat as v1 and migrate forward (§1 → §2 today is identity, but the machinery exists and is tested); write back once.
3. **Importer branches on `schema`** (accept 1 and 2); keeps today's merge rules — per item, keep the record with more attempts; adopt a done probe only if local is not done; count skipped ids (questions no longer in the build); report the counts.
4. **The filename rule (for testers):** a new build opens with the **same filename in the same folder** (that keeps progress in every browser); if the file moved or the browser changed, use **Save/Load** on the Map.
5. **UI notes:** Save/Load promoted onto the Map screen; the footer shows the build date, and when a newer build boots over older stored data it says *"progress carried over from build X"*; a one-paragraph "for testers" note ships beside the HTML (same folder).
6. **Deferred (not in v1):** File System Access API auto-sync (Chrome-only) — optional later.

## 4. Backend design — the options for "owning a new design"

- **Option 1 — keep the server, precompute into the payload (recommended; smallest true change).** The console keeps its live loop/lock/SSE; the new map/priming payload and the flow updates land in the shared code and in `build_coach`'s payload; the standalone stays a pure packer output. Nothing about AI or state ownership changes.
- **Option 2 — static-first console** (serve a built bundle; retire the Node server): loses the live state machine and the lock discipline, larger risk, no user-visible gain now. Not recommended for this pass.
- **Option 3 — unify the view layer** (one source for the console SPA and the export): the real long-term fix for drift (the two surfaces already differ on the probe — document 01). Do it *after* the flow proves itself on the standalone, per the closed build order (standalone first, console after; unify afterwards if drift bites).

## 5. Docs-vs-code deltas worth knowing (curated from the audit)

`docs/SCRIPTS.md`'s line counts are off by one in places (cosmetic); the substantive ones: `cert-core.mjs` listed 818 vs real 833; `ARCHITECTURE_AUDIT.md` §2.2 still lists the pre-fix `build_coach.mjs` (964) and a deleted `build_standalone.mjs`; `README.md` status block is stale (6 workspaces / "Databricks DA 106 items" vs today's 8 / 173); `cert_setup`-generates-extractor is contradicted by the skill's own §1.4 (one shared `engine/freecram-extractor.js`); the chat's real tool list (with `read`/`web_search`/`web_fetch`/`cert_verify`) is wider than two docs say; and the Databricks workspace's own `readiness.minCoverage` is 0.5 while the product gate is 0.8. None blocks the plan; all are one-pass doc fixes for any future update.

## 6. Build order and verification (closed default)

**Standalone first** (export/coach files carry the journey from documents 01/03 + the version-kit above), **console immediately after** (SPA + `loop.mjs`, reusing the same behaviour), Databricks pilot. Gates that already exist: `validate.mjs` (invariants), `build_coach` (parses its own output before writing), `npm test` + the Playwright specs for the console, `tests/package-smoke.mjs` for the npm pack. New work adds an E2E for the sheet flow; the file:// carry-over check is manual on Chrome + Firefox before shipping to a tester.

## Sources

- `notes/delivery-4-app-operational.md` — the full measured audit (inventory tables, probe mechanics, persistence, AI touchpoints, map material, the 17-row Deltas table).
- Direct reads for this document: `engine/scripts/build_coach.mjs` (payload), `export/coach/{app,app-views}.js` (storage, save/load, probe), `web/server/loop.mjs` (probe anchors), `engine/core/cert-core.mjs` (probe filter), `TWO-MACHINE.md` (state transport), `HANDOFF.md` (file:// notes).
- Not re-run here: `npm test`, `validate`, `build_coach`, the browser checks — flagged as such in the audit's *Could not verify*.
