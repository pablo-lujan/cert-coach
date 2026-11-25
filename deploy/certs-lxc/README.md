# CT 202 — `certs` (the cert-coach server box)

**What it is:** a dedicated unprivileged LXC on `pve` that runs the cert-coach web console,
the browser (Playwright) test suite, and — once a Cloudflare tunnel is attached — the public
door `certs.pablolujan.com`. It exists so the heavy, browser-shaped work does not run on
`pi-vault` (CT 200), which carries the Hermes gateway and the study loop.

Measured 2026-11-25. Re-measure with the commands in each row, not from this prose.

| | |
|---|---|
| Hypervisor | `pve` (192.168.1.10), Proxmox 8.4.20 |
| Guest | CT **202**, hostname `certs`, unprivileged, `onboot=1`, 3 cores / 4 GB / 24 GB on `local-lvm` |
| Address | **192.168.1.35/24**, gw 192.168.1.1 (`bridge=vmbr0`) — `.35`/`.36` were probed free before the create |
| OS | Debian 13 (trixie), template `debian-13-standard_13.1-2_amd64.tar.zst` |
| Node | **22.23.5** at `/usr/local/bin/node` (official tarball in `/opt/node`; Debian's node 20 was present and is NOT enough — jsdom's bundled undici needs `zlib.createZstdDecompress`, Node ≥ 22.15) |
| Repo | `/opt/cert-coach` (copied from `pi-vault`, **without** `*/raw/`, `*/research/`, `node_modules`, `dist`, `.git`, `webcache`, `*/legacy/`, `*/incoming/`) |
| Service user | `cert` (system, nologin) |
| Console | unit `cert-coach-web.service` — `active`, `enabled`, port **8920**, `--cert DATABRICKSDA --host 0.0.0.0`, token from `/etc/cert-coach/web.env` |
| Browser | Google Chrome 158 + Playwright chromium (`npx playwright install --with-deps chromium`, `npx playwright install chrome`) |
| Tunnel | `cloudflared` 2026.11.2 installed; **not attached — waiting for the Cloudflare credential** (see below) |

## Commands

```bash
# reach it
ssh pve 'pct exec 202 -- systemctl status cert-coach-web --no-pager'
curl -s -o /dev/null -w '%{http_code}\n' http://192.168.1.35:8920/        # 401 = the token gate is alive
ssh pve 'pct exec 202 -- cat /etc/cert-coach/web.env'                      # the door token

# the browser suite (the reason this box exists)
ssh pve 'pct exec 202 -- bash -lc "cd /opt/cert-coach && HOME=/root npm run test:e2e:playwright"'
#   measured 2026-11-25: 24 passed · 4 failed · 1 skipped (the 4 still click the pre-Map UI)

# the unit suite — run it SERIALLY on this box
ssh pve 'pct exec 202 -- bash -c "cd /opt/cert-coach && HOME=/root /usr/local/bin/node --test --test-concurrency=1 \$(ls tests/*.test.mjs)"'
#   measured: serial = 199 pass / 0 fail; the parallel runner on 3 cores flakes (6 files
#   reported not-ok, 171/177) — a resource collision in the runner, not a code failure.
#   CPU was the constraint, not RAM (free showed ~4 GB available during the run).

# re-sync the repo from pi-vault (raw dumps stay behind on purpose)
tar czf /tmp/cc.tgz --exclude=raw --exclude=research --exclude=node_modules --exclude=dist \
  --exclude=.git --exclude=webcache --exclude=legacy --exclude=incoming -C /home/pi-vault/cert-coach .
scp /tmp/cc.tgz pve:/tmp/ && ssh pve 'pct push 202 /tmp/cc.tgz /tmp/cc.tgz && pct exec 202 -- bash -c "tar xzf /tmp/cc.tgz -C /opt/cert-coach && rm /tmp/cc.tgz && chown -R cert:cert /opt/cert-coach"'
```

## The tunnel (the one step that needs a human)

The estate's Cloudflare runs a **token-run tunnel** on CT 131 (`/etc/cloudflared/tunnel.env`), and no
Cloudflare API token or `cert.pem` exists on any node — so a new tunnel cannot be created from here.
Two ways to finish, both one paste:

1. **Dashboard (recommended, least privilege).** Zero Trust → Networks → Tunnels → *Create a tunnel*
   (name it `certs`) → copy the connector token → add a **Public hostname**:
   `certs.pablolujan.com` → `HTTP` → `localhost:8920`. Then, on `pve`:
   `pct exec 202 -- /root/attach-tunnel.sh <token>` — it writes `/etc/cloudflared/tunnel.env`, installs a
   `cloudflared.service`, starts it, and curls the public URL.
2. **API token.** A token with *Account → Cloudflare Tunnel: Edit* and *Zone pablolujan.com → DNS: Edit*
   lets the agent create the tunnel, the DNS record and the service unattended.

Until then, `certs.pablolujan.com` still resolves to `192.168.1.12` (the `proxy` CT, DNS-only) — that
record must be replaced by the tunnel's CNAME. The console is reachable on the LAN at
`http://192.168.1.35:8920/?token=<token>` today.

## The CSRF check had to learn https

`web/server/auth.mjs` refused every POST whose `Origin` was not `http:` — correct for the LAN, fatal
behind a tunnel, where TLS ends at Cloudflare and the browser's `Origin` is `https://certs.pablolujan.com`.
The check now accepts `http` and `https` and still requires the origin host to equal the request `Host`
(a foreign https host is refused). Tests: `tests/web.test.mjs` — same-host https allowed, foreign https
refused, foreign scheme refused. That fix is what makes the public console writable at all.

## Undo

```bash
ssh pve 'pct stop 202 && pct destroy 202'          # the whole box, gone
ssh pve 'pct exec 202 -- systemctl disable --now cloudflared'   # tunnel only
```

Nothing on `pi-vault` or the other guests was changed; the only repo change is the origin-check fix.
