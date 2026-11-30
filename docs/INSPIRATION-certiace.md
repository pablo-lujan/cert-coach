# What CertiAce does that we could borrow

Read 2026-11-30 from `https://certiace.com` (owner: *"check the … page and get inspirations"* + *"how to get all the questions"*). Findings below are **measured in a real browser**, not inferred. Evidence: `DP700/raw/certiace_free_sample.json`.

## What it is

A **freemium** Microsoft-cert practice site (built by a Microsoft MVP). Exams are split into **modules** that mirror the exam's own task areas — DP-700 has **5**:

`ingest-data-with-microsoft-fabric` · `manage-microsoft-fabric-environment` · `implement-lakehouse-microsoft-fabric` · `work-with-data-warehouses-using-microsoft-fabric` · `explore-real-time-analytics-microsoft-fabric`

Each module page is a quiz: *"Question 1 of 78"*, one question at a time, **Submit Answer**, then the answer and its explanation.

## The question model — every item carries its key and a doc link

Server-rendered (Next.js App Router). A module page's RSC payload embeds the **full question objects**, including the answer key. Shape:

```jsonc
{
  "questionId": "7cdaad11-29d5-42e0-9cbd-6ed0c2d348ca",
  "question": "…stem…",
  "answers":  [ { "text": "Tumbling window", "isCorrect": true }, … ],   // choice types
  "segments": [ { "label": "OrdersDb", "choices": ["Metadata mirroring", …] } ], // matrix types
  "options":  [ "Define a StructType …", … ],                            // build_list
  "correctAnswers": [1, 0, 1, 0],                                        // the key, by index
  "explanation": "…prose…",
  "sourceUrl": "https://learn.microsoft.com/fabric/onestyle/…",          // a doc link per item
  "module": "Ingest Data with Microsoft Fabric",
  "questionType": "single_choice | multiple_select | dropdown | build_list | yes_no_table",
  "imageUrl": null, "imageAlt": null
}
```

Two things worth copying outright:

1. **`sourceUrl` on every item** — the item cites the doc it is checked against. That is exactly our `verification.source_url` (present on 63/91 DP700 items), and it is what lets an item be graded at all.
2. **The key lives beside the explanation**, so a wrong answer immediately teaches *why*. Our item schema has `answer` + `explanation` already; the lesson is that the two are never separated.

## The question type we do **not** have: `yes_no_table`

CertiAce runs five types. Four we already support (`single_choice`→mcq, `multiple_select`→multi, `dropdown`, `build_list`). The fifth we have **no** equivalent for:

**`yes_no_table` — "Select one answer per row".** One stem, then N statements, each with its own Yes/No choice, and the key is one index per row (`correctAnswers: [1,0,1,0]`). Our `TYPE()` in `export/coach/app.js` knows `mcq · multi · dropdown · build-list · drag-drop · hot-area · active-screen` — nothing that grades a **row-by-row judgement table**.

That is the single biggest gap this site exposes, and it is a genuinely useful exam format: it tests several related facts at once and cannot be answered by elimination. DP-700's own bank already contains checkpointing, Direct Lake and mirroring statements that would fit it.

## Features on the site we could adopt

| CertiAce | Ours today |
|---|---|
| Module quizzes mapped to the exam's task areas, with a count per module | We have nodes + domains and a Map; no per-module quiz page |
| Full-length **timed mock exams** + **case studies** | We have mock + case studies |
| **Weak-area analytics** and progress tracking | We have readiness (weighted accuracy) + coverage |
| **AI question generator** — fresh items on demand | We have a docs-verified authoring path, but nothing learner-facing |
| Freemium: free sample, then Pro | — (our door is a single token) |

## How to get all the questions — the mechanism, and the wall

**The mechanism works.** The module page's RSC payload contains the questions *with their keys*. One request returns them:

```bash
# per module, in a real browser session:
fetch('/practice/DP-700/ingest-data-with-microsoft-fabric', { headers: { 'RSC': '1' } })
#   → the Next.js flight payload; unescape it and every {"questionId":…} object
#     parses to a full question, correctAnswers included.
```

Measured: one fetch yields **10** question objects (all with `sourceUrl`; most with `correctAnswers`). Paging params (`?page=2`, `?offset=10`, `?limit=100`, …) change **nothing** — still 10.

**But the rest is paywalled.** The site is freemium:

- Module 1 (`ingest-data-with-microsoft-fabric`) served **10** questions free (module total claimed: 78).
- Opening module 2 immediately showed: *"**CERTIACE PRO** — Unlock the full module. You've reached the free limit. Upgrade to Pro to access the remaining **34** questions in this module, plus every other exam."*

So the remaining questions **never reach the browser** without a paid account. There is no client-side API that serves the whole bank (the JS bundles expose only `/api/checkout` and `/api/checkout/exam-pass`); the questions are rendered server-side, one batch at a time, behind the subscription.

**Consequence for us:** the free sample (10 items, module 1) is harvestable and is saved as a raw dump at `DP700/raw/certiace_free_sample.json` (ingested as `pending`). Getting the full set means a **paid Pro subscription**, and scraping a paywalled commercial product is a different act from ingesting the public freecram/examprepper dumps we already use — the owner should decide that, not me.

## If we act on this

1. **Add a `yes_no_table` question type** (engine grade + both surfaces) — the one real gap.
2. **Harvest the free sample** into DP700 as study material, answers re-verified against the Microsoft docs before any item is `confirmed` (repo rule 1).
3. **Optional:** a per-module quiz page on the console, mirroring the exam's task areas.
