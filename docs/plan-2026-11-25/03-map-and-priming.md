# Document 03 — the welcome: the certified map, and the priming screen

origen: ai · 2026-11-25 · plan folder `docs/plan-2026-11-25/` · status: **spec closed as defaulted 2026-11-25** — planning only, nothing built

**Why this document exists.** Your points 3 and 4: the *"axiom up"* map shown as the welcome — every fundamental and evident concept first, then what builds on them, detailed enough to contrast coverage and spot a gap without walking the nodes; and the priming screen after the map that explains *what kind of discriminators* each area will use (your RDS example: "read copy" vs "ready to accept writes"). The evidence here is the measured map material in `notes/delivery-4-app-operational.md` §5, my direct reads of `DATABRICKSDA/dag.json` / `cert_meta.json` / `bank.json`, and the two earlier priming attempts in the repo (`SAPC03/PRIMING.md`, `AWSCORE/HOOKS.md`).

## The map — what it is

**One screen, the whole certification, foundations up.** Structure:

- **Domains as sections**, in the blueprint's own order, each headed by its name and weight. (Weights come from `cert_meta.domains[]`; they are published facts, never invented.)
- **Every concept node listed under its domain** — never just the "roots". Each row: the title (plain words), one line of what it is (`dag.summary`), and a progress badge.
- **Ordered foundations first, within the dependency graph.** The DAG already carries `deps` per node; the map renders in dependency order (a node after everything it builds on) so the reading order *is* the build-up order — the "axiom up" property, computed, not hand-arranged.
- **Coverage you can contrast against the blueprint.** Per node: items total / verified, seen, accuracy, due; per domain: weight and coverage; per cert: the coverage bar against the 80% target. Nodes or areas that are thin are visible at once — the thing you asked for instead of discovering gaps by traversal.

**Two states a node can be in, and why the difference matters:** coached (has verified gradeable items) or **"no questions yet"** — a node the blueprint includes but the bank cannot drill. The map shows the second class explicitly rather than as "0% known". Pilot reality, measured: two Databricks nodes are in that state today (descriptive statistics; aggregation & window functions).

**Where the data comes from, per field** (all already in the workspace; document 05's payload):
`cert_meta.domains[]` → domain names, weights, skills · `dag.nodes[]` (`id,domain,title,summary,keywords,deps,doc_url,anchor`) → structure, ordering, the per-node one-liner · `bank.json` grouped by `node` + `verification.status` → per-node denominators · `progress.json` → seen/accuracy/due per node. Nothing else is added; the map is assembly, not authoring.

**The pilot, mapped (measured today).** Databricks Data Analyst: **9 domains · 36 nodes · 98 verified gradeable items** (all gradeable items verified; 50 pending are non-gradeable interactives). Domain weights: Platform 11% · Managing data 8% · Importing 5% · Executing queries 20% · Analyzing queries 15% · Dashboards 16% · Genie 12% · Data modeling 5% · Securing data 8%. Sample of the foundation layer the map would open with (roots): "Databricks Data + AI Platform and the lakehouse" and, one level up, "Unity Catalog and the three-level namespace", "Delta Lake as the storage layer", "Databricks Marketplace", "Databricks Jobs and workflow orchestration", "Git folders and version control", "Catalog Explorer", "Query history", "Photon", "Star and snowflake schemas", and the thinner areas. Current progress: **zero attempts** since the 2026-11-13 reset — the first open shows an all-gray map, which is the intended first experience (see it whole before being probed).

**Interaction:** click a node → its theory section + a Drill button (defaulted). The map is the landing; Priming and Probe sit one click away once done.

## The priming screen — after the map

**Two layers, both precomputed:**

1. **The structure diagram** — the map's own layered schematic in compact form (domains with weights, nodes as a build-up), so the shape is visible before the details. (This is the "priming diagram".)
2. **Per-area discriminators** — for each domain, and inside it for each node: *what kind of choice the questions will test*. Written as positive one-line rules ("read replica serves reads and can be promoted; the Multi-AZ standby is failover without reads"), never as traps. Composed from:
   - **compiled automatically (no model):** every verified item's explanation already carries *"The tell: …"* and *"Rule to remember: …"* — a build script extracts those lines, groups them by node, dedupes, and emits the per-node "watch for" bullets. The bank is the source; nothing is invented at build time.
   - **authored once per cert:** a short per-domain intro (what this area is for, what the exam asks of it) — a new source file per workspace (`<CERT>/priming.md`), written once, reviewed like theory. For the pilot: nine short intros.
3. **The pattern already exists in this repo and is the template:** `SAPC03/PRIMING.md` (measured "what this exam adds vs what was already named" landscape per area) and `AWSCORE/HOOKS.md` (one-line hooks, columns *Hook | Disarms | Section*, positive phrasing). The new screen generalizes both: per area, one-line discriminator rules + the new-vs-named landscape where a prior workspace exists (AWSCORE→SAPC03 keeps its landscape).

**Why this order (evidence, honest):** document 04 — orientation to learning was the paper's top theme (20%), and your own recorded complaint is the strongest local evidence: being probed on SAPC03 services you had never been introduced to left you learning nothing about what the product was *for*. The map answers "what is this exam made of"; priming answers "what will the choices look like". Neither replaces studying; they stop the first probes from being guesswork.

## Generation plan (AI-free, once per cert)

- New build step output (console serves it live; the standalone embeds it in its payload): `map` = domains + ordered nodes + per-node stats; `prime` = per-domain intro + per-node compiled bullets.
- `engine/scripts/build_prime.mjs` (new): reads `bank.json` explanations + theory lines + `priming.md` intro, emits the priming section; deterministic, idempotent, re-runnable after every bank change.
- The map needs no authoring at all — it is a rendering of data that already exists.
- Both flow surfaces consume the same payload; no runtime model call anywhere (document 01 §AI-free).

## Open micro-items (build-time detail)

- Exact badge design (ring vs number pair); how "no questions yet" nodes are styled.
- How many compiled bullets per node before truncation ("show all / show 5 + more").
- Whether the diagram is a compact inline SVG (built at pack time) or the live layered list rendered small; the data is the same either way.
- For certs with a prior foundation (SAPC03 after AWSCORE): the "named vs new" landscape column, template = `SAPC03/PRIMING.md`.

## Sources

- `notes/delivery-4-app-operational.md` §5 (map material measured per file; worked example; the two priming attempts and their pattern) and §4 (AI touchpoints).
- Direct reads: `DATABRICKSDA/{dag,cert_meta,bank,progress}.json`, `DATABRICKSDA/theory.md` anchors, `engine/scripts/build_coach.mjs` payload mapping.
- `SAPC03/PRIMING.md`, `AWSCORE/HOOKS.md` — the existing priming artifacts and their established style.
- `notes/delivery-1-andragogy.md` — orientation/readiness/need-to-know evidence; `notes/delivery-2-learn.md` — map-before-probing pattern.
