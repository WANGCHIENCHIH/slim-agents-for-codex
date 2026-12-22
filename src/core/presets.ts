import { workerRoles } from "./role-sources/current-role-contract/worker-roles.js";
import packageJson from "../../package.json" with { type: "json" };
import { currentRoleContract } from "./role-sources/current-role-contract/index.js";
import type { Effort, Role } from "./role-sources/types.js";

export type { Effort, Role } from "./role-sources/types.js";

export interface Preset {
  id: string;
  adapter: "oh-my-opencode-slim";
  adapterSchemaVersion: 2;
  source: "alvinunreal/oh-my-opencode-slim";
  created: string;
  status: "supported";
  snapshotFormatVersion: 1;
  models: Record<string, { model: string; effort: Effort }>;
}

const mapping = (pairs: Record<string, [string, Effort]>): Preset["models"] => Object.fromEntries(Object.entries(pairs).map(([name, [model, effort]]) => [name, { model, effort }]));

export const presets: Record<string, Preset> = {
  "openai-5.5": { id: "openai-5.5", adapter: "oh-my-opencode-slim", adapterSchemaVersion: 2, source: "alvinunreal/oh-my-opencode-slim", created: "2026-07-12", status: "supported", snapshotFormatVersion: 1, models: mapping({ orchestrator: ["gpt-5.5", "medium"], oracle: ["gpt-5.5", "high"], explorer: ["gpt-5.4-mini", "low"], designer: ["gpt-5.4-mini", "medium"], fixer: ["gpt-5.5", "low"], council: ["gpt-5.5", "high"] }) },
  "openai-5.6": { id: "openai-5.6", adapter: "oh-my-opencode-slim", adapterSchemaVersion: 2, source: "alvinunreal/oh-my-opencode-slim", created: "2026-07-12", status: "supported", snapshotFormatVersion: 1, models: mapping({ orchestrator: ["gpt-5.6-terra", "high"], oracle: ["gpt-5.6-sol", "high"], explorer: ["gpt-6-luna", "low"], designer: ["gpt-6-luna", "medium"], fixer: ["gpt-6-luna", "high"], council: ["gpt-5.6-sol", "high"] }) },
  "openai-6": { id: "openai-6", adapter: "oh-my-opencode-slim", adapterSchemaVersion: 2, source: "alvinunreal/oh-my-opencode-slim", created: "2026-09-23", status: "supported", snapshotFormatVersion: 1, models: mapping({ orchestrator: ["gpt-6.1-sol", "high"], oracle: ["gpt-6.3-astra", "high"], explorer: ["gpt-6-luna", "low"], designer: ["gpt-6-luna", "medium"], fixer: ["gpt-6-luna", "high"], council: ["gpt-6.3-astra", "high"], luna_worker: ["gpt-6-luna", "max"], terra_worker: ["gpt-6.1-terra", "low"] }) },
};

export const aliases = { latest: "openai-6", recommended: "openai-6" } as const;
function rolesFor(id: string): Record<string, Role> {
  return id === "openai-6" ? { ...currentRoleContract.roles, ...workerRoles } : currentRoleContract.roles;
}

export function agentFilename(name: string) {
  return name.replaceAll("_", "-") + ".toml";
}

export const managedRoleNames = [...currentRoleContract.roleOrder, ...Object.keys(workerRoles), "librarian", "observer"];

const retiredPresets: Record<string, string> = {
  "openai-5.5.1": "openai-5.5",
  "openai-5.6.1": "openai-5.6",
  "openai-5.6.2": "openai-5.6",
  "openai-5.6.3": "openai-5.6",
  "openai-5.6.4": "openai-5.6",
};

export function resolvePreset(idOrAlias: string): Preset {
  const id = (aliases as Record<string, string>)[idOrAlias] ?? idOrAlias;
  const replacement = retiredPresets[id];
  if (replacement) throw new Error(`Retired preset: ${id}. Use ${replacement} for the current configuration; use the historical Package Version or Git tag for the exact historical configuration.`);
  const preset = presets[id];
  if (!preset) throw new Error(`Unknown preset: ${idOrAlias}`);
  const expected = Object.keys(rolesFor(id)).sort();
  const actual = Object.keys(preset.models).sort();
  if (actual.length !== expected.length || actual.some((name, index) => name !== expected[index])) throw new Error(`Preset ${id} must map exactly ${expected.length} roles from the Current Role Contract`);
  return preset;
}

const quote = (value: string) => JSON.stringify(value);
const multiline = (value: string) => `"""\n${value.replaceAll('"""', '\\"\\"\\"')}\n"""`;
const renderJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function renderAliases() {
  return renderJson(aliases);
}

export function generatePreset(idOrAlias: string) {
  const preset = resolvePreset(idOrAlias);
  const agents: Record<string, string> = {};
  const roles = rolesFor(preset.id);
  for (const [name, current] of Object.entries(roles)) {
    const model = preset.models[name];
    const deniedMcps = [...(current.disabledMcps ?? [])].sort();
    const mcpPolicy = deniedMcps.length > 0 ? `\n\nMCP denylist: ${deniedMcps.join(", ")}. Do not use these MCP servers in this role.` : "";
    agents[name] = `name = ${quote(current.name)}\ndescription = ${quote(current.description)}\nmodel = ${quote(model.model)}\nmodel_reasoning_effort = ${quote(model.effort)}\n${current.sandbox ? `sandbox_mode = ${quote(current.sandbox)}\n` : ""}developer_instructions = ${multiline(current.instructions + mcpPolicy)}\n`;
  }
  const snippet = `[agents]\nmax_threads = 6\nmax_depth = 2\n`;
  const manifest = renderJson({
    packageVersion: packageJson.version,
    presetId: preset.id,
    adapter: preset.adapter,
    adapterSchemaVersion: preset.adapterSchemaVersion,
    source: preset.source,
    upstreamVersion: "3.0.7",
    upstreamCommit: "89b5a7438f290680cf9e4f9d037b93c6ff2d6c30",
    created: preset.created,
    status: preset.status,
    snapshotFormatVersion: preset.snapshotFormatVersion,
  });
  return { preset, roles, roleOrder: Object.keys(roles), agents, snippet, manifest };
}
