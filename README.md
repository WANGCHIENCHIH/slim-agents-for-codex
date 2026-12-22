# slim-agents-for-codex

[繁體中文](README.zh-TW.md) | English

Deterministic, reviewed Codex agent presets adapted from [alvinunreal/oh-my-opencode-slim](https://github.com/alvinunreal/oh-my-opencode-slim). The original role concepts and behavior are the work of that project; this repository provides a Codex-specific adaptation. This community project is not affiliated with OpenAI or the upstream project.

For official guidance on subagent workflows, custom agent TOML files, model and reasoning settings, and global `[agents]` controls, see [Subagents | ChatGPT Learn](https://learn.chatgpt.com/docs/agent-configuration/subagents).

## Quick start

This project is distributed through GitHub rather than the npm registry.

### Install a GitHub Release package

Download [slim-agents-for-codex-0.4.6.tgz](https://github.com/WANGCHIENCHIH/slim-agents-for-codex/releases/download/v0.4.6/slim-agents-for-codex-0.4.6.tgz) from the matching GitHub Release, then run:

```bash
npm install --global ./slim-agents-for-codex-0.4.6.tgz
slim-agents-codex list-presets
slim-agents-codex install --preset openai-6 --scope global
```

If you already have an installation, use `slim-agents-codex switch-preset --preset openai-6 --scope global` instead of `install`. Review the preview and back up customizations before confirming.

### Run from a source checkout

Version `0.4.6` installs eight standalone agents by default. The 157 TOMLs in this repository’s `.codex/agents/` include project-specific Council and Orchestrator definitions and 155 additional specialists. They are tracked in Git and excluded from the release package. To add a specialist, review and copy its individual TOML without overwriting an existing role.

```bash
npm ci
npm run build
node dist/cli.js list-presets
node dist/cli.js convert --preset openai-6 --output generated
node dist/cli.js install --preset openai-6
```

For an existing installation, use `node dist/cli.js switch-preset --preset openai-6` instead of `install` to archive and replace its managed agents.

`install` previews the resolved Preset ID, config path and backup before confirmation. Use `--scope global` for `CODEX_HOME` (or `~/.codex`) or `--scope project` for the current project’s `.codex`. Use `--codex-home PATH` to select another target and `--yes` for non-interactive installation.

Existing shared settings are preserved. The installer creates an `[agents]` table when needed and fills missing controls with defaults.

## Manual installation

Copy every agent TOML from `presets/<id>/agents/` to `CODEX_HOME/agents/` globally or `<project>/.codex/agents/` for a project. Merge the shared snippet into the matching config without duplicate role registrations. Preserve existing settings and make backups first. Historical packages retain their original contracts.

When upgrading manually from a seven-role installation, back up and remove or archive `agents/librarian.toml` outside the active agent discovery path, remove `[agents.librarian]` from the matching `config.toml`, and change role references to `explorer`. Explorer now handles local navigation and external research in read-only mode, including research MCP tools. Review any old Librarian custom instructions or model choices manually; they are not automatically merged. `switch-preset` performs the managed backup, archive, cleanup, and validation for top-level managed files. If a nested retired file such as `agents/legacy/librarian.toml` or `agents/legacy/observer.toml` is found, preview and the pre-write check reject the operation without writes; manually archive it outside the active `agents/` tree before retrying. Nested content is never automatically moved or deleted.

The CLI follows the same layout. Use `--scope global` for the global location or `--scope project` from a project root; use `--codex-home DIR` only when an explicit location is needed.

Installation preserves an existing `config.toml` file symlink and updates its resolved target. Backups stay beside the requested config path, and relative agent paths keep that config location as their base. Dangling links and targets changed after preview are rejected before installation writes. Caught failures restore the previewed target under the existing single-writer contract; concurrent writers and link changes during mutation remain outside that guarantee.

Do not place inactive legacy presets under `CODEX_HOME/agents/`: Codex recursively discovers TOML roles there. Store inactive copies under `CODEX_HOME/agent-presets/` instead.

## Preset lifecycle

The current source supports `openai-5.5`, `openai-5.6`, and `openai-6`, each naming an OpenAI model generation. All include the six core roles. `openai-6` also includes `luna_worker` and `terra_worker`, whose filenames use hyphens and whose sandbox settings inherit from the parent. `latest`, `recommended`, and commands without `--preset` use `openai-6`. See [Preset lifecycle](docs/preset-lifecycle.md) for the GPT-6 role mappings.

The exact output identity is `(Package Version, Preset ID)`. Same-generation prompt, policy, role, model, or effort maintenance changes the Package Version without adding a suffix ID. Retired IDs `openai-5.5.1` and `openai-5.6.1` through `openai-5.6.4` fail before writes and direct users to the unsuffixed ID or the corresponding historical package/tag. There is no automatic model fallback.

## Coordination model

Use a general Root Codex agent. Root owns the request and final verification and delegates by specialty when useful. Coordinators preserve user-designated task text and return unresolved questions to Root.

- `council` identifies the expertise needed, selects matching installed custom agents by description, and asks those direct child experts for independent feasibility, risk, and solution perspectives.
- `orchestrator` coordinates authorized domain implementers, workers, Designer and Fixer. Explorer and Oracle provide independent evidence and review.

Council and Orchestrator never spawn each other. Their experts follow their assigned scope and host concurrency and nesting limits. Additional domain experts such as backend, security, database, Docker, CI/CD, or UI/UX agents can be installed as normal TOMLs under `.codex/agents/` or `CODEX_HOME/agents/`; Council selects only Root-approved advisory agents from the available descriptions. Council-member TOMLs should use `sandbox_mode = "read-only"`, and hard read-only deliberation also requires the parent turn to run with read-only permissions because Codex reapplies live permission overrides to subagents.

Some project-scoped expert agent configurations under `.codex/agents/` are adapted from [VoltAgent/awesome-codex-subagents](https://github.com/VoltAgent/awesome-codex-subagents). They remain subject to the upstream MIT License; see the bundled [license notice](.codex/agents/awesome-codex-subagents.LICENSE).

See [Slim Codex architecture](docs/slim-codex-architecture.md) for the runtime graph, role contract, and package version boundary.

See [Council expert agents](docs/council-expert-agents.md) for the minimal read-only custom-agent TOML, model inheritance policy, bulk model-update script, and parent-permission limitation.

### Daily use

Open a new Codex task after installation. Describe your goal, acceptance criteria and any scope limits in the message. Root handles small tasks directly and delegates when specialist work improves quality, speed or verification. Council provides independent advice for consequential decisions, and Orchestrator coordinates multi-owner execution using suitable available implementation experts. Root integrates the results and verifies acceptance.

To encourage autonomous delegation, add this optional example to the applicable Root `AGENTS.md`. Installation does not write it automatically.

```markdown
Handle small tasks directly. Delegate independent work by expertise when it improves quality, speed or verification. Use Orchestrator for coordinated execution and Council for consequential decisions requiring independent advice. Arrange independent review when material risk warrants it. Return actionable findings to the owner and verify corrections. Root integrates and accepts the result.
```

Existing Slim Skills are no longer installed or updated by this package. The installer leaves previously installed Skill directories untouched. Review and remove those directories separately if they are no longer needed.

To add another model generation, follow the [Adding a model preset maintenance guide](docs/adding-a-preset.md).

## Commands

- `list-presets`
- `convert --preset ID --output DIR`
- `convert --all --output DIR`
- `convert --all --output DIR --check`
- `validate --path DIR [--preset ID]`
- `validate --codex-home DIR [--preset ID]`
- `install --preset ID [--scope global|project] [--codex-home DIR] [--yes]`
- `switch-preset --preset ID [--scope global|project] [--codex-home DIR] [--yes]`

`convert --check` compares generated snapshots without writing. `validate` compares installed roles with the generator. `switch-preset` backs up config and archives managed roles, preserves unrelated custom content, and validates the result. Installation does not establish model access or enforce a child sandbox.

For an existing managed installation, use `switch-preset`. It removes legacy managed registrations only when they contain the expected description and file path fields. Customized fields or paths stop the operation before writes for manual review. Shared settings are preserved and missing controls receive defaults. `install` rejects existing managed files or registrations and directs you to switch instead.

Agent discovery makes roles available to Codex. It does not itself dispatch work. Handle small tasks directly and delegate independent work when specialist expertise materially improves quality, speed, or verification. Give each writer a bounded scope and acceptance criteria, preserve others’ changes, and integrate and verify the results at the root.

Oracle, Explorer, and Council are intended for read-only investigation and advice. Orchestrator, Designer, and Fixer may implement within their authorized scope. Codex applies the parent session sandbox and MCP settings to subagents, so select a read-only parent session when a hard read-only boundary is required. The two workers inherit that boundary and can perform authorized implementation in a write-capable session. See [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents).

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
npm pack --dry-run
npm run pack:smoke
```

Requires Node.js 22.23.4+ on 22.x, 24.22.1+ on 24.x, or 26.12.1+ on newer versions. Run `npm run pack:smoke` after building to verify a packed installation in a temporary directory. Live model access and agent behavior require separate verification.

Use the four fixed cases in [Behavior smoke evaluation](docs/behavior-evaluation.md) for live delegation, missing-input escalation, documentation ownership, and current execution evidence. The procedure requires observable tool evidence; unavailable authentication or traces leave the behavior unverified.

## Maintenance status

This is a community, experimental project maintained on an as-needed basis. It does not promise immediate support for every new Codex model or configuration change. Preset IDs remain stable for a model generation. Same-generation contract or mapping maintenance ships as a new Package Version; adopting a new model generation adds one new unsuffixed Preset ID.

The package is intentionally marked private to prevent accidental publication to the npm registry. `npm pack` and installation from the resulting `.tgz` remain supported.
