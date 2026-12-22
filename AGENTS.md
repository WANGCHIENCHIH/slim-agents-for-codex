# Project agent instructions

## Work

- Respect read-only, proposal-only and staged limits. Production changes require explicit authorization.
- Preserve unrelated work, encoding, BOM and line endings. Keep secrets and real customer data
  out of tests, logs, artifacts and commits. Stage only authorized files; commit, push, publication,
  release and deployment need task authorization. Confirm destructive actions. Messages to others need explicit authorization.

## Delegation

Handle small tasks directly. Delegate independent work by specialty when it materially improves quality, speed or verification. Give each assignment clear ownership and acceptance criteria. Avoid duplicate work and unnecessary recursion. The lead agent integrates and verifies the result.

## Verification and review

- Verify behavior at public entrypoints, rerun the original failure scenario and retain material-risk coverage. Use independent evidence for expected results.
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
- Keep installation and operating docs focused on required user actions. Routine completion and
  passing checks belong in the final response or commit description; necessary development history
  and evidence stay in existing records. Preserve explicit release, recovery and audit evidence requirements.
- Retain current outcome, relevant version/evidence, unresolved work and actual delivery status.
  Preserve valid requirements/scenarios, identifiers, commands, permissions and acceptance
  boundaries when simplifying; distinguish dated history and unadopted candidates.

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
