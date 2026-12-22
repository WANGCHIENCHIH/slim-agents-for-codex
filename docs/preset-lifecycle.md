# Preset lifecycle

A Preset ID identifies one supported OpenAI model generation. The current source exposes `openai-5.5`, `openai-5.6`, and `openai-6`; `latest`, `recommended`, and commands without `--preset` use `openai-6`. The `openai-5.6` Luna roles now use `gpt-6-luna`; other older-preset models and all reasoning efforts remain unchanged.

Standalone discovery was checked with Codex CLI 0.179.0 in an isolated personal home and a trusted project. The package does not declare a minimum Codex CLI version.

## GPT-6 mapping

| Role | Model | Reasoning effort |
| --- | --- | --- |
| orchestrator | gpt-6.1-sol | high |
| oracle | gpt-6.3-astra | high |
| explorer | gpt-6-luna | low |
| designer | gpt-6-luna | medium |
| fixer | gpt-6-luna | high |
| council | gpt-6.3-astra | high |
| luna_worker | gpt-6-luna | max |
| terra_worker | gpt-6.1-terra | low |

Only `openai-6` includes `luna_worker` and `terra_worker`, which inherit the parent sandbox. Their descriptions guide task selection, and inheritance allows authorized implementation while preserving a read-only parent boundary. A general Root coordinates Council advice and Orchestrator execution. Role instructions and permissions remain shared across model generations. Adding a preset does not reinstall or modify existing agents; `install` and `switch-preset` apply a selected preset to an installation.

## Migration to the six-role contract

Source version `0.4.10` retains the six-role contract and reviewed portable coordination contracts from upstream v3.0.7, commit `89b5a7438f290680cf9e4f9d037b93c6ff2d6c30`; this provenance does not import upstream runtime behavior. It also retains the earlier merge of Librarian research into read-only Explorer, including external research MCP access. Remaining model and effort mappings are unchanged. `switch-preset` backs up the config, archives historical managed files and Skills, and removes active Librarian entries alongside retired Observer entries. Unrelated custom roles and Skills are preserved. Historical backups and archives keep their original content; custom Librarian instructions and model choices require manual review before reuse with Explorer. For manual installation, remove or archive `agents/librarian.toml` outside agent discovery and remove `[agents.librarian]` from the matching config, then update role references.

Automatic archive and cleanup cover only top-level package-managed files. A nested retired Librarian or Observer file, such as `agents/legacy/librarian.toml`, causes preview and the check before the first mutation to reject the operation without writes. Manually archive it outside the active `agents/` tree before retrying; nested content is preserved and never automatically moved or deleted. Read-only validation also rejects nested retired files.

Caught installation failures use the existing scoped rollback and report whether restoration completed; crash, forced termination, power loss, and concurrent writers are outside that guarantee. Preserve reported recovery artifacts when rollback is incomplete. Start a new Codex task after a successful switch.

Source version `0.4.10` preserves existing configuration file symlinks: publish and rollback use the previewed physical target, while backups and relative agent paths retain the requested config location. Unresolvable links or changed targets fail before installation writes. Its coordination contract also attributes evidence to the current task, agent and execution; historical success does not release a current writer or complete a continuation. These prompts guide behavior without adding runtime race prevention.

For an existing config with one `[agents]` table, source version `0.4.9` fills only omitted `max_threads` and `max_depth` controls with `6` and `2`. Other entries, including `enabled`, are preserved. Explicit unsupported values still fail before mutation. Backups retain the original bytes.

## Version history

The exact generated configuration is identified by `(Package Version, Preset ID)`. Prompt, policy, role, model, or effort maintenance within an existing model generation changes only the Package Version. A new unsuffixed Preset ID is added only when the project adopts a new model generation.

Historical outputs are reproduced from their historical package version or Git tag. Retired suffix IDs are not aliases in the latest package and fail before mutation. Never move a published Git tag or replace a published Release asset.
