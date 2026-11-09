# What a 2024 andragogy study implies for this coach

Source: Knapke JM, Hildreth L, Molano JR, Schuckman SM, Blackard JT, Johnstone M, Kopras EJ,
Lamkin MK, Lee RC, Kues JR, Mendell A. **"Andragogy in Practice: Applying a Theoretical
Framework to Team Science Training in Biomedical Research."** *Br J Biomed Sci* 2024;81:12651.
doi:10.3389/bjbs.2024.12651 · open access · read 2026-11-09.

---

## 1. What the paper actually did

They ran 26 team-science workshops for biomedical researchers over six years (2016–2021,
in-person then virtual), collected **363 anonymous evaluation surveys** containing **605 unique
comments**, and coded the comments against **Knowles' six andragogical principles**:

| Principle | In one line |
|---|---|
| Self-concept | adults are self-directed and want to steer |
| Role of experience | their accumulated experience *is* a learning resource |
| Readiness to learn | they learn for the role they are in now |
| Orientation to learning | they want problem-based, not subject-based, teaching |
| Need to know / why | they must see the consequence of knowing or not knowing |
| Intrinsic motivation | internal (satisfaction, self-esteem) beats external rewards |

Findings:

- **~85% of comments mapped to at least one principle** — the framework fits how learners
  describe their own needs.
- **Positive remarks clustered on two principles:** readiness to learn (16%) and
  problem-based orientation (20%). Their workshops already did those well.
- **Negative / "improve this" remarks clustered on two *different* principles:** the role of
  experience (15%) and self-direction (13%). Learners wanted **more peer experience
  exchange** and **more control over time, depth and agenda**.
- One theme fell outside the framework: **biological needs** (food, breaks, toilets), rated
  highly and present only for in-person sessions longer than ~1.5 h.
- Intrinsic motivation appeared least (4%) — probably an artefact of the survey, as they admit.
- Likert ratings 4.2–4.4 / 5, consistent with the qualitative picture.

## 2. How much this should move us — the honest appraisal

Worth stating plainly, because our whole system is built on *verified* evidence rather than
plausible advice:

1. **The dependent variable is satisfaction, not learning.** There is no pre/post test, no
   delayed retention measure, no control group. The paper measures *what learners say they
   value*, not *what made them learn*. That is the paper's own headline limitation.
2. **Deductive coding with the framework inflates the fit.** Coders "sought data that
   supported the six principles"; an 85% fit is therefore partly by construction.
3. **Single institution, narrow topic, self-selected attendees**, no demographics, and the
   instrument was not designed for the framework (post-hoc mapping).
4. One cited study explicitly disputes the intrinsic-motivation principle for medical
   students (Misch 2002) — the framework is contested, not settled.

So: treat this as **strong qualitative evidence about learner preference and friction**, and
weak evidence about learning outcomes. It is useful precisely because it tells us where
learners *push back* — and friction usually correlates with dropping out, which we can measure.

## 3. What already matches (we are not starting from zero)

| Principle | Where the coach already does it |
|---|---|
| Orientation to learning (problem-based) | Every SAP-C03 item is a scenario with a stated constraint; explanations name why each distractor fails |
| Need to know / why | Theory sections open with an **unconditional truth** and end with named **traps** |
| Self-direction | Terminal agent accepts "teach me X", "quiz me", domain/node filters; the portable coach has "drill this topic" |
| Role of experience | `note` field on answers; teach-back prompts in the skill |
| Readiness to learn | Path view shows per-section weight, coverage and weakest nodes |
| Intrinsic motivation | Boxes → "mastered" count, readiness trend (though score-led framing can crowd this out) |

## 4. The ten ideas the paper supports — ranked

Cost is engineering effort here; impact is my judgement grounded in what our data already
shows (repeats, coverage plateaus, guess-level misses).

| # | Idea | Principle | Cost | Impact | Status |
|---|---|---|---|---|---|
| 1 | **Show the "why this is on the exam" line** — blueprint section + its weight next to any topic or wrong answer | readiness, need-to-know | trivial | high | **implemented** |
| 2 | **Give the learner the next move** — after every answer: *same topic / anywhere / read the theory* | self-direction | small | high | **implemented** |
| 3 | **Echo their own history** — "you last saw this 9 days ago and got it wrong" | role of experience | small | high | **implemented** |
| 4 | **Measure retention, not satisfaction** — re-ask items ≥14 days after they were "mastered" and report *retained %*. Our Box 3 already schedules this; nothing reports it | — | medium | high | open |
| 5 | **A genuine needs assessment at onboarding** — record role, deadline, why now, and use it to frame examples ("your deadline is in 3 weeks, so we weight coverage over depth") | readiness, need-to-know | small | medium | partially (CONTEXT.md asks it in prose) |
| 6 | **Session shape with breaks** — 100-minute rehearsals and 20-question probes ignore biological needs; offer timed-session shaping (25 min blocks, optional pause in practice) | biological needs | small | medium | open |
| 7 | **Make the misconception visible** — when a note like "I picked D because X" exists, surface it in the next encounter with that node | role of experience | medium | high | open |
| 8 | **Co-construction instead of monologue** — the paper's collaborative-learning extension is exactly what the terminal agent does. Worth revisiting the retired teaching chat for *one* scenario: a topic that has failed twice | orientation, self-direction | medium | medium | open (deliberately) |
| 9 | **Reduce score-led framing** — lead with mastered count and consistency, not just readiness %, so internal motivation is not replaced by a number to game | intrinsic motivation | trivial | medium | open |
| 10 | **Instrument the friction** — log *why* a question was skipped/cancelled (the paper's own big limitation is a post-hoc instrument). We already write `study_log.md`; add a reason field | — | small | medium | open |

## 5. What I deliberately did **not** take

- **Peer learning / team workshops.** Structural: this is a one-learner system. The honest
  analogue is dialogue with the coach, not fake "cohort" features.
- **Facilitator-led problem sessions.** Our substitute is the scenario item plus the
  explanation — which is why explanation quality (naming each distractor) matters more here
  than in a classroom.
- **"Meeting biological needs" as a software feature.** In a self-study tool the right
  response is to stop pretending: the session loop recommends 25-minute blocks, and long
  tests should be hard to start casually.

## 6. The one number this paper does not give us, and we should

It measures satisfaction at the end of a workshop. What we want to know is **what is still
known three weeks later**. Box 3 in the Leitner ladder already re-asks at +14/+30 days — so
the data exists in `progress.json`; we simply never report it. That is idea #4 and it is the
highest-value open item, because it converts our readiness number from *practice accuracy* to
something closer to *retained knowledge*.
