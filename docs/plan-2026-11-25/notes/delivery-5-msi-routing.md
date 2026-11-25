origen: ai · 2026-11-25 · serves the objective of cutting AI spend by giving the local model the work it can do and keeping the cloud for the work it cannot — measured for the `coach` seat, commissioned as brief 5 of 5 on 2026-11-25.

# Brief 5 — local-model (MSI) routing for coach work

## Answer

- `coach` **already runs its main turn on the local GPU model**: `model.default: qwen3.5:9b-64k`, `provider: custom`, `base_url: http://100.113.248.17:11434/v1` (the MSI) — config lines 83, 116, 123.
- The one command that works, verified live: `hermes -p coach -z "Reply with the single word: pong" -m qwen3.5:9b-64k --provider custom` → stdout `pong`, exit 0, ~5–10 s, **$0** (local).
- `provider: custom` resolves its endpoint from the profile's own `model.base_url` (line 123), **not** from the command line: the top-level one-shot form (`hermes -z …`) does **not** accept `--base-url` — only the `hermes chat` subcommand does.
- Two cloud pins are left in `coach`: `cron.model` and `delegation.model`, both `deepseek/deepseek-v4.1-flash` (lines 143, 1450).
- `delegation.model` is the one latent defect: it pins a **cloud model id** while `delegation.provider` is empty, so a child inherits provider `custom` (the MSI) and would be asked for a cloud id — the `HTTP 404: model '…' not found` class seen in this seat's earlier logs (not reproduced live here; not run).
- Every `auxiliary.*` slot is local `qwen3.5:9b-64k` **except** `auxiliary.compression`, which is `inclusionai/ling-3.2-flash:free` on OpenRouter (needs the 1M window) — lines 2123–2206.
- `fallback_providers` = local `qwen3.5:9b-64k` (rung 1) then the paid floor `deepseek/deepseek-v4.1-flash-1017:floor` (lines 2032–2037).
- So "atomic, low-context batch jobs to the local models" today has no separate lane in config: it is the auxiliary slots plus a **per-call** `-m <msi-model> --provider custom`. Only `cron`/`delegation` are pinned elsewhere.
- The MSI is reachable and serves five models (below); a second GPU model (`gpt-oss:20b-64k`) is pinnable the same way with only the `-m` value changed.

## Current routing

Measured from `/home/pi-vault/.hermes/profiles/coach/config.yaml` (2209 lines) and resolved with `hermes -p coach config get`. Line numbers are the exact lines in that file. No key-like value is printed.

| Surface | What is set | Model | Provider → endpoint | Config line(s) |
|---|---|---|---|---|
| main (interactive turn) | set | `qwen3.5:9b-64k` | `custom` → `http://100.113.248.17:11434/v1` (MSI) | 83 (model.default), 116 (provider), 123 (base_url) |
| model aliases | set | `or-deepseek`→`openrouter/deepseek/deepseek-v4-flash`; `or-pro`→`openrouter/deepseek/deepseek-v4-pro` | openrouter | 120–122 |
| cron | set | `deepseek/deepseek-v4.1-flash` | openrouter (cloud) | 140 (block), 143 (model) |
| delegation (`delegate_task` children) | partly set, rest commented | `delegation.model: deepseek/deepseek-v4.1-flash` **set**; `delegation.provider` **commented/empty** (inherits parent `custom` → MSI); `max_iterations: 250`; `max_concurrent_children`, `max_spawn_depth`, `fallback_providers` commented | cloud id + local provider = mixed | 1406 (block), 1407 (max_iterations), 1420 (provider, commented), 1448–1450 (subagent_auto_approve, surface_child_process_notifications, model) |
| fallback_providers | set, 2 rungs | 1: `qwen3.5:9b-64k` (custom/MSI); 2: `deepseek/deepseek-v4.1-flash-1017:floor` (openrouter) | local then cloud | 2032–2037 |
| auxiliary — compression | set | `inclusionai/ling-3.2-flash:free` | openrouter | 2124–2126 |
| auxiliary — the other ~19 slots | set | `qwen3.5:9b-64k` (title_generation, approval, mcp, web_extract, skills_hub, curator, triage_specifier, kanban_decomposer, profile_describer, goal_judge, tts_audio_tags, review, memory_query_rewrite, voice_chat, group_router, monitor, moa_reference, moa_aggregator, vision) | custom → MSI | 2127–2206 |
| auxiliary — flags | set | `free_only: false`; `openrouter_model: deepseek/deepseek-v4.1-flash:floor`; `background_review.enabled: false` | — | 2173, 2174, 2171–2172 |

Notes on the row values:
- `delegation.provider` empty means "inherit parent" per the file's own comment (line 1420–1421). Parent provider is `custom` (line 116), so a child's model call would go to the MSI. Because `delegation.model` is still a cloud id, the pair disagrees.
- `vision` is on the local model too (2203–2206) even though the `qwen3.5:9b-64k` build on the MSI advertises a `vision` capability — see MSI table; the ticket history had left `vision` on `auto` on the reading that a 9B text model cannot see, so this line is newer than that reading.
- Budget caps that apply to this seat, from `/home/pi-vault/.hermes/profiles/coach/budget-leash.json`: `session_cap_usd 3.0`, `daily_cap_usd 5.0`, `session_tool_call_cap 200`, `daily_tool_call_cap 1000`; `default_price` input 0.3 / output 1.2 per M; a priced table for the deepseek SKUs (e.g. `deepseek/deepseek-v4.1-flash` 0.09/0.18, cache_read 0.0225).
- A `pre_tool_call` hook (`Ω/00.llm/bin/cerca-llmnt.py`, lines 2109–2116) runs on this seat for `terminal|bash|execute_code|read_file|write_file|patch|search_files|process_manage` — relevant only in that it gates tool use, not model routing.

## MSI models live

Read-only, `curl -s http://100.113.248.17:11434/api/tags` (native Ollama API) and cross-checked on `GET http://100.113.248.17:11434/v1/models` (OpenAI-compatible path the config actually uses), 2026-11-25 09:19 UTC. Endpoint answered HTTP 200 in 0.0075 s. No model was loaded, pulled or pushed.

| Model | Size (bytes) | Size (GiB) | Params | Quant | Context | Capabilities |
|---|---:|---:|---|---|---:|---|
| `qwen3.5:9b-64k` | 6,550,825,566 | 6.10 | 9.0B | Q4_K_M | 262144 | completion, vision, tools, thinking |
| `qwen3.5:9b` | 6,550,825,550 | 6.10 | 9.0B | Q4_K_M | 262144 | completion, vision, tools, thinking |
| `gpt-oss:20b-64k` | 13,793,441,582 | 12.85 | 20.9B | MXFP4 | 131072 | completion, tools, thinking |
| `gpt-oss:20b` | 13,793,441,566 | 12.85 | 20.9B | MXFP4 | 131072 | completion, tools, thinking |
| `gemma-e4b:latest` | 5,481,799,004 | 5.10 | 7.5B | Q5_K_M | 131072 | completion, tools, thinking |

`coach`'s routes use the `-64k` variants (`qwen3.5:9b-64k`); the non-`-64k` ids are the same weights with the derived name. The two `gpt-oss:20b` entries are byte-identical in size to their `-64k` twins (parent_model differs).

## Mechanism test

The brief's command, run exactly:

```
hermes -p coach -z "Reply with the single word: pong" -m qwen3.5:9b-64k --provider custom
```

Result:
- exit status: **0**
- stdout: `pong`
- elapsed: **10.22 s** wall (one measured run, Python `time.time()` around `subprocess.run`); a second invocation of the same command returned `pong` in a comparable time. The model's own inference latency (below) was 4.8 s and 9.6 s across the two calls; the rest is CLI + gateway startup.
- which model actually answered — from the profile's **own log**, `~/.hermes/profiles/coach/logs/agent.log`:

```
2026-11-25 09:18:53 agent.turn_context: conversation turn: model=qwen3.5:9b-64k provider=custom platform=cli history=0 msg='Reply with the single word: pong'
2026-11-25 09:18:53 run_agent: OpenAI client created provider=custom base_url=http://100.113.248.17:11434/v1 model=qwen3.5:9b-64k
2026-11-25 09:18:58 agent.conversation_loop: API call #1: model=qwen3.5:9b-64k provider=custom in=15630 out=41 total=15671 latency=4.8s id=chatcmpl-944
2026-11-25 09:18:58 agent.conversation_loop: Turn ended: reason=text_response(finish_reason=stop) model=qwen3.5:9b-64k api_calls=1/100 tool_turns=0 response_len=4
```

So: **answered by `qwen3.5:9b-64k` on the MSI, one API call, no tools, finish_reason=stop, response_len=4 ("pong"), cost $0** (local). The `in≈15 630` input tokens are the seat's loaded context, not the prompt text.

How `provider: custom` resolves its endpoint for an ad-hoc call — **verified**: it takes `base_url` from the profile's `model.base_url` (line 123). The log line above shows the client opening against `http://100.113.248.17:11434/v1`, and nothing endpoint-shaped was passed on the command line.

Flag shapes, checked against the CLI:

| Shape | Accepted? | Evidence |
|---|---|---|
| `hermes -p coach -z "…" -m MODEL --provider custom` (top-level one-shot) | **yes** | the run above; top-level usage lists `-z`, `-m`, `--provider` |
| `hermes -z "…" … --base-url URL` (top-level) | **no** | `hermes: 'http://100.113.248.17:11434/v1' is not a 'hermes' command.` (rc=2) — `--base-url` is not a top-level flag |
| `hermes chat -q "…" --oneshot -m MODEL --provider custom --base-url URL` | **yes (documented)** | `hermes chat --help` lists `--base-url URL` "OpenAI-compatible endpoint for --provider custom" |
| `hermes model` | n/a | interactive provider/model picker; not a per-call pin |

`-p` / `--profile` is a global flag (confirmed in `hermes --help`: `hermes -p <profile> <cmd>`), so it prefixes the whole command.

Because the required command **succeeded**, no fallback flag shape was needed to be proven live; the `hermes chat --base-url` row is read from `--help`, not executed.

## Prior research digest

Source: `/home/pi-vault/ZEROTORSION/Ω/00.llm/inbox/research/2026-11-21-local-models-on-agents-fast-and-token-frugal.md` (2026-11-21). Numbers and mechanisms as that document records them, with its own section. Two extractions: the mechanisms, then what they decide about task placement.

| # | Mechanism | Measured number | Cite |
|---|---|---|---|
| 1 | Cheap-model-first **cascade** with a trained verifier | up to **98 %** cost cut at parity (98.3/73.3/59.2 % across 3 datasets) | §3 row 2 |
| 2 | Learned **router** (preference-trained) | **>85 %** cost cut on MT Bench, 45 % MMLU, 35 % GSM8K at 95 % of GPT-4 quality | §3 row 3 |
| 3 | Device-first **quality-gap router** (Hybrid LLM) | up to **40 % fewer** large-model calls, no quality drop (20 %→1.6 %, 40 %→4.1 % cost in their tables) | §3 row 4 |
| 4 | **Grammar-constrained decoding** for tool calls | validity 42.2 %→**100 %** (7B), 51.4 %→100 % (13B) | §3 row 12 |
| 5 | **Plan-once + parallel** execution (LLMCompiler) | **3.7×** latency, **6.7×** cost vs ReAct | §3 row 13 |
| 6 | **Route each agent its slice** instead of broadcasting (RCR-Router) | **−35 %** tokens, **−38 %** runtime | §3 row 14 |
| 7 | **Chain of short-context workers** passing notes (Chain of Agents) | +10 % over full-context; cost n² → nk | §3 row 15 |
| 8 | **Subagent returns a summary**, not a transcript | 1–2 k out from tens of thousands read | §3 row 10 |
| 9 | **Prefix caching** of a shared prefix | prefill only; no decode saving | §3 row 8 |
| 10 | **Speculative decoding** | 2–3× faster, identical outputs; needs spare compute | §3 row 5 |
| 11 | **Prompt compression** (LLMLingua) | 20× at 1.5 EM points; collapse at 25–30× | §3 row 6 |
| 12 | Context **degrades with length** / middle ignored | Context Rot; Lost-in-the-Middle | §3 rows 7, 9 |
| 13 | **4-bit weights** | almost universally optimal for bits vs accuracy | §3 row 17 |
| 14 | **MoE + MXFP4** fits a 20B in 16 GB | 3.6 B active/token, within 16 GB | §3 row 19 |

What the set says about **which tasks belong on local models** and **which stay on the big ones** (cited to the same file plus `Ω/00.llm/state/tickets.md`):

- **Belong on the local model** — narrow, short-output, repetitive subtasks: title generation, tag classification, routing decisions, approval prompts, summarising a tool result, emitting a schema-bound tool call (the position paper's V2/V3, §3 row 1; constrained decoding, §3 row 12). The estate's own movement confirms it: the fourteen auxiliary slots, the main default of a seat, and fallback rung 1 were all moved onto the local model on 2026-11-21 (`Ω/00.llm/state/tickets.md` line 94, the row "What makes deep-research cost 36 % of the estate…"). Constrained output is named the **cheapest reliability lever** for a small model (§4.7).
- **Must stay on the big/Cloud model** — anything that needs a **large window** or is a **single long-prompt** the small model cannot hold: the **compression summariser** is the live example, kept on `inclusionai/ling-3.2-flash:free` (1 M window) precisely so the compaction trigger is not clamped by a 64 k summariser (`Ω/00.llm/state/tickets.md` line 96, and line 49 where the 64 k window already truncated a definition once). Also named: the **paid floor** `deepseek/deepseek-v4.1-flash` — the only cloud rung that actually serves in a chain (`deepseek/deepseek-v4-flash` does **not**, per line 94), and `cron.model` on the cheap cloud SKU.
- **The caution the file records twice** (§4.8–§4.9, Appendix B): every headline cascade/router percentage comes from a **single-turn** benchmark with a trained scorer behind it, and **nothing measures a local model inside a real multi-turn tool loop** — so "send batch work to local" is a per-task measurement, not a transferable number. The estate's own cut of this is the ticket row on giving the local model "the work it can do and the cloud the work it cannot" (`Ω/00.llm/state/frentes/deep-research.md` line 5).

## Verified vs unverified

**Verified (a command or a log line proves it):**
- `coach`'s main route is local: `model.default qwen3.5:9b-64k`, `provider custom`, `base_url …11434/v1` — `hermes -p coach config get` (main/provider/base_url) + config lines 83/116/123.
- The per-call pin works: `hermes -p coach -z "…" -m qwen3.5:9b-64k --provider custom` → `pong`, exit 0, 10.22 s; **which model answered** from `logs/agent.log` (qwen3.5:9b-64k, provider=custom, MSI base_url, 1 call, stop, len 4).
- `provider: custom` uses `model.base_url` for an ad-hoc call — the log's client-open line.
- The top-level one-shot form rejects `--base-url` (rc=2) while `hermes chat` documents it.
- The MSI is live and its model list (five models, sizes, contexts) — `/api/tags` and `/v1/models`, HTTP 200.
- The cloud pins: `cron.model` and `delegation.model` = `deepseek/deepseek-v4.1-flash`; `delegation.provider` empty — `config get` + lines 143/1450/1420.
- `fallback_providers` two rungs — `hermes -p coach fallback list`.
- The auxiliary split (local except compression) — config lines 2123–2206, `config get auxiliary.compression.*`.
- Budget caps — `budget-leash.json`.

**Unverified (read from config/docs, or inferred):**
- That a `delegate_task` child in `coach` actually fails with a 404 today: the config is wrong in shape (cloud model id + inherited local provider) and the earlier log carries that exact error class, but **no child was spawned**, so it is not reproduced.
- That `hermes chat --oneshot … --base-url …` works here: `--base-url` is documented for `--provider custom`, but this shape was not executed (the brief allowed one smoke call, and the required one passed).
- The mechanism table's numbers on **this** machine: they are the cited papers' results; no prefill, KV size or tool-call rate was measured on `msi-ws` in this brief.
- The literal source of the base_url for a **cron** or **gateway** (non-CLI) call — the CLI path is proven; the cron/gateway path is inferred from the same config.

## Sources kept / rejected

- **Kept — `coach/config.yaml`** (and `hermes -p coach config get`, `fallback list`): the only source of what routes where, with line numbers.
- **Kept — `~/.hermes/profiles/coach/logs/agent.log`**: the only source that says *which model answered* the smoke call, not just that one did.
- **Kept — `curl …/api/tags` + `/v1/models`**: the measured MSI inventory.
- **Kept — `Ω/00.llm/inbox/research/2026-11-21-local-models-on-agents-fast-and-token-frugal.md`**: the mechanisms and their numbers, with declared contradictions.
- **Kept — `Ω/00.llm/state/tickets.md`** lines 48/49/94/96: the estate's own decisions about local vs cloud (the auxiliary move, the window truncation, the chain that does not serve, the compression fix).
- **Kept — `Ω/00.llm/state/frentes/deep-research.md`** line 5: the objective that this placement serves.
- **Rejected — `~/.hermes/profiles/coach/budget-leash.json` `prices` beyond the seat's own SKUs**: reported as caps and the seat's price rows only; the rest is another seat's accounting.
- **Rejected — the header block of `coach/config.yaml` (lines 1–79)**: it is the shipped seed (database, attachments, plugins), none of it a routing surface.
- **Not read at all**: `auth.json`, any `.env`, any key file — the brief forbids it and nothing here needed it.

## Could not verify

- **Whether the command reaches the model without loading it.** The MSI answered in 0.0075 s to `/models` before the run, so it was already up; the run did not measure a cold model load.
- **Whether a `delegate_task` child in `coach` 404s today.** The config mixes a cloud model id with an inherited local provider, and this seat's logs carry `HTTP 404: model 'deepseek/deepseek-v4.1-flash' not found` against `100.113.248.17:11434/v1` from **2026-11-21**; but no child was spawned in this brief, so "it fails now" is a reading of the config, not a measured event.
- **The cron and gateway base_url resolution.** Proven for the CLI one-shot; the cron/background path is inferred from the same `model.base_url` and not exercised.
- **Any per-task measurement on the MSI.** No prefill time, no KV-cache size, no tool-call success rate was taken; the mechanism table's numbers are the sources' own, not this box's.
- **The `hermes chat --base-url` path live.** Documented, not run (single smoke call spent on the required command).
- **Two estate facts visible but outside this brief, so only noted:** `hermes profile list` shows `coach` on the local model but `budget`, `career`, `josh`, `node-manager`, `system-a`, `uned` and the default seat still on `deepseek/…` — which contradicts `tickets.md` line 48 as written on 2026-11-21 (it then called `deep-research` the only local seat and named `coach` among the cloud ones). The estate has moved since; the current measured state is the profile list above, and reconciling it is not this delivery's job.
