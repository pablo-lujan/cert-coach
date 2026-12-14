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
| Console | template unit `cert-coach-web@<CERT>` — **one instance at a time**; shipping as `@DATABRICKSDA`, `active` + `enabled`, port **8920**, token from `/etc/cert-coach/<CERT>.env` |
| One console per workspace | `<workspace>/.cert-coach/web.lock`. A second instance refuses to start (*"The web console is already running (pid …). Close it first."*) — measured 2026-11-25 — so a different cert means **switch** (`use-cert.sh`), not add |
| Browser | Google Chrome 158 + Playwright chromium (`npx playwright install --with-deps chromium`, `npx playwright install chrome`) |
| Tunnel | `cloudflared` 2026.11.2 installed; **not attached — waiting for the Cloudflare credential** (see below) |

## Commands

```bash
# reach it
ssh pve 'pct exec 202 -- systemctl status cert-coach-web@DATABRICKSDA --no-pager'
curl -s -o /dev/null -w '%{http_code}\n' http://192.168.1.35:8920/        # 401 = the token gate is alive
ssh pve 'pct exec 202 -- cat /etc/cert-coach/DATABRICKSDA.env'            # the door token
# serve another cert (stops the current one first — the workspace holds one console, port stays 8920)
ssh pve 'pct exec 202 -- /root/use-cert.sh AWSCORE'

# the browser suite (the reason this box exists)
ssh pve 'pct exec 202 -- bash -lc "cd /opt/cert-coach && HOME=/root npm run test:e2e:playwright"'
#   measured 2026-11-25: 24 passed · 4 failed · 1 skipped (the 4 still click the pre-Map UI)

# the unit suite — run it SERIALLY on this box
ssh pve 'pct exec 202 -- bash -c "cd /opt/cert-coach && HOME=/root /usr/local/bin/node --test --test-concurrency=1 \$(ls tests/*.test.mjs)"'
#   measured: serial = 199 pass / 0 fail; the parallel runner on 3 cores flakes (6 files
#   reported not-ok, 171/177) — a resource collision in the runner, not a code failure.
#   CPU was the constraint, not RAM (free showed ~4 GB available during the run).

# re-sync the repo from pi-vault (raw dumps stay behind on purpose; .cert-coach holds the
# box's own console/loop state — exclude it so a sync never clobbers which cert it serves)
tar czf /tmp/cc.tgz --exclude=raw --exclude=research --exclude=node_modules --exclude=dist \
  --exclude=.git --exclude=webcache --exclude=legacy --exclude=incoming --exclude=.cert-coach -C /home/pi-vault/cert-coach .
scp /tmp/cc.tgz pve:/tmp/ && ssh pve 'pct push 202 /tmp/cc.tgz /tmp/cc.tgz && pct exec 202 -- bash -c "tar xzf /tmp/cc.tgz -C /opt/cert-coach && rm /tmp/cc.tgz && chown -R cert:cert /opt/cert-coach"'
```

**The trailing `chown` is not optional — it is the whole line.** `tar` carries the *creating*
user's numeric uid/gid, and the tarball is made on `pi-vault` as `1001:1002`; extracted as root
inside CT 202, every file comes out owned by a uid **that does not exist there**. The unit runs as
`cert` = `999:991`, so anything left at `1001:1002` is read-only to the console. Measured twice:

- **2026-12-08** — `/opt/cert-coach/.cert-coach/` at `1001:1002` → the service could not create its
  lock and looped **2 100 restarts**; `certs.pablolujan.com` was a 502.
- **2026-12-14** — a state sync through `Ω/…/cert-coach-publish.sh` (which had **no** chown of its
  own) restored `1001:1002` on `.cert-coach/state`, `items.json` and all eight `progress.json` →
  the probe sheet died on `EACCES … SAPC03.json.85.952b3daa.tmp`, and grading would have failed the
  same way, because the console could not write `progress.json` either.

One command is the whole repair, and it needs no restart (permissions are checked per syscall):

```bash
ssh pve 'pct exec 202 -- chown -R cert:cert /opt/cert-coach'
ssh pve 'pct exec 202 -- su -s /bin/bash cert -c "for p in /opt/cert-coach/items.json /opt/cert-coach/SAPC03/progress.json /opt/cert-coach/.cert-coach/state; do [ -w \"\$p\" ] && echo WRITABLE \$p || echo BLOCKED \$p; done"'
```

## The nightly browser-spec run

The specs rot silently between sessions, so they run themselves. `cert-coach-e2e.timer`
starts `cert-coach-e2e.service` **daily at 07:00 UTC** (±5 min jitter), which runs
`/root/e2e-suite.sh` → `npx playwright test` in `/opt/cert-coach` and writes a verdict:

```bash
ssh pve 'pct exec 202 -- cat /var/lib/cert-coach/e2e-last.json'
# {"at":"…","verdict":"PASS","exit":0,"passed":29,"failed":0,"skipped":1,"log":"…"}
ssh pve 'pct exec 202 -- systemctl list-timers cert-coach-e2e.timer --no-pager'
ssh pve 'pct exec 202 -- systemctl start cert-coach-e2e.service'   # run it now (~45 s)
ssh pve 'pct exec 202 -- journalctl -t cert-coach-e2e -n 5 -o cat' # only speaks when it FAILS
```

Why a **timer** and not a git pre-push hook: the specs need Chrome + Playwright, which exist
only on this box — a hook on `pi-vault` or the Windows machine could not run them. A failure
is loud in two places: the service's `ExecStartPost` writes `browser specs FAILED — see
/var/lib/cert-coach/e2e-last.json` to the journal (syslog tag `cert-coach-e2e`), and the
verdict file flips to `"verdict":"FAIL"`. Logs are kept 14 days (`/var/lib/cert-coach/e2e-<date>.log`).

Note it tests `/opt/cert-coach` as synced (a tar copy, no `.git`) — like the console, it is
only as fresh as the last sync from `pi-vault`.

```bash
# undo
ssh pve 'pct exec 202 -- sh -c "systemctl disable --now cert-coach-e2e.timer; rm /etc/systemd/system/cert-coach-e2e.{service,timer} /root/e2e-suite.sh; systemctl daemon-reload"'
```

## The tunnel — attached and verified, 2026-11-25

| | |
|---|---|
| Tunnel | **`certs`** — id `0b79f97f-a7ee-4915-abc7-c3080db11df6`, status **healthy**, connector running **inside CT 202** (`cloudflared.service` `active`+`enabled`; config at `/etc/cloudflared/{config.yml,tunnel.env}`) |
| DNS | **CNAME `certs` → `0b79f97f-…cfargotunnel.com`, proxied** (record id `bed7924ce36a627543b9fdac6c8b90b4`). It had to be **created** — the zone had no `certs` record |
| LAN name | the Pi-hole (CT 102) gained `/etc/dnsmasq.d/05-zt-puerta-certs.conf` — `server=/certs.pablolujan.com/1.1.1.1` — so the name leaves the LAN instead of being caught by the `*.pablolujan.com` wildcard → 192.168.1.12 |
| Proof | `https://certs.pablolujan.com/` → **401**; with `?token=<CERT_COACH_TOKEN>` → **200**, and the cookie then answers `/api/status` for cert **DATABRICKSDA** |
| Untouched | CT 131's own tunnel (unit still `active`, `tunnel.env` mtime Apr 24), `Ω/00.llm/bin/tunnel-zt-park.yml`, the other two tunnels |

**The door is the URL token.** Without it the page answers 401; anyone holding
`https://certs.pablolujan.com/?token=…` is inside, and the cookie lasts the browser session. Before the link
travels further, put the hostname behind **Cloudflare Access** (Zero Trust → Access → Applications) — the
estate's own tool for exactly this; the 48-char token stays as the gate it already is.

```bash
# attach (already done): the token is dashboard-created, or via API:
#   POST /accounts/<acct>/cfd_tunnel  {name: certs}   -> then GET .../token
ssh pve 'pct exec 202 -- /root/attach-tunnel.sh <connector-token>'

# undo, each step independent:
ssh pve 'pct exec 202 -- sh -c "systemctl disable --now cloudflared; rm -f /etc/cloudflared/tunnel.env /etc/cloudflared/config.yml /etc/systemd/system/cloudflared.service"'
#   then delete DNS record bed7924ce36a627543b9fdac6c8b90b4 and tunnel 0b79f97f-… via the API
ssh pve 'pct exec 102 -- sh -c "rm /etc/dnsmasq.d/05-zt-puerta-certs.conf; systemctl restart pihole-FTL"'
```

The Cloudflare half was done by the **`system-a`** seat (owner's order, 2026-11-25), which holds the
operational permit; the credential is `/home/pi-vault/.config/cloudflare/api.token` (mode 600,
account-scoped — `/user/tokens/verify` answers Invalid while zone/account/tunnel reads work; account
`59200b209583144bc7c67cbfea0e7a38`, zone `0da56ee99e19b6a51ccb9b8c7c1b554b`). Never printed, never committed.

## The CSRF check had to learn https

`web/server/auth.mjs` refused every POST whose `Origin` was not `http:` — correct for the LAN, fatal
behind a tunnel, where TLS ends at Cloudflare and the browser's `Origin` is `https://certs.pablolujan.com`.
The check now accepts `http` and `https` and still requires the origin host to equal the request `Host`
(a foreign https host is refused). Tests: `tests/web.test.mjs` — same-host https allowed, foreign https
refused, foreign scheme refused. That fix is what makes the public console writable at all.

## The front door is Authelia now — 2026-12-10

The public door no longer goes straight to the console. `certs.pablolujan.com` is authenticated by
**Authelia** (CT 118, `192.168.1.22:9091`) and only then reaches the console.

```
browser → Cloudflare edge → tunnel (CT 202 cloudflared) → https://192.168.1.12:443
        → NPM proxy CT 110, vhost certs.pablolujan.com  (auth_request → Authelia)
        → http://192.168.1.35:8920   console (CT 202)
```

Measured end to end:

| request | result |
|---|---|
| `https://certs.pablolujan.com/` with no session | **302** → `https://auth.pablolujan.com/?rd=…` |
| `POST https://auth.pablolujan.com/api/firstfactor` as `certs` | **200**, sets `authelia_session` |
| the same request with that session | **200**, 5 237 bytes (the SPA) |
| `GET /api/status` with that session | `{"ok":true,"loop":{"cert":"SAPC03",…}}` |
| `http://192.168.1.35:8920/` from the LAN, no token | **401** — the app's own gate still stands |

**The account is `certs`, separate from `zerotorsion`**, and the access-control rule names it:

```yaml
    - domain: certs.pablolujan.com
      policy: one_factor
      subject: 'user:certs'
```

so any *other* authenticated Authelia user is refused at this host (403) rather than let in.

**The console token is no longer in the URL.** The vhost injects it server-side
(`proxy_set_header Authorization "Bearer …"`), so the door needs one gate in the browser instead of two,
and the 48-char token stops appearing in nginx's access log and at the Cloudflare edge. It still guards
direct LAN access on `:8920`.

**Pieces, and where they live** (none of these is in the repo — they are container state):

| piece | where | undo |
|---|---|---|
| Authelia user `certs` + ACL rule | CT 118 `/etc/authelia/users.yml`, `/etc/authelia/configuration.yml` | `cp /etc/authelia/users.yml.bak-20261210 …`, remove the 3 ACL lines, `systemctl restart authelia` |
| vhost | CT 110 container `root-app-1` `/data/nginx/custom/http.conf` (block at the end) | `cp http.conf.bak-certs-20261210 http.conf && docker exec root-app-1 nginx -s reload` |
| tunnel ingress → proxy | CT 202 `/etc/cloudflared/config.yml` | `cp config.yml.bak-20261210 config.yml && systemctl restart cloudflared` |
| console token | CT 202 `/etc/cert-coach/SAPC03.env` (rotated) | rewrite it, restart `cert-coach-web@SAPC03`, update the nginx header |

**Traps this cost us, worth not repeating:** Authelia refuses an `http` target URL
(`insecure scheme 'http', only 'https' and 'wss' are supported`), so the tunnel must speak **TLS to the
proxy**; and cloudflared needs `originServerName` or nginx answers the TLS handshake with
`tls: unrecognized name`. Both are in the config above.

### Watching who comes in

Cloudflare's free plan keeps zone HTTP analytics for **24 h and no per-request log**, and the tunnel page
shows connector health only. The durable record is one hop inside:

- **Authelia** (CT 118) — every refused access and every failed login, with the user name and the source IP:
  `ssh pve 'pct exec 118 -- journalctl -u authelia -o cat | grep "pablolujan" | tail -40'`
- **nginx** (CT 110 container) — one line per request that reached the host, with status, client and UA:
  `ssh pve "pct exec 110 -- docker exec root-app-1 grep certs.pablolujan.com /data/logs/*access*.log | tail -40"`
  (custom vhosts log to `fallback_http_access.log`, not to a `proxy-host-*` file)
- **cloudflared** (CT 202) — origin errors only: `journalctl -u cloudflared`
- Both of the first two are wrapped by `Ω/00.llm/bin/certs-access.sh` (`--hours N`, `--raw`, `--cloudflare`).

## Undo

```bash
ssh pve 'pct stop 202 && pct destroy 202'          # the whole box, gone
ssh pve 'pct exec 202 -- systemctl disable --now cloudflared'   # tunnel only
```

Nothing on `pi-vault` or the other guests was changed; the only repo change is the origin-check fix.
