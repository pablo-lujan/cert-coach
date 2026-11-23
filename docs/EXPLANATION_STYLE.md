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
# 1. split the cert's verified+gradeable items into groups (~25-35 each)
node tmp/mkexp.mjs <CERT> [perGroup]        # writes tmp/expin/<CERT>_gN.txt

# 2. author (subagent per group; each reads one expin file, writes one expout file)
#    output: tmp/expout/<CERT>_gN.json  = [{"id":"q_...","explanation":"..."}]

# 3. merge + apply to bank.json (only sets items that are in the merged map)
node tmp/applyexp.mjs <CERT>

# 4. verify + rebuild the shareable files
node engine/scripts/validate.mjs <CERT>
node engine/scripts/build_coach.mjs <CERT> dist
```

`tmp/expin/*.txt` includes each item's current `EXISTING:` explanation so the
rewrite preserves accurate detail. `applyexp` is idempotent.
