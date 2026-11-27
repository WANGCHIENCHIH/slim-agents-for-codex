# Council expert agents

Council dynamically selects installed agents by their descriptions, but only Root-curated advisory agents are eligible. Keep Council advisors separate from write-capable implementation agents.

## Consolidated project experts

The project TOMLs are a portable source set for project-local or global installation. The same role installed in both scopes is an intentional copy, not a redundant role. Consolidate overlapping responsibilities within the project set first, carry required checks into a retained project-local role, then sync that role and remove the retired filenames from the global installation. A project must not depend on a replacement available only in the maintainer's global directory.

The 2026-09-27 consolidation retires 17 overlapping roles. Use these retained roles for new assignments and update any external prompts that still name a retired role:

| Retired roles | Retained project role | Responsibilities preserved |
| --- | --- | --- |
| `context-manager`, `search-specialist` | `code-mapper` | Ranked code evidence, call paths, constraints, and compact handoffs; external evidence uses `research-analyst` or `docs-researcher`. |
| `codebase-orchestrator` | `architect-reviewer` | Read-only refactor proposals, exclusions, diff previews, risk ordering, and execution handoff. |
| `workflow-orchestrator`, `it-ops-orchestrator`, `scrum-master` | `project-manager` | Advisory assignment plans, bounded ownership, integration gates, operational change windows, rollback, and measured flow improvements. |
| `error-coordinator` | `debugger` | Causal failure clusters, investigation priorities, and non-overlapping specialist recommendations. |
| `deployment-engineer` | `devops-engineer` | Rollout strategy, application/schema ordering, health gates, audit trail, and partial-rollout recovery. |
| `database-optimizer` | `sql-pro` | Workload evidence, plans, indexing costs, locking, and normal/stressed-path measurements. |
| `api-documenter`, `readme-generator` | `documentation-engineer` | Source-backed commands, README content, API contracts, auth/errors, and runnable examples. |
| `knowledge-synthesizer`, `data-researcher` | `research-analyst` | Evidence synthesis, metric alignment, measured versus inferred claims, and unresolved contradictions. |
| `business-analyst`, `platform-product-manager` | `product-manager` | Requirements, scope, acceptance criteria, developer adoption, and platform-value measures. |
| `cli-developer` | `tooling-engineer` | Argument precedence, shell behavior, help, output schemas, and exit contracts. |
| `market-researcher` | `competitive-analyst` | Buyer segments, demand, pricing, positioning, and build-versus-buy decisions. |

Retained roles keep their model, reasoning effort, and sandbox settings. Read-only advisory work stays separate from execution. Database operations, PostgreSQL-specific analysis, Terraform/Terragrunt, PowerShell editions, scientific/statistical methods, trend analysis, and specialized AI/UX methods remain distinct. The six packaged Slim roles and versioned presets are unchanged.

Assignments moved from a retired role use the retained role's configured effort: `scrum-master`, `knowledge-synthesizer`, `data-researcher`, and `platform-product-manager` move from `medium` to `high`; `cli-developer` moves from `high` to `medium`. No alias-specific model or effort overrides are added.

For an existing installation, back up affected files outside the discovered `agents` directories before syncing, inspect any local customizations, and remove retired config references if present. Keep global-only agents outside this mapping. Start a new Codex task to verify the updated role list; parsing TOML and checking file contents alone do not prove live dispatch or task quality.

## Minimal project agent

Create a project-scoped file such as `.codex/agents/backend-advisor.toml`:

```toml
name = "backend-advisor"
description = "Council-safe read-only backend advisor for API architecture, service boundaries, reliability, and implementation risk."
sandbox_mode = "read-only"
developer_instructions = """
You are an independent Council advisor. Inspect the assigned evidence, distinguish facts from assumptions, evaluate feasible approaches and risks, and return concise advice with uncertainties. Do not edit files, execute implementation, deploy, or delegate.
"""
```

Register it in the project `.codex/config.toml` that will load the role:

```toml
[agents.backend-advisor]
description = "Council-safe read-only backend advisor for API architecture, service boundaries, reliability, and implementation risk."
config_file = "agents/backend-advisor.toml"
```

The `config_file` path is relative to that `config.toml`. Use the same pattern under `CODEX_HOME/agents/` for a global advisor.

## Model and skill policy

- Omit `model` and `model_reasoning_effort` when the advisor should inherit the active Council session's GPT model settings. Set them explicitly only when Root intentionally wants a different reviewed mapping.
- Do not add `skills.config` merely to make the agent eligible. Council's preferred methods are optional and discovered in the active task.
- Put `Council-safe read-only` and the actual professional domain in the description. Council uses descriptions for routing, while Root remains responsible for verifying the TOML.

## Updating agent models in bulk

[`scripts/update-agent-models.mjs`](../scripts/update-agent-models.mjs) updates exact top-level `model = "..."` values in the flat project agent directory. It does not recurse, alter other fields, or normalize UTF-8 BOM and line endings.

The current migration maps `gpt-6-sol` and `gpt-5.6-terra` to `gpt-6.1-sol`, `gpt-5.6-sol` to `gpt-6-astra`, and `gpt-5.6-luna` to `gpt-6-luna`. It updates installed agents only. The `openai-6` generator uses `gpt-6.1-sol` for Orchestrator; both `openai-5.6` and `openai-6` use `gpt-6-luna` for Luna roles. Other older-preset models and all reasoning efforts remain unchanged.

When model mappings change:

1. Edit `modelMap` at the top of the script. Keep each reviewed old-to-new model mapping explicit.
2. Preview from the repository root:

   ```bash
   node scripts/update-agent-models.mjs --dry-run
   ```

3. Confirm the matched count and inspect the intended scope, then apply:

   ```bash
   node scripts/update-agent-models.mjs
   ```

4. Run the preview again; an idempotent update reports `Matched 0 agent file(s)`.
5. Inspect `git diff -- .codex/agents` and run the focused behavior test:

   ```bash
   npm test -- --run tests/update-agent-models.test.ts
   ```

The default directory is `.codex/agents`. Use `--directory PATH` before `--dry-run` or apply when updating another flat agent directory. Restart with a new Codex task after changing agent configuration.

## Permission limitation

[Codex subagents inherit the parent turn's live permission mode](https://learn.chatgpt.com/docs/agent-configuration/subagents.md). A read-only custom agent file is therefore necessary but may not override a broader live permission choice. For enforced read-only deliberation, start the Council turn under read-only permissions. In a workspace-write turn, advisory behavior is an instruction boundary rather than guaranteed privilege reduction.

After adding or changing custom agent files or config, start a new Codex task before testing the role.
