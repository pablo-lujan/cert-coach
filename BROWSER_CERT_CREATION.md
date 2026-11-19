# Browser-Only Certification Creation — Design

Status: design only; not implemented. The current browser can **switch** existing
workspaces, not create them.

## Why it was not added casually

Creating a cert is not just a folder:

```text
cert_meta.json  ← official domains, weights, sources
dag.json        ← concepts, dependencies, anchors, doc URLs
theory.md       ← sourced teaching notes
bank.json       ← parsed questions + verified answers
progress.json   ← seeded learner state
```

The research and answer-verification steps need write-capable tools and source
checking. The current teaching chat is deliberately read-only (`cert_status` +
`cert_theory`) so it cannot mutate the quiz or silently “confirm” answers.

## Recommended architecture

Separate the wizard from the study chat.

```text
Browser /cert/new
   │ upload raw dump + optional metadata
   ▼
server/cert-admin.mjs
   ├── create workspace skeleton
   ├── copy extractor.js
   ├── run ingest/validate/build_gap_queue (deterministic)
   ├── show report + unverified queue
   └── invoke a scoped research agent only with explicit user action
```

The research agent is a **separate RPC profile** with write access limited to the
new cert directory. It is not the teaching chat and is not available during an
active quiz.

## Wizard stages

### 1. Target

Fields:

- code (`AWS_SAA`, normalized to `AWSSAA`)
- title
- vendor
- official study-guide URL
- exam minutes / passing score

Server creates:

```text
<CERT>/raw/
<CERT>/cert_meta.json      # skeleton, marked draft
```

No extractor is written into the workspace: there is one freecram extractor for the whole repo
(`engine/freecram-extractor.js`), and it detects the exam code from the page.

Nothing is selectable until a bank and verified answers exist.

### 2. Source material

Upload options:

- JSON question dump
- HTML dump
- DOCX/Markdown converted to text
- notes

Server runs deterministic steps:

```text
ingest → validate → build_gap_queue
```

Result screen:

- counts added / quarantined
- images needing OCR
- duplicate stems
- empty DAG nodes
- unverified answer queue
- raw file retention policy

### 3. Research

Explicitly ask the user before starting agent research.

The scoped researcher writes:

- `cert_meta.json` with official domains/weights/source URLs
- `dag.json`
- `theory.md`

It must not invent answers. Any generated question is `pending`.

### 4. Verification review

A table per question:

- stem, options, proposed answer
- source URL
- confidence
- status
- approve / correct / mark unverifiable

Bulk actions are allowed only after showing each item; never auto-confirm a whole
batch without source links.

### 5. Activate

Only after:

- `validate.mjs` exits 0
- the cert has a bank and seeded progress
- the user confirms progress reset/new learner

The wizard adds the cert to the selector and switches to it.

## API sketch

```text
POST /api/certs/create       { code, title, vendor, studyGuideUrl, minutes, passing }
POST /api/certs/:code/upload multipart raw dump
POST /api/certs/:code/ingest
GET  /api/certs/:code/report
GET  /api/certs/:code/verify-queue
POST /api/certs/:code/verify  { qid, status, sourceUrl, correctedAnswer? }
POST /api/certs/:code/research { approvalToken }
POST /api/certs/:code/activate
```

## Security / safety

- Cert code regex `[A-Z0-9_]+`; path containment.
- Upload size/type limits; store under a temp quarantine directory.
- No raw upload goes into the public bundle.
- Research agent write scope is the new cert dir only.
- No `cert_ask`/`cert_next` in the admin chat; quiz remains server-owned.
- Token/cookie auth from the existing server.
- Never auto-confirm generated answers.
- Show a warning that raw dumps may be copyrighted and must stay private.

## Suggested phases

1. **Safe skeleton only**: create folder + extractor + draft `cert_meta`, no bank.
2. **Deterministic ingest wizard**: upload, ingest, validate, gap report.
3. **Verification UI**: review queue; no agent research yet.
4. **Scoped research agent**: license/copyright warnings; approval gate.
5. **Activation + switch**.

## Recommendation

Do phases 1–3 first. They are useful and low-risk. Phase 4 is the hard one: it
introduces a second write-capable agent surface and needs explicit approval,
audit logs, and strong path scoping.

Until then, the TUI/research workflow remains the supported way to create a cert.
