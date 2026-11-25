#!/bin/bash
# Attach a Cloudflare tunnel to CT 202 ("certs", 192.168.1.35).
#
#   usage:  attach-tunnel.sh <tunnel-token>
#
# The token comes from the Cloudflare dashboard, where the tunnel is created:
#   Zero Trust -> Networks -> Tunnels -> Create a tunnel (name it `certs`)
#   -> copy the connector token -> add a Public hostname:
#        certs.pablolujan.com  ->  HTTP  ->  localhost:8920
# A token-run tunnel takes its ingress rules from the dashboard, so nothing about
# the routing lives on this box: this script installs the token and starts the
# connector, then proves the public URL answers.
#
# Undo:  systemctl disable --now cloudflared && rm -f /etc/cloudflared/tunnel.env
set -euo pipefail

TOKEN="${1:?usage: attach-tunnel.sh <tunnel-token>}"
[ "$(id -u)" = "0" ] || { echo "run as root" >&2; exit 1; }

mkdir -p /etc/cloudflared
umask 077
printf 'CLOUDFLARED_TOKEN=%s\n' "$TOKEN" > /etc/cloudflared/tunnel.env

cat > /etc/systemd/system/cloudflared.service <<'UNIT'
[Unit]
Description=cloudflared (certs.pablolujan.com -> local cert-coach console)
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
TimeoutStartSec=15
EnvironmentFile=/etc/cloudflared/tunnel.env
ExecStart=/usr/bin/cloudflared --no-autoupdate tunnel run --token ${CLOUDFLARED_TOKEN}
Restart=on-failure
RestartSec=5s

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now cloudflared.service
sleep 6
echo "== cloudflared: $(systemctl is-active cloudflared.service) / $(systemctl is-enabled cloudflared.service)"
journalctl -u cloudflared -n 14 --no-pager | sed 's/[A-Za-z0-9_-]\{40,\}/<token-looking-value>/g'
echo
echo "== from here (expect 200 or 401, never 000):"
curl -s -o /dev/null -w '  https://certs.pablolujan.com/ -> %{http_code}\n' --max-time 15 https://certs.pablolujan.com/ || true
