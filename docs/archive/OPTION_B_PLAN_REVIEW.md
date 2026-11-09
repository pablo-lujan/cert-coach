# Option B Plan Review

Reviewed 2026-10-22 against `OPTION_B_PLAN.md`, the Phase 0 implementation, and the current extension packaging assumptions.

## Verdict

The architecture is correct: a server-owned `StudyLoop` over `core/cert-core.mjs`, with pi RPC restricted to teaching. It fixes the lifecycle bug and keeps progress single-owner.

It is **not implementation-ready yet**. Five issues need a plan decision or an explicit gate before Phase 1:

1. Asset URL contract is inconsistent.
2. The answer-submit/crash sequence and `runId` are underspecified.
3. Mock mode has no isolation model.
4. The npm package would ship `cert_setup`/`cert_run` without their runtime files.
5. "Full agent chat" is not what the read-only tool profile delivers.

## Findings

### B1 — Asset URL mismatch (blocker for the study UI)

`core.toCard()` currently emits local image URLs as:

```text
/assets/<CERT>/<qid>/<file>
```

`OPTION_B_PLAN.md` lists `GET /api/asset?src=` and the UI section says "images through `/api/asset`". The security section mentions `/assets` but the endpoint table does not. A server built only from the endpoint table will return 404 for every local exhibit.

**Fix:** keep two explicit routes:

```text
GET /assets/:cert/:qid/:file      local vision_assets, validated
GET /api/asset?src=...            remote proxy/cache only
```

Keep `toCard()` as-is and add an integration test that answers a card with local images. If you prefer one route, change `toCard()` to emit `/api/asset?src=...`; do not leave both conventions implicit.

### B2 — Answer submit ordering, crash recovery, and `runId` (blocker)

The state diagram says `question --answer--> submitted --grade--> feedback`, but `loop.submit` says it validates `phase === "question"` and calls `gradeAnswer`. The plan does not say who writes `submitted`, or when.

That leaves a crash window: browser POSTs, loop grades, process dies before feedback; or browser POSTs, process dies before grading, but state still says `question` and the answer is lost.

The plan also says stale `runId` gets 409, but `/api/answer` and `/api/next` request bodies do not include `runId`. After a restart and a re-armed identical question, a stale tab can answer the new attempt.

**Fix:** make `StudyLoop.submit` own one serialized transition:

```text
validate rev + qid + runId + option shape
→ write phase=submitted + submitted.answerId/selected/confidence/seconds
→ resolve the pending answer waiter
→ gradeAnswer(answerId)
→ write feedback
```

- Add `runId` to `POST /api/answer`, `POST /api/next`, and the `/api/start` response.
- Generate `answerId` server-side if the browser omits it; accept a client key only for retry idempotency.
- `/api/answer` returns 202 `{rev, answerId}`; SSE publishes `submitted`, then `feedback`.
- On restart: `submitted` → idempotent grade; `question` → re-arm and wait; `feedback`/`teach` → wait for Next.
- Phase 1 gate must include: kill after `submitted` before grade; kill after grade before feedback; duplicate POST; two tabs submitting the same `rev`.

`answerId` alone is not enough for the stale-tab problem; `runId` is.

### B3 — Mock mode has no isolation model (blocker for Phase 5)

`core.gradeAnswer` always increments `attempts`, moves Leitner boxes, appends `sessions`, and recomputes readiness. A mock implemented by calling it will permanently distort progress and due dates. The plan says "server-side mock timer/sampler; no feedback until end" but does not say whether mock answers are recorded.

**Fix:** split the core:

```js
evaluateAnswer(q, selected) -> { correct, answer, selected, explanation, source }
gradeAnswer(c, q, opts)     -> evaluate + commit
```

- MockRun uses `evaluateAnswer` only.
- Mock results live in page state (`mock.answers`, `mock.score`) or a separate `.cert-coach/mock.json`.
- Mock never mutates `progress.items`, `progress.sessions`, or `study_log.md` by default.
- If you later want mock to count, add an explicit `record_mock` option with a warning; do not make it the default.
- Phase 5 gate: `progress.json` hash unchanged after a full mock.

### B4 — Package ships tools without their runtime files (blocker for distribution)

The plan's `files` whitelist includes `cert-coach.ts` but excludes `extractor.js` and `scripts/`. The extension still does:

- `cert_setup` → `path.join(ctx.cwd, "extractor.js")`
- `cert_run` → `path.join(ctx.cwd, "scripts", "<script>.mjs")`

Installed from npm into a workspace without those files, both tools break. `cert_run build_bundle` also depends on `AGENTS.md`, `EERO_PORT.md`, and `eero-port/` sources that the package does not ship.

**Fix:** choose one policy and write it into the plan:

1. **Ship runtime assets:** include `extractor.js` and the engine `scripts/` in `files`; include the bundle sources if `build_bundle` remains exposed. Then change `cert_setup`/`cert_run` to resolve from the package root first, workspace second.
2. **Do not ship them:** remove `cert_setup`/`cert_run` from the installed tool set, or make them fail with "run this from the source checkout" and document that.

Recommendation: ship `extractor.js` and `scripts/`; they are small and make the installed extension self-sufficient. `build_bundle` can stay repo-only if the package omits its source inputs, or all bundle inputs can be included.

Also add a packaging test that installs the tarball in a temp workspace and runs `cert_setup`/`cert_run` there. `--files` and `npm pack` contents should be asserted, not assumed.

### B5 — "Full agent chat" vs. a read-only teaching profile

The objective says "full agent chat/teaching via RPC", but the planned tool profile is only `cert_status` + `cert_theory`. That is a **teaching chat**, not a full agent: it cannot read `CERT_COACH.md`, inspect `theory.md` directly, run research, or validate answers. That may be the right safety trade-off, but the plan currently overpromises.

**Fix:** name the surface explicitly.

- Recommended v1: "Teaching chat (read-only)" with `cert_status` + `cert_theory`; the server supplies sanitized question/feedback context. Add `cert_read` later for an allowlisted set (`CERT_COACH.md`, `theory.md`, `dag.json`, `cert_meta.json`), never `bank.json`/`progress.json`.
- If "full agent" means file/research/validation tools, that needs a separate trusted surface and a separate write policy; it cannot be mixed with the browser's single-writer rule.

Also soften the key-leak claim: "no bank access and no answer in the question context" is enforceable; "cannot reveal the key" is not absolute, because the model may know the subject matter and theory may mention examples.

### H1 — Surface lock and concurrent submits

The plan says `.cert-coach/web.lock` and one active UI request, but does not specify:

- who acquires/releases the lock;
- stale-PID recovery;
- whether TUI `cert_ask` checks it;
- how two concurrent `/api/answer` calls are serialized before either writes `submitted`.

**Fix:** make the lock explicit in Phase 1:

- Server acquires `.cert-coach/web.lock` with `{pid, startedAt, cert}`; heartbeat/mtime; stale detection after a timeout.
- TUI `cert_ask` refuses when a live web lock exists; `cert_status`/`cert_theory` remain allowed.
- `StudyLoop.submit`/`next`/`start` use a per-loop mutex or serial queue; HTTP handlers call the loop, not page-state directly.
- Test two tabs submitting the same `rev`; exactly one commits.

### H2 — Chat persistence, onboarding, and “managed in the browser”

The plan lists `--no-session | --session-dir` but does not choose a default, and `/api/bootstrap` mentions sessions without defining chat history. It also limits onboarding to existing workspaces.

**Fix:**

- Recommend ephemeral chat by default (`--no-session`); `--session-dir` opt-in, and only then expose history in `/api/bootstrap`.
- State clearly that v1 requires an existing `<CERT>/bank.json` + `progress.json`. Creating/ingesting a cert remains CLI/source-checkout work; the browser's "onboarding" is cert selection + preflight diagnostics.
- If browser-side setup is required for the product goal, add a separate phase with raw uploads, ingest, and validation; do not hide it under "cert picker".

### H3 — Readiness source and dashboard consistency

Phase 0 made `cert_status` read-only. `progress.readiness` is now only persisted when an answer is graded. The plan says `/api/status` returns readiness but does not say it must call `core.computeReadiness` rather than read the cached field.

**Fix:** specify `/api/status` and `/api/bootstrap` compute readiness from `core` on each request; treat `progress.readiness` as a last-graded snapshot, not the dashboard source. Add a test that a status read never changes the `progress.json` hash.

### H4 — Status log rotation and SSE offsets

The plan says rotate at 1 MB and reset the offset, but not whether rotation is truncate, rename, or a new file. A rename can leave an SSE reader on an old inode; truncation resets offset and can duplicate/lose lines.

**Fix:** choose one:

- simplest: append-only with a hard cap, truncate to the last N lines at startup; SSE detects size shrink and resets offset;
- or daily/size file rotation with `statusPath` pointing at the active file and a `statusId` in the SSE payload.

Do not leave this to implementation preference; the SSE contract depends on it.

### M1 — `.cert-coach` ignore and migration

The state directory is new and should be added to `.gitignore` (state, lock, cache). `study_console/state` is legacy; Phase 1 must not read it. Add a migration note: old page state is disposable; `progress.json` is the only thing that matters.

### M2 — API details worth pinning before coding

- `/api/answer` should reject `selected` values not in the current card; the loop should not trust the client.
- `/api/next` should reject when `phase` is `question`/`submitted`; only `feedback`/`teach`.
- `/api/start` should be idempotent or return 409 if a loop is already running.
- `GET /api/health` should work before a cert is selected: `{ok:true, cert:null, loop:"idle"}` rather than failing startup.
- `/api/certs` should not leak bank contents; code/title/readiness only.
- `GET /api/bootstrap` should not include `progress.sessions[*].selected` before the relevant question is graded? Those are past sessions, not the current key; fine, but keep the rule explicit.

## Proposed plan changes

1. Add `/assets/:cert/:qid/:file` to the endpoint table; keep `/api/asset` for remote only.
2. Change the loop contract to: `submit` writes `submitted` first, then grades; add `runId` to mutating requests.
3. Split `evaluateAnswer` from `gradeAnswer`; mock uses evaluation only.
4. Decide package assets: ship `extractor.js` + `scripts/`, resolve from package root first; test `cert_setup`/`cert_run` from a tarball install.
5. Rename “full agent chat” to “teaching chat (read-only)” and define the tool allowlist; add `cert_read` only if needed.
6. Add lock/serialization details and tests to Phase 1.
7. Specify readiness computation for dashboard endpoints.
8. Specify status-log rotation and `.cert-coach` ignore.

## Recommended decisions before Phase 1

1. **Mock:** never mutates progress; separate mock results. (Recommended.)
2. **Chat:** v1 teaching-only with `cert_status` + `cert_theory`; no file/research tools in the browser. (Recommended.)
3. **Package:** ship `extractor.js` and engine `scripts/`; include bundle sources only if `cert_run build_bundle` is kept. (Recommended.)

If these three are accepted, Phase 1 can start with B1/B2/H1/H3 fixed in the plan; B3/B4/B5 land in Phase 5/3 gates.

No implementation changes were made in this review.
