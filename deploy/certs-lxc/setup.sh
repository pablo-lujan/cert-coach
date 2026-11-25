#!/bin/bash
# Provision CT 202 ("certs", 192.168.1.35) as the cert-coach server box. Idempotent.
# Run as root INSIDE the container; the repo is expected at /opt/cert-coach already.
#   see deploy/certs-lxc/README.md for the create command and the sync-from-pi-vault step
set -euo pipefail

echo "== host: $(hostname)  $(/usr/local/bin/node -v 2>/dev/null || echo 'no node yet')"

# --- node 22 (Debian's 20 is not enough: jsdom's undici needs zlib.createZstdDecompress) ---
if ! /usr/local/bin/node -v >/dev/null 2>&1 || [ "$(/usr/local/bin/node -v | cut -c2-3)" -lt 22 ]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates gnupg git xz-utils rsync >/dev/null
  F=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | awk '/linux-x64.tar.xz$/{print $2}')
  echo "installing $F"
  mkdir -p /opt/node
  curl -fsSL "https://nodejs.org/dist/latest-v22.x/$F" | tar -xJ -C /opt/node --strip-components=1
  for b in node npm npx; do ln -sf /opt/node/bin/$b /usr/local/bin/$b; done
fi
/usr/local/bin/node -v

# --- service user -------------------------------------------------------
id -u cert >/dev/null 2>&1 || useradd -r -m -d /var/lib/cert-coach -s /usr/sbin/nologin cert

# --- locale (silences perl/apt warnings) --------------------------------
if ! locale -a 2>/dev/null | grep -qi 'en_US.utf8'; then
  grep -q '^en_US.UTF-8 UTF-8' /etc/locale.gen || echo 'en_US.UTF-8 UTF-8' >> /etc/locale.gen
  locale-gen >/dev/null 2>&1 || true
fi

# --- the console door token --------------------------------------------
mkdir -p /etc/cert-coach
if [ ! -s /etc/cert-coach/web.env ]; then
  TOKEN=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
  {
    echo "# cert-coach web console — environment for cert-coach-web.service"
    echo "# Open https://certs.pablolujan.com/?token=<value> once; it sets a cookie."
    echo "CERT_COACH_TOKEN=$TOKEN"
  } > /etc/cert-coach/web.env
  chmod 600 /etc/cert-coach/web.env
fi

# --- repo + unit --------------------------------------------------------
chown -R cert:cert /opt/cert-coach
mkdir -p /var/lib/cert-coach && chown cert:cert /var/lib/cert-coach
HERE=$(cd "$(dirname "$0")" && pwd)
install -m 0644 "$HERE/cert-coach-web.service" /etc/systemd/system/cert-coach-web.service
systemctl daemon-reload
systemctl enable cert-coach-web.service >/dev/null 2>&1 || true
systemctl restart cert-coach-web.service
sleep 4
echo "== unit: $(systemctl is-active cert-coach-web.service) / $(systemctl is-enabled cert-coach-web.service)"
curl -s -o /dev/null -w '  GET / -> %{http_code} (401 = token gate alive)\n' http://127.0.0.1:8920/ || true
echo "== token: $(sed -n 's/^CERT_COACH_TOKEN=//p' /etc/cert-coach/web.env)"

# --- the nightly browser-spec run (the reason this box exists) -----------
# The specs need Chrome + Playwright, which live only here; the timer leaves a
# verdict at /var/lib/cert-coach/e2e-last.json every night at 07:00 UTC.
install -m 0700 "$HERE/e2e-suite.sh" /root/e2e-suite.sh
install -m 0644 "$HERE/cert-coach-e2e.service" "$HERE/cert-coach-e2e.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now cert-coach-e2e.timer >/dev/null 2>&1 || true
echo "== e2e timer: $(systemctl is-enabled cert-coach-e2e.timer 2>/dev/null)"
systemctl list-timers cert-coach-e2e.timer --no-pager | sed -n 2p
