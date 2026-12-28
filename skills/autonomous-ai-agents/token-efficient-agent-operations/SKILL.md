---
name: token-efficient-agent-operations
description: "Use when reducing agent token/API costs safely."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [hermes, token-optimization, api-cost, prompt-size, toolsets]
---

# Token-Efficient Agent Operations

Use when a user wants to reduce LLM token/API consumption in Hermes or another tool-using agent while preserving required reliability and capabilities. Optimize from measured cost drivers, not assumptions.

## When to Use

- A user asks to cut token, context-window, API, or inference costs.
- A high-volume channel has too much fixed prompt/tool overhead.
- You need to choose between fewer tools, lower reasoning, compression, caching, or a narrower agent/profile.

## Principles

1. **Protect useful capability first.** Do not disable tools, lower reasoning, truncate context, or change models solely because they look expensive. Identify the actual recurring workload and preserve the capabilities it needs.
2. **Measure before and after every meaningful change.** Distinguish per-turn fixed prompt cost from task-specific user/context/tool-result tokens.
3. **Prefer fewer, better calls.** Batch independent reads/searches, avoid re-reading unchanged sources, cache deterministic or expensive analyses when valid, and give a compact synthesis rather than repeatedly reloading raw material.
4. **Make changes scoped.** Where possible, optimize the relevant platform (for example Telegram) rather than weakening all local/CLI workflows.
5. **Verify live behavior.** Config output alone is insufficient: check that the active gateway/process has adopted the change and that a representative task still succeeds.

## Baseline procedure for Hermes

1. Load the `hermes-agent` skill and its configuration reference; official Hermes docs remain authoritative.
2. Collect a baseline in as few command invocations as practical:
   - `hermes prompt-size` for system-prompt and tool-schema size;
   - `hermes insights` for actual token use and high-frequency tools;
   - `hermes config get compression` and `hermes config get agent` for current context/reasoning policy;
   - `hermes tools --summary` and, when changing a platform, `hermes tools list --platform <platform>`.
3. Classify costs:
   - **Fixed per turn:** system instructions, skills index, memories/profile, tool schemas.
   - **Growing per session:** conversation history and repeated tool outputs.
   - **Task-variable:** reasoning effort, number of calls, source/document size, media analysis.
4. Record the baseline and the reason for any proposed change. Use the compact evidence template in `references/hermes-cost-audit.md`.

## Optimization order

Apply the least invasive, highest-confidence intervention first:

1. **Workflow hygiene:** combine independent tool calls; deduplicate inputs; use targeted extraction; retain prior results instead of re-fetching/re-reading them.
2. **Platform-specific toolsets:** disable tools that are genuinely not needed on a high-volume channel. Tool schemas add fixed prompt cost on every turn. Keep a documented re-enable path.
3. **Reasoning policy:** use a lower reasoning level only for routine, bounded tasks; keep stronger reasoning for important decisions, coding, debugging, or high-stakes output.
4. **Context management:** ensure compression is enabled and tune only after observing long-session behavior. Preserve enough recent turns for coherence.
5. **Architecture changes:** split high-volume narrow workflows into an appropriately scoped profile/agent only after measurements justify the operational complexity.

## Safe change procedure

1. State the expected benefit and the capability trade-off.
2. Obtain user agreement before disabling a toolset, changing persistent reasoning defaults, changing models/providers, or altering other behavior-affecting settings.
3. Use Hermes CLI configuration commands, not manual `config.yaml` edits.
4. For toolsets, apply the change to the intended platform (for example: `hermes tools disable --platform telegram NAME`). Hermes applies toolset changes on a new session/reset; do not assume an in-progress session changed.
5. Check the active process/gateway status and run a representative task in the changed scope. For a running gateway, do not chain `hermes gateway restart` in the same shell/process that is serving the gateway: Hermes blocks self-restarts to avoid killing the caller. Apply configuration/tool changes first, then restart from an independent external shell or use a new session/reset when that is the documented activation mechanism. If restart cannot be independently verified, report the persistent change and activation status separately—never imply the restart succeeded.
6. Compare the same metrics after enough normal traffic to be meaningful. Roll back promptly if a needed capability or quality regresses.

## Pitfalls

- Do not treat a prompt-size report as billable-token accounting; it identifies likely fixed overhead, while provider accounting and `hermes insights` show observed usage.
- Do not optimize by loading a large skill or invoking tools merely to inspect routine facts when a prior verified result remains applicable.
- Do not repeatedly probe configuration one key at a time; batch independent diagnostics.
- Do not claim savings without an after measurement.
- Toolset changes must be designed around the user's actual channel needs; an unavailable tool can force more expensive workarounds later.

## User-facing reporting

Keep the report concise: baseline, largest measured drivers, proposed/implemented change, trade-off, verification status, and measured result. Clearly label proposals versus changes that are live.

## References

- `references/hermes-cost-audit.md` — compact evidence template and commands for a repeatable Hermes token-cost audit.
