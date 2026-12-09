# Explanation style — structured blocks

Every `explanation` in a `bank.json` uses this fixed plain-text template so the
learner can see the **discriminator** and **per-distractor** reasons without
re-mapping letters. Renderers display it with `white-space: pre-wrap`, so real
newlines are respected. **No markdown** (`**`, `#`, backticks) — it renders as
literal text.

## Template

```
Answer: (B) <full text of the correct option>
        [multi-select → "Answers: (B) <text>; (D) <text>"]

The tell: "<quote or close paraphrase of the deciding phrase in the stem>" → <what it implies for picking the answer>

Why the others are wrong:
  (A) <2-4 word label of the option> — <one line: why it is wrong>
  (C) <label> — <why wrong>
  (D) <label> — <why wrong>

Rule to remember: <the transferable test for this family of questions>
```

## Rules

1. **Never change the answer.** The answer is doc-verified; the explanation only
   explains it.
2. **Restate the correct option's text** after the letter — the learner must not
   need to scroll back to remember what B was.
3. **One line per wrong option**, each starting with its own short label so the
   letter is never the only identifier. For multi-select, list every option and
   mark the correct ones `— CORRECT`.
4. **The tell** must quote (or closely paraphrase) the deciding phrase from the
   stem, then say what it implies.
5. **Rule to remember** is the reusable test ("if the stem says X, pick Y"). OMIT
   the whole line for a one-off fact with no transferable rule.
6. Keep it tight: 1-2 sentences for The tell, one line per option.
7. Be accurate — check docs (web) when unsure. Never invent options.
8. **Phrase positively; never assert the wrong idea.** Do not present the misconception as a flat statement (a "trap" line, e.g. "read replica = failover") — a wrong idea stated plainly reads as the fact. Give the `Rule to remember` in the form to follow ("Multi-AZ = failover without reads"), and let the distractor lines carry what is wrong. This applies to coaching chat and lesson text too, not only the `explanation` field.

## Example (AWSCORE q_6689a6da)

```
Answer: (B) The AWS account root user

The tell: "exists from the moment you create an AWS account" + "complete access" + "use only for tasks that require it" → only the root user is created with the account and cannot be permission-restricted.

Why the others are wrong:
  (A) IAM role — assumable for temporary credentials, not a standing sign-in identity.
  (C) IAM user — created later by an administrator, with permissions limited by policy.
  (D) IAM group — a collection of users used to assign permissions; it cannot sign in.

Rule to remember: root only for root-only tasks (close the account, change the support plan, create the Organization); everything else → an IAM identity.
```

## Pipeline (repeatable, one cert at a time)

```bash
# 1. draft: rewrite every verified+gradeable item that is NOT yet in this style.
#    Runs on the MSI's local model by default (SOUL, "Background and bulk work"):
node engine/tools/authoring/rewrite_explanations.mjs <CERT>            # all eligible items
node engine/tools/authoring/rewrite_explanations.mjs <CERT> --limit 8  # pilot first
node engine/tools/authoring/rewrite_explanations.mjs <CERT> --dry-run  # print one prompt

#    Output: <CERT>/explanations/draft-explanations-<date>.json (origen: ai).
#    Every reply is structure-gated: the Answer line must match the recorded key,
#    the wrong-option lines must cover exactly the wrong options and never name a
#    correct one, no markdown. Rejected items carry their `error` for a retry:
node engine/tools/authoring/rewrite_explanations.mjs <CERT> --only-missing

# 2. merge valid rewrites into bank.json (only the `explanation` field; idempotent)
node engine/tools/authoring/apply_explanations.mjs <CERT>              # --dry-run to report only

# 3. verify + rebuild the shareable files
node engine/scripts/validate.mjs <CERT>
node engine/scripts/build_coach.mjs <CERT> dist
```

The prompt hands the model the item's current `explanation` so the rewrite preserves
its accurate detail; the recorded `answer` is given and is never the model's to
change. `apply_explanations` is idempotent.
