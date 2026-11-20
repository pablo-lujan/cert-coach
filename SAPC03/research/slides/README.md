# SAP-C03 — course slides, extracted

**Source:** `../raw/AWS Certified Solutions Architect Professional Slides v39.pdf` — Stéphane Maarek /
DataCumulus, the slide deck of the *Ultimate AWS Certified Solutions Architect Professional* course
(the same course profiled in `../../UDEMY-PLAN.md`). **834 slides.**

## Licence — read this first

This is **licensed course content**, held for **personal study only**. It is **never redistributed,
never shipped in a bank or on npm, and never used as an answer key.** Where a slide and an official
AWS doc disagree, **the doc wins** — record the conflict in `../udemy/conflicts.md`. The whole folder
is git-fenced (`.gitignore` → `SAPC03/research/slides/`); only the count-only map
`../slides-mapping.md` is tracked.

## What is in here

| File | What it holds |
|---|---|
| `images/slide-NNNN.png` | one faithful render per page (1440×810, scale 1.5) — **the diagrams**, boxes, arrows and colours intact |
| `index.json` | per slide: `page, section, kind, node, title, node_score, text, image` |
| `slides-text.md` | the whole deck as text, grouped by concept node (diagram *labels* survive here; the diagram itself is in `images/` and `deck.html`) |
| `deck.html` | **the study deck** — node-ordered, full-text search, slide image + text per card. Open it in a browser. |
| `../slides-mapping.md` | *(tracked)* slides per node, kinds per node, section table — counts only, no licensed text |

`kind` is one of `content · diagram · divider · question · question-diagram · answer-option`. The
`Exam Preparation` section holds **10 exam-style questions**, each with an architecture diagram, four
option slides and the worked answer — the course's own sample questions, useful as practice, **not**
a graded bank.

## How it was built, and how to rebuild it

```bash
# deps live outside the repo (no native dependency in package.json)
npm i --prefix "$TMPDIR/pdfrender" pdfjs-dist@3.11.174 canvas

# pdftotext lives in a locked WindowsApps dir here, so pre-extract the text in the shell:
pdftotext -layout "<deck>.pdf" "$TMPDIR/slides.txt"

NODE_PATH="$TMPDIR/pdfrender/node_modules" \
node ../../../engine/tools/authoring/slides_extract.mjs \
     --pdf "<deck>.pdf" --cert SAPC03 --text "$TMPDIR/slides.txt" --scale 1.5
```

Rebuild after the course updates. `--no-images` skips rendering (text, map and deck only).

**Run the render in the foreground.** A backgrounded run has been observed to stop part-way (89 of 834
pages) and exit non-zero *after* overwriting the pages it reached — a half-refreshed `images/` behind
what looks like a crash. The same command in a foreground shell completes and exits 0. A full render at
1.5× takes ~7 minutes.

## Honest limits

- The deck is the **SAP-C02** edition: 0 occurrences of "C03", no AgentCore, no post-quantum KMS. It is
  the right guide for the C02-shaped half of the blueprint and **silent on the SAP-C03 additions** —
  the delta table is `../udemy-mapping.md` § *The SAP-C03 additions this course does not teach*.
- Node assignment in `index.json` is **keyword inference** (dag.json vocabulary + a section prior),
  the same method as `research/udemy-mapping.md`. Trust it as routing, not as a verdict.
- Text comes from the PDF text layer; a diagram's arrows and layout are only in the PNG.
