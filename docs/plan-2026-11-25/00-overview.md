# The 2026-11-25 plan — six documents for the certification coach

origen: ai · 2026-11-25 · **status: complete; all flow decisions closed as defaulted by the owner on 2026-11-25; nothing built yet**

This folder answers, one document per part, the eight points the owner brought on 2026-11-25. Each document ends with its own decision list; every list was closed the same day ("lets go with defaults"). The research behind the documents was commissioned to the `deep-research` seat in the modes that corresponded to each point (mode1 academic for the paper and the two repos; mode3 operational for the application and the MSI routing); the five full deliveries ship in `notes/` and every document cites them.

## The documents

| Doc | Covers (owner's point) | Status |
|---|---|---|
| **01 — flow: open → map → priming → probe** | Probe = 20 at once; anytime-calibration; per-answer discriminators; theory on miss; side ribbon; progress by node (points 1 + 3) | Spec closed (9 defaults) |
| **02 — background & bulk work on the MSI models** | Batch/big work as background children on the local GPU models; cheapest OpenRouter if unavailable; identify the tasks up front (point 2) | Policy written; SOUL note in place |
| **03 — welcome: the map + the priming screen** | The "axiom up" map as welcome; per-area discriminators before probing (points 3 + 4) | Spec closed |
| **04 — Andragogy for working data professionals** | The paper read against the flow and the pilot with colleagues (point 5) | Closed; corrections folded |
| **05 — code side + the standalone export kit** | What each script does; the backend options; the export with progress that survives new HTML versions (point 6) | Spec closed |
| **06 — the two external systems** | `learn`: what it is, what is scripted/AI-free to adapt · `pi-subagents`: how it works, the Hermes/MSI replication (points 7 + 8) | Closed; 5 defaults |

**Cross-cutting thread:** the web UI must be AI-free by precomputation — true today except the opt-in teaching chat (the single model touchpoint); the new screens (map, priming, probe sheet) are all deterministic and precomputed (docs 01 + 03), and the standalone never had a model call.

## The research drop (in `notes/`)

- `delivery-1-andragogy.md` — the paper, full read (PMC + journal + PDF); 9 ranked changes; first-pass-notes audit.
- `delivery-2-learn.md` — `amosblomqvist/learn` studied file-by-file; deterministic-vs-LLM split; 5 adaptation candidates (session notes; AI-free bundle; misconception tags; map-first; probe-as-map).
- `delivery-3-pi-subagents.md` — the extension internals; model routing; Hermes equivalents; recipes.
- `delivery-4-app-operational.md` — cert-coach measured from code against its own docs; inventory; probe mechanics; export persistence; AI touchpoints; 17 deltas.
- `delivery-5-msi-routing.md` — what routes where today; the verified one-shot (`hermes -p coach -z … -m qwen3.5:9b-64k --provider custom` → answers on the MSI, $0); the delegation defect; the recipes.

## How to use this

1. **Skim doc 01 first** (the journey you described, specified), then **03** (what you'll see at open). **02** is the rules for the machine doing the boring work; **05** is the map of the code and the export kit; **04** and **06** are the studies.
2. Anything wrong in a document → correct it in the drilling session and I amend the doc (they are versioned in git, nothing is lost).
3. When you say go, the build order is **standalone first (the tester surface), console immediately after**, Databricks pilot.

## Provenance

- Briefs: `Ω/00.llm/state/dr-coach-2026-11-25/` (5 files, mode-named, first line = mode + destination). Deliveries: `Ω/00.llm/out/dr-coach-2026-11-25/` (5 files + run logs). Copies in `notes/` are byte-identical.
- SOUL change: "Background and bulk work" (committed 2026-11-25; registered as a preference, front: efficiency).
- Repo: this folder, committed and pushed; CHANGELOG entry 159.
- Nothing in the product (engine, web, export, banks, progress) was changed by this plan.
