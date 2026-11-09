# AWS-CORE — where this course stands, and why it exists

Handoff for any new session. Codes are decoded in `GLOSSARY.md`.

Last updated: 2026-11-06.

---

## 1. What this workspace is

**An internal course, not an AWS certification.** It holds the Practitioner (CLF-C02) and
Associate (SAA-C03) body of knowledge that every AWS *Professional* exam assumes as given.
It exists because the learner preparing SAP-C03 had **no prior AWS certifications** and
had only deployed web pages with EC2, S3 and VPC — so Professional-level questions read as
guesses rather than decisions.

## 2. Who the learner is

- No prior AWS certs. Hands-on experience limited to EC2, S3, VPC.
- Studying this course **first**, by his own assessment it is going well.
- The SAP-C03 workspace stays blueprint-pure and waits; this course is Phase 0 of
  `SAPC03/STUDY_PATH.md`.

## 3. Where it stands

| | Value |
|---|---|
| Nodes | **21** (cloud fundamentals 7, core building blocks 7, design patterns 7) |
| Questions | **63**, every answer confirmed against an official AWS page with a quoted sentence (63/63 quotes re-verified by fetching the cited page) |
| Domains | 33 / 33 / 34 % — **our** weighting, not AWS's (see `cert_meta.notes`) |
| Pass threshold | 70/100 — a *study* threshold, not an AWS score |
| Progress | clean |

## 4. Decisions taken (do not re-litigate)

1. **Separate workspace, not files inside SAP-C03.** `validate.mjs` requires every domain
   weight > 0 summing to 1.0, so a foundations domain inside the Professional blueprint
   would fail validation or corrupt its readiness score. A workspace also gets its own
   spaced repetition and is reusable by anyone else lacking the Associate layer.
2. **Weights are ours and labelled as ours.** There is no official blueprint for this
   material; `cert_meta.notes` says so in plain words.
3. **Everything is doc-sourced.** Each section cites an official page; each question
   carries a verbatim `doc_quote`. Nothing was written from memory.
4. **Generated, not hand-assembled.** `AWSCORE/build_course.mjs` builds `cert_meta.json`,
   `dag.json`, `theory.md`, `bank.json` and seeds `progress.json` from `AWSCORE/source/`
   (three researched layers). Re-run it after editing the source files.

## 5. How to study it

1. Read a section in `theory.md` (2–3 minutes).
2. Answer its three questions — `cert_ask mode=practice node=<id>` in the terminal, or the
   Study card in the browser.
3. Say the section's **Trap** out loud. If you cannot, the section is not done.
4. Order: `p0_*` → `p1_*` → `p2_*`. Within a layer the nodes chain by `deps`.

## 6. Consoles

```powershell
.\Start-CertCoach.ps1 -Cert AWSCORE -Port 5603    # browser
.\Start-Study.ps1   -Cert AWSCORE                 # terminal (teaches + quizzes)
```

The browser console opens directly on a question, hides the teaching chat and Logs tab by
default (`-WithChat` / `-WithLogs` to opt in), and keeps the Exam tab shut until 80%
coverage — a rehearsal score on an unseen bank is noise.

## 6b. Breadth added 2026-11-09

Five sections were appended after the learner compared the course to a Practitioner
study guide he owns (two PDFs in `raw/`, third-party CLF-C02 notes — used **only** as a
topic list; every fact was re-sourced from official docs):

| Section | Covers |
|---|---|
| `p0_7` edge and global services | Route 53, CloudFront, Global Accelerator, Outposts, Local Zones, Wavelength |
| `p1_6` analytics and ML | Glue, Athena, EMR, Redshift, QuickSight (now Amazon Quick), SageMaker AI, Bedrock |
| `p1_7` migration tooling | Snow family, Storage Gateway, DataSync, DMS/SCT, Transform MGN, Migration Evaluator |
| `p2_6` governance and support | Control Tower, Service Catalog, Trusted Advisor, Health Dashboard, Config, Compute Optimizer, Fault Injection, Marketplace, Support plans |
| `p2_7` advanced identity | Directory Service, Verified Permissions, IAM Identity Center, Cognito, RAM |

Renames and retirements found while verifying, and stated in the text: Snowball Edge is
closed to new customers (Data Transfer Terminal is the successor), QuickSight became
Amazon Quick, SageMaker became SageMaker AI, Application Migration Service became AWS
Transform MGN, and the Support plan line-up changes on 2027-01-01.

## 7. Open items

- `study_log.md` is created on the first answer.
- No multiple-response items: all 48 are single-answer, 4-option.
- The course does not cover: Service Catalog, Verified Permissions, Well-Architected
  review tooling — none are needed for the Professional exams' prerequisite layer.
