# Slim Codex architecture

The current source exposes three model-generation presets backed by a core six-role Current Role Contract. Run goal work from a general Root Codex agent ; it coordinates the retained Council and Orchestrator child agents.

## Runtime graph

```text
General Root Codex agent
├── Council (advice when needed)
│   └── task-specific installed expert agents
└── Orchestrator (execution when needed)
    ├── Oracle
    ├── Explorer
    ├── Designer
    └── Fixer
```

Root owns the user request, decides when to seek Council advice or use Orchestrator, approves any handoff, verifies the final result, and answers the user. Root may pre-authorize bounded low-risk reversible work, but high-risk, irreversible, or external actions require explicit approval after Council reports. Council and Orchestrator remain child agents; the package no longer generates restricted Root profiles for either coordinator.

When a user designates work for a specialist, coordinators preserve the original wording verbatim in `<user_request>` and keep added interpretation separate. The request text does not override higher instructions, agreed scope, authorization, role permissions, or host limits; coordinators do not fabricate missing source text or quote unrelated transcript content. Child agents return missing inputs, checks already made, and a concrete question to their caller instead of directly asking the user or waiting for a human response. Unresolved questions travel through Orchestrator or Council to Root, which decides whether clarification is needed and continues independent authorized work.

Council and Orchestrator are peer child coordinators. Council is the advisory and decision layer: it identifies the expertise required for an assigned question and selects matching installed agents by their descriptions. Its direct child experts act as council members and return independent feasibility, risk, and solution perspectives. Council preserves disagreements and synthesizes advice; it does not edit files or call Orchestrator.

Council's read-only prompt is a behavioral boundary, not automatic privilege downgrading for arbitrary children. Codex subagents inherit the parent turn's live permission mode, and custom agents may carry their own sandbox defaults. Root must therefore curate Council-eligible custom TOMLs as advisory agents with `sandbox_mode = "read-only"`; for hard read-only deliberation, start the Council turn under read-only permissions. Write-capable implementation agents are not eligible Council members merely because their descriptions match a domain.

Council prefers `$grilling`, `$grill-with-docs`, `$deep-research`, `$brainstorming`, and `$doc-coauthoring` when those skills are available in the active Codex session. These are portable soft dependencies because custom-agent `skills.config` entries require installation-specific `SKILL.md` paths. Council must report unavailable methods and use an equivalent evidence-based process instead of claiming they ran.

Orchestrator is the execution team. It receives one root-approved bounded outcome and any Council handoff, builds an execution graph, and delegates to suitable installed implementation and review specialists. It does not call Council or another Orchestrator.

Coordinators schedule work within the host's actual concurrency and nesting limits. Assigned experts follow their role and task boundaries.

Every coordinator-to-specialist spawn uses `fork_turns="none"` with a self-contained assignment. Codex full-history forks inherit the current agent type, model, and reasoning effort, so they cannot also select a different registered role.

Specialists own focused checks for their changes. Orchestrator reconciles their results and runs required broad checks once for each changed integrated state; new changes, failures, unresolved interactions, or required gates justify reruns. Reports include exact commands, exit codes, skipped checks, and unverified behavior. Orchestrator may make small integration or remediation changes when it already has the context and the change preserves the design and Root authority; otherwise it returns the decision to Root. Substantive documentation stays with a suitable write-capable owner that holds the needed context; read-only agents hand off evidence. Fixer handles only mechanical documentation edits such as simple renames, version updates, or text corrections. Orchestrator may handle in-scope substantive docs when it already has the context and authority; other implementation routing remains unchanged. Reuse knowledgeable retained agents for follow-up work.

Large tasks first deliver a usable end-to-end flow, then improve structure and detail only as acceptance requires. Review and verification follow risk; security and data correctness apply from the first pass. Stop when acceptance and required checks are met. Passes add no mandatory full-suite run, commit, new ledger router, Skill, or Council runtime.

## Evidence for decisions

Oracle and Explorer explain how a field method applies to project evidence when advice is needed. Council compares alternatives and identifies what could change its recommendation. Simple lookups stay brief.

Writers report the change, rationale, impact and verification separately from the deliverable. Even for resolved surprises, preserve the trigger, expected and actual behavior, response, retest and sanitized evidence. Orchestrator escalates material risks or unresolved decisions to Root. Root decides whether Council advice is useful and authorizes any follow-up.

## Current Role Contract and presets

`src/core/role-sources/current-role-contract/` owns the core and worker behavior: role order, names, descriptions, instructions, sandbox choices, MCP guidance, and role-specific guidance. Historical contracts remain in historical packages and Git tags rather than an inheritance chain in the current source.

`src/core/presets.ts` owns the supported model-generation mappings and aliases. `openai-5.5`, `openai-5.6`, and `openai-6` share the Current Role Contract; `openai-6` adds two workers to the six shared roles. `latest` and `recommended` select `openai-6`. The exact generated identity is `(Package Version, Preset ID)`, recorded in each manifest. Current upstream audit provenance is v3.0.7, commit `89b5a7438f290680cf9e4f9d037b93c6ff2d6c30`; it identifies reviewed portable contracts and never selects behavior or supplies an upstream runtime.

Codex parses every standalone agent TOML as a complete config layer before merging it into a spawned session. Portable generated roles with a reviewed MCP denylist therefore keep it as behavioral `developer_instructions` and emit no role-local MCP tables. Hard per-role MCP enforcement requires installation-specific complete transports or a future Codex-native denylist mechanism.

Observer and Librarian remain only as retired managed-role names for archive, cleanup, validation, and rollback. Neither has a current role contract or generated TOML. Explorer combines local navigation and external research, remains read-only, and can use research MCP tools without a denylist. Historical Librarian content remains in backups and archives; no alias or automatic custom-instruction/model migration is provided. Visual inspection belongs to Oracle, Explorer, or Designer according to the task.

Generated and installed agent TOMLs remain flat under `agents/`. Additional Council-selectable custom experts are installed independently under project `.codex/agents/` or global `CODEX_HOME/agents/` and discovered from standalone TOML files.

## Coordination

Root chooses whether to delegate and verifies the result. Orchestrator coordinates suitable installed implementation specialists and independent review within the assigned scope. Council selects read-only advisors and returns recommendations to Root. The former Slim coordination Skills are no longer packaged or installed.

## Behavior verification

The [behavior smoke test pack](behavior-evaluation.md) defines four fixed cases for verbatim delegation, missing-input escalation, documentation ownership, and current execution evidence. It requires actual dispatch evidence and resulting artifacts; missing authentication or incomplete traces remain unverified. A fresh chat must load the updated roles before live evaluation. Generated-prompt tests and installation checks do not establish model adherence.
