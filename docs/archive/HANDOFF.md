# Cert Coach — Handoff

Last updated: 2026-10-22  
Workspace: `C:\palujan\files\projects\10_projects\antigravity`  
Status: Option B web console through Phase 6, Editorial Light app shell with Studio Triptych / Command Center switcher, adaptive question type, rendered teach Markdown, full mock, live Mermaid, Playwright/Chrome E2E; not published to npm.

---

## 1. Read these first

1. `AGENTS.md` — project rules.
2. `CERT_COACH.md` — teaching protocol, schemas, tools.
3. `OPTION_B_PLAN.md` — architecture and phase gates.
4. `OPTION_B_PLAN_REVIEW.md` — why the design changed.
5. `STUDY_CONSOLE_REVIEW.md` — the failed prototype; do not revive it.
6. `README.md` — run commands, sharing, caveats.

Critical rules:

- Official docs are truth; question dumps are only a signal.
- Only `verification.status = confirmed | corrected` items may be graded by default.
- Normal study uses `cert_ask` in the TUI; the web uses the server-owned `StudyLoop`.
- Never hand-edit `progress.json`.
- Do not redistribute `raw/`, `bank.json`, or `vision_assets/` in public bundles.
- Do not reset the user’s real progress.

---

## 2. Current user data — do not reset

At handoff time:

| Cert | Sessions | Attempts | Unique questions seen |
|---|---:|---:|---:|
| DP600 | 75 | 75 | 41 |
| PL300 | 23 | 23 | 21 |

These counts change while the user studies. Use `/api/status` or `progress.json` as the live source. Do not run tests against the real workspace; tests use temporary fixtures.

The user’s main complaints already addressed:

- coach log is now newest-first under the title
- Path explains Probe → Plan → Progress
- a probe is capped at **20 questions**, not every unseen item
- PL300 at 21 unique seen is past the 20-question probe
- dashboard is aggregate; Path has domain/skill/node detail
- readiness criteria are explicit: **85% weighted readiness + 80% coverage**
- header cert selector switches existing workspaces
- `--pi pi` works; PATH/launcher/CLI path are resolved

---

## 3. Architecture

```text
Browser SPA
  │ SSE + JSON POST
  ▼
cert-coach-web server
  ├── StudyLoop ──► core/cert-core.mjs ──► progress.json / bank.json
  ├── page-state ──► .cert-coach/state/<CERT>.json
  ├── HTTP/auth/SSE/assets
  └── ChatBridge ──► pi --mode rpc ──► cert-coach.ts
                        tools: cert_status + cert_theory (read-only)
```

The quiz works without pi/model auth. Chat degrades separately.

### Ownership

| Artifact | Owner |
|---|---|
| `bank.json` | ingester / verification scripts; read-only at runtime |
| `progress.json` | `core.gradeAnswer` only |
| `study_log.md` | `core.gradeAnswer` |
| page state | `server/page-state` |
| quiz lifecycle | `server/loop` |
| chat lifecycle | `server/chat` + `server/rpc` |
| TUI study | `cert-coach.ts` → core |

A live `.cert-coach/web.lock` blocks `cert_ask` in the TUI so only one quiz surface grades.

---

## 4. File map

### Core

```text
core/cert-core.mjs        selection, grading, readiness, theory, sanitization
core/cert-core.d.ts       types for the extension
```

Key APIs:

```js
resolveCert / loadCert
selectQuestion
evaluateAnswer              // pure; used by mock
gradeAnswer                 // only progress writer; idempotent by answerId
computeReadiness
toCard
theorySection / teachingCard / findDagNode
```

### Server

```text
server/main.mjs           CLI, runtime, cert switching, shutdown
server/loop.mjs           StudyLoop state machine
server/page-state.mjs     schema v2 page state, no answer/next files
server/http.mjs           routes, auth, CSP, SSE, static, assets
server/auth.mjs           token + HttpOnly SameSite cookie
server/assets.mjs         local asset path validation + remote proxy
server/lock.mjs           web.lock + stale PID recovery
server/rpc.mjs            strict JSONL pi RPC child
server/chat.mjs           teaching chat bridge + history
server/pi.mjs             resolves `pi`, launchers, PI_BIN, bundled dependency
```

### SPA

```text
public/index.html
public/app.js
public/styles.css
```

Views: Study, Path, Dashboard, Theory, Logs, Teaching Chat.

### Extension

```text
cert-coach.ts
```

Tools: `cert_setup`, `cert_status`, `cert_theory`, `cert_ask`, `cert_next`, `cert_answer`, `cert_verify`, `cert_run`.

`cert_status` is read-only. `cert_theory` is read-only. `cert_console` was removed.

### Tests

```text
tests/core.test.mjs
tests/server.test.mjs
tests/web.test.mjs
tests/chat.test.mjs
tests/mock.test.mjs
tests/fixtures.mjs
tests/fake-pi.mjs
```

Run:

```bash
node --test tests/core.test.mjs tests/server.test.mjs tests/web.test.mjs tests/chat.test.mjs tests/mock.test.mjs
```

Last result: **43 pass, 0 fail**; Chrome E2E 1/1; Playwright 2/2; real-pi Playwright 1/1; package smoke installed tarball and exercised 7 scripts via the shared cert_run runner.

### Distribution

```text
cert-coach-bundle.md       engine + server + SPA; no banks
package.json               npm package; files whitelist; no banks
bin/cert-coach-web.mjs     npx/bin entry
scripts/build_bundle.mjs   static bundle file list
scripts/export_private.ps1 private workspace zip; resets progress by default
```

`npm pack --dry-run`: about **1.7 MB**, 52 files (includes local Mermaid vendor + bundled eero/AGENTS sources), no `DP600/` or `PL300/`.
Bundle: about **5.8 MB**, 44 files (includes Mermaid).

---

## 5. Run

### Web

```bash
node bin/cert-coach-web.mjs --cert DP600 --workspace . --pi pi
```

or:

```bash
node server/main.mjs --cert DP600 --workspace . --pi pi
```

- Prints a token URL.
- `--no-open` skips the browser.
- `--port 0` picks a random port.
- `--pi pi` / `--pi <path>` / `PI_BIN` / auto-detect are supported.
- Without pi, quiz works; chat shows the reason.

### TUI

```bash
pi --extension ./cert-coach.ts
```

### Tests

```bash
node --test tests/core.test.mjs tests/server.test.mjs tests/web.test.mjs tests/chat.test.mjs tests/mock.test.mjs
```

### Package

```bash
npm pack --dry-run
npm pack
```

### Private transfer (owner only)

```powershell
powershell -ExecutionPolicy Bypass -File scripts/export_private.ps1
```

Default behavior:
- includes engine + DP600/PL300
- includes `raw/`, verified `bank.json`, `vision_assets/`
- resets `progress.json` in the archive
- removes `study_log.md` in the archive
- excludes `.cert-coach/`, `node_modules/`, `legacy/`, `tmp/`

Use `-KeepProgress` only when intentionally transferring attempts.

---

## 6. HTTP API

Auth: token query sets `cc_token` HttpOnly cookie; `Authorization: Bearer` also works. All `/api/*` require auth. POSTs check Origin.

```text
GET  /api/health
GET  /api/bootstrap
GET  /api/state
GET  /api/status          includes dashboard + plan
GET  /api/theory[?node]
GET  /api/dag
GET  /api/log
GET  /api/chat
GET  /api/certs
GET  /api/asset?src=
GET  /assets/:cert/:qid/:file
GET  /api/events          SSE: state + chat

POST /api/start
POST /api/answer
POST /api/next
POST /api/stop
POST /api/prompt
POST /api/abort
POST /api/switch
```

State phases:

```text
idle → question → submitted → feedback → question
                              └→ teach → question
mock → question … → mock_summary
```

`submit` writes `submitted` before grading; `answerId` makes crash recovery idempotent. `runId` rejects stale tabs.

---

## 7. Probe / Path semantics

- Probe is **20 diagnostic questions** (`probeSize` default 20).
- The UI has **Start 20-question probe**.
- `StudyLoop` stops after the 20th and arms idle with “probe complete”.
- Path reports probe complete when **unique seen ≥ 20** (current PL300 21 → complete).
- After probe, Path moves to Plan or Progress, never “probe the remaining unseen”.
- Ready = **weighted readiness ≥ 85% AND gradeable coverage ≥ 80%**.
- Path includes per-domain skills and per-node seen/total, accuracy, box, status.
- Dashboard remains aggregate.

Known nuance: Path uses unique seen, not “probe session attempts”. This is intentional; a user who answered 20+ questions in practice has already calibrated. A fresh probe can still be started from the button.

---

## 8. Gap queue / missing questions

`NO_BANK_ITEM` means a DAG node has zero gradeable questions.

```bash
node scripts/build_gap_queue.mjs DP600
node scripts/build_gap_queue.mjs PL300
```

Outputs:

```text
DP600/gaps.md
DP600/authoring_queue.json
PL300/gaps.md
PL300/authoring_queue.json
```

At handoff:

| Cert | DAG nodes | Empty nodes | Non-gradeable dumps |
|---|---:|---:|---:|
| DP600 | 35 | 0 | 43 |
| PL300 | 27 | 0 | 80 |

Sixteen authored questions were added per empty node (12 DP600 + 4 PL300),
checked against the linked Microsoft Learn pages in three DP600 batches and one
PL300 batch, and marked confirmed/high confidence:
DP600 74 gradeable / 117 total; PL300 159 gradeable / 239 total.

The safe workflow is:

```text
dump → ingest → pending → official source verification → confirmed/corrected
```

New dumps:

```bash
# put dump in <CERT>/raw
node scripts/ingest.mjs DP600
node scripts/validate.mjs DP600
node scripts/verify_queue.mjs DP600
node scripts/build_gap_queue.mjs DP600
```

Do not mark invented answers confirmed. Banks stay local; private export only.

---

## 9. Current limitations / next work

Priority order:

1. **Generated-question review** — the 16 authored questions are confirmed/high after a source pass; a human spot-check is still recommended.
2. **Full mock** — implemented: 10/20/65 questions and untimed/90/130 minutes; summary is isolated from progress.
3. **Mermaid** — implemented with lazy local `public/vendor/mermaid.min.js`.
4. **New cert creation** — cert selector switches existing workspaces; browser-only creation/research is not implemented.
5. **Chat v2** — file/research/validation tools are intentionally absent from the web chat. Current v1 is `cert_status` + `cert_theory` only.
6. **Browser E2E** — committed Chrome CDP (`npm run test:e2e:chrome`) and Playwright (`npx playwright test`) suites. Playwright covers study, chat/tool cards, Mermaid, cert switch, and mock summary. `e2e/real-chat.spec.mjs` runs only when `CERT_COACH_REAL_PI` is set and passed against the real pi CLI.
7. **npm publish** — tarball install was tested; registry publication not done.
8. **Cleanup** — root has odd files named `-` and `--help`; legacy `study_console` is under `legacy/`. Review before publishing.

---

## 10. Known traps

- Do not run tests against real DP600/PL300. Use `tests/fixtures.mjs` temp workspaces.
- Do not reset real progress.
- Do not include banks/raw/images in public bundle or npm package.
- `cert_status` must stay read-only; `progress.readiness` is only persisted by `gradeAnswer`.
- `cert_next`/`cert_answer` are for scripted/mock/TUI; web chat must not call them.
- `cert_ask` refuses while `.cert-coach/web.lock` is live.
- `Answer` keys must never appear in `/api/state` before feedback; current sanitization should be preserved.
- Page state is disposable; `progress.json` is the source of truth.
- `cert-coach-bundle.md` is engine-only. Use `scripts/export_private.ps1` for a private full workspace.
- `--pi pi` needs the `pi` command on PATH or a valid launcher/CLI path; `server/pi.mjs` handles this.
- Old `study_console` is legacy; do not wire it back.

---

## 11. Definition of done for the next iteration

- [ ] 42 tests still green.
- [ ] No real progress reset.
- [ ] Path probe says 20/20 and transitions correctly for both certs.
- [ ] New questions added only as pending, then verified; Path empty-node count drops.
- [ ] Full mock configurable and timed.
- [ ] Mermaid renders or is explicitly documented as source-only.
- [ ] Public bundle/package still contain no banks.
- [ ] Private export resets progress unless `-KeepProgress`.
- [ ] Browser smoke: 10 questions, chat, Path, Dashboard, Theory, Logs, cert switch.
