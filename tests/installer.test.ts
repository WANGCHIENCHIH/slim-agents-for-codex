import { access, cp, lstat, mkdir, mkdtemp, readdir, readFile, readlink, realpath, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { installPreset, packagedSkillsHome, previewInstall } from "../src/core/installer.js";
import { runCli } from "../src/cli.js";

const fsFault = vi.hoisted(() => ({
  failWritePaths: [] as string[],
  validationConfigPath: undefined as string | undefined,
  writeAttempts: [] as string[],
  rmAttempts: [] as string[],
  failureInjectedPaths: [] as string[],
  configLinks: {} as Record<string, string>,
  renameTargets: [] as string[],
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  const pathOf = (value: unknown): string => typeof value === "string" ? value : String(value);
  return {
    ...actual,
    lstat: async (...args: any[]) => {
      const result = await (actual.lstat as (...inner: any[]) => Promise<any>)(...args);
      if (fsFault.configLinks[pathOf(args[0])]) result.isSymbolicLink = () => true;
      return result;
    },
    realpath: async (path: string) => actual.realpath(fsFault.configLinks[path] ?? path),
    copyFile: async (source: string, destination: string) => actual.copyFile(fsFault.configLinks[source] ?? source, destination),
    rename: async (source: string, destination: string) => {
      fsFault.renameTargets.push(destination);
      return actual.rename(source, destination);
    },
    readFile: async (...args: any[]) => {
      const path = pathOf(args[0]);
      const result = await (actual.readFile as (...inner: any[]) => Promise<any>)(fsFault.configLinks[path] ?? args[0], ...args.slice(1));
      if (path !== fsFault.validationConfigPath) return result;
      const text = typeof result === "string" ? result : result.toString("utf8");
      if (!text.includes("[agents.orchestrator]")) return result;
      const drifted = text.replace('config_file = "agents/orchestrator.toml"', 'config_file = "agents/unrelated.toml"');
      return typeof result === "string" ? drifted : Buffer.from(drifted);
    },
    writeFile: async (...args: any[]) => {
      const path = pathOf(args[0]);
      fsFault.writeAttempts.push(path);
      if (fsFault.failWritePaths.includes(path) && !fsFault.failureInjectedPaths.includes(path)) {
        fsFault.failureInjectedPaths.push(path);
        throw new Error("injected write failure");
      }
      return (actual.writeFile as (...inner: any[]) => Promise<any>)(fsFault.configLinks[path] ?? args[0], ...args.slice(1));
    },
    rm: async (...args: any[]) => {
      const path = pathOf(args[0]);
      fsFault.rmAttempts.push(path);
      return (actual.rm as (...inner: any[]) => Promise<any>)(...args);
    },
  };
});

describe("safe installation", () => {
  describe.each(["resolved-path seam", "real file symlink"] as const)("%s", (kind) => {
    let reportedUnavailable = false;
    async function linkConfig(path: string, target: string, skip: (reason: string) => void): Promise<void> {
      if (kind === "resolved-path seam") {
        await writeFile(path, "synthetic link fixture");
        fsFault.configLinks[path] = resolve(dirname(path), target);
        return;
      }
      try {
        await symlink(target, path, "file");
      } catch (error) {
        if (process.platform === "win32" && ["EPERM", "EACCES"].includes((error as NodeJS.ErrnoException).code ?? "")) {
          const reason = `Real Windows file symlink unavailable: ${(error as NodeJS.ErrnoException).code}`;
          if (!reportedUnavailable) console.warn(reason);
          reportedUnavailable = true;
          skip(reason);
          return;
        }
        throw error;
      }
    }

    async function linkDestination(path: string): Promise<string> {
      return fsFault.configLinks[path] ?? await readlink(path);
    }

    for (const { mode, relativeTarget } of [
      { mode: "install" as const, relativeTarget: true },
      { mode: "switch" as const, relativeTarget: false },
    ]) {
      it(`preserves a config symlink during ${mode} and validates agents relative to its logical location`, async (context) => {
        const root = await mkdtemp(join(tmpdir(), "slim-linked-config-"));
        const home = join(root, "home");
        const configPath = join(home, "config.toml");
        const target = join(root, "stored", "settings.toml");
        let original = Buffer.from('\uFEFF[agents]\r\nmax_threads = 6\r\nmax_depth = 1\r\n', "utf8");
        await mkdir(home);
        await mkdir(dirname(target));
        await writeFile(target, original);
        await linkConfig(configPath, relativeTarget ? relative(home, target) : target, context.skip);
        const destination = await linkDestination(configPath);
        if (mode === "switch") {
          await installPreset(await previewInstall({ codexHome: home, preset: "openai-5.6" }));
          original = await readFile(target);
        }
        const preview = await previewInstall({ codexHome: home, preset: "openai-6", mode });

        expect(preview.configPath).toBe(configPath);
        expect(dirname(preview.temporaryPath)).toBe(await realpath(dirname(target)));
        expect(preview.backupPath).toContain(`${configPath}.backup-`);
        await installPreset(preview);

        expect((await lstat(configPath)).isSymbolicLink()).toBe(true);
        expect(await linkDestination(configPath)).toBe(destination);
        expect(await readFile(target)).toEqual(preview.updated);
        expect(await readFile(preview.backupPath!)).toEqual(original);
        expect(await readFile(join(home, "agents", "orchestrator.toml"), "utf8")).toContain('name = "orchestrator"');
        await expect(access(join(dirname(target), "agents"))).rejects.toThrow();
        expect(await runCli(["validate", "--codex-home", home, "--skills-home", preview.skillsHome], { log: () => undefined, confirm: async () => false })).toBe(0);
      });
    }

    it("preserves a config symlink and restores its target after post-apply validation fails", async (context) => {
      const root = await mkdtemp(join(tmpdir(), "slim-linked-rollback-"));
      const home = join(root, "home");
      const configPath = join(home, "config.toml");
      const target = join(root, "settings.toml");
      const original = Buffer.from("[agents]\nmax_threads = 6\nmax_depth = 1\n");
      await mkdir(home);
      await writeFile(target, original);
      await linkConfig(configPath, target, context.skip);
      const destination = await linkDestination(configPath);
      const preview = await previewInstall({ codexHome: home, preset: "openai-6" });
      preview.files.orchestrator = preview.files.orchestrator.replace('name = "orchestrator"', 'name = "drifted"');

      await expect(installPreset(preview)).rejects.toMatchObject({ rollback: "complete" });

      expect(fsFault.renameTargets).toContain(await realpath(target));
      expect((await lstat(configPath)).isSymbolicLink()).toBe(true);
      expect(await linkDestination(configPath)).toBe(destination);
      expect(await readFile(target)).toEqual(original);
      expect(await readFile(preview.backupPath!)).toEqual(original);
      await expect(access(join(home, "agents", "orchestrator.toml"))).rejects.toThrow();
      await expect(access(join(preview.skillsHome, "slim-council"))).rejects.toThrow();
      await expect(access(preview.temporaryPath)).rejects.toThrow();
    });

    it("rejects a dangling config symlink during preview without writes", async (context) => {
      const root = await mkdtemp(join(tmpdir(), "slim-linked-dangling-"));
      const configPath = join(root, "config.toml");
      const target = join(root, "missing.toml");
      await linkConfig(configPath, target, context.skip);
      const destination = await linkDestination(configPath);
      const before = await readdir(root);

      await expect(previewInstall({ codexHome: root, preset: "openai-6" })).rejects.toThrow(/config.*(link|target)|ENOENT/i);

      expect(await readdir(root)).toEqual(before);
      expect(await linkDestination(configPath)).toBe(destination);
      await expect(access(target)).rejects.toThrow();
    });

    it("rejects byte-identical config symlink retargeting before any installation writes", async (context) => {
      const root = await mkdtemp(join(tmpdir(), "slim-linked-retarget-"));
      const home = join(root, "home");
      const configPath = join(home, "config.toml");
      const target = join(root, "first.toml");
      const nextTarget = join(root, "second.toml");
      const original = Buffer.from("[agents]\nmax_threads = 6\nmax_depth = 1\n");
      await mkdir(home);
      await writeFile(target, original);
      await writeFile(nextTarget, original);
      await linkConfig(configPath, target, context.skip);
      const preview = await previewInstall({ codexHome: home, preset: "openai-6" });
      if (kind === "resolved-path seam") fsFault.configLinks[configPath] = nextTarget;
      else {
        await unlink(configPath);
        await symlink(nextTarget, configPath, "file");
      }
      const before = await readdir(home);

      await expect(installPreset(preview)).rejects.toThrow(/Preview drift: config.*target/i);

      expect(await readdir(home)).toEqual(before);
      expect(await readFile(target)).toEqual(original);
      expect(await readFile(nextTarget)).toEqual(original);
      await expect(access(preview.backupPath!)).rejects.toThrow();
      await expect(access(preview.archivePath)).rejects.toThrow();
      await expect(access(preview.temporaryPath)).rejects.toThrow();
    });
  });

  it.runIf(process.platform === "win32")("treats case-only variants of the packaged Skill path as the same location", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-same-skills-"));

    const preview = await previewInstall({ codexHome: home, skillsHome: packagedSkillsHome.toUpperCase(), preset: "openai-5.6" });

    expect(preview.installSkills).toBe(false);
    expect(preview.existingManagedSkills).toEqual([]);
  });

  it("rejects retired installation IDs before creating any files", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-retired-install-"));
    const skillsHome = join(home, "skills");

    await expect(runCli(["install", "--preset", "openai-5.6.4", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: () => undefined,
      confirm: async () => false,
    })).rejects.toThrow(/Retired preset: openai-5\.6\.4.*Use openai-5\.6.*Package Version.*Git tag/i);

    expect(await readdir(home)).toEqual([]);
  });

  it("installs into a fresh Codex home without mutating during preview", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-fresh-"));
    const configPath = join(home, "config.toml");

    const preview = await previewInstall({ codexHome: home, preset: "openai-5.6" });

    expect(preview.backupPath).toBeUndefined();
    await expect(access(configPath)).rejects.toThrow();

    const result = await installPreset(preview);

    expect(result.backupPath).toBeUndefined();
    expect(await readFile(configPath, "utf8")).toContain("[agents.orchestrator]");
    expect(await readFile(configPath, "utf8")).toContain("max_depth = 2");
    expect(await readFile(join(home, "agents", "council.toml"), "utf8")).toContain('name = "council"');
  });

  it("installs into an existing config whose [agents] table omits optional controls", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-missing-controls-install-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const customAgent = join(home, "agents", "backend-advisor.toml");
    const customSkill = join(skillsHome, "custom-skill", "SKILL.md");
    await mkdir(dirname(customAgent), { recursive: true });
    await mkdir(dirname(customSkill), { recursive: true });
    await writeFile(
      configPath,
      '\uFEFFmodel = "existing"\r\n\r\n[agents]\r\nenabled = true\r\n\r\n[agents.backend-advisor]\r\ndescription = "Custom advisor"\r\nconfig_file = "agents/backend-advisor.toml"\r\n',
      "utf8",
    );
    await writeFile(customAgent, 'name = "backend-advisor"\r\n', "utf8");
    await writeFile(customSkill, "custom skill\r\n", "utf8");

    const output: string[] = [];
    const code = await runCli(["install", "--preset", "openai-6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code, output.join("\n")).toBe(0);
    const installed = await readFile(configPath, "utf8");
    expect(installed.startsWith("\uFEFF")).toBe(true);
    expect(installed.replaceAll("\r\n", "")).not.toContain("\n");
    expect(installed).toContain('model = "existing"');
    expect(installed).toContain("enabled = true");
    expect(installed).toContain("max_threads = 6");
    expect(installed).toContain("max_depth = 2");
    expect(installed).toContain("[agents.backend-advisor]");
    expect(await readFile(customAgent, "utf8")).toBe('name = "backend-advisor"\r\n');
    expect(await readFile(customSkill, "utf8")).toBe("custom skill\r\n");
  });

  it("switches presets when an existing [agents] table omits optional controls", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-missing-controls-switch-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const customAgent = join(home, "agents", "backend-advisor.toml");
    const customSkill = join(skillsHome, "custom-skill", "SKILL.md");
    await mkdir(dirname(customAgent), { recursive: true });
    await mkdir(dirname(customSkill), { recursive: true });
    await writeFile(
      configPath,
      '[agents]\nmax_threads = 6\nmax_depth = 1\nenabled = true\n\n[agents.backend-advisor]\ndescription = "Custom advisor"\nconfig_file = "agents/backend-advisor.toml"\n',
      "utf8",
    );
    await writeFile(customAgent, 'name = "backend-advisor"\n', "utf8");
    await writeFile(customSkill, "custom skill\n", "utf8");
    await runCli(["install", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: () => undefined,
      confirm: async () => false,
    });
    const installedConfig = await readFile(configPath, "utf8");
    await writeFile(configPath, `\uFEFF${installedConfig.replace("max_threads = 6\n", "").replace("max_depth = 2\n", "").replaceAll("\n", "\r\n")}`, "utf8");

    const output: string[] = [];
    const code = await runCli(["switch-preset", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code, output.join("\n")).toBe(0);
    const switched = await readFile(configPath, "utf8");
    expect(switched.startsWith("\uFEFF")).toBe(true);
    expect(switched.replaceAll("\r\n", "")).not.toContain("\n");
    expect(switched).toContain("enabled = true");
    expect(switched).toContain("max_threads = 6");
    expect(switched).toContain("max_depth = 2");
    expect(switched).toContain("[agents.backend-advisor]");
    expect(await readFile(customAgent, "utf8")).toBe('name = "backend-advisor"\n');
    expect(await readFile(customSkill, "utf8")).toBe("custom skill\n");
  });

  it.each(["max_threads = 6", "max_depth = 1"])("adds only the missing global control when %s is present", async (existingSetting) => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-partial-controls-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const original = Buffer.from(`[agents]\nenabled = true\n${existingSetting}\n`, "utf8");
    await writeFile(configPath, original);

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-6" });
    const updated = preview.updated.toString("utf8");

    expect(updated.match(/^max_threads = 6$/gm)).toHaveLength(1);
    expect(updated.match(/^max_depth = 2$/gm)).toHaveLength(1);
    expect(updated).toContain("enabled = true");
    expect(await readFile(configPath)).toEqual(original);
    await expect(access(join(home, "agents"))).rejects.toThrow();
    await expect(access(skillsHome)).rejects.toThrow();
  });

  it.each([
    { setting: "enabled = true", label: "max_depth is missing" },
    { setting: "enabled = true\nmax_depth = 1", label: "max_depth is 1" },
  ])("preserves unrelated max_depth values when $label", async ({ setting }) => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-unrelated-depth-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    await writeFile(
      configPath,
      `[unrelated.before]\nmax_depth = 1\n\n[agents]\n${setting}\n\n[unrelated.after]\nmax_depth = 1\n`,
      "utf8",
    );

    const output: string[] = [];
    const code = await runCli(["install", "--preset", "openai-6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code, output.join("\n")).toBe(0);
    const installed = await readFile(configPath, "utf8");
    const agentsSection = installed.split("[agents]\n")[1].split(/^\[/m)[0];
    expect(installed).toMatch(/\[unrelated\.before\]\r?\nmax_depth = 1/);
    expect(agentsSection.match(/^max_depth = 2$/gm)).toHaveLength(1);
    expect(installed).toMatch(/\[unrelated\.after\]\r?\nmax_depth = 1/);
  });

  it.each([
    { setting: "max_threads = 5", otherSetting: "max_depth = 1", message: /Expected max_threads = 6/ },
    { setting: "max_depth = 3", otherSetting: "max_threads = 6", message: /Expected max_depth = 1 or 2/ },
  ])("rejects an explicit invalid $setting before installation", async ({ setting, otherSetting, message }) => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-invalid-controls-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const original = Buffer.from(`[agents]\nenabled = true\n${otherSetting}\n${setting}\n`, "utf8");
    await writeFile(configPath, original);

    await expect(previewInstall({ codexHome: home, skillsHome, preset: "openai-6" })).rejects.toThrow(message);

    expect(await readFile(configPath)).toEqual(original);
    await expect(access(join(home, "agents"))).rejects.toThrow();
    await expect(access(skillsHome)).rejects.toThrow();
  });

  it("rejects a direct install whose managed agent output fails installed validation", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-install-validation-"));
    const skillsHome = join(home, "skills");
    await writeFile(join(home, "config.toml"), "[agents]\nmax_threads = 6\nmax_depth = 1\n", "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" });
    preview.files.orchestrator = preview.files.orchestrator.replace('name = "orchestrator"', 'name = "drifted"');

    await expect(installPreset(preview)).rejects.toThrow(/Role semantic drift: orchestrator/);
  });

  it("rolls back a fresh install after post-apply validation fails", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-rollback-validation-"));
    const skillsHome = join(home, "skills");
    const unrelatedAgent = join(home, "agents", "custom.toml");
    const unrelatedSkill = join(skillsHome, "unrelated-skill", "SKILL.md");
    await mkdir(dirname(unrelatedAgent), { recursive: true });
    await mkdir(dirname(unrelatedSkill), { recursive: true });
    await writeFile(unrelatedAgent, 'name = "custom"\n', "utf8");
    await writeFile(unrelatedSkill, "unrelated\n", "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" });
    preview.files.orchestrator = preview.files.orchestrator.replace('name = "orchestrator"', 'name = "drifted"');

    await expect(installPreset(preview)).rejects.toThrow(/Role semantic drift: orchestrator/);

    await expect(access(join(home, "config.toml"))).rejects.toThrow();
    await expect(access(join(home, "agents", "orchestrator.toml"))).rejects.toThrow();
    await expect(access(join(skillsHome, "slim-council"))).rejects.toThrow();
    expect(await readFile(unrelatedAgent, "utf8")).toBe('name = "custom"\n');
    expect(await readFile(unrelatedSkill, "utf8")).toBe("unrelated\n");
    await expect(access(preview.archivePath)).rejects.toThrow();
    await expect(access(`${preview.configPath}.tmp-${process.pid}`)).rejects.toThrow();
  });

  it("reports complete rollback after a config temp-path collision", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-rollback-collision-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const tempPath = `${configPath}.tmp-${process.pid}`;
    const originalConfig = Buffer.from(
      '\uFEFF[agents]\r\nmax_threads = 6\r\nmax_depth = 1\r\n\r\n[agents.observer]\r\ndescription = "Retired managed observer"\r\nconfig_file = "agents/observer.toml"\r\n\r\n[agents.backend-advisor]\r\ndescription = "Unrelated custom advisor"\r\nconfig_file = "agents/backend-advisor.toml"\r\n',
      "utf8",
    );
    const observer = join(home, "agents", "observer.toml");
    const unrelatedAgent = join(home, "agents", "backend-advisor.toml");
    const councilSkill = join(skillsHome, "slim-council", "SKILL.md");
    const orchestrationSkill = join(skillsHome, "slim-orchestration", "SKILL.md");
    const unrelatedSkill = join(skillsHome, "unrelated-skill", "SKILL.md");
    await writeFile(configPath, originalConfig);
    await mkdir(dirname(observer), { recursive: true });
    await writeFile(observer, 'name = "observer"\n', "utf8");
    await writeFile(unrelatedAgent, 'name = "backend-advisor"\n', "utf8");
    await mkdir(dirname(councilSkill), { recursive: true });
    await mkdir(dirname(orchestrationSkill), { recursive: true });
    await mkdir(dirname(unrelatedSkill), { recursive: true });
    await writeFile(councilSkill, "old council\n", "utf8");
    await writeFile(orchestrationSkill, "old orchestration\n", "utf8");
    await writeFile(unrelatedSkill, "unrelated\n", "utf8");
    await mkdir(tempPath);

    const output: string[] = [];
    const code = await runCli(["switch-preset", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code).toBe(1);
    expect(output.some((line) => /rollback complete/i.test(line))).toBe(true);
    expect(output.some((line) => line.startsWith("reason: "))).toBe(true);
    expect(output.some((line) => line.startsWith("installed "))).toBe(false);
    const recoveryPaths = output.filter((line) => line.startsWith("recovery: ")).map((line) => line.slice("recovery: ".length));
    expect(recoveryPaths.length).toBeGreaterThan(0);
    for (const path of recoveryPaths) await expect(access(path)).resolves.toBeUndefined();

    expect((await readFile(configPath)).equals(originalConfig)).toBe(true);
    expect(await readFile(observer, "utf8")).toBe('name = "observer"\n');
    expect(await readFile(unrelatedAgent, "utf8")).toBe('name = "backend-advisor"\n');
    expect(await readFile(councilSkill, "utf8")).toBe("old council\n");
    expect(await readFile(orchestrationSkill, "utf8")).toBe("old orchestration\n");
    await expect(access(join(skillsHome, "slim-goal-loop"))).rejects.toThrow();
    expect(await readFile(unrelatedSkill, "utf8")).toBe("unrelated\n");
    await expect(access(join(home, "agents", "orchestrator.toml"))).rejects.toThrow();
    await expect(access(join(skillsHome, "slim-council", "SKILL.md"))).resolves.toBeUndefined();
    await expect(access(tempPath)).resolves.toBeUndefined();
  });

  it("reports incomplete rollback after an agent restoration fault and attempts every independent recovery", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-rollback-incomplete-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    const observer = join(home, "agents", "observer.toml");
    const oracle = join(home, "agents", "oracle.toml");
    const unrelatedAgent = join(home, "agents", "unrelated.toml");
    const unrelatedSkill = join(skillsHome, "unrelated-skill", "SKILL.md");
    const temporaryPath = `${configPath}.tmp-${process.pid}`;
    await writeFile(configPath, '[agents]\nmax_threads = 6\nmax_depth = 1\n\n[agents.observer]\ndescription = "Retired managed observer"\nconfig_file = "agents/observer.toml"\n\n[agents.oracle]\ndescription = "Existing managed oracle"\nconfig_file = "agents/oracle.toml"\n', "utf8");
    await mkdir(dirname(observer), { recursive: true });
    await writeFile(observer, 'name = "observer"\n', "utf8");
    await writeFile(oracle, 'name = "oracle-before-rollback"\n', "utf8");
    await writeFile(unrelatedAgent, 'name = "unrelated"\n', "utf8");
    for (const name of ["slim-council", "slim-orchestration"]) {
      await mkdir(join(skillsHome, name), { recursive: true });
      await writeFile(join(skillsHome, name, "SKILL.md"), `old ${name}\n`, "utf8");
    }
    await mkdir(dirname(unrelatedSkill), { recursive: true });
    await writeFile(unrelatedSkill, "unrelated\n", "utf8");

    fsFault.failWritePaths = [observer, join(skillsHome, "slim-council", "SKILL.md")];
    fsFault.validationConfigPath = configPath;
    fsFault.writeAttempts.length = 0;
    fsFault.rmAttempts.length = 0;
    fsFault.failureInjectedPaths.length = 0;
    const output: string[] = [];

    try {
      const code = await runCli(["switch-preset", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
        log: (line) => output.push(line),
        confirm: async () => false,
      });

      expect(code).toBe(1);
      expect(output.some((line) => line === "rollback incomplete")).toBe(true);
      expect(output).toContain("reason: installed preset validation failed");
      expect(output).toContain("rollback failure: managed agents could not be restored");
      expect(output).toContain("rollback failure: managed agents could not be verified");
      expect(output).toContain("rollback failure: managed Skills could not be restored");
      expect(output).toContain("rollback failure: managed Skills could not be verified");
      expect(output.find((line) => line.startsWith("unresolved: "))).toContain("agents");
      expect(output.some((line) => line.startsWith("installed "))).toBe(false);
      expect(output.join("\n")).not.toContain(unrelatedAgent);
      expect(output.join("\n")).not.toContain(unrelatedSkill);
      const recoveryPaths = output.filter((line) => line.startsWith("recovery: ")).map((line) => line.slice("recovery: ".length));
      expect(recoveryPaths.length).toBeGreaterThan(0);
      for (const path of recoveryPaths) await expect(access(path)).resolves.toBeUndefined();
      expect(fsFault.writeAttempts).toContain(configPath);
      expect(fsFault.writeAttempts).toContain(observer);
      expect(fsFault.writeAttempts).toContain(oracle);
      expect(fsFault.writeAttempts).toContain(join(skillsHome, "slim-council", "SKILL.md"));
      expect(fsFault.writeAttempts).toContain(join(skillsHome, "slim-orchestration", "SKILL.md"));
      expect(fsFault.rmAttempts).toContain(temporaryPath);
      expect(await readFile(unrelatedAgent, "utf8")).toBe('name = "unrelated"\n');
      expect(await readFile(unrelatedSkill, "utf8")).toBe("unrelated\n");
      expect(await readFile(oracle, "utf8")).toBe('name = "oracle-before-rollback"\n');
    } finally {
      fsFault.failWritePaths.length = 0;
      fsFault.validationConfigPath = undefined;
      fsFault.failureInjectedPaths.length = 0;
    }
  });

  it("rejects config drift after preview without creating installation paths", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-preview-config-drift-"));
    const configPath = join(home, "config.toml");
    const skillsHome = join(home, "skills");
    const original = "[agents]\nmax_threads = 6\nmax_depth = 1\n";
    await writeFile(configPath, original, "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" });
    const drifted = `${original}# changed after preview\n`;
    await writeFile(configPath, drifted, "utf8");

    await expect(installPreset(preview)).rejects.toThrow(/preview.*drift|config.*changed/i);

    expect(await readFile(configPath, "utf8")).toBe(drifted);
    await expect(access(join(home, "agents"))).rejects.toThrow();
    await expect(access(skillsHome)).rejects.toThrow();
    await expect(access(preview.backupPath!)).rejects.toThrow();
    await expect(access(preview.archivePath)).rejects.toThrow();
    await expect(access(`${configPath}.tmp-${process.pid}`)).rejects.toThrow();
  });

  it("reports preview drift through the controlled CLI failure state without writing", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-preview-cli-drift-"));
    const configPath = join(home, "config.toml");
    const skillsHome = join(home, "skills");
    const original = "[agents]\nmax_threads = 6\nmax_depth = 1\n";
    const drifted = `${original}# changed after preview\n`;
    await writeFile(configPath, original, "utf8");
    const output: string[] = [];

    const code = await runCli(["install", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome], {
      log: (line) => output.push(line),
      confirm: async () => {
        await writeFile(configPath, drifted, "utf8");
        return true;
      },
    });

    expect(code).toBe(1);
    expect(output).toContain("reason: managed state changed after preview");
    expect(output).toContain("rollback complete");
    expect(output.some((line) => line.startsWith("installed "))).toBe(false);
    expect(await readFile(configPath, "utf8")).toBe(drifted);
    await expect(access(join(home, "agents"))).rejects.toThrow();
    await expect(access(skillsHome)).rejects.toThrow();
    await expect(access(`${configPath}.tmp-${process.pid}`)).rejects.toThrow();
  });

  it.each(["observer", "librarian"])("rejects managed %s drift after preview without changing installation paths", async (name) => {
    const home = await mkdtemp(join(tmpdir(), "slim-preview-agent-drift-"));
    const configPath = join(home, "config.toml");
    const skillsHome = join(home, "skills");
    const config = `[agents]\nmax_threads = 6\nmax_depth = 1\n\n[agents.${name}]\ndescription = "Retired managed role"\nconfig_file = "agents/${name}.toml"\n`;
    await writeFile(configPath, config, "utf8");
    await mkdir(join(home, "agents"));
    await writeFile(join(home, "agents", `${name}.toml`), `name = "${name}"\n`, "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6", mode: "switch" });
    const drifted = 'name = "changed-after-preview"\n';
    await writeFile(join(home, "agents", `${name}.toml`), drifted, "utf8");

    await expect(installPreset(preview)).rejects.toThrow(/preview.*drift|agent.*changed/i);

    expect(await readFile(configPath, "utf8")).toBe(config);
    expect(await readFile(join(home, "agents", `${name}.toml`), "utf8")).toBe(drifted);
    await expect(access(skillsHome)).rejects.toThrow();
    await expect(access(preview.backupPath!)).rejects.toThrow();
    await expect(access(preview.archivePath)).rejects.toThrow();
    await expect(access(`${configPath}.tmp-${process.pid}`)).rejects.toThrow();
  });

  it("rejects managed Skill drift after preview without changing installation paths", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-preview-skill-drift-"));
    const configPath = join(home, "config.toml");
    const skillsHome = join(home, "skills");
    const config = '[agents]\nmax_threads = 6\nmax_depth = 1\n\n[agents.observer]\ndescription = "Retired managed observer"\nconfig_file = "agents/observer.toml"\n';
    await writeFile(configPath, config, "utf8");
    await mkdir(join(home, "agents"));
    await writeFile(join(home, "agents", "observer.toml"), 'name = "observer"\n', "utf8");
    await mkdir(join(skillsHome, "slim-council"), { recursive: true });
    await writeFile(join(skillsHome, "slim-council", "SKILL.md"), "before preview\n", "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6", mode: "switch" });
    const drifted = "changed after preview\n";
    await writeFile(join(skillsHome, "slim-council", "SKILL.md"), drifted, "utf8");

    await expect(installPreset(preview)).rejects.toThrow(/preview.*drift|skill.*changed/i);

    expect(await readFile(configPath, "utf8")).toBe(config);
    expect(await readFile(join(home, "agents", "observer.toml"), "utf8")).toBe('name = "observer"\n');
    expect(await readFile(join(skillsHome, "slim-council", "SKILL.md"), "utf8")).toBe(drifted);
    await expect(access(preview.backupPath!)).rejects.toThrow();
    await expect(access(preview.archivePath)).rejects.toThrow();
    await expect(access(`${configPath}.tmp-${process.pid}`)).rejects.toThrow();
  });

  it("installs and validates GPT-6 by default through the CLI", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-fresh-cli-"));
    const skillsHome = join(home, "user-skills");
    const output: string[] = [];

    const code = await runCli(["install", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code).toBe(0);
    expect(output).toContain("backup: none (new config)");
    expect(output).toContain("preset: latest -> openai-6");
    expect(output).toContain(`skills: ${skillsHome}`);
    expect(output).toContain(`valid installation: ${home} (6 roles)`);
    expect(output).toContain(`valid skills: ${skillsHome} (3 skills)`);
    expect(output).toContain(`installed openai-6 at ${join(home, "agents")}`);
    expect(await runCli(["validate", "--codex-home", home, "--skills-home", skillsHome], { log: () => undefined, confirm: async () => false })).toBe(0);
    expect(await readFile(join(skillsHome, "slim-council", "SKILL.md"), "utf8")).toBe(
      await readFile(join(process.cwd(), ".agents", "skills", "slim-council", "SKILL.md"), "utf8"),
    );
    expect(await readFile(join(skillsHome, "slim-orchestration", "agents", "openai.yaml"), "utf8")).toBe(
      await readFile(join(process.cwd(), ".agents", "skills", "slim-orchestration", "agents", "openai.yaml"), "utf8"),
    );
    for (const file of ["SKILL.md", join("agents", "openai.yaml")]) {
      expect(await readFile(join(skillsHome, "slim-goal-loop", file), "utf8")).toBe(
        await readFile(join(process.cwd(), ".agents", "skills", "slim-goal-loop", file), "utf8"),
      );
    }
  });

  it("installs and post-validates a BOM config without changing its line endings", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-bom-cli-"));
    const skillsHome = join(home, "user-skills");
    const configPath = join(home, "config.toml");
    await writeFile(configPath, "\uFEFF[agents]\r\nmax_threads = 6\r\nmax_depth = 1\r\n", "utf8");

    const code = await runCli(["install", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: () => undefined,
      confirm: async () => false,
    });

    expect(code).toBe(0);
    const installed = await readFile(configPath, "utf8");
    expect(installed.startsWith("\uFEFF")).toBe(true);
    expect(installed.replaceAll("\r\n", "")).not.toContain("\n");
  });

  it("previews without writing and preserves unrelated config on apply", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-"));
    await writeFile(join(home, "config.toml"), 'model = "existing"\r\n\r\n[agents]\r\nmax_threads = 6\r\nmax_depth = 1\r\n', "utf8");
    const preview = await previewInstall({ codexHome: home, preset: "openai-5.6" });
    expect(await readFile(join(home, "config.toml"), "utf8")).not.toContain("agents.explorer");
    await installPreset(preview);
    const installed = await readFile(join(home, "config.toml"), "utf8");
    expect(installed).toContain('model = "existing"');
    expect(installed).toContain("max_depth = 2");
    expect(installed.match(/^\[agents\]$/gm)).toHaveLength(1);
    expect(installed).toContain("[agents.explorer]");
    expect(installed).toContain('config_file = "agents/explorer.toml"');
    expect(await readFile(join(home, "agents", "explorer.toml"), "utf8")).toContain('name = "explorer"');
    expect(installed).toContain("\r\n");
  });

  it("does not mutate live agents or Skills when the config backup cannot be created", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-backup-failure-"));
    const skillsHome = join(home, "skills");
    const configPath = join(home, "config.toml");
    await writeFile(configPath, "[agents]\nmax_threads = 6\nmax_depth = 1\n", "utf8");
    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" });
    await rm(configPath);

    await expect(installPreset(preview)).rejects.toThrow();

    await expect(access(join(home, "agents", "orchestrator.toml"))).rejects.toThrow();
    await expect(access(join(skillsHome, "slim-council", "SKILL.md"))).rejects.toThrow();
  });

  it("validates installed agent paths relative to config.toml", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-codex-"));
    const skillsHome = join(home, "skills");
    await writeFile(join(home, "config.toml"), "[agents]\nmax_threads = 6\nmax_depth = 1\n", "utf8");
    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" });
    await installPreset(preview);
    const output: string[] = [];

    await expect(runCli(["validate", "--preset", "openai-5.6", "--codex-home", home], {
      log: () => undefined,
      confirm: async () => false,
    })).rejects.toThrow(/--skills-home/);

    const code = await runCli(["validate", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code).toBe(0);
    expect(output).toContain(`valid installation: ${home} (6 roles)`);
    expect(output).toContain(`valid skills: ${skillsHome} (3 skills)`);
    expect(await readFile(join(home, "config.toml"), "utf8")).not.toContain("[agents.observer]");
  });

  it("targets the current project's .codex directory with project scope", async () => {
    const project = await mkdtemp(join(tmpdir(), "slim-project-"));
    const codexHome = join(project, ".codex");
    await mkdir(codexHome);
    await writeFile(join(codexHome, "config.toml"), "[agents]\nmax_threads = 6\nmax_depth = 1\n", "utf8");
    const previousDirectory = process.cwd();
    const output: string[] = [];
    let resolvedCodexHome = codexHome;
    let resolvedSkillsHome = join(project, ".agents", "skills");

    try {
      process.chdir(project);
      resolvedCodexHome = join(process.cwd(), ".codex");
      resolvedSkillsHome = join(process.cwd(), ".agents", "skills");
      const code = await runCli(["install", "--scope", "project"], {
        log: (line) => output.push(line),
        confirm: async () => false,
      });
      expect(code).toBe(2);
    } finally {
      process.chdir(previousDirectory);
    }

    expect(output).toContain(`config: ${join(resolvedCodexHome, "config.toml")}`);
    expect(output).toContain(`skills: ${resolvedSkillsHome}`);
    await expect(access(join(project, ".agents", "skills"))).rejects.toThrow();
  });

  it("rejects an installed managed Skill whose packaged content has drifted", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-skill-validation-"));
    const skillsHome = join(home, "skills");

    await runCli(["install", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: () => undefined,
      confirm: async () => false,
    });
    await writeFile(join(skillsHome, "slim-council", "SKILL.md"), "drifted\n", "utf8");

    await expect(runCli(["validate", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome], {
      log: () => undefined,
      confirm: async () => false,
    })).rejects.toThrow(/slim-council|skill.*drift/i);
  });

  it.each([false, true])("archives retired roles and preserves original content when switch validation fails: %s", async (failValidation) => {
    const home = await mkdtemp(join(tmpdir(), "slim-switch-"));
    await mkdir(join(home, "agents"));
    await writeFile(
      join(home, "config.toml"),
      '[agents]\nmax_threads = 6\nmax_depth = 1\n\n[agents.backend-advisor]\ndescription = "Unrelated custom advisor"\nconfig_file = "agents/backend-advisor.toml"\n',
      "utf8",
    );
    await writeFile(join(home, "agents", "backend-advisor.toml"), 'name = "backend-advisor"\ndescription = "Unrelated"\ndeveloper_instructions = "Advise"\n', "utf8");

    await installPreset(await previewInstall({ codexHome: home, preset: "openai-5.6" }));
    const configPath = join(home, "config.toml");
    const retired = ["librarian", "observer"];
    await writeFile(configPath, `\uFEFF${await readFile(configPath, "utf8")}${retired.map((name) => `\n[agents.${name}]\ndescription = "Retired managed role"\nconfig_file = "agents/${name}.toml"\n`).join("")}`.replaceAll("\n", "\r\n"), "utf8");
    const originalConfig = await readFile(configPath);
    const originalRoles = Object.fromEntries(retired.map((name) => [name, Buffer.from(`\uFEFFname = "${name}"\r\nmodel = "custom-model"\r\ndeveloper_instructions = "Keep original guidance"\r\n`, "utf8")]));
    for (const name of retired) await writeFile(join(home, "agents", `${name}.toml`), originalRoles[name]);
    const customSkill = join(home, "skills", "custom-skill", "SKILL.md");
    await mkdir(dirname(customSkill), { recursive: true });
    await writeFile(customSkill, "custom skill\n", "utf8");

    await expect(previewInstall({ codexHome: home, preset: "openai-5.6" })).rejects.toThrow(/Existing role conflict/);

    const preview = await previewInstall({ codexHome: home, preset: "openai-5.6", mode: "switch" });
    expect(preview.inactiveManagedFiles).toEqual(["librarian.toml", "observer.toml"]);
    expect(preview.archivePath).toContain(join("agent-presets", "slim-agents-for-codex"));
    expect(await readFile(configPath)).toEqual(originalConfig);
    await expect(access(preview.archivePath)).rejects.toThrow();
    await expect(access(preview.backupPath!)).rejects.toThrow();
    if (failValidation) {
      preview.files.orchestrator = preview.files.orchestrator.replace('name = "orchestrator"', 'name = "drifted"');
      await expect(installPreset(preview)).rejects.toMatchObject({ rollback: "complete" });
      expect(await readFile(configPath)).toEqual(originalConfig);
    } else {
      await installPreset(preview);
    }
    expect(await readFile(preview.backupPath!)).toEqual(originalConfig);
    for (const name of retired) {
      expect(await readFile(join(preview.archivePath, `${name}.toml`))).toEqual(originalRoles[name]);
      if (failValidation) expect(await readFile(join(home, "agents", `${name}.toml`))).toEqual(originalRoles[name]);
      else await expect(access(join(home, "agents", `${name}.toml`))).rejects.toThrow();
    }
    expect(await readFile(customSkill, "utf8")).toBe("custom skill\n");

    const config = await readFile(join(home, "config.toml"), "utf8");
    for (const name of retired) expect(config.includes(`[agents.${name}]`)).toBe(failValidation);
    expect(config.match(/^\[agents\.orchestrator\]$/gm)).toHaveLength(1);
    expect(config).toContain("[agents.backend-advisor]");
    expect(await readFile(join(home, "agents", "backend-advisor.toml"), "utf8")).toContain('name = "backend-advisor"');
    expect(await readFile(join(home, "agents", "orchestrator.toml"), "utf8")).toContain('name = "orchestrator"');
  });

  it.each(["librarian.toml", "observer.toml", "legacy/librarian.toml", "legacy/observer.toml"])("rejects orphan retired %s files without changing custom content", async (file) => {
    const home = await mkdtemp(join(tmpdir(), "slim-retired-validation-"));
    const skillsHome = join(home, "skills");
    await installPreset(await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6" }));
    const retiredPath = join(home, "agents", file);
    const customPath = join(home, "agents", "custom.toml");
    await writeFile(customPath, 'name = "custom"\n', "utf8");
    await mkdir(dirname(retiredPath), { recursive: true });
    await writeFile(retiredPath, 'name = "retired"\n', "utf8");
    const configBefore = await readFile(join(home, "config.toml"));
    await expect(runCli(["validate", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome], {
      log: () => undefined, confirm: async () => false,
    })).rejects.toThrow(/retired managed.*file/i);
    expect(await readFile(join(home, "config.toml"))).toEqual(configBefore);
    expect(await readFile(retiredPath, "utf8")).toBe('name = "retired"\n');
    expect(await readFile(customPath, "utf8")).toBe('name = "custom"\n');
  });

  it.each(["preview", "apply"])("rejects nested retired roles before %s mutates the installation", async (stage) => {
    const home = await mkdtemp(join(tmpdir(), "slim-nested-retired-"));
    await installPreset(await previewInstall({ codexHome: home, preset: "openai-5.6" }));
    const preview = await previewInstall({ codexHome: home, preset: "openai-5.6", mode: "switch" });
    const configBefore = await readFile(join(home, "config.toml"));
    const retiredPath = join(home, "agents", "legacy", "librarian.toml");
    const original = 'name = "librarian"\n# preserve manual copy\n';
    await mkdir(dirname(retiredPath));
    await writeFile(retiredPath, original, "utf8");

    if (stage === "preview") await expect(previewInstall(preview.request)).rejects.toThrow(/retired.*agent file.*move.*outside/is);
    else await expect(installPreset(preview)).rejects.toThrow(/retired.*agent file.*move.*outside/is);
    expect(await readFile(join(home, "config.toml"))).toEqual(configBefore);
    expect(await readFile(retiredPath, "utf8")).toBe(original);
    await expect(access(preview.backupPath!)).rejects.toThrow();
    await expect(access(preview.archivePath)).rejects.toThrow();
  });

  it("upgrades the released v0.4.5 GPT-5.6 preset to the current default", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-switch-cli-"));
    const skillsHome = join(home, "skills");
    const legacy = join(process.cwd(), "tests/fixtures/v0.4.5/openai-5.6");
    await cp(join(legacy, "agents"), join(home, "agents"), { recursive: true });
    const config = await readFile(join(legacy, "config.snippet.toml"), "utf8");
    await writeFile(join(home, "config.toml"), 'approval_policy = "on-request"\n' + config);
    const output: string[] = [];

    const code = await runCli(["switch-preset", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: (line) => output.push(line),
      confirm: async () => false,
    });

    expect(code).toBe(0);
    expect(output).toContain("preset: latest -> openai-6");
    expect(output).toContain(`installed openai-6 at ${join(home, "agents")}`);
    expect(output).toContain(`valid installation: ${home} (6 roles)`);
    const archive = output.find((line) => line.startsWith("archive: "))!.slice(9);
    expect(await readFile(join(archive, "explorer.toml"))).toEqual(await readFile(join(legacy, "agents/explorer.toml")));
    expect(await readFile(join(home, "agents/explorer.toml"), "utf8")).toBe(
      await readFile(join(process.cwd(), "presets/openai-6/agents/explorer.toml"), "utf8"),
    );
    expect(await readFile(join(home, "config.toml"), "utf8")).toContain('approval_policy = "on-request"');
    await expect(access(join(home, "agents/librarian.toml"))).rejects.toThrow();
  });

  it("upgrades two managed Skills to three and preserves archived and unrelated content", async () => {
    const home = await mkdtemp(join(tmpdir(), "slim-switch-skills-"));
    const skillsHome = join(home, "skills");
    await writeFile(join(home, "config.toml"), "[agents]\nmax_threads = 6\nmax_depth = 1\n", "utf8");
    await runCli(["install", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome, "--yes"], {
      log: () => undefined,
      confirm: async () => false,
    });
    await rm(join(skillsHome, "slim-goal-loop"), { recursive: true });
    await writeFile(join(skillsHome, "slim-council", "local-note.txt"), "preserve in archive\n", "utf8");
    await mkdir(join(skillsHome, "unrelated-skill"));
    await writeFile(join(skillsHome, "unrelated-skill", "SKILL.md"), "unrelated\n", "utf8");

    const preview = await previewInstall({ codexHome: home, skillsHome, preset: "openai-5.6", mode: "switch" });
    expect(preview.existingManagedSkills).toEqual(["slim-council", "slim-orchestration"]);
    await installPreset(preview);
    await expect(runCli(["validate", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", skillsHome], {
      log: () => undefined,
      confirm: async () => false,
    })).resolves.toBe(0);
    expect(await readFile(join(skillsHome, "slim-goal-loop", "SKILL.md"), "utf8")).toBe(
      await readFile(join(process.cwd(), ".agents", "skills", "slim-goal-loop", "SKILL.md"), "utf8"),
    );

    expect(await readFile(join(preview.archivePath, "skills", "slim-council", "local-note.txt"), "utf8")).toBe("preserve in archive\n");
    await expect(access(join(skillsHome, "slim-council", "local-note.txt"))).rejects.toThrow();
    expect(await readFile(join(skillsHome, "unrelated-skill", "SKILL.md"), "utf8")).toBe("unrelated\n");
    expect(await readFile(join(skillsHome, "slim-council", "SKILL.md"), "utf8")).toBe(
      await readFile(join(process.cwd(), ".agents", "skills", "slim-council", "SKILL.md"), "utf8"),
    );
  });
});
