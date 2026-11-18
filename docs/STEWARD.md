# Steward — Tier 1 specification

**Purpose.** Keep this repository legible and non-regressing for the next internal
user: a colleague who has never seen the code and must reach a working study
session without an API key.

**Oracle: none.** The other agents check themselves against something external —
`cert_sim` against latent ground truth it defines, the verifier against official
documentation. The steward has no external truth, so it may not *judge quality*.
It may only:

1. **detect regressions** against a frozen, human-approved baseline (a ratchet),
2. **state the worst unaddressed issue** every run (a mandatory negative),
3. **propose** borrowed practices with a named comparable system (§6).

Anything that reads like taste is out of scope until Tier 2.

---

## 1. Tiers and cadence

| Tier | Nature | Oracle | Runs | Blocks |
|---|---|---|---|---|
| **T1** (this spec) | deterministic checks | the code itself | every `npm test` | **yes** |
| T2 | rubric-judged prose | a versioned T2 rubric (planned, not built) | weekly / pre-release | no |
| T3 | architectural | you | milestone | no |

The ratio matters: make as much as possible a rule with a threshold, so the
judgement residue is small. A 100%-vibes reviewer is unauditable; an 80%-rule
reviewer is reviewable line by line.

---

## 2. T1 checks

Every check produces `{id, file, line?, message, severity, fix}`. Severity is
`regression` (blocks) or `note` (reported, never blocks).

| id | Rule | Threshold | Rationale |
|---|---|---|---|
| `purpose` | first 25 lines contain a purpose sentence | required for non-test scripts | if it can't be stated, the author didn't know it |
| `size` | file length | note >250, regression >400 | legibility scales with size |
| `fn-size` | longest function | note >40, regression >60 | same |
| `orphan` | inbound references (scripts + json + md) | regression at 0 | dead code is the worst reading tax |
| `index` | `docs/SCRIPTS.md` matches regenerated output | regression on drift | a lying map is worse than none |
| `exec-class` | file's class matches its own declaration | regression on mismatch | a reader must know if output is reproducible |
| `spawn` | scripts under `engine/` must not spawn a model | regression if they do | keeps the deterministic core auditable |
| `paths` | no absolute machine paths in shipped files | regression | breaks the colleague's install |
| `secrets` | no `sk-…`-shaped strings outside config | regression | leak prevention |
| `docs-drift` | generated STATUS blocks match bank/dag (regression) · paths named in docs exist (note) | blocks on a stale count | prose drifts silently |

Tests are exempt from `purpose` only. Nothing is exempt from `secrets` or `paths`.

## 3. Baseline and ledger

```
steward/baseline.json   frozen accepted findings: {id: count} per file, plus seed commit/date
steward/ledger.jsonl    append-only: {at, id, file, message, disposition, by, why}
```

- First run with `--seed` freezes today's state. Without a seed the tool refuses
  to report (an unseeded ratchet reports the whole backlog as regressions).
- Reports are **deltas**: new findings, or counts that worsened since baseline.
- Dispositions: `accepted` | `wontfix` | `fixed`. `wontfix` is never re-reported.

## 4. Mandatory negative (agreed 2026-10-26)

Every run must emit, even when nothing regressed:

- **the single worst unaddressed item** (`accepted` and `wontfix` excluded), and
- **what was not checked**, generated from the check list actually executed.

Silence is not approval. A report that says nothing must say *"nothing found in
these N checks"*, or it is indistinguishable from "I did not look".

## 5. Canaries (agreed 2026-10-26)

A `canaries.json` (planned) would list planted, clearly-marked defects (a dead export, an
over-long function, a doc-code mismatch). After each run the steward asserts each
canary **was** flagged.

- A missed canary makes the run **invalid**, not clean.
- Canaries never count toward the baseline.
- This is the same principle as the verifier's planted wrong answers: you cannot
  trust a detector you never tested with something it must find.

## 6. Research-and-propose mode

Separate subcommand, never in the blocking path.

A proposal must contain: the practice, a **named comparable system** that does it,
the smallest adoption step, the cost in hours, and what it would break. Proposals
land in the ledger as `proposed` and are triaged like findings. No proposal may
be auto-applied.

## 7. Triage gate (agreed 2026-10-26)

Open `accepted` items are capped at **5**. At the cap the steward stops accepting
new findings and prints only the triage demand: *resolve or `wontfix` one first.*
Without this the ledger becomes a guilt pile that everyone learns to ignore.

## 8. Deletion mandate (agreed 2026-10-26)

The steward may propose deleting anything, **including itself**, with the same
evidence bar as a proposal. Only the human executes. It may never delete: its own
ledger, the canaries, or this spec.

## 9. Non-goals

- Editing code (it reports and proposes; humans change files).
- Judging certification content (that is the verifier's job, with a real oracle).
- Architecture decisions (T3, human).
- Repeating `wontfix` items.
- Judging its own output — CI runs T1, you review the rubric, the ledger records
  dispositions.

## 10. Current status — implemented 2026-10-26

| Piece | State |
|---|---|
| `engine/scripts/steward.mjs` | **done** — 9 checks: `index`, `paths`, `secrets`, `docs-drift`, `purpose`, `size`, `fn-size`, `orphan`, `spawn` |
| `--fast` subset in `npm test` | **done** — `index`, `paths`, `secrets`, `docs-drift` (cheap and unambiguous) |
| `npm run steward` | **done** — full T1 |
| `--seed` baseline | **done** — `steward/baseline.json`, 51 findings / 40 keys |
| Ledger + dispositions | **read** only — `steward/ledger.jsonl` is honoured; no writer yet |
| Mandatory negative | **done** — "Worst unaddressed" printed every run |
| Triage cap (5 accepted) | **done** — prints the demand and names the open items |
| Canaries | **done as a fixture self-test** (`--selftest`) instead of planted files, so a repo about legibility does not host deliberately bad code |
| `docs/SCRIPTS.md` | **done** — generated, `--check` for drift (first T1 rule) |
| T2 / T3 | not started (by agreement: after the sim) |

### Usage

```bash
npm test                      # unit tests + steward --fast (index, paths, secrets)
npm run steward               # full T1
npm run steward -- --seed     # freeze today's state as the accepted baseline
npm run steward -- --selftest # prove every detector fires on a planted defect
npm run index                 # regenerate docs/SCRIPTS.md
```

### Bugs this found while being built

1. The generated index **counted itself as a reference**, so every file looked
   referenced and the output flipped on each regeneration. Excluded it; 4 real
   orphans appeared (including `reset_progress.mjs`, which nothing mentioned).
2. The baseline file landed in the *reference corpus* for the orphan check, so the
   audit was feeding on its own output. `steward/` is now excluded from the scan.
3. The Windows-path detector was written as an over-escaped regex and silently
   matched nothing — found by deliberately introducing a violation and watching the
   run pass. It is now plain substring matching.

That third one is the argument for `--selftest` in one sentence: **a detector that
has never been shown to fire is a detector you do not have.**
