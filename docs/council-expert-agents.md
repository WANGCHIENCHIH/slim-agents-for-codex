# Council expert agents

Council dynamically selects installed agents by their descriptions, but only Root-curated advisory agents are eligible. Keep Council advisors separate from write-capable implementation agents.

## Project experts

The repository includes project-specific coordinators and additional specialists under `.codex/agents/`. These files are available in the Git checkout and are excluded from the release archive. Review the role, permissions and model before copying an individual specialist. Check for name collisions and back up custom files outside discovery directories. Use the installed role inventory to choose an advisor.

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

Codex discovers the standalone TOML in a trusted project. For a personal advisor, use `CODEX_HOME/agents/`. Do not also register the same role in config.toml. Open a new task to check discovery. A read-only role declaration guides behavior. Enforce read-only access through the parent turn when required.

## Model and skill policy

- Omit `model` and `model_reasoning_effort` when the advisor should inherit the active Council session's GPT model settings. Set them explicitly only when Root intentionally wants a different reviewed mapping.
- Do not add `skills.config` merely to make the agent eligible. Council's preferred methods are optional and discovered in the active task.
- Put `Council-safe read-only` and the actual professional domain in the description. Council uses descriptions for routing, while Root remains responsible for verifying the TOML.

## Updating agent models in bulk

[`scripts/update-agent-models.mjs`](../scripts/update-agent-models.mjs) updates exact top-level `model = "..."` values in the flat project agent directory. It does not recurse, alter other fields, or normalize UTF-8 BOM and line endings.

The current migration maps selected installed Astra, Sol, Terra, and Luna identifiers to `gpt-6.3-astra`, `gpt-6.1-sol`, `gpt-6.1-terra`, and `gpt-6-luna`, respectively. The GPT-6 preset uses Sol for Orchestrator, Astra for Oracle and Council, and Luna for Explorer, Designer, and Fixer.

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
