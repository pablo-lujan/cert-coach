# AWS question dumps — which extractor feeds which course

Three extractor-only folders exist so AWS dumps can be collected without inventing
workspaces for exams we have not researched yet:

| Folder | Exam | Extractor code | Output file | Feeds |
|---|---|---|---|---|
| `SAPC02/` | AWS Solutions Architect – Professional (SAP-C02) | `SAP-C02` | `SAPC02_questions.json` | **`SAPC03/raw/`** — Pro-level scenarios |
| `SAAC03/` | AWS Solutions Architect – Associate (SAA-C03) | `SAA-C03` | `SAAC03_questions.json` | **`AWSCORE/raw/`** — the prerequisite layer |
| `CLFC02/` | AWS Cloud Practitioner (CLF-C02) | `CLF-C02` | `CLFC02_questions.json` | **`AWSCORE/raw/`** — fundamentals |

None of these folders has a `cert_meta.json`, so `resolveCert` ignores them: they are
**not** study workspaces, they are collection points. The coach will never offer them in
the cert picker.

## How to run one

1. Open the exam's **question page** on the dump site and sign in with the free account.
2. F12 → Console. If Chrome blocks paste, type `allow pasting` first.
3. Paste the whole of `<FOLDER>/extractor.js` and press Enter.
4. The panel reports pages processed, questions parsed **and a census by item type**.
   - **0 questions → it now refuses to write a file** and prints why. That is deliberate:
     the old version produced a valid-looking JSON with an empty `questions` array, which
     was only discovered hours later.
5. The JSON lands in Downloads. Move it into the folder's `raw/`.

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

| | freecram (`engine/extractor.js`) | examprepper (`engine/examprepper-extractor.js`) |
|---|---|---|
| Shape | paginated list page (`Page: N / M`) | **one question per URL** |
| URL | `/exam/...-<n>.html` | `/exam/<examId>/<questionNo>[/<discussionPage>]` |
| Unit to walk | pages | question numbers `1 … N` |
| Answers | in the HTML (`.correct-answer`) | may render only after a **Show Answer / Reveal Solution** click |

Run it the same way: sign in, open any question of the exam, paste the file into the console.
It **probes before extracting** and prints what it found (`answerVisible`, reveal buttons, total
questions, image count). If the markup differs from what it expects, it says so instead of
downloading an empty bank — paste that probe line back and the selectors get adjusted.

**Known limits, up front:**

- **Answers may not be in the fetched HTML.** If the site renders them on click, a plain
  `fetch` cannot see them. The probe reports this; the fallback is to walk ids with the live page
  open (slower, and the script says so rather than pretending it worked).
- **The total question count must be discoverable** from the page text ("Question 12 of 355") or
  from `MAX_QUESTIONS` in the config block. Without one of those it stops.
- **Same free/paid split applies**: whatever the account can open is what you get.
- **Examprepper is not an official source.** Every item it produces arrives `pending` and must be
  verified against official documentation before it can be graded.
