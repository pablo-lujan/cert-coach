# Working from two machines

The owner studies on one machine at a time, and this repo is the transport between them.
So `*/progress.json` (attempts, boxes, due dates, readiness) and `*/study_log.md` (the
append-only session record) are **tracked** as of 2026-11-19.

`.cert-coach/` is deliberately **not** tracked: it holds the console's lock file, and a
lock carrying a dead pid from the other machine refuses every session here.

## The rule

**Pull before you study. Push after.**

```bash
git pull --rebase                     # before the first session of the day
# ... study ...
git add <the exact paths you changed> # never `git add -A` / `git add .`
git commit -m "study: <CERT> <node>" && git push
```

Stage **only the paths you changed** — pass them to `git add` explicitly, never `git add -A`.
A wildcard add sweeps in whatever else is dirty at that moment, including files another
agent or session is mid-way through; naming your paths keeps your commit to your work.

Skip the pull and you study from stale boxes, then overwrite the other machine's work —
the one failure this arrangement can produce. Skip the push and the other machine starts
from the state you left behind.

## Why one writer at a time is the whole safety argument

`progress.json` has exactly one owner: the console's `StudyLoop`. Two machines writing it
at once means divergent boxes and a merge conflict on the very file the study loop reads
at startup. One at a time — which is what the owner does — removes the problem entirely.

## What travels, and what does not

| Path | Travels? | Why |
|---|---|---|
| `*/bank.json`, `*/dag.json`, `*/theory.md`, `*/cert_meta.json` | yes | the cert workspaces |
| `*/progress.json`, `*/study_log.md` | yes | your study state |
| `*/raw/`, `SAPC03/research/` | yes | source dumps and course material |
| `.cert-coach/` | **no** | console lock and machine-local run state |
| `node_modules/`, `dist/`, `*.bak-*`, `backups/`, `*.zip` | **no** | regenerable or local-only |

## If a session is refused by a lock

The console writes `.cert-coach/web.lock` and blocks practice while one is present. A lock
whose `pid` is not running is stale — the process died without cleaning up:

```bash
cat .cert-coach/web.lock                  # note the pid
tasklist //FI "PID eq <pid>"              # empty output = dead
rm .cert-coach/web.lock                   # then restart the console
```

Seen on 2026-11-19: `pid 3444`, runId `fd87c6a8-…`, dead since its process exited 0. It was
holding port 5612 and refusing the AWSCORE workspace.

## Undoing the mirror

`git show 07c268a:.gitignore` is the pre-mirror ignore file (the fences for `*/raw/`,
`SAPC03/research/slides/`, `SAPC03/research/udemy/` and the scratch dumps). Restoring it
stops *future* tracking; the objects already pushed stay in history — git history is
append-only, so removing them needs a rewrite plus a force-push.
