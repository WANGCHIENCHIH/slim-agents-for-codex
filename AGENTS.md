# Project agent instructions

Global AGENTS.md provides inherited defaults when present.
Keep required project safety, authorization and delivery rules in this repository.
User instructions take precedence over skill guidelines. Within task authorization,
linked workflows and skills add no confirmations for routine implementation choices.

## Work

- Respect explicit task scope, including read-only and proposal-only requests.
  Production changes require explicit task authorization.
- Use the declared environment; consult existing terminology and design documentation
  when terminology or design matters.
- Choose in-scope design, tools and execution order independently. Do not create planning
  artifacts or add dependencies unless the task or a demonstrated need calls for them.
- Preserve agreed scope and decisions across follow-ups until explicit pause, cancellation or
  replacement. Corrections steer ongoing work; complete affected checks, review and necessary docs.
- Preserve unrelated work, encoding, BOM and line endings. Keep secrets and real customer data
  out of tests, logs, artifacts and commits. Stage only authorized files; commit, push, publication,
  release and deployment need task authorization. Confirm destructive actions. Messages to others need explicit authorization.
- Keep standalone tools in their own delivery context unless the project depends on them.

## Verification and review

- Select the smallest checks that demonstrate affected behavior, data, safety and public
  contracts at stable public seams. Use isolated real-system checks when mocks cannot establish
  the changed contract. Choose test order according to risk and evidence, reuse adequate
  coverage and derive expectations from requirements or independent evidence.
- Use current test configuration and required gates. Broaden or repeat checks for new changes,
  failures, concrete affected risks or required release gates. Diagnose failures before rerunning,
  retain their evidence and reuse workarounds only for verified conditions. Reproduce the original
  bug scenario after the fix; preserve material-risk coverage when simplifying tests.
- Verify operational scripts through native commands, configuration checks and operation
  results. Avoid test fixtures that merely repeat commands; retain checks for non-trivial
  logic and data/security contracts.
- Remove redundant retirement tests while preserving coverage of current compatibility,
  authorization, data, migration and artifact boundaries. Deleted names alone do not
  justify permanent absence checks.
- Validate executable configuration with its native tool and scripts through their public runners.
  Inspect changed documents, links/anchors and generated artifacts where relevant; check prose
  content, UTF-8/BOM/newline and whitespace.
- Self-review routine work; use independent review for material risks, substantial independent
  scopes or an explicit request. Identify the scoped baseline and assess requirements,
  correctness, security, repository standards, coverage and unnecessary complexity.
- Inspect the actual deliverable and relevant running version/entry path. Report findings, checks
  and evidence gaps; distinguish tests from target-runtime, integration and device evidence.
  Stop once the requested outcome, necessary checks and review are complete.

## Records

- Follow accepted user requirements and declared operating contracts. For material requirement
  changes or a selected OpenSpec lifecycle task, use the [delivery conditions](docs/agents/delivery-workflow.md).
  Settled maintenance can use the accepted request and verified behavior without new planning artifacts.
- Update existing authoritative documentation when behavior or operating instructions change.
  Record consequential decisions and unresolved work in their owning location. Add a file or
  permanent tool only for a durable need existing resources cannot serve; link instead of duplicating.
- Keep installation and operating docs focused on required user actions. Routine completion and
  passing checks belong in the final response or commit description; necessary development history
  and evidence stay in existing records. Preserve explicit release, recovery and audit evidence requirements.
- Retain current outcome, relevant version/evidence, unresolved work and actual delivery status.
  Preserve valid requirements/scenarios, identifiers, commands, permissions and acceptance
  boundaries when simplifying; distinguish dated history and unadopted candidates.
- For multi-step cleanup, keep delete/retain decisions, verification and remaining work in
  one owning checklist so context changes do not lose the agreed boundaries.

## Document authority

1. Accepted requirements: `openspec/specs/`.
2. Selected target behavior and tasks: `openspec/changes/<change>/`.
3. Rationale: [architecture](docs/slim-codex-architecture.md) and relevant design docs;
   they do not override requirements.
4. Operations, testing, review and acceptance evidence: the relevant `docs/` area.
5. History only: archived reviews, `docs/superpowers/` when present, and Git history.

Missing main specs do not expand or block settled maintenance; record relevant gaps in the
existing task and create or synchronize specs only within authorized scope.

## Skills

Choose and read relevant skills without a separate opt-in; honor explicit user requests and
apply methods within the task's scope without extra approval or full-suite gates. Preserve
upstream skills; keep local adaptations here and OpenSpec artifact language/formatting in `openspec/config.yaml`.

- For an OpenSpec step, resolve and read the `SKILL.md` of the applicable skill available in this session, including project or user skills. If none applies, use the status and artifact instructions in the [delivery conditions](docs/agents/delivery-workflow.md).
- Assess complexity in the ordinary review; use a separate review only when it adds needed evidence.

## Repository context

Use `package.json` and [Development](README.md#development) for current environment,
commands and package checks.
For role contracts, model mappings or generated presets, read
[Adding a model-generation preset](docs/adding-a-preset.md) and
[Preset lifecycle](docs/preset-lifecycle.md); edit canonical sources and regenerate snapshots.
Package validation does not establish live model access or agent behavior.
