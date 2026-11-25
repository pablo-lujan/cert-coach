---
origen: ai
date: 2026-11-25
objective: efficiency ("every token counts. The right model for each task, the right amount of context, and what does not contribute leaves before an agent pays for it"); lands as an option under drafts (Π gives options; decisions live in proposals with origin) — this document is an option, not a decision.
mode: mode1 academic
brief: /home/pi-vault/ZEROTORSION/Ω/00.llm/state/dr-coach-2026-11-25/brief-3-pi-subagents.md
---

# pi-subagents and routing atomic low-context work to the MSI GPU models

## Answer

1. The pattern the owner asked for — atomic low-context tasks on the local MSI GPU, big-context models kept for thinking — is viable in **Hermes today**, and the `coach` profile is already half-wired for it.
2. `amosblomqvist/pi-subagents` answers the same design question for **pi**, but it is not installed on this machine and its clone is written against a retired namespace; treat it as a reference model, not as the thing to install.
3. Hermes gives the shape natively: `delegate_task` spawns an isolated child with its own terminal; only the child's final summary enters the parent; batches of 10 by default; flat depth by default.
4. Per-child model is a **global config pin** (`delegation.model` / `delegation.provider` / `delegation.base_url`), not a per-task parameter — which is exactly the "cheap workers, frontier planner" lever.
5. Routing is **proven on this machine**: `hermes -p coach -z "Reply with the single word: pong" -m qwen3.5:9b-64k --provider custom` returned `pong` in 9 s on `qwen3.5:9b-64k`, cost $0.00.
6. Cost caveat: that trivial one-shot still carried **14,685 input tokens** of system prompt. A task is cheap here because the endpoint is local, not because the context is small.
7. Keep thinking on the big model by moving `coach`'s `model.default` back to a frontier model and pinning `delegation.*` (or `auxiliary.*`) to the local one; the exact diff is in "The MSI recipe".
8. One lever is left unproven here: the `delegation.base_url → Ollama` route is configured from docs, not exercised.
9. pi's own route to an arbitrary OpenAI-compatible endpoint is real (a `models.json` provider entry) but the local pi currently points at a llama.cpp router on `msi-ws:8080` that was **down** at measurement time.
10. Bottom line: adopt the Hermes delegation pin for bulk background work; borrow pi-subagents' *depth-2 allowlist* idea, not its code.

## pi-subagents: components and processes

Provenance: `git -C .../repos/pi-subagents log -1` → commit `1f541897588b995144f0bb8e71a335d1c85b1e62`, 2026-05-22, branch `main`, remote `https://github.com/amosblomqvist/pi-subagents.git`. Files read in full: `index.ts` (932 lines), `tools/safe-bash.ts` (60), `agents/{scout,researcher,worker}.md`, `README.md` (164).

**Tool registration.** The extension's default export calls `pi.registerTool({ name: "subagent", … })` (`index.ts:811-931`). The tool takes `{ agent, task, cwd? }` (`index.ts:823-827`); the description tells the model in plain words that subagents have no context from the conversation (`index.ts:814-815`) and the guidelines tell it to emit several `subagent` calls in one turn for parallelism (`index.ts:817-822`).

**Agent definition format.** Agents are markdown files with YAML frontmatter, discovered from `agents/*.md` by `loadAgents()` (`index.ts:159-188`) and split with `parseFrontmatter` (`index.ts:166`). Fields: `name` (required), `description`, `tools` (comma-split at `index.ts:168-171`), `model` (default `anthropic/claude-sonnet-4-6`, `index.ts:180`), `thinking` (default `medium`, `index.ts:181`), `subagent_agents` (comma-split allowlist, `index.ts:172-175`). The markdown body becomes the child's system prompt (`index.ts:182`). The three shipped agents: `scout.md:1-7` (tools `read, grep, find, ls`, model `anthropic/claude-haiku-4-5`), `researcher.md:1-7` (tools `web_search, web_fetch`, model `anthropic/claude-sonnet-4-6`), `worker.md:1-7` (tools `read, write, edit, safe_bash, web_search, web_fetch, subagent`, `subagent_agents: scout, researcher`).

**How a child process is spawned.** Each subagent is a **fresh `pi` process**, not an in-process agent: `spawn(command, spawnArgs, { cwd, stdio: ["ignore","pipe","pipe"], env: childEnv })` (`index.ts:441-446`). The `pi` binary is resolved from `process.argv[1]` or falls back to the `pi` on `PATH` (`resolvePiBinary`, `index.ts:192-204`). `buildPiArgs` assembles the argv (`index.ts:286-358`): `--mode json -p --no-session --no-skills` (`index.ts:300`), then `--no-extensions` (`index.ts:317`), an explicit `--tools <allowlist>` or `--no-tools` (`index.ts:319-325`), one `--extension <path>` per custom tool (`index.ts:327-329`), `--models <agent.model>` (`index.ts:331`), `--thinking <agent.thinking>` (`index.ts:332`), and `--append-system-prompt <tmpfile>` (`index.ts:333`). The system prompt is written to a mode-0600 temp file (`index.ts:294-298`); the task is passed inline as `Task: <task>` unless it exceeds 8000 chars, when it is written to a file and passed by `@path` reference (`index.ts:336-345`). No conversation state crosses the boundary — isolation is by construction.

**How models are chosen per agent.** Solely from the agent's `model:` frontmatter, forwarded verbatim as the `--models` flag (`index.ts:331`). Note the flag is `--models` (pi's *cycling scope*), not `--model` — with a single pattern that sets the startup model; see "Model selection on pi".

**How tools are injected.** Two classes: a hardcoded built-in set `read, write, edit, bash, grep, find, ls` (`index.ts:111`) and a `CUSTOM_TOOL_EXTENSIONS` map (`index.ts:115-127`) that resolves a tool name to an extension entry point — `web_search`, `web_fetch`, `safe_bash`, `video_extract`, `youtube_search`, `google_image_search`, and `subagent` itself pointing back at this file's `index.ts` (`index.ts:126`). A tool named in frontmatter but absent from both maps is silently dropped from the allowlist (`index.ts:307-314`). `safe_bash` is shipped here (`tools/safe-bash.ts`); it wraps `createBashTool` and rejects commands matching 16 regexes (`rm -rf /`, `sudo`, `mkfs`, `dd if=`, fork bomb, `>` to a block device, `curl|sh`, `shutdown`, …) at `tools/safe-bash.ts:9-36`, registering the guarded tool at `tools/safe-bash.ts:41-59`.

**Concurrency.** A per-process `Semaphore` (`index.ts:641-658`) caps simultaneous `runSubagent` calls at `maxConcurrency` (default 4, `index.ts:99`; overridable from a `config.json` beside `index.ts`, `index.ts:101-108`), instantiated at `index.ts:800`. Calls past the cap queue. The cap is **per process, not per tree** — nested children have their own semaphore (`index.ts:634-639`).

**Depth cap.** Enforced by a spawn allowlist, not a counter. `worker` may spawn only `scout`/`researcher` (`worker.md:5`); when an agent has the `subagent` tool and a `subagent_agents` list, the list is passed down via `PI_SUBAGENT_ALLOWED` (`index.ts:352-355`). The child reads that env var at module load (`index.ts:136-141`), and both `registerAgent` (`index.ts:143-149`) and the default export (`index.ts:807-809`) filter the registry so the child LLM never even sees a disallowed agent name. Since neither `scout` nor `researcher` declares the `subagent` tool, the chain stops at depth 2 (`README.md:11`, `README.md:154`).

**Output handling.** Text only — there is no file handoff (`README.md:38`). `extractTextFromContent` pulls text blocks out of the child's `message_end` events (`index.ts:360-370`, `index.ts:529-531`); output larger than `DEFAULT_MAX_BYTES` is head-truncated with an `[Output truncated]` marker (`index.ts:598-605`). Token/turn/cost usage is accumulated from `message_end` events (`index.ts:506-527`), and a context-window gauge uses the latest turn's total, not a running sum (`index.ts:516-524`).

**UI.** Two levels toggled with `ctrl+o` (`README.md:44-47`): collapsed shows one line per tool call (running calls prefixed `▸`) plus a usage line; expanded renders the full final output as markdown and inlines nested child activity, indented under the row that dispatched it (`index.ts:723-740`, `index.ts:745-766`). The call header streams the task body live while the parent writes it (`index.ts:882-914`).

**Third-party registration.** Other extensions register agents at runtime through the process global `globalThis.__pi_subagents` (`index.ts:157`; README example `README.md:78-135`), because jiti gives each extension a separate module instance.

## Model selection on pi

**The mechanism.** Model identifiers are `provider/id`, optionally with a `:<thinking>` suffix; `--provider` narrows the search (local `pi --help`: `--provider`, `--model`, `--models`; documented in `packages/coding-agent/docs/cli.md`, "Models"). pi resolves a model against its bundled/overlaid catalog plus any user `models.json`. In pi-subagents the frontmatter `model:` string is passed straight to the child as `--models <string>` (`index.ts:331`), so resolution happens inside pi, not in the extension.

**Arbitrary OpenAI-compatible endpoints — yes.** pi's `models.md` ("Configure a compatible endpoint") documents exactly this: add a provider to the agent-directory `models.json` with `baseUrl`, `api: "openai-completions"`, a dummy `apiKey`, and a `models` list, and gives an Ollama example (`http://localhost:11434/v1`). The same page states "For Ollama, LM Studio, vLLM, SGLang, and other compatible servers, configure a compatible endpoint in `models.json`." The agent directory is `~/.pi/agent/` (pi docs `configuration.md#agent-directory`).

**Evidence on this machine that pi can carry a local endpoint.** `~/.pi/agent/models-store.json` already holds a provider named `llama.cpp` whose two entries carry `"baseUrl": "http://msi-ws:8080/v1"` and `"api": "openai-completions"` — i.e. the catalog form is already in use for a non-cloud endpoint. `~/.pi/agent/settings.json` lists `llama.cpp/gemma-4-E4B-it-Q5_K_M` among `enabledModels`, and `defaultProvider` is `deepseek`. There is **no `models.json`** on this machine, and nothing in `~/.pi` references port `11434` or the name `ollama`.

**Caveat measured today.** The endpoint pi currently points at, `http://msi-ws:8080/v1`, did not answer: `curl -s -o /dev/null -w '%{http_code}' http://100.113.248.17:8080/v1/models` returned `http=000` (connection refused, 0.003 s). So pi's existing route to the MSI GPU is **down** at the time of writing; the live MSI endpoint is Ollama on `:11434`, which pi is not configured to use.

**Flag-vs-doc note.** The clone forwards `--models`, pi's *cycling scope* ("Sets a comma-separated scope for startup and cycling", `cli.md`), not `--model`. Whether a single `--models` pattern reliably selects the startup model in non-interactive `-p` mode is read from docs, not tested here.

## Hermes equivalents

Feature → pi (pi-subagents) → Hermes Agent → evidence/URL.

| Feature | pi-subagents | Hermes Agent | Evidence |
|---|---|---|---|
| **Isolation** | Fresh `pi` process, `--no-session`, no inherited context | Fresh child conversation; only `goal`+`context` arrive; own terminal session | `index.ts:441-446`, `index.ts:300`, `index.ts:814`; https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation |
| **Model per child** | Per-agent `model:` frontmatter → `--models` at spawn | Global pin only: `delegation.model` + `delegation.provider` / `delegation.base_url`; no per-task model parameter | `index.ts:180`, `index.ts:331`; https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation (Model Override) |
| **Parallel fan-out** | Several `subagent` calls in one turn run via `Promise.all` | `delegate_task(tasks=[…])` runs the whole array in parallel | `index.ts:634-639`, `README.md:24`; https://hermes-agent.nousresearch.com/docs/guides/delegation-patterns (Parallel Batch) |
| **Concurrency cap** | `Semaphore`, default 4, per process | `delegation.max_concurrent_children`, default 10 (floor 1, no ceiling) | `index.ts:99`, `index.ts:800`; https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation (Batch Mode Details) |
| **Depth cap** | Spawn allowlist (`subagent_agents` + `PI_SUBAGENT_ALLOWED`); worker→{scout,researcher} stops at depth 2 | `delegation.max_spawn_depth`, default 1 = flat; raise to 2 with `role="orchestrator"` | `index.ts:136-141`, `index.ts:352-355`, `worker.md:5`; …/delegation (Depth Limit and Nested Orchestration) |
| **Tool allowlist** | Per-agent `tools:` → `--tools` / `--no-tools`; custom tools via `--extension` | Children inherit the parent's toolsets; `delegate_task` has **no** model-facing `toolsets` parameter; `clarify`/`memory`/`delegate_task`/`execute_code` are stripped from leaf children | `index.ts:307-329`; …/delegation-patterns (Inherited Tool Access) |
| **Output handling** | Text only, no file handoff; head-truncated past `DEFAULT_MAX_BYTES` | Only the child's final summary enters the parent; optional `output_schema` validation with one bounded retry | `index.ts:598-605`, `README.md:38-40`; …/delegation (Structured Output) |
| **Headless one-shot / per-launch model** | — (pi: `pi -p --model …`) | `hermes -z [-m MODEL] [--provider PROVIDER]`, `hermes -p PROFILE`, `hermes chat -q --oneshot` | `hermes --help`, `hermes chat --help` (local, verified) |

Local config baseline for `coach` (`/home/pi-vault/.hermes/profiles/coach/config.yaml`): `delegation.max_iterations: 250`; `max_concurrent_children` and `max_spawn_depth` are left at their defaults (commented out). No `delegation.model`/`delegation.provider`/`delegation.base_url` is set.

## The MSI recipe

Target: `coach` runs its **main turn** on a big-context model, and **atomic low-context work** runs on the MSI Ollama models with zero extra configuration per call.

### Verified on this machine (commands actually run, this session, 2026-11-25)

1. **The MSI Ollama endpoint is live and speaks OpenAI-compatible HTTP.**
   - `curl -s http://100.113.248.17:11434/api/version` → `{"version":"0.40.7"}`.
   - `curl -s http://100.113.248.17:11434/api/tags` → five models: `gpt-oss:20b-64k` (20.9B, ctx 131072), `qwen3.5:9b-64k` (9.0B, ctx 262144, vision), `gpt-oss:20b`, `qwen3.5:9b`, `gemma-e4b:latest` (7.5B).
   - `curl -s http://100.113.248.17:11434/v1/models` → the same five ids under `data[].id`.
2. **The `coach` profile already points at that endpoint.** `config.yaml`: `model.default: "qwen3.5:9b-64k"`, `model.provider: "custom"`, `model.base_url: "http://100.113.248.17:11434/v1"`. Every `auxiliary.*` task (`title_generation`, `approval`, `compression` via openrouter/free, `curator`, `vision`, …) is already pinned to `qwen3.5:9b-64k` on the same base URL.
3. **Hermes routing to the local model works end to end.** Exact command and result:
   ```
   hermes -p coach -z "Reply with the single word: pong" \
     -m qwen3.5:9b-64k --provider custom \
     --usage-file …/scratch/smoke-usage.json
   ```
   stdout: `pong`; exit 0; elapsed 9 s. Usage file: `"model": "qwen3.5:9b-64k"`, `"provider": "custom"`, `estimated_cost_usd: 0.0`, `input_tokens: 14685`, `output_tokens: 40`, `api_calls: 1`, `completed: true`. **Observed model: `qwen3.5:9b-64k` on provider `custom` — confirmed.**
4. **`hermes -p <profile>` is a real global flag** (`hermes --help`: "Run any command against a named profile's home (also `--profile`)"), and `-z/--oneshot` prints only the final text.
5. **pi's existing MSI route is down.** `curl … http://100.113.248.17:8080/v1/models` → `http=000`.

### The recipe (configured from docs — not exercised)

**A. Per-invocation, no config change (works today, proven by the smoke call).** For a batch of one-shot atomic calls against the MSI, on `coach`:
```bash
hermes -p coach -z "<atomic task text>" -m qwen3.5:9b-64k --provider custom
# or, for a tool-using child, run it from a session whose delegation is pinned (B).
```

**B. Pin delegation to the MSI and keep the main model big (the design the brief wants).** Two edits in `/home/pi-vault/.hermes/profiles/coach/config.yaml`:
```yaml
model:
  default: "deepseek/deepseek-v4.1-flash"   # frontier model for thinking/planning
  provider: "openrouter"
  # keep base_url only for provider: custom; remove or leave unused

delegation:
  model: "qwen3.5:9b-64k"
  provider: "custom"
  base_url: "http://100.113.248.17:11434/v1"
  max_concurrent_children: 4                # local GPU is one box; do not flood it
  max_spawn_depth: 1
```
Docs precedence: `delegation.base_url` (direct endpoint) → `delegation.provider` → parent; `delegation.model` applies in all cases (…/delegation, Model Override). Every `delegate_task` child then runs on `qwen3.5:9b-64k` while the parent stays on the frontier model. Keep `max_concurrent_children` low: the MSI is one GPU, and the docs' default of 10 is a cloud-cost default, not a GPU default.

**C. If the pi route is chosen (reference only — UNVERIFIED).** Create `~/.pi/agent/models.json`:
```json
{
  "$schema": "https://pi.dev/schemas/models.schema.json",
  "providers": {
    "ollama": {
      "baseUrl": "http://100.113.248.17:11434/v1",
      "api": "openai-completions",
      "apiKey": "ollama",
      "models": [{ "id": "qwen3.5:9b-64k" }, { "id": "gpt-oss:20b-64k" }]
    }
  }
}
```
then set an agent's frontmatter to `model: ollama/qwen3.5:9b-64k`. Not created and not tested here.

### Stated separately — verified vs unverified

- **Verified:** MSI Ollama reachable and OpenAI-compatible; `coach` config already targets it; Hermes `-z` routing to `qwen3.5:9b-64k`/`custom` returns in 9 s at $0.00; the 14,685-token system-prompt cost of a trivial `coach` one-shot; llama.cpp router on `:8080` refused.
- **Read from docs, not exercised here:** the `delegation.model`/`provider`/`base_url` pin (B) and its precedence; `max_concurrent_children`/`max_spawn_depth` semantics; the pi `models.json` route (C); the pi `--models` startup semantics.
- **Not attempted (out of the brief's one-call budget):** a `delegate_task` batch actually running on the MSI; installing/building the pi-subagents clone.

## Gaps and unknowns

- **pi-subagents is not the extension this machine runs.** `~/.pi/agent/settings.json` `packages` installs `git:…/pi-interactive-subagents` and `npm:pi-durable-subagents`, not `amosblomqvist/pi-subagents`. The two share the *idea* (isolated children, allowlists) but are different code. The local bridge `~/.pi/agent/extensions/subagent-tool-extensions.ts` even registers against a different global, `globalThis.__pi_interactive_subagents`, than the clone's `__pi_subagents`.
- **Namespace drift in the clone.** `index.ts:11-12` imports from `@mariozechner/pi-coding-agent`, while the installed package and the clone's own README use `@earendil-works/pi-coding-agent`. On pi 1.2.0 the clone would likely fail to resolve its imports; it is also a 2026-05-22 snapshot.
- **"Atomic low-context" is relative.** The measured `coach` one-shot carried 14,685 input tokens before the user's text. On a local endpoint that is free in money but not in GPU time; a genuinely low-context worker would need a bare profile (`--safe-mode` or a profile with no SOUL/AGENTS/skills), which the brief did not authorise testing.
- **`delegate_task` gives no per-task model knob.** The delegation pin is global to the profile; you cannot route one task to the 20b model and another to the 9b model in the same batch. pi's per-agent `model:` is finer-grained on this axis.
- **Children inherit the parent's toolsets.** A delegated child cannot be handed a narrower toolset than the parent beyond the fixed child-blocked set (`clarify`, `memory`, `delegate_task`, `execute_code`). pi-subagents' per-agent `tools:` allowlist is stronger.
- **The MSI is a single GPU.** No measurement of throughput under N concurrent local children was taken; setting `max_concurrent_children` high risks the same queueing the MSI already shows on `:8080`.

## Sources kept / rejected

**Kept (read in full unless noted).**
- The clone `/home/pi-vault/.hermes/profiles/coach/cache/scratch/plan-2026-11-25/repos/pi-subagents` — `index.ts`, `tools/safe-bash.ts`, `agents/scout.md`, `agents/researcher.md`, `agents/worker.md`, `README.md`; commit `1f541897588b995144f0bb8e71a335d1c85b1e62`.
- pi docs (raw, `earendil-works/pi` main): `packages/coding-agent/docs/models.md`, `cli.md`, `providers.md`.
- Hermes docs: `https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation` and `https://hermes-agent.nousresearch.com/docs/guides/delegation-patterns` (head+middle read from the cached copy).
- Local config: `/home/pi-vault/.pi/agent/settings.json`, `models-store.json`, `pi-permissions.jsonc`; `/home/pi-vault/.hermes/profiles/coach/config.yaml`, `budget-leash.json`.
- Local CLIs: `hermes --help`, `hermes chat --help`, `pi --help`, `pi --version` (1.2.0), `hermes --version` (v0.23.3).
- Live endpoints: `http://100.113.248.17:11434/api/{version,tags}` and `/v1/models`; `http://100.113.248.17:8080/v1/models`.

**Rejected.**
- `~/.pi` session/`durable-subagents` JSONL dumps — multi-megabyte historical transcripts, no bearing on the mechanism.
- `https://github.com/earendil-works/pi` HTML landing page — carried folder listings only, no content; the raw `README.md` was used instead.
- `auth.json` and any key file — never opened, per the brief's boundary and the profile's no-secrets rule.

## Could not verify

- Whether the pi-subagents clone loads at all on pi 1.2.0 given its `@mariozechner/pi-coding-agent` imports — not built or run.
- Whether a single `--models` pattern (rather than `--model`) selects the startup model in non-interactive `pi -p` — read from `cli.md`, not tested.
- The `delegation.model` / `delegation.provider` / `delegation.base_url` pin actually routing a `delegate_task` child to the MSI — configured from docs, not exercised (the brief allowed one smoke call, which tested the `-z` path instead).
- The `~/.pi/agent/models.json` Ollama provider (recipe C) — not created, not tested.
- Whether pi can target the Ollama base URL *without* a `models.json` entry — per docs it cannot, but this was not tested.
- Concurrency/throughput of several simultaneous children against the single MSI GPU — not measured.
- The local `pi-interactive-subagents` / `pi-durable-subagents` internals — their source was not read; only their presence in `settings.json` and the bridge file was observed.

---
origen: ai — written by the deep-research profile from the clone, pi and Hermes docs, and live commands; it skipped `Θ/LLMn't` (never touched), `auth.json` (never opened), and the `~/.pi` session dumps (rejected as irrelevant). Nothing outside the destination file was modified.
