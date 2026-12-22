import { copyFile, lstat, mkdir, readFile, readdir, realpath, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse } from "smol-toml";
import { agentFilename, generatePreset, managedRoleNames } from "./presets.js";

export interface InstallRequest {
  codexHome: string;
  preset: string;
  mode?: "install" | "switch";
  /** @deprecated Ignored. Skills are no longer managed. */
  skillsHome?: string;
}
export interface InstalledPresetValidationRequest {
  codexHome: string;
  preset: string;
  /** @deprecated Ignored. Skills are no longer managed. */
  skillsHome?: string;
}
export type RollbackStatus = "complete" | "incomplete";
export type RollbackFailurePhase = "restore" | "verify" | "cleanup";
export type RollbackFailureCategory = "config" | "agents" | "temporary" | "recovery";
export interface InstallRollbackFailure {
  category: RollbackFailureCategory;
  phase: RollbackFailurePhase;
  reason: string;
  error: unknown;
}

export class InstallRollbackError extends Error {
  readonly reason: string;

  constructor(
    readonly originalError: unknown,
    readonly rollback: RollbackStatus,
    readonly recoveryArtifacts: string[],
    readonly unresolved: string[] = [],
    readonly rollbackFailures: InstallRollbackFailure[] = [],
  ) {
    super(originalError instanceof Error ? originalError.message : String(originalError));
    this.name = "InstallRollbackError";
    this.reason = controlledInstallFailureReason(originalError);
  }
}

function controlledInstallFailureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.startsWith("Preview drift:")) return "managed state changed after preview";
  if (/managed role|managed agent|Role semantic|config_file/i.test(message)) return "installed preset validation failed";
  return "filesystem apply failed";
}

function controlledRollbackFailureReason(category: RollbackFailureCategory, phase: RollbackFailurePhase): string {
  const subject = {
    config: "config",
    agents: "managed agents",
    temporary: "temporary state",
    recovery: "recovery artifacts",
  }[category];
  if (phase === "restore") return `${subject} could not be restored`;
  if (phase === "cleanup") return `${subject} could not be cleaned`;
  return `${subject} could not be verified`;
}

export interface InstallPreview {
  request: InstallRequest;
  configPath: string;
  configTargetPath: string;
  configTargetIdentity: string;
  configBefore?: Buffer;
  temporaryPath: string;
  temporaryPathExisted: boolean;
  temporaryPathBefore?: Buffer;
  backupPath?: string;
  archivePath: string;
  updated: Buffer;
  files: Record<string, string>;
  managedFileContents: Record<string, Buffer>;
  existingManagedFiles: string[];
  inactiveManagedFiles: string[];
  resolvedPreset: string;
}

function validateControls(agents: Record<string, unknown> | undefined) {
  for (const key of ["max_threads", "max_depth"]) {
    const value = agents?.[key];
    if (value !== undefined && (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1)) throw new Error(`Expected positive integer ${key}`);
  }
}

function updateConfig(text: string, newline: string, mode: "install" | "switch"): string {
  const config = parse(text) as Record<string, unknown>;
  const agents = config.agents as Record<string, unknown> | undefined;
  const configured = managedRoleNames.filter((name) => agents?.[name] !== undefined);
  if (mode === "install" && configured.length) throw new Error(`Existing role conflict: ${configured[0]}. Use switch-preset to migrate legacy registration.`);
  for (const name of configured) {
    const role = agents![name] as Record<string, unknown>;
    if (!role || typeof role !== "object" || Object.keys(role).some((key) => !["description", "config_file"].includes(key)) ||
        typeof role.config_file !== "string" || ![`agents/${name}.toml`, `agents/${agentFilename(name)}`].includes(role.config_file.replaceAll("\\", "/"))) {
      throw new Error(`Custom managed role registration: ${name}. Review it before migration.`);
    }
  }
  // Keep the surrounding text and shared controls byte-for-byte when they exist.
  // Parse each header so quoted TOML role names receive the same migration checks.
  let skipping = false;
  const lines = text.split(newline).filter((line) => {
    if (/^\s*\[\[/.test(line)) skipping = false;
    if (configured.length && /^\s*\[[^\r\n\[\]]+\][ \t]*(?:#.*)?$/.test(line)) {
      skipping = false;
      if (/^\s*\[[^\[]/.test(line)) {
        const header = parse(line + newline) as Record<string, unknown>;
        const section = header.agents as Record<string, unknown> | undefined;
        skipping = Boolean(section && configured.some((name) => section[name] !== undefined));
      }
    }
    return !skipping || /^\s*#/.test(line);
  });
  let editable = lines.join(newline);
  const headers = [...editable.matchAll(/^\s*\[agents\][ \t]*(?:#[^\r\n]*)?(?:\r?\n|$)/gm)];
  if (headers.length === 0 && agents === undefined) {
    editable = editable.replace(/[\r\n]+$/, "") + (editable.length ? newline + newline : "") + "[agents]" + newline;
    headers.push(...editable.matchAll(/^\[agents\](?:\r?\n|$)/gm));
  }
  if (headers.length !== 1 || headers[0].index === undefined) throw new Error("Expected one [agents] table");
  const defaults = [
    ...(agents?.max_threads === undefined ? ["max_threads = 6"] : []),
    ...(agents?.max_depth === undefined ? ["max_depth = 2"] : []),
  ];
  validateControls(agents);
  const verifyConfig = (updated: string) => {
    const expected = parse(text) as Record<string, unknown>;
    const expectedAgents = (expected.agents ??= parse("[agents]").agents) as Record<string, unknown>;
    for (const name of configured) delete expectedAgents[name];
    expectedAgents.max_threads ??= 6;
    expectedAgents.max_depth ??= 2;
    if (!isDeepStrictEqual(parse(updated), expected)) throw new Error("Unsupported config layout. Preserve custom content and review legacy registration manually.");
    return updated;
  };
  if (!defaults.length) return verifyConfig(editable);
  const start = headers[0].index + headers[0][0].length;
  const prefix = headers[0][0].endsWith("\n") ? "" : newline;
  return verifyConfig(editable.slice(0, start) + prefix + defaults.join(newline) + newline + editable.slice(start));
}

async function existingManagedAgentFiles(codexHome: string): Promise<string[]> {
  try {
    const files = await readdir(join(codexHome, "agents"));
    const managedFiles = new Set(managedRoleNames.flatMap((name) => [agentFilename(name), `${name}.toml`]));
    return files.filter((name) => managedFiles.has(name)).sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

async function canonicalPath(path: string): Promise<string> {
  try {
    path = await realpath(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    path = resolve(path);
  }
  return process.platform === "win32" ? path.toLowerCase() : path;
}

async function configLocation(path: string): Promise<{ target: string; identity: string }> {
  let info;
  try {
    info = await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { target: path, identity: await canonicalPath(path) };
  }
  const physicalPath = await realpath(path);
  return {
    target: info.isSymbolicLink() ? physicalPath : path,
    identity: process.platform === "win32" ? physicalPath.toLowerCase() : physicalPath,
  };
}

async function filesBelow(root: string, directory = root): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(root, path));
    else files.push(relative(root, path));
  }
  return files.sort();
}

async function assertNoRetiredAgentFiles(codexHome: string, roleOrder: string[], nestedOnly: boolean): Promise<void> {
  const root = join(codexHome, "agents");
  if (!await pathExists(root)) return;
  const retired = new Set(managedRoleNames.filter((name) => !roleOrder.includes(name)).flatMap((name) => [agentFilename(name), `${name}.toml`]));
  for (const file of await filesBelow(root)) {
    if (retired.has(basename(file)) && (!nestedOnly || dirname(file) !== ".")) {
      throw new Error(`Retired managed agent file: ${file}. Move it outside the active agents directory before retrying.`);
    }
  }
}

async function managedAgentContents(codexHome: string, files: string[]): Promise<Record<string, Buffer>> {
  const contents: Record<string, Buffer> = {};
  for (const file of files) contents[file] = await readFile(join(codexHome, "agents", file));
  return contents;
}

async function temporaryPathSnapshot(path: string): Promise<{ existed: boolean; content?: Buffer }> {
  try {
    const info = await stat(path);
    return info.isFile() ? { existed: true, content: await readFile(path) } : { existed: true };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { existed: false };
    throw error;
  }
}

async function assertConfigUnchanged(preview: InstallPreview): Promise<void> {
  if ((await configLocation(preview.configPath)).identity !== preview.configTargetIdentity) {
    throw new Error("Preview drift: config target changed after preview");
  }
  let config: Buffer | undefined;
  try {
    config = await readFile(preview.configPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (preview.configBefore === undefined ? config !== undefined : config === undefined || !config.equals(preview.configBefore)) {
    throw new Error("Preview drift: config changed after preview");
  }
}

async function assertManagedAgentsUnchanged(preview: InstallPreview): Promise<void> {
  const currentManagedFiles = await existingManagedAgentFiles(preview.request.codexHome);
  if (JSON.stringify(currentManagedFiles) !== JSON.stringify(preview.existingManagedFiles)) {
    throw new Error("Preview drift: managed agent paths changed after preview");
  }
  const currentManagedFileContents = await managedAgentContents(preview.request.codexHome, currentManagedFiles);
  for (const file of currentManagedFiles) {
    if (!currentManagedFileContents[file].equals(preview.managedFileContents[file])) {
      throw new Error(`Preview drift: managed agent changed after preview: ${file}`);
    }
  }
}

async function assertPreviewUnchanged(preview: InstallPreview): Promise<void> {
  await assertConfigUnchanged(preview);
  await assertManagedAgentsUnchanged(preview);
}

const parseTomlFile = async (path: string) => parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));

export async function assertRoleDocument(name: string, expectedToml: string, actualTomlPath: string) {
  const actual = await parseTomlFile(actualTomlPath);
  const expected = parse(expectedToml);
  if (!isDeepStrictEqual(actual, expected)) throw new Error(`Role semantic drift: ${name}`);
}

export async function validateInstalledPreset({ codexHome, preset }: InstalledPresetValidationRequest): Promise<void> {
  const generated = generatePreset(preset);
  const configPath = join(codexHome, "config.toml");
  const config = await parseTomlFile(configPath) as Record<string, unknown>;
  const agents = config.agents as Record<string, unknown> | undefined;
  validateControls(agents);
  const configuredManagedRoles = managedRoleNames.filter((name) => agents?.[name] !== undefined);
  if (configuredManagedRoles.length) throw new Error(`Duplicate managed role registration: ${configuredManagedRoles[0]}. Use switch-preset to migrate to agent discovery.`);
  await assertNoRetiredAgentFiles(codexHome, generated.roleOrder, false);
  for (const name of generated.roleOrder) {
    await assertRoleDocument(name, generated.agents[name], join(codexHome, "agents", agentFilename(name)));
  }
  const expectedNames = new Set(generated.roleOrder);
  const seen = new Set<string>();
  for (const file of await filesBelow(join(codexHome, "agents"))) {
    if (!file.endsWith(".toml")) continue;
    const document = await parseTomlFile(join(codexHome, "agents", file));
    const name = document.name;
    if (typeof name !== "string" || !expectedNames.has(name)) continue;
    if (seen.has(name)) throw new Error(`Duplicate discovered managed agent name: ${name}`);
    seen.add(name);
  }
}

export async function previewInstall(request: InstallRequest): Promise<InstallPreview> {
  const configPath = join(request.codexHome, "config.toml");
  const config = await configLocation(configPath);
  let configExisted = true;
  let original: Buffer;
  try {
    original = await readFile(configPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    configExisted = false;
    original = Buffer.from("[agents]\nmax_threads = 6\nmax_depth = 2\n", "utf8");
  }
  const bom = original.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]));
  const body = original.subarray(bom ? 3 : 0).toString("utf8");
  if (body.includes("\uFFFD")) throw new Error("Invalid UTF-8 replacement character");
  const newline = body.includes("\r\n") ? "\r\n" : "\n";
  const generated = generatePreset(request.preset);
  await assertNoRetiredAgentFiles(request.codexHome, generated.roleOrder, true);
  const mode = request.mode ?? "install";
  const updatedText = updateConfig(body, newline, mode);
  const updated = Buffer.concat([bom ? Buffer.from([0xef, 0xbb, 0xbf]) : Buffer.alloc(0), Buffer.from(updatedText)]);
  const temporaryPath = `${config.target}.tmp-${process.pid}`;
  const temporary = await temporaryPathSnapshot(temporaryPath);
  const timestamp = Date.now();
  const existingManagedFiles = await existingManagedAgentFiles(request.codexHome);
  if (mode === "install" && existingManagedFiles.length) throw new Error(`Existing role conflict: ${existingManagedFiles[0]}. Use switch-preset to archive and replace managed files.`);
  const managedFileContents = await managedAgentContents(request.codexHome, existingManagedFiles);
  const activeFiles = new Set(Object.keys(generated.agents).map(agentFilename));
  const inactiveManagedFiles = existingManagedFiles.filter((name) => !activeFiles.has(name));
  return {
    request,
    configPath,
    configTargetPath: config.target,
    configTargetIdentity: config.identity,
    configBefore: configExisted ? original : undefined,
    temporaryPath,
    temporaryPathExisted: temporary.existed,
    temporaryPathBefore: temporary.content,
    backupPath: configExisted ? `${configPath}.backup-${timestamp}` : undefined,
    archivePath: join(request.codexHome, "agent-presets", "slim-agents-for-codex", `backup-${timestamp}`),
    updated,
    files: generated.agents,
    managedFileContents,
    existingManagedFiles,
    inactiveManagedFiles,
    resolvedPreset: generated.preset.id,
  };
}

async function attemptRollback(
  failures: InstallRollbackFailure[],
  category: RollbackFailureCategory,
  phase: RollbackFailurePhase,
  operation: () => Promise<unknown>,
): Promise<void> {
  try {
    await operation();
  } catch (error) {
    failures.push({ category, phase, reason: controlledRollbackFailureReason(category, phase), error });
  }
}

async function restoreManagedAgents(preview: InstallPreview, failures: InstallRollbackFailure[]): Promise<void> {
  const target = join(preview.request.codexHome, "agents");
  const expected = new Set(preview.existingManagedFiles);
  for (const file of await existingManagedAgentFiles(preview.request.codexHome)) {
    if (!expected.has(file)) await attemptRollback(failures, "agents", "restore", () => unlink(join(target, file)));
  }
  if (preview.existingManagedFiles.length === 0) return;
  await attemptRollback(failures, "agents", "restore", () => mkdir(target, { recursive: true }));
  for (const file of preview.existingManagedFiles) {
    await attemptRollback(failures, "agents", "restore", () => writeFile(join(target, file), preview.managedFileContents[file]));
  }
}

async function restoreConfig(preview: InstallPreview): Promise<void> {
  if (preview.configBefore === undefined) await rm(preview.configTargetPath, { force: true });
  else await writeFile(preview.configTargetPath, preview.configBefore);
}

async function restoreTemporaryPath(preview: InstallPreview): Promise<void> {
  if (preview.temporaryPathExisted) {
    if (preview.temporaryPathBefore !== undefined) await writeFile(preview.temporaryPath, preview.temporaryPathBefore);
    return;
  }
  await rm(preview.temporaryPath, { force: true });
}

async function assertTemporaryRestored(preview: InstallPreview): Promise<void> {
  if (preview.temporaryPathExisted) {
    if (!await pathExists(preview.temporaryPath)) throw new Error("Temporary commit path was not restored");
    if (preview.temporaryPathBefore !== undefined && !(await readFile(preview.temporaryPath)).equals(preview.temporaryPathBefore)) {
      throw new Error("Temporary commit path changed during rollback");
    }
  } else if (await pathExists(preview.temporaryPath)) {
    throw new Error("Temporary commit path remains after rollback");
  }
}

async function rollbackInstall(preview: InstallPreview): Promise<InstallRollbackFailure[]> {
  const failures: InstallRollbackFailure[] = [];

  await attemptRollback(failures, "config", "restore", () => restoreConfig(preview));
  await attemptRollback(failures, "agents", "restore", () => restoreManagedAgents(preview, failures));
  await attemptRollback(failures, "temporary", "cleanup", () => restoreTemporaryPath(preview));
  await attemptRollback(failures, "config", "verify", () => assertConfigUnchanged(preview));
  await attemptRollback(failures, "agents", "verify", () => assertManagedAgentsUnchanged(preview));
  await attemptRollback(failures, "temporary", "verify", () => assertTemporaryRestored(preview));
  return failures;
}

async function recoveryArtifacts(preview: InstallPreview): Promise<string[]> {
  const artifacts: string[] = [];
  for (const path of [preview.backupPath, preview.archivePath]) {
    if (path && await pathExists(path)) artifacts.push(path);
  }
  return artifacts;
}

export async function installPreset(preview: InstallPreview) {
  try {
    await assertPreviewUnchanged(preview);
    await assertNoRetiredAgentFiles(preview.request.codexHome, Object.keys(preview.files), true);
  } catch (error) {
    throw new InstallRollbackError(error, "complete", []);
  }
  try {
    if (preview.backupPath) await copyFile(preview.configPath, preview.backupPath);
    const target = join(preview.request.codexHome, "agents");
    await mkdir(target, { recursive: true });
    if (preview.existingManagedFiles.length > 0) {
      await mkdir(preview.archivePath, { recursive: true });
      for (const file of preview.existingManagedFiles) await copyFile(join(target, file), join(preview.archivePath, file));
    }
    for (const [name, content] of Object.entries(preview.files)) await writeFile(join(target, agentFilename(name)), content, "utf8");
    await writeFile(preview.temporaryPath, preview.updated);
    await rename(preview.temporaryPath, preview.configTargetPath);
    for (const file of preview.inactiveManagedFiles) await unlink(join(target, file));
    if (preview.backupPath) await stat(preview.backupPath);
    await validateInstalledPreset({ codexHome: preview.request.codexHome, preset: preview.resolvedPreset });
    return { target, backupPath: preview.backupPath, archivePath: preview.archivePath, preset: preview.resolvedPreset };
  } catch (error) {
    const rollbackFailures = await rollbackInstall(preview);
    let recovery: string[] = [];
    try {
      recovery = await recoveryArtifacts(preview);
    } catch (recoveryError) {
      rollbackFailures.push({
        category: "recovery",
        phase: "verify",
        reason: controlledRollbackFailureReason("recovery", "verify"),
        error: recoveryError,
      });
    }
    const rollback: RollbackStatus = rollbackFailures.length === 0 ? "complete" : "incomplete";
    const unresolved = [...new Set(rollbackFailures.map(({ category }) => category))];
    throw new InstallRollbackError(error, rollback, recovery, unresolved, rollbackFailures);
  }
}
