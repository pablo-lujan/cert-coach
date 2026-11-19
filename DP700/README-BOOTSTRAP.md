# DP-700 — bootstrap state

**Exam:** DP-700, Implementing Data Engineering Solutions Using Microsoft Fabric
(Microsoft Certified: Fabric Data Engineer Associate).
Pass **700**/1000 · **100 minutes** · Microsoft publishes **no question count** and does not
enumerate formats ("may have interactive components").

## Where this workspace stands

| Artefact | State |
|---|---|
| `cert_meta.json` | **done** — three domains at 30–35%, skills transcribed from the study guide, sources and dates recorded |
| `extractor.js` | **done and adapted** (see below) |
| `raw/` | empty — no dump yet |
| `dag.json` | **done** — 10 nodes across the three domains, every doc_url HTTP-verified |
| `bank.json` | **done** — 75 items ingested, 47 gradeable, 0 unmapped |
| `theory.md` | **done** — `DEEP_PASS`, 10 anchored sections, 2 547 words, 27 cited Learn pages |
| `overrides.json` | **done** — 38 items classified by hand and written down |

`validate` **PASSES**, the theory gate is satisfied and **the docs pass is done**:
**36 of 36 gradeable items are answer-verified** (32 confirmed · 4 corrected), 11 items were
unverifiable and are now study-only, and `verify_queue` reports **0 gradeable pending**.

**`monitor_optimize` was topped up** with 16 authored, doc-grounded questions (see
`REVIEW.md` §6): it now holds **20 gradeable items, 27.5% of the bank**, up from 4 items and
12%. Bank total 91 items · **52 gradeable · all 52 answer-verified**.

Remaining work: a **vision pass** for the 28 interactive items that are still study-only, and
re-extraction with a paid account for the other 16 pages.

## What changed in `extractor.js` (vs the shared template)

1. **`PROFILE` block** carrying the verified blueprint — code, title, pass mark, the three
   domain ids with their bands, and the item types this exam can contain. It is used for
   **reporting only**; classification stays in `ingest`.
2. **Refuses to hand back an empty bank.** Previously a run on a listing/login page (or an
   exam the site does not list yet) produced a valid-looking JSON with `questions: []`.
   Now it stops, prints the likely causes, and downloads nothing.
3. **A census in the output** — counts per item type, how many items arrived with no answer
   key, how many carry images or `<select>` controls — plus a `warnings[]` array that flags
   a bank below 5 questions, unknown item types, and answers it could not parse.
4. Item answers with no key are surfaced rather than silently trusted: they become
   study-only material until verified against docs.

## Bug fixed in the shared template too

The closing log referenced an **undefined variable `complete`** (`%c${complete ? ...}`),
which threw a `ReferenceError` at the end of every extraction — after the download, so it
went unnoticed. It now reads `targetComplete`. Fixed in the shared extractor, which at the
time was templated per cert; there is now a single `engine/freecram-extractor.js`.

## How to run the extraction

1. Sign in to the dump site with the free account, open the **DP-700 question page**
   (not a listing or search page).
2. F12 → Console → `allow pasting` if Chrome blocks paste → paste `engine/freecram-extractor.js`
   (the single shared extractor; it detects the exam code and writes `DP700_questions.json`).
3. The panel reports pages processed, questions parsed, and a census. If it says
   "0 preguntas", read the printed reason instead of assuming the exam is empty.
4. The file lands in Downloads as `DP700_questions.json`; move it to `DP700/raw/`.
5. Then: `node engine/scripts/ingest.mjs DP700` and
   `node engine/scripts/validate.mjs DP700`.

**Free-half caveat:** the extractor targets `floor(total/2)` pages by default. DP-700 is a
new exam, so the site may list far fewer pages than a mature exam — do not treat a small
page count as coverage.

## Next steps

1. Write `dag.json` from the study guide's task list (do **not** copy DP600's DAG — the
   emphasis moved to orchestration and monitoring).
2. Deepen `theory.md` per node with official sources.
3. Extract, ingest, validate, then run the verification queue before any study.
