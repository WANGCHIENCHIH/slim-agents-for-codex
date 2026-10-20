#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
assert(process.env.npm_execpath, "Run with npm run pack:smoke [-- package.tgz]");
assert(process.argv.length <= 3, "Expected at most one package path");
const smokeRoot = mkdtempSync(join(resolve(tmpdir()), "slim package smoke-"));
const run = (args, options = {}) => execFileSync(process.execPath, args, {
  cwd: root, encoding: "utf8", stdio: "inherit", ...options,
});
const npm = (args, options) => run([process.env.npm_execpath, ...args], options);

try {
  const archive = process.argv[2] ? resolve(process.argv[2]) : join(smokeRoot,
    Object.values(JSON.parse(npm(["pack", "--json", "--pack-destination", smokeRoot], { stdio: ["ignore", "pipe", "inherit"] })))[0].filename);
  const prefix = join(smokeRoot, "npm");
  npm(["install", "--prefix", prefix, "--ignore-scripts", "--no-audit", "--no-fund", "--package-lock=false", archive]);
  const installed = join(prefix, "node_modules", "slim-agents-for-codex");
  const linked = join(smokeRoot, "linked-package");
  symlinkSync(installed, linked, "junction");
  const cli = join(linked, "dist", "cli.js");
  const roleFiles = ["orchestrator", "oracle", "explorer", "designer", "fixer", "council"].map((name) => `${name}.toml`).sort();
  for (const preset of readdirSync(join(installed, "presets"), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    assert.deepEqual(readdirSync(join(installed, "presets", preset.name)).sort(), ["agents", "config.snippet.toml", "manifest.json"]);
    assert.deepEqual(readdirSync(join(installed, "presets", preset.name, "agents")).sort(), roleFiles);
  }
  const { recommended } = JSON.parse(readFileSync(join(installed, "presets", "aliases.json"), "utf8"));
  assert.equal(typeof recommended, "string");
  const listed = run([cli, "list-presets"], { stdio: ["ignore", "pipe", "inherit"] });
  assert(listed.split(/\r?\n/).includes(`recommended -> ${recommended}`));
  const targets = ["--preset", recommended, "--codex-home", join(smokeRoot, "codex"), "--skills-home", join(smokeRoot, "skills")];
  run([cli, "install", ...targets, "--yes"]);
  run([cli, "validate", ...targets]);
  for (const skill of ["slim-council", "slim-goal-loop", "slim-orchestration"]) {
    assert.equal(readFileSync(join(smokeRoot, "skills", skill, "SKILL.md"), "utf8"),
      readFileSync(join(installed, ".agents", "skills", skill, "SKILL.md"), "utf8"));
  }
  const codexHome = join(smokeRoot, "codex");
  const configPath = join(codexHome, "config.toml");
  const retiredPath = join(codexHome, "agents", "librarian.toml");
  const retiredContent = Buffer.from('\uFEFFname = "librarian"\r\nmodel = "custom-model"\r\ndeveloper_instructions = "Keep original guidance"\r\n', "utf8");
  const customAgent = join(codexHome, "agents", "custom.toml");
  const customSkill = join(smokeRoot, "skills", "custom-skill", "SKILL.md");
  mkdirSync(dirname(customSkill), { recursive: true });
  writeFileSync(customSkill, "custom skill\n", "utf8");
  writeFileSync(customAgent, 'name = "custom"\n', "utf8");
  writeFileSync(retiredPath, retiredContent);
  writeFileSync(configPath, `${readFileSync(configPath, "utf8")}\n[agents.librarian]\ndescription = "Legacy Librarian"\nconfig_file = "agents/librarian.toml"\n\n[agents.custom]\ndescription = "Custom role"\nconfig_file = "agents/custom.toml"\n`, "utf8");
  const configBefore = readFileSync(configPath);
  const switched = run([cli, "switch-preset", ...targets, "--yes"], { stdio: ["ignore", "pipe", "inherit"] });
  const outputPath = (label) => switched.split(/\r?\n/).find((line) => line.startsWith(`${label}: `))?.slice(label.length + 2);
  const backup = outputPath("backup");
  const archivePath = outputPath("archive");
  assert(backup && archivePath, "Switch must report backup and archive paths");
  assert.deepEqual(readFileSync(backup), configBefore);
  assert.deepEqual(readFileSync(join(archivePath, "librarian.toml")), retiredContent);
  assert.equal(existsSync(retiredPath), false);
  assert(!readFileSync(configPath, "utf8").includes("[agents.librarian]"));
  assert(readFileSync(configPath, "utf8").includes("[agents.custom]"));
  assert.equal(readFileSync(customAgent, "utf8"), 'name = "custom"\n');
  assert.equal(readFileSync(customSkill, "utf8"), "custom skill\n");
  assert.deepEqual(readdirSync(join(codexHome, "agents")).sort(), [...roleFiles, "custom.toml"].sort());
  run([cli, "validate", ...targets]);
  console.log(`Packed installation and legacy switch verified: ${recommended}, six agents and all three Skills`);
} finally {
  assert.equal(dirname(smokeRoot), resolve(tmpdir()));
  rmSync(smokeRoot, { recursive: true, force: true });
}
