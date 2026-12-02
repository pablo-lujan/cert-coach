# DP-700 — items and gaps a human must look at

Produced after the first ingest of `raw/DP700_questions.json` (75 questions, 15 of 31
pages = the free half). `validate` now passes; these are the things it cannot fix.

## 1. One truncated item, mapped only so validation can run

| md5 | Problem | What I did |
|---|---|---|
| `b7a07054…` | The stem stops at "Customer contains the following data." — **the requirement is missing** | Mapped to `batch_ingest_transform` so `validate` could run, because an unmapped domain is a hard error. It is interactive, so it is **not gradeable**, and no study decision depends on it. **Re-extract this page** if that question matters. |

## 2. Domain balance is off, and not because of the DAG

| Domain | Bank share | Blueprint | Gradeable items |
|---|---:|---|---:|
| analytics_solution | **46.7%** | 30–35% | 22 |
| ingest_transform | **41.3%** | 30–35% | 19 |
| monitor_optimize | **12.0%** | 30–35% | **6** |

Two causes:

1. **The dump's own mix.** The free half of this exam's page set is heavy on workspace
   configuration, security and pipeline design, and light on monitoring and optimisation.
2. **28 interactive items are not gradeable.** They arrived as hotspot/active-screen
   images with no option text; they need a vision pass before they can be asked.

**Do not fix this by re-mapping items.** The fix is authoring gap questions for
`monitor_optimize` from the official docs, which is the normal thin-domain top-up.

## 3. Smaller items

- **24 items have no explanation** (the dump omits it). They grade fine but teach nothing;
  the coach should prefer items with explanations when drilling.
- **One duplicate stem** — `q_38459008` duplicates `q_88b892b0`. Neither is removed
  automatically; the ingester keeps both and flags it.
- **`theory.md` is written** — 10 sections, anchors 1:1 with the DAG node ids, every section
  citing Microsoft Learn pages it actually fetched (27 distinct URLs, all verified live).
  `build_theory.mjs` now refuses to overwrite it, which is the intended gate for a deep pass.

## 4. Verification state

**All 75 items are `pending`.** Nothing may be graded as truth until its answer is checked
against official documentation — that is the next gate before any study session, and it is
why `cert_status` will read "0 verified" no matter what else is done here.
## 5. Docs pass — results (applied 2026-11-10)

All 47 gradeable items were checked against Microsoft Learn, one batch per domain.

**36 gradeable items are now answer-verified** (32 confirmed · 4 corrected), **11 are unverifiable**, and the remaining 28 items are the interactive shells that were never gradeable. `verify_queue` reports **0 gradeable pending**, so the bank is studyable.

### Corrections (answer key changed)

| Item | Bank said | Docs say | Evidence |
|---|---|---|---|
| `q_878b725789e3…` | B — a deployment pipeline | **B — a deployment pipeline** | "When you deploy content from one pipeline stage to another, the copied content can contain the following items: . |
| `q_72e8a32d385f…` | E — Lakehouse1, Model1, and Report1 only | **E — Lakehouse1, Model1, and Report1 only** | "All Fabric items and Power BI items except Power BI dashboards can be promoted or certified. |
| `q_f1cbc8d33a1c…` | C — Move the %%configure code to a cell 1. | **C — Move the %%configure code to a cell 1.** | "You can use %%configure in Fabric pipelines, but if it's not set in the first code cell, the pipeline run fails due to can't restart session. |
| `q_8e5f98f0967c…` | A — Disable V-Order. | **A — Disable V-Order.** | Bank says 'Drop statistics' (D), but the V-Order doc states the write-intensive staging-warehouse scenario verbatim: 'Disabling V-Order can be useful for write-intensive warehouses, such as for warehouses that are dedicated to staging data as part of a data ingestion process. |

### Unverifiable (study-only — the docs do not settle them)

| Item | Node | Why |
|---|---|---|
| `q_40ed8f523db5…` | orchestration | Stem only says 'meet the technical requirements'; the requirements that decide A (sequential bronze->silver->gold, notify on failure, parallel imports where possible) come from a case study  |
| `q_74eb9ebf0233…` | orchestration | Stem only says 'meet the technical requirements' with no requirements in the extracted text, so VACUUM (remove old Delta files) vs a Delete data activity (delete old files) cannot be settled |
| `q_17d48b5feee9…` | orchestration | Item is flagged has_images/needs_vision: the answer depends on the DAG-definition exhibit image that is not available. The documented runMultiple DAG uses 'dependencies' and 'concurrency' (n |
| `q_c7571147fa7a…` | batch_ingest_transform | Unverifiable: the answer (which shortcuts are served from the cache) depends on the two exhibit tables referenced in the stem — the GCS container file list and the shortcut list with file fo |
| `q_4e06073fe7e1…` | streaming | Unverifiable: the item asks whether 'the following code segment' meets the goal, but the code segment is an image (img_249/img_185) absent from the extracted text. Without seeing the actual  |
| `q_edd4cb474cd3…` | loading_patterns | Unverifiable: the stem is only 'resolve the sales data issue' — the case-study scenario that defines that issue (which data is stale, which period changes, whether history must be retained)  |
| `q_5871924234aa…` | batch_ingest_transform | Unverifiable: the answer depends on the exhibit table 'the Delta Parquet files shown in the following table' (file name, storage location ADLS Gen2 vs S3, size) — image img_250, absent from  |
| `q_8b6904ee77c9…` | batch_ingest_transform | Unverifiable: the stem references 'the MAR1 data' and 'the bronze layer', both defined in a case-study scenario absent from the extracted text. The dump's own explanation relies on scenario  |
| `q_be9d1ac8eb01…` | loading_patterns | Unverifiable: the stem says 'the following tables' but the exhibit (image img_174) listing the warehouse tables and their foreign-key relationships is absent. The general rule (load dimensio |
| `q_1a0acb93c48f…` | error_resolution | Case-study scenario exhibit missing. The stem references 'MAR1 connectivity issues', but the extracted Litware case study (embedded in this item's explanation) never defines MAR1 or the conn |
| `q_6df118ac2d57…` | performance_optimization | Exhibit missing. The KQL queryset and the Stream/Reference table schemas are embedded images (needs_vision) and are not present in the extracted text, so the specific queryset cannot be veri |


## 6. `monitor_optimize` top-up — 16 authored items (2026-11-10)

The domain had **4 gradeable items against a 30–35% blueprint**, and the dump items it did have
were mostly unverifiable because they depended on exhibits. Sixteen questions were authored from
Microsoft Learn, each self-contained (no exhibit), each with a verbatim `doc_quote`.

**Coverage of the gaps the verifier named:**

| Gap | Items |
|---|---|
| Retries vs fault tolerance, incl. retry/timeout defaults | 4 (`activity-overview`) |
| KQL `project` vs `extend` | 1 (`kusto/query/project-operator`) |
| Query Insights views vs the Query activity UI, and retention | 2 (`data-warehouse/query-insights`) |
| V-Order defaults, irreversibility, write cost | 3 (`delta-optimization-and-v-order`, warehouse guidelines) |
| Eventstream/eventhouse monitoring | 1 (`real-time-intelligence/event-streams/monitor`) |
| Semantic-model refresh status | 1 (`admin/monitoring-hub-jobs`) |
| Notifications and Monitoring hub behaviour | 4 (`monitor-pipeline-runs`, `pipeline-runs`) |

**Process notes, because they matter more than the count:**

1. **Every answer was "A" on the first draft.** The author wrote keys in place rather than
   shuffling, which would have made the whole set guessable. Options are now placed so the key
   cycles (6 A · 4 B · 3 C · 3 D) — verified programmatically.
2. **16 of 16 quotes re-checked against their pages** after writing; one initially failed only
   because the page interleaves a table label with its description.
3. **The items went through the normal pipeline**, not hand-edited into the bank: a raw source
   file → `ingest` → node overrides → verification batch. Re-running `ingest` will therefore
   keep them, unlike items injected straight into `bank.json`.
4. Their first ingest minted **`q_idx_N` ids** because the source carried no `md5`, so the
   overrides could not bind to them. Fixed by giving each authored stem a content hash — the ids
   are now stable across re-ingest.

**Result:** `monitor_optimize` 4 → **20 gradeable items** (27.5% of the bank, up from 12%),
split monitoring 8 / error resolution 5 / performance 7. All 52 gradeable items in the bank are
answer-verified; `verify_queue` reports 0 pending.

## 3. The judgement tables — checked against the docs, and none can be graded (2026-12-02)

Ten items have a *"For each of the following statements, select Yes… Otherwise, select No"* stem
and no rows, no options and no answer — all `interactive`, all ungradeable. The statements sat in a
table or code block the crawl never captured, and the **14 referenced exhibit images are absent
from disk** (`assets` refs present, 0 files).

The statements themselves are partly recoverable: the raw dump's `explanation` and `discussion`
fields — which `ingest` does not carry into the bank — enumerate them for 6 of the 10. Each
recovered statement was then checked against Microsoft Learn. **The check settles the rules; it
cannot settle these items**, because the stems also lost their **scenario tables** (*"the workspaces
shown in the following table"*, *"the domains shown in the following table"*). A statement like
*"User3 has Viewer role access to Workspace3"* cannot be judged true or false without the table that
says who holds which role. Authoring them would mean publishing answers derived from a community
majority against a scenario nobody can see — so none were authored, and an engine change to carry
`rows` through `ingest` was **not** needed.

Per item, after the docs check:

| Item | Statements | Why it still cannot be graded |
|---|---|---|
| `80ea78c3` domains | recovered **verbatim** | Rows 1 and 3 depend on the missing workspace table. Row 2 rests on the doc's own hedge — members *"generally"* become domain contributors — so it is not deterministic. |
| `8c832cab` deployment | **paraphrased** only | The three "options" are community commentary, not options, and the statements were never quoted. Also contested: the docs say refresh schedules are *not* copied, while the community explanation says they are. |
| `6d607149` row_rank | recovered | All three verdicts are a function of a missing `datatable`. The docs settle only the mechanism. |
| `36901fe3`, `162ebc83`, `95423e7c` | **not found** | The notebook code segment is lost *and* the statements were never quoted or enumerated — only explained. No paraphrase was substituted. |

What the check did establish, for whenever the exhibits are recovered: deployment pipelines do not
copy data (*"Data isn't copied. Only metadata is copied"*) nor refresh schedules; Dataflow Gen1
**is** carried by deployment pipelines; domain assignment *"doesn't affect item visibility or
accessibility for tenant users"*; `row_rank_dense` starts at 1 and `sort` defaults to `desc`.

**Unblocked by:** the exhibit images, from a signed-in browser session on the source site — the same
trip that would close the page-16 gap.
