---
name: battery-ingester
description: Ingest and normalize a certification question bank from JSON, Freecram HTML, DOCX, Markdown, or text. Use when raw/ has new files, when a bank must be refreshed, or when validation reports broken/duplicate/unmapped items. Preserves stable md5 ids, image assets, and the verification ledger.
---

# Battery Ingester (router)

Read the **certification-coach** skill §1.4–§1.6 and §8.

## Pipeline

1. **Extract (user-run, browser):** paste `engine/freecram-extractor.js` (the one shared freecram
   extractor — never a per-cert copy) → one `<CERT>_questions.json` in `raw/`. It detects the exam
   code from the page and writes the filename from it. Every await is bounded, it checkpoints to
   `localStorage` per page, and `window.freecram.dump()` saves the partial run.
1b. **Single-file HTML simulators:** `node engine/tools/dump-repair/import_embedded_bank.mjs <CERT> <file.html>`
   - these carry `{"bank":[...]}` inside a `<script>` tag with base64 exhibits;
   - writes exhibits to `<CERT>/vision_assets/<item id>/NN.png` and a plain-text stem;
   - items with no answer key are emitted without `answer` (study-only, never graded);
   - skips stems already present in another raw source (`--keep-duplicates` to override).

2. **Ingest:** `node scripts/ingest.mjs <CERT>`
   - merges every JSON/HTML source by md5;
   - strips `A.` prefixes and `Correct Answer:` noise;
   - keeps image URLs (`assets`, `needs_vision`);
   - classifies domain/node (overrides in `<CERT>/overrides.json` win);
   - quarantines ungradeable items instead of dropping them;
   - seeds `progress.json` without resetting existing attempts.
3. **Validate:** `node scripts/validate.mjs <CERT>` — must exit 0 before the coach runs.
4. **Verify:** `node scripts/verify_queue.mjs <CERT>` → `cert_verify` / `apply_verification.mjs`.

## Invariants

- Stable id = `q_<md5>`. Never key progress by array position.
- `gradeable` only when ≥2 non-empty options and the answer values exist in those options.
- Never invent an answer. If the source has no key, mark `interactive` or `broken`.
- Do not delete broken items: they are exam formats waiting for a vision pass or a reconstructed variant.
- `overrides.json` maps md5 → node id; use it to correct classification without editing code.

## Non-pi / no-extension fallback

If the `cert_*` tools are unavailable, run the scripts only and stop. Do not simulate grading or hand-write progress.
