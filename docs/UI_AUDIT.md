# Web Console UI Audit

> Re-audited 2026-11-06 after the AWSCORE course split and the exam gate. **Re-audit summary: 35 PASS · 0 FAIL · 0 SKIP** (35 checks) across passes A–G. The baseline audit from the previous run is preserved at the end of this file.

## Re-audit after the course split + exam gate

### Do the five changes behave as intended?

| # | Change | Intended behaviour | Verdict |
|---|---|---|---|
| 1 | AWSCORE course workspace (16 nodes / 48 questions, own progress) replaces SAPC03 prereq files | verified by pass(es) G | PASS |
| 2 | Plan tab removed; side-nav has exactly six tabs | verified by pass(es) A | PASS |
| 3 | Exam tab gated at 80% coverage (server decides; CERT_COACH_EXAM_GATE=off override) | verified by pass(es) A, F | PASS |
| 4 | Console opens on a question; idle menu reachable mid-session via stop (SSE, no reload) | verified by pass(es) A, B | PASS |
| 5 | Earlier fixes hold: #exam-review-back returns to exam; phase pill shows exam phases | verified by pass(es) E | PASS |

### Highest-severity findings (most broken first)

None.

### Low-severity observations

- **SSE `state` event re-rendered the open question without a rev guard — FIXED (see below).** The SPA's `state` handler calls `renderState` on every event, and the server flushes pending status lines on SSE connect; a question opened right after prior activity can therefore be re-rendered (wiping in-progress selections) a moment after first paint. Benign in normal single-learner flow, but it could wipe a selection made just after first paint. Fixed in `web/public/app.js`: an incoming state is ignored when it describes the same open question at the same revision, so a status flush no longer rebuilds the controls. The harness workaround is kept for defence in depth.

### Console / page errors observed (attributed to step)

None across all steps.

### Pass A

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| first paint is a question | #question-card visible, #idle-card hidden, #loading hidden | question=true idle=false loading=false | PASS | `` |
| Plan tab removed | no button[data-tab=plan] | plan tabs = 0 | PASS | `` |
| exactly six side-nav tabs | study/path/dashboard/theory/logs/exam | study,path,dashboard,theory,logs,exam | PASS | `` |
| exam tab hidden (gate ON) | exam tab hidden | hidden=true | PASS | `` |
| /api/status plan.examUnlocked false | examUnlocked===false, examGate.need===0.8 | unlocked=false need=0.8 coverage=0 | PASS | `` |

### Pass B

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| POST /api/stop → idle card appears without reload (SSE) | #idle-card visible, #question-card hidden, URL unchanged | idle=true question=false urlUnchanged=true | PASS | `` |
| #start/#start-probe/#start-mock enabled | all three enabled | start/probe/mock enabled | PASS | `` |
| #start starts practice | question meta = domain · node (no probe/mock) | security_gov · compliance · #1 | PASS | `` |
| #start-probe starts a 20-question probe | question meta = probe n/20 | arch_cloud · data_storage_db · #1 · probe 1/20 | PASS | `` |
| #start-mock starts a mock | question meta = mock n/k | arch_cloud · network_arch · #1 · mock 1/75 | PASS | `` |

### Pass C

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| question → feedback (#submit) | feedback-card visible, exactly one card | CORRECT | PASS | `` |
| feedback → question (#next) | question-card visible, exactly one card | question-card visible | PASS | `` |
| question → teach (teach gate, miss streak) | teach-card visible, feedback hidden, exactly one card | teach=true feedback=false | PASS | `` |
| teach → question (#teach-next) | question-card visible, exactly one card | question-card visible | PASS | `` |
| mock summary via #start-mock (test button) | #mock-card visible, exactly one card | Test score: 43% — below the pass mark (700/1000 ≈ 70%) | PASS | `` |

### Pass D

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| mcq renders + submit gate + /api/answer + feedback | mcq accepted → feedback | HTTP 202 | PASS | `` |
| multi renders + submit gate + /api/answer + feedback | multi accepted → feedback | HTTP 202 | PASS | `` |
| dropdown renders + submit gate + /api/answer + feedback | dropdown accepted → feedback | HTTP 202 | PASS | `` |
| build-list renders + submit gate + /api/answer + feedback | build-list accepted → feedback | HTTP 202 | PASS | `` |
| drag-drop renders + submit gate + /api/answer + feedback | drag-drop accepted → feedback | HTTP 202 | PASS | `` |
| hot-area renders + submit gate + /api/answer + feedback | hot-area accepted → feedback | HTTP 202 | PASS | `` |
| active-screen renders + submit gate + /api/answer + feedback | active-screen accepted → feedback | HTTP 202 | PASS | `` |

### Pass E

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| exam intro (gate OFF) | #exam-intro visible, #exam-begin enabled | pill="exam intro" | PASS | `` |
| intro → question | #exam-question visible | pill="exam" · Question 1 of 6 · d1 · n1 · case study: Case Study 1 - Contoso, Ltd. | PASS | `` |
| flag question | #exam-flag toggles Marked | Marked | PASS | `` |
| question → review | #exam-review visible | pill="exam review" | PASS | `` |
| review → back to exam (earlier fix) | returns to question, phase pill = exam | pill="exam" · Question 1 of 6 · d1 · n1 · case study: Case Study 1 - Contoso, Ltd. | PASS | `` |
| finish → results | #exam-results visible | pill="exam results" | PASS | `` |
| results → new exam (#exam-again) | #exam-intro visible | intro visible | PASS | `` |

### Pass F

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| gate ON: tab hidden, examUnlocked false | hidden + examUnlocked===false | hidden=true unlocked=false coverage=0 | PASS | `` |
| gate OFF: tab visible, examUnlocked true | visible + examUnlocked===true + override===true | hidden=false unlocked=true override=true | PASS | `` |

### Pass G

| Check | Expected | Observed | Verdict | Evidence |
|---|---|---|---|---|
| AWSCORE loads and lands on a question | #question-card visible | building_blocks · p1_3 · #1 | PASS | `` |
| Path shows three domains | Cloud fundamentals / Core building blocks / Design patterns | all three present | PASS | `` |
| Theory lists 16 nodes | 16 node buttons | 16 nodes | PASS | `` |
| exam tab hidden (coverage 0) | hidden + examUnlocked false | hidden=true unlocked=false coverage=0 | PASS | `` |

---

## Baseline audit (previous run)

Generated by `tmp/ui-audit.mjs` against temp copies — learner progress untouched. Workspaces: `makeTypesWorkspace` + `makeExamWorkspace` (DP600 fixtures), the 5 real PL-300 SVG items, a one-question teach-gate fixture, and the real SAPC03 workspace. **Summary: 58 PASS · 0 FAIL · 1 SKIP** (59 checks).

## Findings surfaced by this audit

1. **HIGH — `#exam-review-back` was a dead end (FIXED).** Clicking "Return to exam" called `loop.examNav()`, which rejected phase `exam_review` with `PHASE: "Exam navigation requires an open question."`, stranding the learner on the review screen. Found by this audit and fixed in `web/server/loop.mjs` (`examNav` now accepts `exam_review`; locked case/series re-entry is still refused with `SECTION_LOCKED`). Verified PASS: "return from review -> phase question".
2. **LOW — stale phase pill (FIXED).** `renderExamState` never updated `#phase-pill`, so it kept showing the last study phase during the exam. Fixed in `web/public/spa-exam.js` (`setExamPhase` maps exam_intro/question/exam_review/mock_summary to "exam intro"/"exam"/"exam review"/"exam results"). Verified PASS.
3. **LOW — `#chat-stop` control lag (OPEN).** Abort works server-side (verified via API: `chat.status busy` true→false), but the Stop/Send controls take ~2.4 s to reflect it because `abortChat()` does not optimistically reset `busy` — it waits for the `chat.done` SSE event. Cosmetic; a one-line optimistic reset in `spa-chat.js` would remove the lag.

## Highest-severity findings (most broken first)

None remaining (0 FAIL).

## Low-severity observations

- #chat-stop aborts server-side (verified via API: chat.status busy true→false), but the Stop/Send controls lag ~2438ms behind the click — abortChat() does not optimistically reset busy, it waits for the SSE chat.done.

## Console / page errors observed (attributed to step)

None across all steps.

## A. Controls

| Control or transition | Expected | Observed | Verdict | Pass |
|---|---|---|---|---|
| header (cert-select, cert-new, cert-line, layout switches, readiness, connection) | all present | all present | PASS | `DP600-types` |
| side-nav tabs | 6 tabs | 6 tabs present | PASS | `DP600-types` |
| layout → Command | #command-strip visible | data-layout=command | PASS | `DP600-types` |
| layout → Studio | #command-strip hidden, side-nav visible | back to triptych | PASS | `DP600-types` |
| #start/#start-probe/#start-mock + #mock-size/#mock-minutes | present; selects have options | sizes=,10,20,45,65 mins=,0,90,100,130 | PASS | `DP600-types` |
| #submit (negative) | disabled before selection | disabled | PASS | `DP600-types` |
| confidence 1/2/3 | click marks active (mcq) | confidence 3 active | PASS | `DP600-types` |
| #chat-input/#chat-send/#chat-stop | present; send enabled; stop hidden when idle | sendEnabled=true stopHidden=true | PASS | `DP600-types` |
| #chat-send | click sends and streams a reply | reply received | PASS | `DP600-types` |
| chat tool card | tool card rendered | tool card rendered | PASS | `DP600-types` |
| #exam-begin | enabled on intro | phase-pill="EXAM INTRO" | PASS | `DP600-exam` |
| #exam-prev (negative) | disabled on Q1 | disabled | PASS | `DP600-exam` |
| #exam-flag | toggles to Marked on case study | Marked | PASS | `DP600-exam` |
| exam option | click selects one | 1 selected | PASS | `DP600-exam` |
| #exam-next | next → Q2 | Question 2 of | PASS | `DP600-exam` |
| exam palette | jump to standalone question | Question 5 of | PASS | `DP600-exam` |
| #exam-quit | abandons → study + notice | notice shown | PASS | `DP600-exam` |
| #exam-to-study | returns to study | study-view visible | PASS | `DP600-exam` |
| #chat-stop | visible while streaming | visible | PASS | `TGTST-teach` |
| #chat-stop | click aborts; stop hidden; send re-enabled | recovered after ~2438ms (client waits for SSE chat.done; no optimistic reset) | PASS | `TGTST-teach` |
| header (cert-select, cert-new, cert-line, layout switches, readiness, connection) | all present | all present | PASS | `SAPC03-sweep` |
| side-nav tabs | 6 tabs | 6 tabs present | PASS | `SAPC03-sweep` |
| #cert-select | enabled with 2 certs | options=PL300,SAPC03 | PASS | `SAPC03-sweep` |
| #cert-new | opens a prompt | prompt shown | PASS | `SAPC03-sweep` |

## B. Transitions

| Control or transition | Expected | Observed | Verdict | Pass |
|---|---|---|---|---|
| idle → question (#start) | question-card visible | question-card visible | PASS | `DP600-types` |
| question → feedback (#submit) | feedback-card visible | HTTP 202; verdict="CORRECT" | PASS | `DP600-types` |
| feedback → question (#next) | question-card visible | question-card visible | PASS | `DP600-types` |
| tab → path | path-view visible, populated | route populated | PASS | `DP600-types` |
| tab → dashboard | dashboard-view populated | populated | PASS | `DP600-types` |
| tab → theory | theory-view visible, nodes rendered | nodes rendered | PASS | `DP600-types` |
| tab → logs | logs-view non-empty | non-empty | PASS | `DP600-types` |
| tab → study | study visible, loading hidden | study visible | PASS | `DP600-types` |
| exam intro → question (#exam-begin) | exam-question visible | phase-pill="EXAM" | PASS | `DP600-exam` |
| question → review (#exam-review-btn) | exam-review visible | phase-pill="EXAM REVIEW" | PASS | `DP600-exam` |
| review → question (#exam-review-back) | returns to question | return from review -> phase question, index 4; qmeta="Question 5 of 6 · d1 · n1" | PASS | `DP600-exam` |
| review → results (#exam-finish) | exam-results visible | phase-pill="EXAM RESULTS" | PASS | `DP600-exam` |
| results → intro (#exam-again) | exam-intro visible | intro visible | PASS | `DP600-exam` |
| question → teach (teach gate) | teach-card visible, feedback hidden | teach-card visible | PASS | `TGTST-teach` |
| teach → question (#teach-next) | question-card visible | question-card visible | PASS | `TGTST-teach` |
| SAPC03 idle→question→feedback | mcq answerable end-to-end | feedback visible | PASS | `SAPC03-sweep` |

## C. Options

| Control or transition | Expected | Observed | Verdict | Pass |
|---|---|---|---|---|
| mcq | second click replaces the first | 1 selected | PASS | `DP600-types` |
| multi (submit after 1 of 2) | enabled with 'Submit selection' (intended: partial subset submittable) | label="Submit selection" enabled=true | PASS | `DP600-types` |
| multi | two options stay selected | 2 selected | PASS | `DP600-types` |
| dropdown | submit gated on every blank | blanks=2 | PASS | `DP600-types` |
| build-list | arrow reorders; submit enabled | before=B,A,C after=A,B,C | PASS | `DP600-types` |
| drag-drop | submit gated on every row | rows=2 | PASS | `DP600-types` |
| hot-area | click selects exactly one region | exactly one selected | PASS | `DP600-types` |
| active-screen | sequence adds; Clear empties + disables submit | 2 chips → 0 chips | PASS | `DP600-types` |

## D. Diagrams

| Control or transition | Expected | Observed | Verdict | Pass |
|---|---|---|---|---|
| svg renders in #options | <svg> with [data-area] | data-area=3 | PASS | `PL300-svg` |
| svg bounding box + no clip | non-zero box inside container | {"w":640,"h":360,"right":785,"optRight":851} | PASS | `PL300-svg` |
| sanitisation | no <script>/on*; data-area intact | {"scripts":0,"onAttrs":0,"areas":3} | PASS | `PL300-svg` |
| region click / label <text> click | exactly one region; <text> click selects | region 3 selected via text | PASS | `PL300-svg` |
| selection styling | selected rect stroke-width ≈ 3× unselected | {"sel":3,"un":1} | PASS | `PL300-svg` |
| hot-area server accept | /api/answer 2xx + feedback | HTTP 202 | PASS | `PL300-svg` |
| active-screen controls | [data-action] with data-label | actions=8 labeled=8 | PASS | `PL300-svg` |
| active-screen sequence + clear | chips add; Clear empties | 2 chips → 0 chips | PASS | `PL300-svg` |
| svg renders in exam #exam-options | <svg> present | type=hot-area | PASS | `PL300-svg` |
| exam nav preserves hot-area selection | region still selected | selected | PASS | `PL300-svg` |
| SVG diagrams (SAPC03) | hot-area/active-screen render | SAPC03 bank has 0 SVG items — none to test | SKIP | `SAPC03-sweep` |

## Not testable (SKIP) and why

- **SVG diagrams (SAPC03)** (D. Diagrams): SAPC03 bank has 0 SVG items — none to test
