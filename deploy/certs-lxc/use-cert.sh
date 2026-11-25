#!/bin/bash
# Which certification the box's single console serves.
#
# One console per workspace: the server refuses to start while another instance holds
# <workspace>/.cert-coach/web.lock ("The web console is already running (pid …). Close it
# first."). So this stops the current instance before starting the new one, and the port
# stays 8920 — the Cloudflare tunnel target never has to move.
#
#   usage:  use-cert.sh <CERT>        e.g.  use-cert.sh AWSCORE   ·  use-cert.sh DATABRICKSDA
set -euo pipefail

CERT="${1:?usage: use-cert.sh <CERT>}"
[ -d "/opt/cert-coach/$CERT" ] || { echo "no such cert workspace: /opt/cert-coach/$CERT" >&2; exit 1; }

if [ ! -s "/etc/cert-coach/$CERT.env" ]; then
  T=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
  printf 'CERT_COACH_TOKEN=%s\n' "$T" > "/etc/cert-coach/$CERT.env"
  chmod 600 "/etc/cert-coach/$CERT.env"
  echo "created /etc/cert-coach/$CERT.env"
fi

CUR=$(systemctl list-units --type=service --plain --no-legend 'cert-coach-web@*' 2>/dev/null \
      | sed -n 's/^cert-coach-web@\(.*\)\.service.*/\1/p' | head -1)
if [ -n "$CUR" ] && [ "$CUR" != "$CERT" ]; then
  systemctl disable --now "cert-coach-web@$CUR.service" >/dev/null
fi

systemctl enable --now "cert-coach-web@$CERT.service" >/dev/null
sleep 3

echo "serving $CERT: $(systemctl is-active cert-coach-web@$CERT.service)"
echo "door token:  $(sed -n 's/^CERT_COACH_TOKEN=//p' "/etc/cert-coach/$CERT.env")"
curl -s -o /dev/null -w 'local door:   %{http_code} (401 = healthy)\n' http://127.0.0.1:8920/
