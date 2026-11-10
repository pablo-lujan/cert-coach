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
