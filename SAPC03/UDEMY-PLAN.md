# Using the Udemy course for SAP-C03 — extraction, integration, and the protocol

**Written:** 2026-11-16 (pass mark corrected 2026-12-28: AWS raised 720 → 750) · **Exam:** SAP-C03, 180 min, 65 scored questions, pass 750/1000 · **Sit:** Dec 10–12
**Course:** *Ultimate AWS Certified Solutions Architect Professional 2026* (Udemy Business, licence via
`nter.udemy.com`), 19 sections · 220 items · **198 video lectures · 59,049 s = 16.4 h of video**.

Two facts decide how this course gets used, and neither is a matter of opinion:

1. **The course is written for SAP-C02.** Its own description says SAP-C02 and its specimen-question
   article is titled *"Note: Sample Questions here are for SAP-C02"*. The only C03-specific content is a
   single 3-minute FAQ article (item 1). The exam he sits is **SAP-C03, in use from 2026-11-17** — the day
   after this file was written.
2. **The bank does not need more input, it needs attempts.** Measured 2026-11-16 18:13: SAP-C03 has
   **567 items, 563 eligible, 0 ever attempted**. Video is the slowest way to convert time into a
   measurement. So video is capped and always paired with the node's items.

---

## 1. What was extracted, and what it is

| Artefact | What it holds | Status |
|---|---|---|
| `research/udemy/curriculum.json` | 220 items: section, number, id, type, seconds, title, Udemy's per-lecture AI summary (197 of 198 — item 174 Bedrock has none) | **captured** 2026-11-16 from the public landing page |
| `research/udemy/outline.md` | the same, readable, grouped by section | **captured** |
| `research/udemy-mapping.md` | every lecture assigned to one of the 21 blueprint nodes; minutes per node; the 21 C03 additions with no lecture | **generated**, title-level inference |
| `research/udemy/transcripts/NNN-*.md` | lecture text from Udemy captions + article bodies | **closed** — this tenant exposes no caption track; use the slides instead (next row) |
| `research/slides/` | the course's **slide deck**, extracted 2026-11-19 (834 slides): per-slide PNG renders (the diagrams), `index.json`, `slides-text.md`, a searchable `deck.html` | **captured** from `raw/…Slides v39.pdf`; git-fenced, licensed |

### The extraction route that works, and the one that does not

**Cloudflare blocks the driven browser.** A Playwright Chrome on `nter.udemy.com` loops on the
*"Just a moment…"* challenge — measured 2026-11-16, and the same reason `engine/examprepper-extractor.js`
is a pasted console script rather than an automated crawl. So the supported path is a console script:

```bash
# 1. In Chrome, signed in to Udemy Business, open a LECTURE page inside the course.
#    F12 → Console → paste the whole of engine/tools/authoring/udemy-extractor.js → Enter.
#    It reads the curriculum, then each lecture's captions/article body, then downloads one json.
#    Resumable: partials live in localStorage ('udemy-capture:<courseId>'); udemyCapture.clear() resets.

# 2. Lay the download out as repo artefacts
node engine/tools/authoring/udemy_import.mjs "C:/Users/<you>/Downloads/udemy-capture-<ts>.json"

# 3. Regenerate the node map + outline
node engine/tools/authoring/udemy_map.mjs
```

`engine/tools/authoring/udemy_capture.mjs` (Playwright) is kept for the curriculum-only read and for
any host Cloudflare does not fence — it is **not** the path for `nter.udemy.com`.

**Verified 2026-11-16, in jsdom against the real captured page with the caption endpoints stubbed:**
the pasted extractor produces 220 items · 198 video lectures · 6 article bodies · `courseId 2789348` ·
204 texts · 198 VTT fetches, collapses Udemy's rolling caption duplicates, keeps link URLs in article
bodies, and downloads one 93 KB json. The importer then wrote **204 transcript files** and was
idempotent on a second run. **Still unverified:** a real signed-in run — that needs one paste by the
owner.

**Licence:** this is licensed Udemy content kept for personal study. It is never redistributed, never
shipped in a bank or on npm, and **never used as an answer key**. Only `confirmed | corrected` items
backed by an official AWS doc may be graded.

---

## 2. How the course integrates — three rules

**Rule 1 — the course is input, the bank is the measurement.**
A lecture counts as done only when the same node's items have been answered. No lecture without a quiz;
no quiz without reading the miss's doc quote. This is the only rule that matters, because the failure
mode here is a comfortable 16 hours of watching that leaves coverage at 0 %.

**Rule 2 — node order comes from us, not from the course.**
Lecture order is the instructor's narrative. Work order is blueprint weight × weakness. The mapping in
`research/udemy-mapping.md` is what lets a lecture be pulled out of sequence.

**Rule 3 — where the course and the docs disagree, the docs win, and the disagreement is recorded.**
If a lecture states something that contradicts a bank item's quoted doc, the item stays as it is and the
lecture gets a note in `research/udemy/conflicts.md`. C02-era content is most likely to be wrong about
exactly the C03-new material.

---

## 3. What the course can and cannot give

Measured minutes of video per node (`research/udemy-mapping.md`):

| Blueprint domain | Weight | Video minutes | Verdict |
|---|---:|---:|---|
| Architecture Design and Implementation | 25 % | 520 | dense |
| Security, Compliance, Governance | 25 % | 201 | dense |
| Cost-Optimized Architecture | 15 % | 32 | **hollow** |
| Resilience, Migration, Business Continuity | 15 % | 53 | thin |
| Operational Excellence and Automation | 20 % | 75 | thin |

**Two nodes have no lecture at all:** `responsible_ai` and `network_cost`.
**`ai_ml_integration` looks covered (30 min) and is not:** 21 of those minutes are legacy service
overviews (Rekognition, Polly, Transcribe, Comprehend, Lex, Kendra), several outside the C03 in-scope
list. Bedrock gets 3 min (174), SageMaker 3 (182), and **AgentCore, Knowledge Bases, RAG and Guardrails
get none**.

**The 21 SAP-C03 task additions with no matching lecture** (full table in `research/udemy-mapping.md`):
multi-tenant isolation, AgentCore, RAG/vector stores, Guardrails, AgentCore Identity, post-quantum
crypto (ML-DSA/ML-KEM), VPC Lattice/Service Connect, IPv6 dual-stack, lakehouse (Lake Formation,
Iceberg, Clean Rooms), IAM Roles Anywhere, Artifact/data residency/threat modelling, AI/ML cost
optimisation, cost-effective observability, Synthetics/RUM, Container Insights, AI/ML monitoring,
Bedrock Evaluations, pipeline scanning + artifact signing, multi-cluster container DR, controlled
remediation, automated runbooks.

That list is roughly half of the two 25 % domains' newer content. **The course cannot be the spine of
this exam. It is the spine of the vocabulary and the trade-off intuition, and the docs carry the rest.**

---

## 4. The schedule (dated, with the gate that closes each block)

Capacity is 8 h/day declared; plan on **5–6 effective hours**. Exam booked for **Dec 10–12**; book by
Nov 28 because proctored slots thin out and AWS has a retake waiting period — sitting after Dec 15
closes the retake window before year end.

| Block | Dates | Work | Video budget | Gate |
|---|---|---|---:|---|
| 0 | Nov 17 | **AWS-CORE** prerequisite: 53 unanswered items. The cheapest leverage in the plan — 63 items total, currently 10 answered (15.9 %, 70 % acc). | 0 | AWS-CORE ≥ 50 % cov, ≥ 85 % acc |
| 1 | Nov 18–19 | **Domain 3 (15 %)** + the cheap half of Domain 5: `cost_allocation`, `pricing_models`, `storage_db_cost`, `network_cost` (docs, no lecture), `iac`, `cicd_devsecops` | 62 min (whole cost block is 32) | 8 nodes answered once |
| 2 | Nov 20–24 | **Domain 2 (25 %)**: `identity_security`, `encryption_kms`, `multiaccount_governance`, `compliance`, `responsible_ai` (Guardrails/AgentCore Identity — docs only) | 201 min ≈ 2.7 h at 1.25× | Domain 2 ≥ 70 % cov |
| 3 | Nov 25–29 | **Domain 1 (25 %)**: `network_arch`, `hybrid_integration`, `arch_cloud_design`, `data_storage_db`, `ai_ml_integration` (C03 half = docs) | 520 min ≈ 7 h at 1.25× | Domain 1 ≥ 70 % cov |
| 4 | Nov 30 – Dec 3 | **Domain 5 (20 %) remaining + Domain 4 (15 %)**: `observability`, `operational_automation`, `migration_strategies`, `disaster_recovery`, `business_continuity` | 128 min | all 21 nodes answered at least once |
| 5 | Dec 4–6 | **C03-delta sweep**: the 21 no-lecture additions, docs only, plus the bank's 86 multiple-response items | 0 | delta list read with one item per row answered |
| 6 | Dec 7–10 | **Mocks only.** Timed test in the console, then weak-node repair. No new material. | 0 | ≥ 80 % coverage, ≥ 85 % accuracy, mock ≥ 75/100 |
| — | **Dec 11** | **Sit SAP-C03** (a Thu/Fri slot). Retake possible ~Dec 24–26. | | |

Arithmetic: video 16.4 h at 1.25× ≈ **13 h**, items 563 × ~1.5 min ≈ **14 h** first pass + ~8 h repair,
delta/docs ≈ **6 h**, mocks ≈ **6 h** → **≈ 47 h** across 24 days. Against 5–6 effective h/day that is
**not** time-bound. The binding constraint is whether the hours are retrieval or consumption.

**Daily shape:** ≤ 90 min of video · 2 lectures max per node before its items · every miss traced to a
doc quote before the next lecture.

---

## 5. Open decisions and the one blocker

**Blocker (only he can clear):** the transcript run needs one paste into his own signed-in browser —
Cloudflare refuses the driven browser, so there is no way for an agent to read this course without it.

```text
1. Chrome → signed in → a LECTURE page inside the course (…/learn/lecture/<id>)
2. F12 → Console → paste all of engine/tools/authoring/udemy-extractor.js → Enter
3. It downloads udemy-capture-<ts>.json
4. node engine/tools/authoring/udemy_import.mjs "<path to that json>"
5. node engine/tools/authoring/udemy_map.mjs
```

**v3 is the one to use.** What each version learned, in order:

| Version | What it assumed | What broke |
|---|---|---|
| v1 | the page embeds the curriculum JSON | the enterprise tenant does not — it warned "open a lecture page" while already on one |
| v2 | the curriculum API is reachable | it is (`19 sections, 220 items` measured on `nter.udemy.com`), but `get()` had no timeout, so one hung request stalled the loop with no output |
| v3 | nothing | adds a 20 s `AbortController` timeout per request, logs `→ n/total` **before** each fetch, and **probes three lecture endpoints** before bulk fetching, printing a table of which one answers and whether it carries captions |

The probe matters because `ERR_BLOCKED_BY_CLIENT` appeared in the console for `api-2.0/ecl`: a
privacy/ad-blocking extension is filtering this host. If the probe table shows every endpoint
`answered: false`, **pause the extension for `nter.udemy.com`** and re-paste — that is the cause, not
the script.

Cheap diagnostic (~10 s, fetches no lecture text): set `PROBE_ONLY = true` at the top, paste, and send me
the table. Then set it back to `false` for the real run (~5–10 min for 198 lectures).

**Better diagnostic, no editing at all:** `engine/tools/authoring/udemy-discover.js` — paste it as-is and it
reports the real object shape for one lecture (captions / transcript / duration / summary / any `<track>`
in the DOM) and copies the report to the clipboard. Measured 2026-11-16 on `nter.udemy.com`: the
`subscribed-courses` lecture endpoint answers **200** but with only `_class,id,title,asset`, and with
`fields[asset]=caption` it returns **no captions**; `bare-lecture` and `curriculum-items` **404**. The
discovery pass with `@all` is what decides whether a caption track exists at all.

```text
1. Chrome → signed in → a LECTURE page inside the course (…/learn/lecture/<id>)
2. F12 → Console → paste all of engine/tools/authoring/udemy-extractor.js → Enter
3. It downloads udemy-capture-<ts>.json
4. node engine/tools/authoring/udemy_import.mjs "<path to that json>"
5. node engine/tools/authoring/udemy_map.mjs
```

`udemy_import.mjs` now also refuses to be fooled by a re-ordered curriculum: it compares every lecture
number against the previous capture and warns if a number points at a different title, because
`research/udemy-mapping.md` keys on those numbers.

**Decision, propose and wait:** the plan still has **DATABRICKS-DA on Nov 17–21** with its exam ~Nov 24.
Switching to SAP-C03 now means either spending 2 of those days on DA anyway (98 items ≈ 4 h of item
time, voucher already paid, $200 dies 2026-12-30 19:30 Madrid) or accepting that DA slips and one of the
four targets drops. Recommendation: DA on Nov 17–18, SAP-C03 from Nov 19 — it costs two days and keeps
a paid voucher alive. This file assumes the SAP-C03 blocks above start Nov 18.

---

## 6. Closed: lecture transcripts (2026-11-16)

**Decision: stop.** The transcript path is closed, for two independent reasons.

**1. This tenant exposes no caption track.** Measured on `nter.udemy.com` with a signed-in session:

| Lecture endpoint | Result |
|---|---|
| `users/me/subscribed-courses/<cid>/lectures/<lid>/` | **200**, returns `_class, id, title, asset` — with `fields[asset]=caption` the response carries **no captions** |
| `/api-2.0/lectures/<lid>/` | 404 |
| `users/me/subscribed-courses/<cid>/curriculum-items/<lid>/` | 404 |
| `/…/lectures/<lid>/transcript/` | 404 |

The curriculum itself does come back — `19 sections, 220 items, 198 video, 6 articles`, and the **numbering
matches the public page exactly** (validated against items 170–176), so `research/udemy-mapping.md` is
correct for the real tenant. What is missing is only the per-lecture text.

**2. It is not worth the risk.** Udemy Business is licensed to his employer, and bulk-pulling ~198 lectures'
worth of content is exactly the kind of extraction a licence forbids even when the account is his. The
handful of metadata requests made so far (≈11 in total) are indistinguishable from normal browsing and
carry no risk; a 198-file bulk crawl is a different thing.

**3. Nothing in the plan depended on it.** What the study path actually uses was already captured on
2026-11-16 and is unaffected:

| Need | Source | Status |
|---|---|---|
| Which lectures teach which node | `research/udemy-mapping.md` | generated, **numbering validated on his tenant** |
| Lecture minutes and titles | `research/udemy/curriculum.json` | 220 items, 984 min, from the public page |
| One-line gist per lecture | same file | **197 of 198** AI summaries |
| The course's only C03-specific content | item 1 (SAP-C03 FAQ article) | title known; body **not** captured — read it once by hand |
| Slides | item 5 "Slides Download" | download once by hand if wanted |

`engine/tools/authoring/udemy-extractor.js` and `udemy-discover.js` stay in the tree as the record of what
the tenant does and does not expose — not as a task to finish.

---

## 7. Three courses, measured — one spine, two references (2026-11-16)

Full comparison: `research/udemy-courses.md`. Per-lecture data: `research/udemy/course-*.json`.

| | Course | Video | At 1.25× | Role |
|---|---|---:|---:|---|
| A | Ultimate AWS SA Professional 2026 (original) | 16.40 h | 13.1 h | **spine** — node order, most efficient per minute |
| B | AWS SA Professional 2026 **[NEW]** | 44.88 h | 35.9 h | reference: `multiaccount_governance` (424 min) + `identity_security`/`compliance` (329 min) |
| C | AWS SA Professional SAP-C02 (training) | 22.30 h | 17.8 h | reference: operations only — deployment 172, containers 116, serverless 100 |
| | all three | **83.58 h** | **66.8 h** | same SAP-C02 material three times |

**Measured finding:** across 887 items / 825 lecture titles in all three courses, **15 of the 19 SAP-C03
task additions are named in no lecture title at all** — multi-tenant isolation, AgentCore, RAG, Guardrails,
post-quantum, VPC Lattice, IAM Roles Anywhere, Artifact/data residency, AI/ML cost, Synthetics/RUM,
Container Insights, AI/ML monitoring, Bedrock Evaluations, pipeline signing, multi-cluster DR, controlled
remediation. Title-level evidence, not proof of absence — but it settles where the delta must come from:
the AWS docs, which `theory.md` already cites per node.

**Video budget: ~19 h at 1.25×** (A spine + B's two deep blocks), not 66.8 h. The difference is ~48 hours,
which is the room the bank (563 items), the mocks and a possible retake actually need.

---

## 8. The slide deck arrived (2026-11-19) — §6's "download once by hand" is done

`raw/AWS Certified Solutions Architect Professional Slides v39.pdf`, **834 slides**, is the deck of this
same course (A). It closes the gap §6 left open: the platform exposes no captions, but **the deck carries
the course in text, per slide**, with every diagram drawn on it.

Extracted by `engine/tools/authoring/slides_extract.mjs` into `SAPC03/research/slides/`:

| Artefact | Holds |
|---|---|
| `images/slide-NNNN.png` | **834 faithful 1440×810 renders** — the diagrams, arrows and colours intact |
| `index.json` | per slide: page, section, kind, node, title, text, image |
| `slides-text.md` | the whole deck as text, grouped by the 21 nodes |
| `deck.html` | the study deck: node-ordered, full-text search, slide image + text per card |
| `../slides-mapping.md` *(tracked)* | counts only: slides per node, kinds per node, section table |

**Measured, not inherited:**

- **The deck is the SAP-C02 edition.** 0 occurrences of "C03"; no AgentCore; no post-quantum KMS. §3's
  verdict is unchanged: the course is the right guide for the C02-shaped half of the blueprint and
  **silent on the SAP-C03 additions**, which still come from the docs. This is the answer to "is the
  course a correct guide?" — yes, for the half it was written for; the delta table is §3's.
- **`Exam Preparation` (p769–832) is the course's own sample set** — 10 exam-style questions, each with
  an architecture diagram, four option slides and the worked answer. Read it as practice; it is **not**
  graded and **not** added to the bank (licence + no doc quote).
- **One correction to §3:** slide 727 *is* "Amazon Bedrock — Knowledge Bases (RAG)". It is a diagram
  label with no teaching attached, so `ai_ml_integration` is still 3 slides of Bedrock — but the
  sentence "Knowledge Bases, RAG … get none" is too strong at slide level.

**How it changes the daily shape:** the deck is a *reading* path through the same material, so a node can
be primed from `deck.html` in minutes before its items, and watched later or not at all. It does **not**
change Rule 1 — a node is done when its items are answered, never when its slides are read. Cap the deck
the same way as the video: ≤90 min/day, always paired with the node's items.
