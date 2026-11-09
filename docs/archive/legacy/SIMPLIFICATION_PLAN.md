# Certification Coach — Simplification & Restructure Plan

Status: **plan, awaiting approval** (nothing executed yet).
Reference implementation to follow: [`amosblomqvist/learn`](https://github.com/amosblomqvist/learn) — a pi configuration of `skills/` (markdown brain) + `extensions/` (thin primitives) + `agents/`/`prompts/` (delegation), no app, no vendored deps.

---

## 0. Goal

Turn this repo into **one pi plugin + one pure engine + shareable data**, and make the
web console an *optional, separate* package instead of the center of gravity.

Distribution is three-tiered: **public** (plugin + engine + web, no banks), **internal**
(data as-is: banks, raw, vision assets, theory — for org-internal use), and **owner-only**
(personal `progress.json`, runtime state, keys — never shared).

The key insight from `learn`: the teaching intelligence lives in `SKILL.md`; the
LLM does the work; extensions are ~100-line primitives; subagents do research and
diagrams. This repo currently inverts that — a 715-line `cert-coach.ts`, a
1062-line `quiz.ts`, a full HTTP/SSE server + SPA, and a 400 MB vendored
`node_modules`.

---

## 1. Principles

1. **One brain.** `CERT_COACH.md` + `.agents/skills/certification-coach` merge into one skill file.
2. **One extension folder.** `cert-coach.ts` + the four `eero-port` extensions live in one place.
3. **Thin extensions.** `quiz.ts` (1062), `ask-user-question.ts` (669), `md-log.ts` (443), `cert-coach.ts` (715) get slimmed; TUI-native features are not re-implemented.
4. **No vendored deps.** `eero-port/extensions/visual-tools/node_modules` (~400 MB) is never committed; install on demand.
5. **Pure engine.** `core/` + `scripts/` have zero pi/web coupling and zero runtime deps — shared by TUI and web.
6. **Data is internal.** `DP600/`, `PL300/` ship as-is in the *internal* package (never in the public npm/bundle). Personal `progress.json` and runtime state stay owner-only.

---

## 2. Current → target file map

Legend: **M** = move, **E** = edit/slim, **D** = delete, **K** = keep, **MERGED** = combine.

### Top-level files

| Current | Action | Target |
|---|---|---|
| `CERT_COACH.md` (22.9 KB) | **MERGED** into `skills/certification-coach/SKILL.md` body | `.pi/skills/certification-coach/SKILL.md` |
| `.agents/skills/certification-coach/SKILL.md` (29 ln) | **MERGED** (front-matter + description stays; body = CERT_COACH.md) | `.pi/skills/certification-coach/SKILL.md` |
| `.agents/skills/battery-ingester/SKILL.md` | **M** | `.pi/skills/battery-ingester/SKILL.md` |
| `.agents/skills/certification-researcher/SKILL.md` | **M** | `.pi/skills/certification-researcher/SKILL.md` |
| `eero-port/skills/teach/SKILL.md` | **M** | `.pi/skills/teach/SKILL.md` |
| `eero-port/skills/visualize/SKILL.md` | **M** | `.pi/skills/visualize/SKILL.md` |
| `eero-port/prompts/{researcher,mermaid-maker,svg-maker}.md` | **M** | `.pi/prompts/*.md` |
| `cert-coach.ts` (715 ln) | **M + E** | `.pi/extensions/cert-coach.ts` |
| `eero-port/extensions/{quiz,ask-user-question,md-log}.ts` | **M + E** | `.pi/extensions/*.ts` |
| `eero-port/extensions/visual-tools/**` (minus node_modules) | **M** | `.pi/extensions/visual-tools/` |
| `extractor.js` (16.6 KB) | **M** | `engine/extractor.js` |
| `AGENTS.md` (4.4 KB) | **K + E** (rewrite pointers to new paths) | root |
| `README.md` (14.2 KB) | **K + E** (rewrite for new layout) | root |
| `EERO_PORT.md` (7 KB) | **E** (fold into README §learn-stack) or **K** | root (decide) |
| `package.json` | **E** (split: `.pi/package.json` manifest + `web/package.json`) | see Phase 6 |
| `package-lock.json` | **K** (stays with whichever package owns deps) | root or `web/` |
| `playwright.config.mjs` | **M** | `web/` |
| `.gitignore` | **K + E** (add `viz/`, `data/`) | root |
| `cert-coach-bundle.md` (5.9 MB) | **D** (regenerable via `scripts/build_bundle.mjs`) | — |
| `-` (259 KB), `--help` (258 KB) | **D** (stray redirect output) | — |
| `AI FLUENCY.md` (96 KB), `TRANSCRIPT - *.md` ×3, `OPTION_B_PLAN*.md`, `STUDY_CONSOLE_REVIEW.md`, `UI_DESIGN_*.md`, `WEB_PLAN.md`, `BROWSER_CERT_CREATION.md` | **D** (or archive to `docs/archive/`) | — |
| `HANDOFF.md` | **D** (superseded by this plan) or **K** | — |

### Directories

| Current | Action | Target |
|---|---|---|
| `core/` | **M** | `engine/core/` |
| `scripts/` | **M** | `engine/scripts/` |
| `server/`, `public/`, `bin/` | **M** (if web kept) | `web/server/`, `web/public/`, `web/bin/` |
| `tests/` | **M** (core/server/web/chat/mock split) | `engine/tests/` + `web/tests/` |
| `e2e/` | **M** | `web/e2e/` |
| `prompts/web-coach.md` | **M** | `web/prompts/web-coach.md` |
| `tools/key_probe.mjs` | **D** (one-off) | — |
| `DP600/`, `PL300/` | **K** (internal-share, as-is) | `data/DP600/`, `data/PL300/` |
| `viz/` | **K + gitignore** | root (generated) |
| `tmp/`, `test-results/`, `node_modules/`, `.cert-coach/` | **K (gitignored)** | — |
| `eero-port/` (whole dir) | **D** (contents moved to `.pi/`) | — |
| `.agents/` | **D** (skills moved to `.pi/skills/`) | — |

---

## 3. Staged execution (each stage ends in a green gate)

### Phase 0 — Safety
- Copy the whole tree to a timestamped backup (outside the repo).
- Run the 43-test suite and `validate.mjs` on both certs to record the green baseline.

### Phase 1 — Delete debris (non-breaking)
- Remove `-`, `--help`, `cert-coach-bundle.md`, `tmp/`, `tools/`.
- Archive planning docs + transcripts into `docs/archive/` (or delete on approval).
- **Gate:** 43 tests green; both certs validate clean; `npm pack --dry-run` unchanged.

### Phase 2 — Consolidate skills + prompts
- Create `.pi/skills/` and `.pi/prompts/`.
- Move `teach`, `visualize`, `battery-ingester`, `certification-researcher` skills.
- Merge `CERT_COACH.md` into `certification-coach/SKILL.md` (keep front-matter + description; body = current protocol). Update all internal path references (`CERT_COACH.md` → skill).
- Move the three `eero-port/prompts/*.md`.
- **Gate:** `pi` loads the skill set; `/cert` and `/researcher` still resolve; tests green.

### Phase 3 — Move the pure engine
- `core/` → `engine/core/`, `scripts/` → `engine/scripts/`, `extractor.js` → `engine/extractor.js`.
- Update every `import`/`require`/`child_process` path (`scripts/*.mjs`, `server/*.mjs`, `cert-coach.ts`, tests).
- **Gate:** `node engine/scripts/validate.mjs DP600` and the 43 tests still green from the new paths.

### Phase 4 — Split the web console (decide keep/drop first)
- **If keep:** `server/ public/ bin/ tests/web* e2e/ playwright.config.mjs` → `web/`, with its own `web/package.json` (`cert-coach-web`). The engine becomes a `file:`/workspace dependency or stays sibling-resolved.
- **If drop:** delete `server/ public/ bin/ e2e/ playwright.config.mjs` and the web tests; remove the `@playwright/test` dev dep.
- **Gate:** web smoke (10 Qs, chat, Path, Dashboard, Theory, Logs, switch) — or, if dropped, TUI `cert_ask` + `quiz` still work end-to-end.

### Phase 5 — Slim the extensions (the "learn" step)
- `quiz.ts` → keep graded MCQ/multi-select + explanation only; drop any TUI-UI helpers pi already provides (~200 ln target).
- `ask-user-question.ts`, `md-log.ts` → same pass.
- `cert-coach.ts` → keep the `cert_*` tools; factor shared logic through `engine/core/cert-core.mjs`; drop anything duplicated in core.
- **Gate:** full test suite + a real `cert_ask`/`quiz`/`cert_next` run in the TUI.

### Phase 6 — Package definition (the shareable part)
- `.pi/package.json` — pi manifest:
  ```json
  {
    "name": "cert-coach-pi",
    "pi": {
      "extensions": ["./extensions/cert-coach.ts", "./extensions/quiz.ts",
                     "./extensions/ask-user-question.ts", "./extensions/md-log.ts"],
      "skills": ["./skills"],
      "prompts": ["./prompts/*.md"]
    }
  }
  ```
- `web/package.json` — the optional npm package (`cert-coach-web`), `files` whitelist = engine + web only, **no `.pi` skills data, no banks**.
- `.pi/extensions/visual-tools/` stays its own install unit (native render deps).
- `scripts/export_private.ps1` becomes the **internal** exporter: zips plugin + engine + web + `data/` as-is, resets `progress.json` unless `-KeepProgress`. The public npm `files` whitelist stays data-free (public tier).

---

## 4. Learn-logic mapping (why this is "the learn plugin logic")

| learn repo | this repo (after) |
|---|---|
| `skills/teach` | `.pi/skills/teach` (same pedagogy) |
| `skills/visualize` | `.pi/skills/visualize` |
| — (domain knowledge) | `.pi/skills/certification-coach` + `battery-ingester` + `certification-researcher` |
| `extensions/ask-user-question`, `quiz`, `md-log`, `visual-tools` | same, in `.pi/extensions/` |
| `agents/researcher`, `svg-maker`, `mermaid-maker` | `.pi/prompts/*.md` (this port uses prompt templates, not persona files) |
| *(no app)* | `engine/` = pure library; `web/` = optional app, **outside** the plugin |

---

## 5. Final shareable package (exact list)

Three tiers — only the top two are ever redistributed:

**Public (npm `cert-coach-web` + pi plugin):**
```
.pi/
  package.json
  skills/{teach,visualize,certification-coach,battery-ingester,certification-researcher}/SKILL.md
  extensions/{cert-coach.ts, quiz.ts, ask-user-question.ts, md-log.ts}
  extensions/visual-tools/{package.json, index.ts, tools/*.ts}
  prompts/{researcher,mermaid-maker,svg-maker}.md
engine/
  core/cert-core.mjs (+ .d.ts)
  scripts/*.mjs
  extractor.js
web/  (optional — if kept)
README.md, AGENTS.md, .gitignore
```

**Internal (org use only — public + the data, as-is):**
```
data/
  DP600/   cert_meta.json, dag.json, bank.json, theory.md, gaps.md,
           raw/, vision_assets/, overrides.json, authoring_queue.json
  PL300/   (same)
```

**Owner-only (never shared):**
```
progress.json, study_log.md      (personal attempts/Leitner — reset on export)
.cert-coach/, node_modules/, tmp/, test-results/
~/.pi/...                        (personal pi settings, search keys)
```

---

## 6. Decisions

Resolved:
- **Data is internal-shareable, everything as-is** — `raw/` + `vision_assets/` included.
- **`progress.json` is owner-only** — reset on internal export (`-KeepProgress` overrides).
- **Web console is kept** as a separate `web/` package; the engine stays shared.

Defaults (change if you disagree):
- **Planning docs + transcripts** → archived under `docs/archive/` (not hard-deleted).
- **`EERO_PORT.md`** → folded into `README.md` (learn-stack section).
- **Slimming depth** → conservative first (remove dead code + merge skills; keep behavior), aggressive pass later as a separate step.

Approve the plan (and answer 1–5), and I'll execute phase by phase, stopping at each gate.
