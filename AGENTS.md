# Project agent instructions

These repository rules work without a personal global AGENTS.md.

## Working conventions

- Read relevant code, callers, tests and requirements. Use the project's declared environment
  and public commands; consult existing glossary entries and ADRs when terminology or design matters.
- Make the smallest justified change and preserve unrelated work, encoding, BOM and line endings.
  Keep private data and credentials out of tests, logs, artifacts and commits.
- Keep standalone tools in their own delivery context; integrate them with the host project's
  scripts or builds only when that project depends on them.

## Scope and approval gates

- Choose design, tools, skills and execution order within the requested outcome and its
  necessary dependencies. Preserve agreed constraints, responsibilities and operating
  interfaces; skip optional improvements and carry authorized work through checks and review.
- Ask only when a material scope, acceptance, data, security, cost or external-effect decision
  remains unresolved and outside existing authorization. Discover facts first, continue
  independent work, and honor read-only, proposal and staged stops. Silence is not approval.
- Preserve scope and prior decisions across follow-ups; corrections steer ongoing work until
  explicit pause, cancellation or replacement. Stage only authorized files. Commit, push,
  publication, release and deployment need task authorization; confirm destructive actions.
  Messages to others need explicit authorization.
- For material requirement changes or a selected OpenSpec lifecycle task, use the
  [delivery conditions](docs/agents/delivery-workflow.md). Settled maintenance can use the
  accepted request and verified behavior without creating planning artifacts.

## Skills

Choose skills for the task without a separate opt-in and honor explicit user requests.
Read a skill when using it; apply its methods within these scope and risk boundaries,
without extra approval or full-suite gates. Preserve upstream skills; keep local adaptations
here and OpenSpec artifact language/formatting in `openspec/config.yaml`.

- Before invoking/recommending an OpenSpec skill, verify its `SKILL.md` under
  `.agents/skills/` or `.codex/skills/`. When none owns the artifact step, use the status
  and artifact instructions in the [delivery conditions](docs/agents/delivery-workflow.md).
- A separate `ponytail-review` is opt-in; assess complexity in the ordinary review.

## Verification and review

- Protect observable behavior, data, safety and public contracts at stable public seams.
  Bug fixes, core behavior and high-risk logic/data/contracts start with a minimal failing
  behavior test. Low-risk changes with adequate coverage may be changed then checked;
  derive expectations from requirements or independent evidence.
- Use current test configuration and required gates. Run the smallest sufficient checks;
  broaden or repeat only for new changes, failures, concrete risks directly affected by this
  change or required gates. Deliver once the requested outcome, required checks and review are complete.
  Reuse workarounds only for verified conditions. Diagnose failures, retain their evidence
  and rerun affected checks; reproduce the original bug scenario after the fix.
- Prose needs content, link/anchor, UTF-8/BOM/newline and whitespace checks. Validate executable
  configuration natively and scripts through their public runners in their implementation
  language. Preserve material-risk coverage when simplifying tests.
- Self-review routine work; use independent review for material risks, substantial independent
  scopes or an explicit request. Identify the scoped baseline and assess requirements,
  correctness, security, repository standards, coverage and unnecessary complexity.
  For code requiring independent review, use `code-review` with separate Standards and Spec axes.
- Inspect the actual deliverable and relevant running version/entry path. Report findings,
  completed checks and evidence gaps that affect the requested result or delivery decision.
  Tests, documents and checked tasks establish only the layer they exercise.

## Document authority

1. Accepted requirements: `openspec/specs/`.
2. Selected target behavior and tasks: `openspec/changes/<change>/`.
3. Rationale: `docs/adr/`; it does not override requirements.
4. Operations, testing, review and acceptance evidence: the relevant `docs/` area.
5. History only: archived reviews, `docs/superpowers/` when present, and Git history.

Missing main specs do not expand or block settled maintenance; record relevant gaps in the
existing task and create or synchronize specs only within authorized scope.

## Maintenance records

- Update existing authoritative specs/docs when behavior or operating instructions change,
  or when consequential decisions or unresolved work need a handoff. A new file or permanent
  tool needs a durable purpose existing resources cannot serve.
- Keep installation and operating docs focused on the audience's required actions. Routine
  completion and passing checks belong in the final response or commit description; necessary
  development history and evidence stay in existing records. Explicit release, recovery and
  audit evidence requirements still apply.
- Keep each requirement, decision and result in one authoritative location; link elsewhere.
  Retain current outcome, relevant version/evidence, unresolved work and actual delivery status.
  Preserve valid requirements/scenarios, identifiers, commands, permissions and acceptance
  boundaries when simplifying; distinguish dated history and unadopted candidates.

## Repository context

This is a TypeScript/Node.js CLI. Use `package.json` and
[Development](README.md#development) for current environment, commands and package checks.
For role contracts, model mappings or generated presets, read
[Adding a model-generation preset](docs/adding-a-preset.md) and
[Preset lifecycle](docs/preset-lifecycle.md); edit canonical sources and regenerate snapshots.
Package validation does not establish live model access or agent behavior.

Keep `docs/` and `openspec/` local-only; preserve their files and exclude their contents
from Git staging. Their local comparison baseline is `.git/local-docs-baseline/`.
After changing either directory, use `git diff --no-index` against its matching baseline
directory, save both directories' content diffs to `.git/local-docs.diff`, and open that
file for the user. Preserve the baseline until the user requests a new comparison point.
