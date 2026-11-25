# Document 02 — background and bulk work on the local (MSI) models

origen: ai · 2026-11-25 · plan folder `docs/plan-2026-11-25/` · status: research synthesis + policy. The one thing written so far is the SOUL note this document proposes (committed with this turn; registered as a preference per `Ω/00.llm/agents/coach/AGENTS.md`). Nothing else changed.

## What you asked, returned

Your point 2 of the list: *"Use a subagent that only uses msi models if you need to do batch or big changes to all questions and can be done in background, if none is available use cheapest key on openrouter for task, i dont prioritize the time on those background tasks, remember to identify those tasks and write to your soul if you identify some."*

Translated into the rule now living in `SOUL.md`: batch/bulk work that can wait runs as background children **on the MSI's local models**; if the MSI is unreachable, the cheapest OpenRouter key carries it; the qualifying tasks are identified up front; a local model **drafts, never certifies** (verification keeps its documented check). Time is not the constraint — your attention is.

## What is measured today (2026-11-25)

**The machine and its models.** The MSI (`100.113.248.17`) runs Ollama 0.40.7 and serves five models — verified live via `/api/tags` and `/v1/models`:

| Model | Params | Context | Capabilities | Notes |
|---|---|---|---|---|
| `qwen3.5:9b-64k` | 9.0B | 262k | completion, vision, tools, thinking | **the default for everything below**; 87.8 tok/s measured on a real file |
| `qwen3.5:9b` | 9.0B | 262k | " | same weights, derived name |
| `gpt-oss:20b-64k` | 20.9B | 131k | completion, tools, thinking | the "quality" option; evicts the 9B from VRAM |
| `gpt-oss:20b` | 20.9B | 131k | " | " |
| `gemma-e4b:latest` | 7.5B | 131k | completion, tools, thinking | fast, but reasons by default (see pitfall) |

**Where the coach seat routes today** (measured from `~/.hermes/profiles/coach/config.yaml` + `config get`):

| Surface | Routes to |
|---|---|
| main default (others than the desktop surface) | MSI `qwen3.5:9b-64k` (provider `custom`, `base_url …:11434/v1`) |
| this desktop session | `openrouter/deepseek-v4.1-flash` (surface override — the one you read) |
| cron | `deepseek/deepseek-v4.1-flash` (cloud) |
| `delegation.model` | `deepseek/deepseek-v4.1-flash` — **with `delegation.provider` unset** (see the defect below) |
| fallback chain | MSI first, then the paid floor |
| auxiliary (~19 slots: titles, approvals, mcp, web_extract, curator, triage, vision…) | MSI `qwen3.5:9b-64k` |
| auxiliary.compression | stays on `inclusionai/ling-3.2-flash:free` (needs the 1M window) |

**The per-call mechanism — VERIFIED, with proof.** The exact command:

```
hermes -p coach -z "<task>" -m qwen3.5:9b-64k --provider custom
```

→ returned `pong`, exit 0, ~10 s, **$0**; the profile's own log shows the turn answered by `qwen3.5:9b-64k` on `provider=custom` against the MSI base URL (agent.log, 2026-11-25 09:18–09:19 — independently re-checked for this document). `provider: custom` resolves its endpoint from the profile's `model.base_url` — the top-level one-shot does **not** accept `--base-url` (use `hermes chat --oneshot --base-url …` if a per-call endpoint override is ever needed).

**The latent defect found, and the fix.** `delegation.model` is pinned to a **cloud id** while `delegation.provider` is **empty** — so a child inherits the parent's provider. Under an openrouter parent (this desktop session) that pairing happens to be consistent. Under a parent running on the MSI (`custom`), a child would ask the MSI for a cloud model id — the `HTTP 404: model not found` class already seen in this seat's logs on 2026-11-21. *Verification note: one of the research passes (document 06's brief 3) stated "no `delegation.model` is set" — measured otherwise: `config get delegation.model` → `deepseek/deepseek-v4.1-flash`, same as the config line. The fix below replaces the ambiguity with an explicit pin.* Recommended shape (recipe B; **not applied — configured from docs, to be exercised before trust**):

```yaml
model:
  default: "deepseek/deepseek-v4.1-flash"   # the big model for thinking/planning
  provider: "openrouter"
delegation:
  model: "qwen3.5:9b-64k"
  provider: "custom"
  base_url: "http://100.113.248.17:11434/v1"
  max_concurrent_children: 4                # one GPU; do not flood it
  max_spawn_depth: 1
```

**The cost nuance that must travel with every plan here.** Even a trivial one-shot carries ~14–15.6k input tokens of seat context (measured). Local inference is free in **money**, not in **GPU time** — which brings the second fact: the GPU is **shared**. The seat's own ~19 auxiliary tasks run on the same Ollama port, and a parallel design already exists in the vault: node-manager's proposal *"The MSI's idle capacity as an asynchronous worker"* (2026-11-25, awaiting your five answers) queues file jobs (summarize/analyze/embed) to the same box with a politeness budget (AC-only, load < 4, ≤120 s or 10 jobs per tick). Any batch lane we add must coexist with both.

## Which tasks qualify (identified now — your "identify those tasks" duty)

| Class | Runs where | Why |
|---|---|---|
| **Mechanical per-item passes with schema-bound output** — tagging distractors with the misconception they bait (doc 06, rank 3), normalizing fields, drafting keyword lists, translating drafts, bulk classification | **MSI, as background children** | narrow, repetitive, short output, checkable by `validate.mjs` + diff |
| **Drafting evidence for verification backlogs** (PL300 ≈151 gradeable pending; DP700 28; DATABRICKSDA 50 pending — measured today) | MSI may *gather/draft*; the **check stays on the documented source** | verification is judgment over doc quotes; a 9B model must never flip an item to `confirmed` |
| **Big-window or single long-prompt work** (compression, whole-bank analysis, planning/design) | **stays on the big model** | the small model's window and reasoning are the wrong tool |
| **Build-time scripts** (map/priming/probe precompute) | neither — plain code | precomputation is a script, not a model batch |

**Concrete candidate queue (none started):** (1) misconception tags for the Databricks bank (98 verified gradeable items) as the pilot batch — dry-run on a copy, 10 items first; (2) PL300 pending triage (evidence drafting only); (3) anything else you name. The upstream research adds one lever: for a small model, **constrained/structured output is the cheapest reliability win** — batch jobs should hand the model a fixed output shape.

## How it runs, and the guardrails

- **Execution patterns:** (a) per-call `hermes -p coach -z … -m … --provider custom` children, launched in the background with an artifact guard (`[ -s <out> ] || …`) so a relaunch never duplicates work — this pattern already survived a gateway blip today; (b) `delegate_task` batches once recipe B is exercised; (c) the node-manager queue template if file work joins later.
- **Guardrails, in order:** dry-run on a copy → `validate.mjs` → diff for review → only then a merge. A local model's output may become a *candidate field*, never a `confirmed` verification. Keep concurrency ≤ 4. Never starve the auxiliary slots (they serve the whole seat; the politeness numbers from the node-manager proposal are a good default). And the pitfall measured on the MSI: pass `think: false` (or read the `thinking` field) on raw Ollama calls, or the reply can come back **empty**.

## The SOUL note, as written this turn

Added to `Ω/00.llm/agents/coach/SOUL.md` under a new "Background and bulk work" heading — the standing order in your words, the two mechanisms, the identify-up-front duty, and the line *"a local model drafts; it never certifies"*. Registered as a **preference** (no failing check exists for it), front: **efficiency**, per the companion `AGENTS.md` rule for seat changes.

## Open questions for the drilling

1. **First batch to run?** — default: misconception tags on the Databricks bank, dry-run, 10 items, review the diff with me.
2. **Exercise recipe B** (delegation pinned to the MSI; main stays big) with a 2-item real batch before trusting it? — default: yes.
3. **Model tier:** 9B default, 20B only for jobs that need quality (it evicts the aux model meanwhile)? — default: 9B now.
4. **Lanes:** keep bank batches (this seat) separate from node-manager's file queue, sharing the politeness budget — or unify? — default: separate lanes, same budget.
5. **Approval rule:** local-model output enters a bank only after `validate.mjs` + your spot-check? — default: yes.

## Sources

- Deliveries: `Ω/00.llm/out/dr-coach-2026-11-25/delivery-5-msi-routing.md` (read in full; the routing table, smoke test, prior-research digest), `delivery-3-pi-subagents.md` (mechanism comparison; carries the corrected claim).
- Vault: `Ω/00.llm/inbox/research/2026-11-21-local-models-on-agents-fast-and-token-frugal.md` (14 mechanisms: cascade ~98%, router >85%, constrained decoding 42→100%, plan-once parallelism 6.7×, route-per-agent −35% tokens…); `Ω/00.llm/state/tickets.md`; `Ω/00.llm/proposals/open/2026-11-25-msi-async-capacity.md` (node-manager).
- Measured directly for this document: coach config (`delegation` block + `config get`), `logs/agent.log` pong turns, `/api/tags` model list, per-bank verification counts.
- Not verified: that a `delegate_task` child actually 404s today (config reading only); recipe B end-to-end; concurrency behaviour under N local children.
