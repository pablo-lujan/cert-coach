# Eero Learn Stack — Windows / no-tmux port

This is a working port of [`amosblomqvist/learn`](https://github.com/amosblomqvist/learn) for Windows, pi 1.0.3, and environments without tmux. The upstream package requires `pi-interactive-subagents` (tmux-only) and macOS/Linux rendering binaries. This port replaces those with cross-platform equivalents.

## What is installed

| Package | Source | What it provides |
|---|---|---|
| `npm:pi-web-search-lite` | npm | `web_search`, `web_fetch` (DeepSeek provider configured) |
| `npm:@eggmasonvalue/pi-subagent` | npm | `subagent`, `subagent_models` — synchronous isolated child pi sessions |
| `.pi` | local | `quiz`, `ask_user_question`, `md-log`, `teach` + `visualize` skills, `/researcher`, `/mermaid-maker`, `/svg-maker` |
| `.pi/extensions/visual-tools` | local | `write_mermaid`, `edit_mermaid`, `render_mermaid`, `write_svg`, `edit_svg`, `render_svg` |

Install order used:

```bash
pi install npm:pi-web-search-lite
pi install npm:@eggmasonvalue/pi-subagent
# .pi/skills, .pi/extensions, .pi/prompts are auto-discovered — no install needed.
# visual-tools needs its native render deps (resvg, mermaid-cli):
cd .pi/extensions/visual-tools && npm install --omit=dev
```

The web-search key lives outside the repo at `~/.pi/agent/pi-web-search-lite/config.json` (`provider: deepseek`). Do not commit it.

## What was verified

| Capability | Test | Result |
|---|---|---|
| `quiz` + `ask_user_question` | registered in the tool list | PASS |
| `md-log` | loaded as a pi command | PASS (interactive TUI only) |
| `web_search` / `web_fetch` | searched the DP-600 study guide | PASS |
| `subagent` | child session returned `banana` | PASS |
| `researcher` subagent | child used `web_search`/`web_fetch` and returned sourced weights | PASS |
| SVG tools | wrote, rendered, iterated, published to `viz/` | PASS (resvg, no rsvg/ImageMagick) |
| Mermaid tools | wrote, rendered, published to `viz/` | PASS (mmdc + Chrome) |
| Mermaid-maker subagent | authored and published a diagram | PASS |

## How to use

- **Teach a concept:** the `teach` skill auto-loads when you ask to learn/explain something. It uses `quiz` and `ask_user_question`.
- **Research / verify:** `/researcher <question>` or call `subagent` with `tools:["web_search","web_fetch","read","write"]` and the researcher brief.
- **Diagram:** `/mermaid-maker <brief>` or `/svg-maker <brief>`; published PNGs land in `./viz/`.
- **Log a session:** `/md-log <path.md>` starts mirroring the session; `/md-unlog` stops.
- **Certification work:** use the **certification-coach** skill and `cert_*` tools. `quiz` is for concept checks; `cert_ask` is for bank items and gap state.

## Differences from upstream

1. **No tmux.** Upstream `pi-interactive-subagents` runs children in tmux panes. This port uses `@eggmasonvalue/pi-subagent`, which spawns a normal child pi process and returns the result. Same isolation, no tmux.
2. **No `.pi/agents` files.** The cross-platform subagent has no persona-file parameter. The researcher/maker protocols are **prompt templates** (`/researcher`, `/mermaid-maker`, `/svg-maker`) that call `subagent` with the right tool allowlist and a self-contained task.
3. **Visual tools are direct tools.** Upstream registered them through the interactive-subagents `registerToolExtension` hook. This port registers them normally, so the main session and child sessions can both use them.
4. **SVG renderer is resvg.** Upstream shells out to `rsvg-convert` (fallback ImageMagick). This port uses `@resvg/resvg-js`, a self-contained Windows/macOS/Linux rasterizer.
5. **Mermaid renderer is still `@mermaid-js/mermaid-cli`.** It uses the installed Chrome (found at `C:\Program Files\Google\Chrome\Application\chrome.exe`) or Puppeteer's bundled Chromium. First render is slow.
6. **Model defaults** are yours (DeepSeek), not the upstream `openrouter/z-ai/glm-5.3`.

## Caveats

- `pi-web-search-lite` needs a search provider key. It is configured with DeepSeek. If the key expires, `web_search` fails with a clear error; `web_fetch` still works keyless.
- `@mermaid-js/mermaid-cli` pulls Puppeteer and a large dependency tree (≈400 MB in `.pi/extensions/visual-tools/node_modules`). This is why the first Mermaid render takes a few seconds. The single-file bundle excludes `node_modules`; the install step recreates it.
- The Eero `teach` skill is written for one learner. Edit `.pi/skills/teach/SKILL.md` to change the style.
- `md-log` captures `quiz` and `ask_user_question`, not `cert_ask`. The cert coach keeps its own `study_log.md`.
- Upstream `researcher` uses `web_search`/`web_fetch`/`safe_bash`; this port uses `web_search`/`web_fetch`/`read`/`write` and `bash` only if you add it.
- Local package paths are stored in personal pi settings. Moving the project breaks the install; reinstall from the new path.

## Integration with the cert coach

- `cert_ask` owns bank items, Leitner state, and readiness. `quiz` is for concept checks the bank does not cover; do not use it to update `progress.json`.
- `/researcher <question>` is the fast path for the docs-first rule. The researcher child returns a sourced brief; only then should you assert or `cert_verify`.
- `/mermaid-maker <brief>` and `/svg-maker <brief>` produce the priming/plan diagrams. Embed the returned filename in the lesson.
- `/md-log <CERT>/study_logs/session-YYYYMMDD.md` mirrors the readable session. `study_log.md` remains the one-line progress ledger; keep them separate.
- The `teach` skill and the **certification-coach** skill are complementary: `teach` is the general pedagogy, certification-coach is the exam-specific state machine. When they conflict, the exam blueprint and official docs win.

## Files

```
.pi/
  package.json                  pi manifest (quiz, ask, md-log, skills, prompts)
  extensions/
    quiz.ts                     graded MCQ/multi-select with ✓/✗ + explanation
    ask-user-question.ts        non-graded question popup
    md-log.ts                   /md-log, /md-unlog session mirror
    visual-tools/
      package.json              pi manifest + render deps
      index.ts                  direct registration of the six tools
      tools/
        _common.ts              session files, exact-match edit, publish, Windows paths
        mermaid_tools.ts        write/edit/render Mermaid
        svg_tools.ts            write/edit/render SVG via resvg
  skills/
    teach/SKILL.md              Eero's teaching philosophy and probe→plan→teach loop
    visualize/SKILL.md          when and how to add a diagram
  prompts/
    researcher.md               /researcher <question>
    mermaid-maker.md            /mermaid-maker <brief>
    svg-maker.md                /svg-maker <brief>
  viz/                          published diagrams (created on first render)
```

## Upstream attribution

Teaching philosophy and the original extension code: [amosblomqvist/learn](https://github.com/amosblomqvist/learn), MIT. This port keeps the behavior and changes the platform integration points.
