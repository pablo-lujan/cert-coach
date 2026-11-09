> **Superseded by Option B.** `study_console/` is now in `legacy/`; the active web console is `server/` + `public/`. This review remains as the failure analysis that motivated the rewrite.

# Study Console Review — `study_console/start_loop.cmd`

Validated 2026-10-22 against the current workspace. The implementation is a working **quiz prototype**, not the distributable web package planned in `WEB_PLAN.md`. One blocker prevents it from completing a single graded question end to end.

## Verdict

| Area | Result |
|---|---|
| Server, SPA, SSE, question rendering | **Works** |
| Answer → feedback → next loop | **Fails** |
| One-command terminal start | **Fails** |
| Agent chat / teaching | **Missing** |
| Cert onboarding / dashboard / theory | **Missing** |
| Distributable package | **Missing** |
| Answer-key exposure before submit | **Pass** (not sent) |
| XSS escaping in the SPA | **Pass** (uses `esc()`) |
| Localhost-only binding | **Pass** |

## Evidence

### 1. `start_loop.cmd` does not start the server

The script assumes `study_console/console.mjs serve` is already running:

```cmd
REM Prereq: study_console/console.mjs serve is already running on 7787.
```

A fresh recipient following this command gets a loop with no page. The existing `serve.log` is stale; `curl` to `127.0.0.1:7787` failed while the server was down. There is no health check, no autostart, and no browser-open in this path.

### 2. `ping ... > nul` closes the RPC input pipe

```cmd
(
  type "study_console\loop.prompt.jsonl"
  ping -n 999999 127.0.0.1 > nul
) | node ... --mode rpc ...
```

`ping > nul` redirects ping's stdout away from the pipe. The pipe's write end closes after `type` finishes. Pi sees EOF and exits once the prompt run ends; the extension loop dies with it. `loop.log` ends at `agent_settled`, and no RPC process remains.

A no-output keepalive that holds the pipe (for example `tail -f /dev/null` or a Node `setInterval`) kept the RPC process alive in validation. That exposed the next, deeper bug.

### 3. The extension-hosted loop is not actually detached (blocker)

With a live RPC process and the server running:

1. `cert_console action=start` asked `q_da773824...` at `rev=3`.
2. The browser POST to `/api/answer` returned `{"ok":true}` and wrote `state/DP600.answer.3.json`.
3. The server moved state to `phase:"submitted"`.
4. **No feedback ever arrived.** The answer file remained, `progress.json` still had `attempts:0` for that question, and the RPC process was alive.

Root cause: `cert_console` starts the loop with `void runConsoleLoop(ctx, run)` and returns immediately. Once the tool result ends the agent run, pi disposes/invalidates the extension context; the pending `waitForFile`/`commitAnswer` loop does not continue. The loop is detached from the chat turn in code, but not detached from pi's run lifecycle.

This is not a timing issue: the answer file was present for several seconds and the loop never consumed it.

### 4. There is no agent chat or teaching surface

`console.mjs` exposes only:

```
GET  /           GET /api/stream   GET /api/state
POST /api/answer POST /api/next   GET /assets/...
GET  /health
```

There is no `/api/prompt`, no RPC bridge, no assistant stream, and no tool cards. The page renders a static question/feedback/teach state. The "teach" card is a theory excerpt assembled by `cert_console`, not the Socratic agent reasoning in the TUI. The user's chosen architecture — full agent chat/teaching over RPC — is absent.

### 5. No packaging, onboarding, or cert selection

- `start_loop.cmd` hardcodes `DP600`, `C:\palujan\...node.exe`, and the pi CLI path.
- `loop.prompt.jsonl` hardcodes `cert=DP600`.
- There is no `npx`/npm package, no `--cert`, no token, no cert picker, no resume menu, no dashboard, no theory/DAG tab, no logs tab, no mock mode.
- Bundling pi as a dependency, peer/preflight, shared core, Mermaid, and server-side mock are not implemented.

### 6. State hygiene can serve a stale answer

`state/DP600.answer.<rev>.json` and `next.<rev>.json` are never cleaned at startup. A new run that starts at the same `rev` can consume an answer file left by a dead run. During validation, `DP600.answer.1.json` survived the first dead loop and `DP600.answer.3.json` survived the second. The loop must clear or namespace state per run, or use a run id in every file.

### 7. Exhibit duplication

`state.mjs` `resolveImages()` appends every individual image **plus** `sheet.jpg` (the contact sheet of the same images). A question with 4 source images displays 5 exhibits. The contact sheet should be omitted when individual images exist.

### 8. Assets are served directly from remote URLs when no local cache exists

`resolveImages()` falls back to `q.remote` URLs; the browser loads them directly. There is no proxy, cache, size limit, or `referrerpolicy`. This exposes the learner's referrer to the image host and is fragile against hotlink protection. The planned `/api/asset` proxy is not implemented.

### 9. Security review

- Server binds `127.0.0.1`; good for v1. No token; the plan called for one. Localhost-only is an acceptable v1 choice if documented.
- `/assets/` uses a path check; a `%2e%2e` traversal test returned 404 because WHATWG URL normalization removed the dot segments. Still, whitelist `cert` to `[A-Z0-9_]+` and `qid` to `q_[a-f0-9]+` (or `[a-z0-9_]+`) before `path.join`.
- No `Content-Security-Policy`; remote images/scripts could be restricted.
- The SPA escapes stem/options/explanation with `esc()` before `innerHTML`; this passed review. Keep it and add a CSP.
- `bank.json` is not served; `normalizeQuestion()` excludes `answer`/`explanation`. This passes the key-leak check.
- `/api/next` does not validate phase or rev; a local client can advance. Low risk on localhost, but add the same rev/phase guard as `/api/answer`.
- `progress.json`/`study_log.md` are written only by `commitAnswer`; design is correct, but the loop never reaches it.

### 10. Operational issues

- `loop.log` is 177 KB with no rotation; `serve.log` is stale.
- No supervisor: if pi exits, the page stays `submitted` forever.
- No stop control that works while `start` is blocking (if fixed with `await`); a stop file or `/api/stop` is needed.
- No “server down” recovery beyond the page indicator.
- Test runs left `attempts` in `progress.json`; I reset DP600 progress to 0 after validation.

## What is worth keeping

- `console.mjs` static server + SSE + `/api/answer` + `/api/next` state shape.
- `state.mjs` separation of page state from `progress.json`.
- `index.html` question/feedback/teach rendering, multi-select, confidence, image lightbox, keyboard shortcuts, and `esc()` escaping.
- The `cert_console` idea of a single-owner loop (it just needs a correct owner).
- `normalizeQuestion()` excluding the answer key.

## Fix options

### Option A — minimal prototype fix

1. In `cert_console`, `await runConsoleLoop(ctx, run)` instead of `void`. The tool call stays active, so pi keeps the extension runtime and the loop alive. The chat turn is blocked until stop/timeout; acceptable for a quiz-only console.
2. Remove the follow-up `cert_console action=status` from the start prompt (it cannot run while start blocks). Add a stop file or `/api/stop` checked by the loop.
3. Make `start_loop.cmd` start `console.mjs serve` if `/health` fails, wait for health, then start pi. Use a no-output keepalive, not `ping > nul`.
4. Parameterize the cert (`start_loop.cmd DP600`) and resolve `node`/`pi` from `PI_BIN`/PATH.
5. Clear `state/<CERT>.answer.*` and `next.*` at run start; add a `runId`.
6. Deduplicate images (skip `sheet.jpg` when individual images exist).
7. Add a token; whitelist asset path segments; add CSP.

### Option B — the planned package (recommended)

Move the quiz loop into the **server** using a shared `cert-core` module:

- `core`: load cert, `pickCandidate`, `commitAnswer`, `computeReadiness`, verification ledger.
- `cert-coach.ts` and `cert-coach-web` both import the core; one owner for progress.
- Server owns the loop, state, SSE, images, and mock timer.
- Pi RPC is used only for **chat/teaching**; `/api/prompt` + assistant/tool event streaming.
- Package: `cert-coach-web` with bundled pi dependency + peer/preflight, `npx` bin, token, cert onboarding, dashboard, theory/DAG, Mermaid, logs, server-side mock.
- Delete the extension-hosted detached loop or keep `cert_console` as a thin compatibility wrapper.

Given the confirmed decisions — full RPC chat, bundled pi, shared core, Mermaid, server-side mock — **Option B is the target**. The current prototype should be treated as a UI/state reference, not the foundation.

## Validation commands used

```powershell
# server
node study_console/console.mjs serve --cert DP600 --port 7787 --no-open

# loop, correctly kept alive (validation only)
(cat study_console/loop.prompt.jsonl; tail -f /dev/null) | node <pi-cli> --mode rpc --no-session --extension ./cert-coach.ts

# browser API
GET  /health
GET  /api/state
POST /api/answer  {"rev":3,"selected":["B"],"confidence":3,"seconds":4}
POST /api/next    {"rev":4}
```

Observed after `/api/answer`: `phase:"submitted"`, answer file present, `progress.json` unchanged, no feedback. That is the blocker.
