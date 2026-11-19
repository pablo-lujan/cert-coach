# AWS question dumps — which extractor feeds which course

**There is one extractor per dump site, not one per cert.**

| Extractor | Site | Output file | Feeds |
|---|---|---|---|
| `engine/freecram-extractor.js` | freecram | `<CERT>_questions.json` (code auto-detected) | any workspace: the file goes in `<CERT>/raw/` |
| `engine/examprepper-extractor.js` | examprepper.co | one JSON per exam | any workspace: the file goes in `<CERT>/raw/` |

The freecram extractor used to be copied into each cert folder with the exam code injected
(`<CERT>/extractor.js`). Those copies froze at creation time and drifted into four versions, and
`SAPC03/extractor.js` was still injecting `SAPC02` long after the workspace became SAP-C03. **The
per-cert copies were removed 2026-11-19**; `web/server/http.mjs` and the pi `cert_setup` tool no
longer write one. The central extractor reads the exam code off the page — `SAP-C03`, `SAA-C03` and
`CLF-C02` included, which the old detector could not match at all — and prints what it detected.

`SAPC03/`, `SAAC03/` and `CLFC02/` are **real workspaces with a `cert_meta.json`**, not collection
folders, so `resolveCert` offers them in the cert picker. `SAPC02/` was deleted 2026-11-13.

## How to run one

1. Open the exam's **question page** on the dump site and sign in with the free account.
2. F12 → Console. If Chrome blocks paste, type `allow pasting` first.
3. Paste the whole of `engine/freecram-extractor.js` and press Enter. Nothing to edit: it prints the
   exam code it detected (set `window.CERT_CODE` and re-paste if it guessed wrong).
4. The panel reports pages processed, questions parsed **and a census by item type**.
   - **0 questions → it now refuses to write a file** and prints why. That is deliberate:
     the old version produced a valid-looking JSON with an empty `questions` array, which
     was only discovered hours later.
   - Every await is bounded (captcha fetch, captcha image, OCR, the POST, and the page as a whole).
     A bad captcha response used to hang the run forever with the parsed questions trapped in the
     closure; it now stops, names the cause, and **downloads the partial bank anyway**.
   - `window.freecram.dump()` / `.save()` / `.load()` / `.clear()` rescue the run: every page
     checkpoints to `localStorage` under `freecram-capture:<CERT>`.
5. The JSON lands in Downloads. Move it into `<CERT>/raw/`.

## Then, to actually use it

Copy the dump into the target workspace's `raw/` and ingest it there:

```bash
cp SAPC02/raw/SAPC02_questions.json  SAPC03/raw/
cp SAAC03/raw/SAAC03_questions.json  AWSCORE/raw/
cp CLFC02/raw/CLFC02_questions.json  AWSCORE/raw/

node engine/scripts/ingest.mjs SAPC03
node engine/scripts/ingest.mjs AWSCORE
node engine/scripts/validate.mjs SAPC03
node engine/scripts/validate.mjs AWSCORE
```

Classification is done by the **target** workspace's DAG keywords, so a CLF item ingested
into `AWSCORE` is matched against AWS-CORE's 21 nodes, not against CLF's own domain list.
Expect some items to come back unmapped on the first pass — `validate` treats an unknown
domain as an error, so they must be mapped via `<CERT>/overrides.json` (that is what the 38
hand-written DP-700 overrides are).

## What to expect, stated plainly

- **The extractor is written for freecram.net's DOM**: `.qa`, `data-md5`, `.qa-question`,
  `.qa-options label`, `.correct-answer`, `.qa-answerexp`, and a `Page: N / M` marker for the
  page count. Point it at a different site and it will find nothing — and say so.
- **Free half by default.** It targets `floor(total / 2)` pages. Set `MAX_PAGES = <n>` near
  the top of the file to reach further; without a paid account the extra pages will not open.
- **AWS exams are `multiple-response` heavy** (2+ correct out of 5+). The extractor parses
  multi-answer keys (`"Correct Answers: A, E"`) and preserves images, so drag-and-drop and
  hotspot items survive as `image` type — but those are **not gradeable** until a vision pass
  reads the exhibit.
- **Every ingested item arrives `pending`.** A dump is a signal, not truth: nothing may be
  graded until its answer is checked against official AWS documentation. The fastest route is
  `verify_queue.mjs` → a batch file → `apply_verification.mjs`.
- **SAP-C02 is retired on 2026-11-16.** Its dump is still useful as Pro-level scenario
  material for `SAPC03`, but its domains (four) do not match SAP-C03's five — copy items, not
  structure.

## Why not generate the other AWS exams too

`DVA-C02`, `SOA-C02`, `DOP-C02` and the security/data specialties are one command each:

```bash
# from pi:  cert_setup({cert:"DVA-C02"})
```

They were left out because they do not feed either of the two courses in this repo
(`SAPC03` and `AWSCORE`). Add them when there is a reason.

---

# Second source: examprepper.co

`engine/examprepper-extractor.js` is a **separate** extractor for examprepper.co, because that
site is shaped differently from freecram:

| | freecram (`engine/freecram-extractor.js`) | examprepper (`engine/examprepper-extractor.js`) |
|---|---|---|
| Shape | paginated list page (`Page: N / M`) | **one question per URL** |
| URL | `/exam/...-<n>.html` | `/exam/<examId>/<questionNo>[/<discussionPage>]` |
| Unit to walk | pages | question numbers `1 … N` |
| Answers | in the HTML (`.correct-answer`) | may render only after a **Show Answer / Reveal Solution** click |

Run it the same way: sign in, open any question of the exam, paste the file into the console.
It **probes before extracting** and prints what it found (`answerVisible`, reveal buttons, total
questions, image count). If the markup differs from what it expects, it says so instead of
downloading an empty bank — paste that probe line back and the selectors get adjusted.

### How the reveal and the traversal work (v2)

v1 handled the "Show Answer" click only on the page you had open, then used `fetch` + `DOMParser`
for everything else. **A DOMParser document is inert** — clicking a node inside it runs nothing —
so if examprepper renders answers on click, v1 would have written a bank of questions with no
keys and still called it a success. v2 fixes both problems:

| Strategy | Used when | What it does |
|---|---|---|
| **iframe** (default) | first attempt for every question | loads the question same-origin in a hidden iframe, **clicks the reveal button inside that iframe**, polls until the answer markers appear, then reads the iframe DOM |
| **popup** | CSP blocked the iframe (`X-Frame-Options` / `frame-ancestors`) | same flow in a real window, closed afterwards |
| **fetch** | last resort | fastest, but only accepted if the answer is already in the HTML; otherwise the result is discarded rather than saved without a key |

`MODE = "auto"` tries iframe → popup → fetch **and never accepts a keyless result** if a later
strategy produced one.

**Traversal does not need a printed total.** It follows the site's own "Next" control when one is
present, otherwise it walks question numbers upward and stops after **4 consecutive failures**
(end of exam, or rate limiting). `START_AT` resumes a long run, `MAX_QUESTIONS` caps it, and the
**"Stop & save what we have"** button writes out everything captured so far — so a 300-question
exam can be collected in several sittings.

Progress notes, honestly:

- Each item is logged as `ok · options=4 · answer=B · clicked "Show Answer"`, so a run that
  reveals nothing is visible line by line rather than at the end.
- Items that came back **without an answer key are listed in `skipped` and counted in
  `census.withoutAnswer`**; they stay study-only.
- Everything still arrives `pending` and must be verified against official documentation before
  it can be graded.

---

## Examprepper — what the site actually is (probed 2026-11-10)

Automated browsers are blocked (**"Failed to verify your browser — Code 21"**; the probe window
only ever received ~120 characters). The extractor therefore runs as a **pasted console script**
in a real, already-signed-in Chrome. A DOM probe settled the real structure, which differed from
both earlier guesses:

| Assumption | Reality |
|---|---|
| `/exam/34/106` = question 106 | **page 106** — the third segment is a page number |
| one question per URL | **five questions per page**, paginated by buttons (`1 2 3 4 5`, `Next`, `Last`) |
| one reveal per page | **one "Show Answer" button per question**, answers absent from the DOM until clicked |
| options are inputs/classes | options are **plain text lines** (`A. …`), no radios, no option classes |
| exam 34 = SAP-C03 | **exam 34 = SAP-C02** (from the page title) |

`engine/examprepper-extractor.js` (currently **v8**) runs as a pasted console script. Its history is
worth keeping, because each version failed for a *different* reason and every one of them is recorded
in the owner's console output:

| Version | Failure | Fix |
|---|---|---|
| v1 | `fetch` + `DOMParser` for pages that need a click — a parsed document is **inert**, so answers never appeared | load a live document instead |
| v2 | one question per URL (wrong: 5 per page), one reveal per page (wrong: one per question) | page-based traversal |
| v3 | **iframes** — `redirecting … to login page`: the auth guard runs inside every iframe and bounces it, so page 2 never loaded | drive the top window instead |
| v4 | **stale nodes** — it collected all "Show Answer" buttons then clicked them; each click re-renders the accordion, so every click after the first was on a detached node (page 2 revealed **0 of 5**) | **click one, re-query, repeat**; options parsed by element, not by text line |
| v5 | **429 lost 12 pages** — it downloaded only after the loop finished, and a rate-limited page replaces the document and kills the script | persist every page + `try/finally` + error handlers |
| v7 | `currentPage 2 → redirecting to login → /login → signed in! → currentPage 1` — the guard also bounces **client-side page changes** and lands on the wrong page | **cannot paginate inside one document** |

**v8 crawls in a popup.** It opens one popup and points it at `/exam/34/1`, `/exam/34/2`, … Each
navigation is a full document load — exactly like opening the page by hand — so the auth guard runs
from scratch, resolves (`signed in!`), and the correct page renders. The owner's tab is never
navigated, so the script survives the whole crawl; the popup is same-origin, so its DOM is readable
and its buttons clickable.

How it behaves:

- **"Start crawl" is a button, not automatic** — browsers only allow a popup from a real user gesture.
  If the popup is blocked the panel says so.
- reveals by **re-querying after every click** (4 clicks of a stale list = 1 answer; the other three do nothing)
- parses options from **DOM elements** (`A. …`), stopping at the first gap in the letter sequence, so explanation paragraphs are not counted as options (option counts of 10 and 16 were that bug)
- finds the answer in three places: explicit `Correct Answer: B`, a descendant flagged correct, then the text parser
- a **429** triggers exponential cooldown (30s → 54s → 97s … max 5 min) with a live countdown; detection requires the page to render **no questions** *and* carry error text, so a question that mentions "429" cannot trip it
- a **`/login` detour** is retried after 10s instead of being mistaken for the end of the exam
- **nothing is lost**: state in `sessionStorage` after every page, `try/finally`, `window` error handlers, and `engine/examprepper-recover.js` rebuilds the JSON from `sessionStorage` if the tab dies
- `MAX_PAGES` is `null` (whole exam, 106 pages); set `3` for a smoke test. Starts from the page in the URL, and the download dedupes by stem so resuming is safe.

### Exam shape matters: PL-300 is not SAP-C02

The PL-300 bank on examprepper is **~42% interactive** — `HOTSPOT`, `DRAG DROP` and `BUILD LIST` items, which have
no A–D options at all. The first PL-300 crawl died at **page 16 of 74** because five interactive items on one page
produced `parsed=0`, and the loop treated an empty parse as the end of the exam. v11 fixes both:

| Problem | Fix |
|---|---|
| interactive item has <2 options → counted as a parse failure | `interactiveType()` recognises the prefix; the item is kept as `type: "interactive"` with stem, full body, images and discussion, marked `answerSource: "none (interactive)"` |
| a page of interactive items ends the crawl | the stop signal is now **two consecutive pages with no items at all** (login bounce / end of exam), not "nothing parseable" |
| one DOM element holding several choices (`A. Excel Workbook\nB. Text/CSV\nC. Folder`) became a single option | `optionsFromDom()` splits multi-marker blocks |
| hotspot exhibits are pictures | `imagesIn()` records absolute image URLs per item |

With that, a PL-300 crawl yields about **215 gradeable MCQs** (community-keyed, with `agreement`) plus about
**155 interactive items as study material** — the same treatment PL-300 already gives its 44 study-only shells.

**Do not put an examprepper dump straight into `<CERT>/raw/`.** `ingest` merges everything under `raw/`, and
unmapped items make `validate` fail. Park incoming dumps in `<CERT>/incoming/` until the node mapping is done.

`engine/examprepper-probe.js` remains useful for any *new* site shape: it prints one `EPPROBE`
JSON line describing the DOM without changing anything.


---

## Where each AWS dump ended up (2026-11-10)

| Dump | Items | Destination | State |
|---|---|---|---|
| `SAPC02/raw/SAPC02_questions.json` (freecram, site keys) | 459 | copied to `SAPC03/raw/SAPC02_continuing_items.json` and ingested | **15 excluded** by the official C02→C03 comparison page, **444 pending**, 0 unmapped |
| `SAPC02/raw/SAPC02_examprepper_questions (5).json` (community votes) | 530 | **parked** | 258 of its items are absent from the freecram dump; usable later as vote-keyed coverage, needs `stabilize_ids.mjs` first |
| `SAAC03/raw/SAAC03_questions.json` | 490 | `SAAC03/` (new workspace) | 490 pending, 0 unmapped, validate PASS |
| `CLFC02/raw/CLFC02_questions.json` | 460 | `CLFC02/` (new workspace) | 460 pending, 0 unmapped, validate PASS |

**The SAP-C02 filter is evidence-based, not guesswork.** `docs.aws.amazon.com/.../sap-03-comparison.md` lists
three deleted skills (application upgrade path, delegating to AWS, migration-tool security) and the services
dropped from the in-scope list (all AWS IoT, End User Computing, Media Services, CodeGuru, Lightsail, Managed
Blockchain, Pinpoint, SES, Amplify, App Runner, Batch, CodeArtifact, Data Exchange, Device Farm, License
Manager, Proton, Service Catalog, Wavelength). Exclusions live in `SAPC03/overrides.json` as
`{"<md5>": {"exclude": true, "why": "..."}}`, so they are reversible and auditable.


---

## Examprepper v13 — what the Databricks run taught (exam 166, 68 questions)

That run exposed three problems the SAP-C02 run had not:

| Symptom in the log | Cause | Fix |
|---|---|---|
| `cert=UNKNOWN` and a file named `UNKNOWN_examprepper_questions.json` | only AWS/Microsoft titles carry an exam code; the Databricks title is prose | `CERT_PATTERNS` maps the title onto the **workspace folder** (`DATABRICKSDA`, `DATABRICKSDE`), with the exam-code fallback kept |
| 429 at pages 6, 11 and 16 — a steady drumbeat | waiting 30s fixed the page but not the *rate* | cooldown base **45s**, and after every 429 the page delay grows **×1.6** (cap 20s); after three clean pages it decays ×0.85 back toward 4s |
| page 16 rendered **1 of 5** items and the crawl moved on | a partially rendered page looks like a finished page | if a page yields fewer items than the fullest page so far, it is treated as throttled: undo it, cool down, retry (max 2×), then accept |
| `ans=B [0% of 1]` | votes existed but were too weak, so the answer fell back to **prose** — a letter scraped out of a sentence, labelled like a vote | prose parsing is now only allowed when **nobody voted**; a weak thread yields no key, and `debug` records the tally |

### Reading a keyless flood

After the last fix, `ans=-` is common on this exam because most Databricks questions have exactly one
commenter. That is the honest state: one stranger is not a key. Those items stay study-only until they are
verified against Databricks documentation, like every other pending item in this repo.
