# SAP-C03 — where this study stands, and why

**This file is the handoff for the learner's context.** A new session should read it
before touching SAP-C03: everything here was decided with the learner present, and
re-litigating it wastes his time. Codes are decoded in `GLOSSARY.md`.

Last updated: 2026-11-05 (session 60).

---

## 1. Who the learner is

- **No prior AWS certifications.** Has not sat Practitioner (CLF-C02) or Associate (SAA-C03).
- **Hands-on experience is narrow:** has deployed web pages using EC2, S3 and VPC. That is
  the whole list.
- **Consequence, in his words:** "I don't know most of the concepts and I am guessing
  constantly on what it is everything."
- He is not a beginner at learning or at software — the gap is AWS-specific vocabulary and
  decision rules, not study discipline.
- **Therefore:** a miss at confidence 1 is a missing prerequisite, not a Professional-level
  misconception. Do not drill him on Pro items until the prerequisite reading is done; it
  produces guesses with extra steps.

## 2. Where the workspace stands

| | Value |
|---|---|
| Bank | 111 questions · 110 gradeable · 110 confirmed · 1 unverifiable · 0 pending |
| Concept nodes | 21 of 21 have questions |
| Domain mix | 24.3 / 22.5 / 15.3 / 18 / 19.8 % vs blueprint 25 / 25 / 15 / 15 / 20 |
| Theory | `theory.md` is a deep pass: 21 sections, one per node, each citing an official AWS page |
| Prerequisites | 16 sections, 48 concept checks — written, **not yet studied** |
| Labs | 8 exercises on the Floci emulator — written, **never executed** |
| Readiness | 48.8% at 13% coverage → a **floor**, not a forecast |
| Attempts so far | 13 (the priming probe), plus one concept check that passed |

## 3. The priming map (what the probe showed)

**Solid floor** (no teaching needed, just retrieval):
network design (Transit Gateway), resilience (multi-site DR, Transform MGN rehosting),
operations (CloudFormation drift remediation, CloudWatch response-quality evaluation),
messaging (SQS FIFO groups), and Bedrock Guardrails.

**Breaks** — each was a guess between two plausible services:

| Missed topic | He picked | Correct | The rule he was missing |
|---|---|---|---|
| Backup governance | Audit Manager alone | Cross-account **backup policies** | Governance applies at the org root, not per account |
| Agent identity | Secrets Manager | **AgentCore Identity** | Delegation with consent ≠ secret storage |
| DynamoDB caching | ElastiCache | **DAX** | Cache is chosen by API compatibility first |
| Hybrid placement | Local Zones | **Outposts** | Locality is a building, not a metro |
| Cost allocation | SCPs | **Tag policies** | SCPs gate API actions, not tag values |
| Human approval | Express Request/Response | **`waitForTaskToken`** | An approval gate must stop, not poll |

Only the agent-identity miss was **confident**; the rest were guesses.
**Taught and verified once:** effective permission = SCP ∩ IAM (passed a concept check).
**Taught, not yet checked:** cost allocation.

## 4. Decisions taken, with reasons (do not re-litigate)

1. **Prerequisites are a separate course, `AWSCORE/` (code AWS-CORE), not files in here.**
   `validate.mjs` requires every domain weight > 0 summing to 1.0, so a foundations domain
   cannot exist inside this blueprint without corrupting readiness; and a real workspace
   gives the prerequisites their own spaced repetition and makes them reusable by anyone
   else who lacks the Associate layer. AWS-CORE carries 16 nodes, 48 questions and its own
   progress. This workspace stays blueprint-pure.
2. **Theory and bank were authored from official docs**, five research agents, one per
   domain, each item carrying a verbatim quote. `verify_quotes.mjs` re-fetches every cited
   page: 89/91 quotes matched. The 2 misses were handled — one doc typo (quoted an exact
   fragment), one dead whitepaper URL (item demoted to unverifiable).
3. **Teaching order = roots before breadth.** Five roots, then blueprint weight order.
   Resilience and operations get retrieval only, because he already scored well there.
4. **Teach-back checks on four topics** (hybrid connectivity, multi-account governance,
   cost allocation, migration): these are where hands-on experience normally supplies the
   intuition he lacks, so reading alone will not hold.
5. **Labs run on Floci** (free, MIT, local emulator) rather than a real AWS account: no
   cost, no account. Three AWS labs cannot be reproduced locally and are marked as such.
6. **The Skill Builder assignment was resolved without sharing credentials:** a visible
   browser window, the learner signs in himself, the session is used to read his plans.

## 5. What the Skill Builder capture established

The **SAP-C03 exam prep plan contains no teaching** — 16 items that are an overview, one
official practice question set, and per-domain Review/Practice/SimuLearn. All instruction
sits in the two **Associate-level** Solutions Architect plans. That independently confirms
the prerequisite gap. Full module→node map: `research/skillbuilder-mapping.md`.

## 6. Open gaps (honest)

- **0 multiple-response questions** in the bank; the real exam has 2-of-5+ items.
- **11 in-scope services appear in no question**; 13 more are theory-only.
- **Labs are unexecuted** — Docker Desktop is stopped on this machine and there is no AWS CLI.
- **Floci's SCP enforcement is unverified** (it may store and inherit policies without
  denying API calls). Lab 2 tells you how to find out in 30 seconds.
- **No timed mock yet** — readiness cannot be trusted until coverage ≥ 80%.

## 7. Next actions, in order

1. **Start the AWS-CORE course** (`Start-CertCoach.ps1 -Cert AWSCORE`), first section
   "Cloud computing and the AWS global infrastructure", then its three concept checks.
   Straight through the 16 sections; ~2–3 minutes each.
2. **Re-check cost allocation** (taught but unverified).
3. **Install the lab prerequisites** (start Docker Desktop, install AWS CLI v2), run lab 0
   as a smoke test.
4. **Return to the roots**, then breadth by weight.
5. **Author the missing question formats** (multiple-response items, and items for the
   uncovered services) before any timed mock.

## 7b. Tools this cert added (all persisted in the repo)

| Tool | What it does | Re-run when |
|---|---|---|
| `SAPC03/merge_research.mjs` | Folds per-domain research into `theory.md` + `bank.json` with stable ids | a new research batch lands |
| `SAPC03/merge_prereqs.mjs` | Folds the three prerequisite layers into `prereqs/PREREQS.md` + `questions.json` | a prerequisite layer is added |
| `SAPC03/verify_quotes.mjs` | Re-fetches every cited page and re-checks the quoted sentence | after any bank edit; `--demote` makes misses study-only |
| `engine/scripts/skillbuilder_capture.mjs` | Opens a visible Chrome, waits for the learner to sign in, captures the plans to `research/skillbuilder-plan.md` | the plans change, or a new plan is assigned |

The capture tool never sees a password: it waits for a real session cookie in a dedicated
profile (`~/.cache/cert-coach-sb-profile`). Delete that folder to drop the cached session.

## 8. How to resume

**From a terminal, one command** (loads the coach extension and tells the agent to start
this cert, which makes it read this file, the glossary, and `cert_status` first):

```powershell
.\Start-Study.ps1 -Cert SAPC03
```

Then type `quiz me` (one question at a time), `where am I weak`, or `teach me <topic>`.
Use `.\Start-Study.ps1 -Resume` to continue the previous session instead of starting one.

**Inside an already-running session:**

```
cert_status cert=SAPC03          # what state you are in
cert_ask  cert=SAPC03 mode=drill # clear the items due today
```

**In the browser, the Plan tab** shows the material that used to be file-only:
study path, this context file, the glossary, the 16 prerequisite readings, the theory,
the captured Skill Builder plan and its module map, the in-scope services checklist and
the labs. It renders the exact files on disk, served from a fixed allowlist
(`DOC_FILES` in `web/server/http.mjs`) — an unknown path is a 404, so nothing outside
the cert folder is reachable.

**Browser instead** (reading and practice, not quizzing):
`powershell -File .\Start-CertCoach.ps1 -Cert SAPC03`. The web console's chat is read-only
and cannot ask/grad a question; also, while a console is running for this workspace,
`cert_ask` in the terminal refuses (one grading surface at a time).

Read order for a new session: `GLOSSARY.md` → this file → `STUDY_PATH.md` →
`prereqs/PREREQS.md` (section 1).
