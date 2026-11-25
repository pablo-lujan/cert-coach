#!/bin/bash
# Nightly browser-spec run for the cert-coach console (CT 202).
#
# Why a timer and not a git pre-push hook: the browser specs need Chrome + Playwright,
# which exist only on this box. A hook on pi-vault or on the Windows machine cannot
# run them. Here they run unattended and leave a machine-readable verdict, so a spec
# that rots between sessions is found the next morning instead of the next time someone
# edits it.
#
#   /var/lib/cert-coach/e2e-last.json    the newest verdict (exit code + counts)
#   /var/lib/cert-coach/e2e-<date>.log   that day's full Playwright output
#
# It never touches git state and never edits the repo.
# Undo: systemctl disable --now cert-coach-e2e.timer && rm /root/e2e-suite.sh
set -uo pipefail

REPO=/opt/cert-coach
OUT=/var/lib/cert-coach
KEEP_DAYS=14
cd "$REPO" || { echo "no repo at $REPO" >&2; exit 3; }

mkdir -p "$OUT"
LOG="$OUT/e2e-$(date -u +%F).log"

# root's browsers (Chrome 158 + Playwright chromium) were installed under HOME=/root;
# the box has no other usable HOME for npx.
HOME=/root /usr/local/bin/npx playwright test --config web/playwright.config.mjs >"$LOG" 2>&1
rc=$?

count() { grep -oE "[0-9]+ $1" "$LOG" | tail -1 | awk '{print $1}'; }
passed=$(count passed); failed=$(count failed); skipped=$(count skipped)
[ -n "$passed" ]  || passed=0
[ -n "$failed" ]  || failed=0
[ -n "$skipped" ] || skipped=0
verdict=$([ "$rc" -eq 0 ] && echo PASS || echo FAIL)

printf '{"at":"%s","verdict":"%s","exit":%d,"passed":%s,"failed":%s,"skipped":%s,"log":"%s"}\n' \
  "$(date -u +%FT%TZ)" "$verdict" "$rc" "$passed" "$failed" "$skipped" "$LOG" > "$OUT/e2e-last.json"

find "$OUT" -name 'e2e-*.log' -mtime +"$KEEP_DAYS" -delete 2>/dev/null || true

echo "cert-coach-e2e: $verdict (exit $rc) — passed $passed, failed $failed, skipped $skipped"
