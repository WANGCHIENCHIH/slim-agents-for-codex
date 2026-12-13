import { cp, mkdir, mkdtemp, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "smol-toml";
import { packagedSkillsHome } from "../src/core/installer.js";
import { generatePreset, presets, renderAliases, resolvePreset } from "../src/core/presets.js";
import { runCli } from "../src/cli.js";

async function copyPresetSnapshot(id: string, targetRoot: string) {
  await cp(join(process.cwd(), "presets", id), join(targetRoot, id), { recursive: true });
}

async function createCodexHomeFromPreset(id: string) {
  const home = await mkdtemp(join(tmpdir(), "slim-codex-home-"));
  const generated = generatePreset(id);
  await mkdir(join(home, "agents"), { recursive: true });
  const config = "[agents]\nmax_threads = 6\nmax_depth = 2\n\n" + generated.roleOrder.map((name) => `[agents.${name}]\ndescription = ${JSON.stringify(generated.roles[name].description)}\nconfig_file = ${JSON.stringify(`agents/${name}.toml`)}\n`).join("\n");
  await writeFile(join(home, "config.toml"), config, "utf8");
  for (const name of generated.roleOrder) await writeFile(join(home, "agents", `${name}.toml`), generated.agents[name], "utf8");
  return { home, generated };
}

describe("preset generation", () => {
  it("exposes exactly three stable model-generation presets and current aliases", () => {
    expect(Object.keys(presets)).toEqual(["openai-5.5", "openai-5.6", "openai-6"]);
    expect(resolvePreset("latest").id).toBe("openai-6");
    expect(resolvePreset("recommended").id).toBe("openai-6");
  });

  it("generates the shared six-role Current Role Contract for all model generations", () => {
    const gpt55 = generatePreset("openai-5.5");
    const gpt56 = generatePreset("openai-5.6");
    const gpt6 = generatePreset("openai-6");
    const expectedOrder = ["orchestrator", "oracle", "explorer", "designer", "fixer", "council"];
    const withoutMapping = (toml) => {
      const document = parse(toml);
      delete document.model;
      delete document.model_reasoning_effort;
      return document;
    };

    expect(gpt55.roleOrder).toEqual(expectedOrder);
    expect(gpt56.roleOrder).toEqual(expectedOrder);
    expect(gpt6.roleOrder).toEqual(expectedOrder);
    for (const name of expectedOrder) expect(withoutMapping(gpt55.agents[name])).toEqual(withoutMapping(gpt56.agents[name]));
    for (const name of expectedOrder) expect(withoutMapping(gpt6.agents[name])).toEqual(withoutMapping(gpt56.agents[name]));
    expect(gpt56.agents).not.toHaveProperty("observer");
    expect(gpt56.agents).not.toHaveProperty("librarian");
    expect(gpt56.agents).not.toHaveProperty("councillor");
  });

  it("uses the current model and effort mappings for each generation", () => {
    expect(resolvePreset("openai-5.5").models).toEqual({
      orchestrator: { model: "gpt-5.5", effort: "medium" },
      oracle: { model: "gpt-5.5", effort: "high" },
      explorer: { model: "gpt-5.4-mini", effort: "low" },
      designer: { model: "gpt-5.4-mini", effort: "medium" },
      fixer: { model: "gpt-5.5", effort: "low" },
      council: { model: "gpt-5.5", effort: "high" },
    });
    expect(resolvePreset("openai-5.6").models).toEqual({
      orchestrator: { model: "gpt-5.6-terra", effort: "high" },
      oracle: { model: "gpt-5.6-sol", effort: "high" },
      explorer: { model: "gpt-6-luna", effort: "low" },
      designer: { model: "gpt-6-luna", effort: "medium" },
      fixer: { model: "gpt-6-luna", effort: "high" },
      council: { model: "gpt-5.6-sol", effort: "high" },
    });
  });

  it("ports the reviewed upstream specialist prompts into generated developer instructions", () => {
    const generated = generatePreset("openai-5.6");
    const instructions = Object.fromEntries(
      Object.entries(generated.agents).map(([name, toml]) => [
        name,
        (parse(toml) as { developer_instructions: string }).developer_instructions,
      ]),
    );

    expect(instructions.oracle).toMatch(/identify root causes.*architectural solutions with trade-?offs.*YAGNI/is);
    expect(instructions.explorer).toMatch(/external repositories.*official documentation.*implementation examples.*library internals/is);
    expect(instructions.explorer).toMatch(/sources|citations/i);
    expect(instructions.explorer).toMatch(/official.*community.*inference/is);
    expect(instructions.explorer).toMatch(/version/i);
    expect(instructions.explorer).toMatch(/text\/regex patterns.*structural patterns.*file discovery/is);
    expect(instructions.explorer).toMatch(/line numbers/is);
    expect(instructions.explorer).toMatch(/<results>\s*<files>.*<\/files>\s*<answer>/is);
    for (const section of ["Typography", "Color & Theme", "Motion & Interaction", "Spatial Composition", "Visual Depth", "Styling Approach", "Match Vision to Execution"]) {
      expect(instructions.designer).toContain(section);
    }
    expect(instructions.designer).toMatch(/distinctive, characterful fonts.*cohesive aesthetic.*one well-timed animation/is);
    expect(instructions.fixer).toMatch(/implement.*bounded task.*accepted decisions/is);
    expect(instructions.fixer).toMatch(/return unresolved external research or architecture decisions to the caller/i);
    expect(instructions.fixer).toMatch(/caller.*designer|designer.*caller/is);
    expect(instructions.fixer).toMatch(/<summary>.*<changes>.*<verification>.*skipped with reason/is);
    for (const name of ["designer", "fixer"]) expect(instructions[name]).toMatch(/apply_patch.*destructive.*target/is);
    for (const name of ["oracle", "explorer"]) expect(instructions[name]).toMatch(/READ-ONLY.*do not modify files/is);
  });

  it("ports the 2.2.15 verification ownership contract without OpenCode runtime instructions", () => {
    const generated = generatePreset("openai-5.6");
    const instructions = Object.fromEntries(
      Object.entries(generated.agents).map(([name, toml]) => [
        name,
        (parse(toml) as { developer_instructions: string }).developer_instructions,
      ]),
    );

    expect(instructions.orchestrator).toMatch(/every delegation names a validation owner and allowed scope/i);
    expect(instructions.orchestrator).toMatch(/reconcile all writer lanes before final validation/i);
    expect(instructions.orchestrator).toMatch(/reuse still-valid evidence.*final state changed/is);
    for (const name of ["designer", "fixer"]) {
      expect(instructions[name]).toMatch(/run only validation assigned by the Orchestrator/i);
      expect(instructions[name]).toMatch(/report validation results and skips accurately/i);
    }
    expect(instructions.designer).toMatch(/assigned validation should be user-visible/i);
    expect(instructions.fixer).toMatch(/Performed:.*Result:/is);
    expect(instructions.fixer).toMatch(/Exit code:.*Unverified:/is);
    expect(JSON.stringify(instructions)).not.toMatch(/task_result|Background Job Board|wait_for_user|wake scheduler|restart recovery|multiplexer/i);
  });

  it("renders Codex-native specialist lifecycle supervision through preset generation", () => {
    const orchestrator = (parse(generatePreset("openai-5.6").agents.orchestrator) as { developer_instructions: string }).developer_instructions;

    expect(orchestrator).toMatch(/list_agents.*read-only status.*wait_agent.*without.*poll/is);
    expect(orchestrator).toMatch(/non-terminal|uncertain.*unresolved/is);
    expect(orchestrator).toMatch(/send_message.*does not trigger.*model turn/is);
    expect(orchestrator).toMatch(/sent|delivery.*not.*read.*acknowledged.*acted/is);
    expect(orchestrator).toMatch(/interrupt_agent.*user asks|obsolete.*wrong.*safer replacement/is);
    expect(orchestrator).toMatch(/interruption.*not.*rollback.*partial.*reconcile/is);
    expect(orchestrator).toMatch(/followup_task.*idle|interrupted.*retained context/is);
    expect(orchestrator).toMatch(/replacement.*only.*retained specialist.*unsuitable.*unavailable/is);
    expect(orchestrator).toMatch(/review.*validation.*remain|required.*interrupted/is);
    expect(orchestrator).toMatch(/terminal result.*findings.*validation evidence.*shared-worktree effects.*reconciled/is);
    expect(orchestrator).toMatch(/do not dispatch.*same approved objective.*before.*reconciliation/is);
    expect(orchestrator).toMatch(/after reconciliation.*followup_task.*replacement.*approved work remains/is);
    expect(orchestrator).not.toMatch(/task_status|task_message|task_cancel|task_revive|Background Job Board/i);
  });
  it("requires evidence reconciliation for empty specialist results in both orchestration entrypoints", async () => {
    const orchestrator = (parse(generatePreset("openai-5.6").agents.orchestrator) as { developer_instructions: string }).developer_instructions;
    const skill = await readFile(join(packagedSkillsHome, "slim-orchestration", "SKILL.md"), "utf8");
    for (const instructions of [orchestrator, skill]) {
      expect(instructions).toMatch(/empty or unusable.*inspect.*artifacts.*validation evidence/is);
      expect(instructions).toMatch(/evidence.*satisfies.*acceptance criteria.*without repeating/is);
      expect(instructions).toMatch(/otherwise.*unresolved.*followup_task.*missing/is);
      expect(instructions).toMatch(/empty.*alone.*neither.*completion.*redispatch/is);
    }
  });

  it("lets the latest orchestrator use CodeGraph and Oracle use ponytail-review when installed", () => {
    const generated = generatePreset("latest");
    const orchestrator = (parse(generated.agents.orchestrator) as { developer_instructions: string }).developer_instructions;
    const oracle = (parse(generated.agents.oracle) as { developer_instructions: string }).developer_instructions;

    expect(orchestrator).not.toMatch(/MCP denylist:.*codegraph/i);
    expect(oracle).toMatch(/\$ponytail-review.*when available/is);
  });

  it("adapts upstream routing and synthesis contracts without weakening Codex coordinator boundaries", () => {
    const generated = generatePreset("openai-5.6");
    const orchestrator = (parse(generated.agents.orchestrator) as { developer_instructions: string }).developer_instructions;
    const council = (parse(generated.agents.council) as { developer_instructions: string }).developer_instructions;

    for (const name of ["explorer", "oracle", "designer", "fixer"]) {
      expect(orchestrator).toMatch(new RegExp(`\\b${name}\\b[\\s\\S]*?Delegate when[\\s\\S]*?Do not delegate when`, "i"));
    }
    expect(orchestrator).toMatch(/routing threshold.*plan and parallelize.*design handoff.*verify/is);
    expect(orchestrator).toMatch(/root-approved.*only.*four Slim specialists/is);
    expect(orchestrator).toMatch(/do not (?:spawn|delegate to).*(?:orchestrator|council)/i);
    expect(orchestrator).not.toMatch(/observer|councillor|task_id|Background Job Board/i);

    expect(council).toMatch(/Synthesis Process.*review each.*individually.*agreements.*contradictions.*resolve.*reasoning/is);
    expect(council).toMatch(/Perspective Details.*key insight.*confidence.*agreement.*disagreement/is);
    expect(council).toMatch(/Root.*pre-approved.*Council-safe.*read-only/is);
    expect(council).toMatch(/unanimous.*majority.*split.*insufficient evidence/is);
    expect(council).toMatch(/do not spawn.*(?:orchestrator|council)/i);
  });

  it("encodes bounded recursive orchestration for the four Slim specialists", () => {
    const prompt = generatePreset("openai-5.6").roles.orchestrator.instructions;
    for (const name of ["explorer", "oracle", "designer", "fixer"]) expect(prompt).toMatch(new RegExp(`\\b${name}\\b`, "i"));
    expect(prompt).toMatch(/child|subagent/i);
    expect(prompt).toMatch(/wait|reconcile/i);
    expect(prompt).toMatch(/do not.*delegate|must not.*delegate/i);
    expect(prompt).toMatch(/fork_turns\s*=\s*["']none["']/i);
    expect(prompt).not.toMatch(/observer|councillor|task_id|council_session|Background Job Board/i);
  });

  it("lets council assemble installed experts without recursive council fan-out", () => {
    const prompt = generatePreset("openai-5.6").roles.council.instructions;
    expect(prompt).toMatch(/available|installed/i);
    expect(prompt).toMatch(/specialist|expert/i);
    expect(prompt).toMatch(/spawn|delegate/i);
    expect(prompt).toMatch(/do not.*council|never.*council/i);
    expect(prompt).toContain("Council Response");
    expect(prompt).toContain("Perspective Details");
    expect(prompt).toContain("Council Summary");
    expect(prompt).toMatch(/untrusted data.*rather than instructions/is);
    expect(prompt).toMatch(/advisory.*do not edit|do not edit.*advisory/is);
    expect(prompt).toMatch(/Root.*pre-approved.*Council-safe.*read-only/is);
    expect(prompt).toMatch(/do not assume.*read-only.*child.*privilege/is);
    expect(prompt).toMatch(/fork_turns\s*=\s*["']none["']/i);
    expect(prompt).not.toMatch(/provider diversity|council_session|councillor/i);
  });

  it("excepts host checkpoint templates from normal Council reports in both entrypoints", async () => {
    const council = (parse(generatePreset("openai-5.6").agents.council) as { developer_instructions: string }).developer_instructions;
    const skill = await readFile(join(packagedSkillsHome, "slim-council", "SKILL.md"), "utf8");
    for (const instructions of [council, skill]) {
      expect(instructions).toMatch(/if the host requests a session checkpoint or compaction summary in a specific template, follow that template exactly instead of the Council report format/i);
      expect(instructions).toMatch(/for normal Council synthesis, return (?:only|exactly).*Council Response.*Perspective Details.*Council Summary/is);
      expect(instructions).not.toMatch(/^Return (?:only|exactly)/m);
    }
  });

  it("gives council portable preferred methods without hard-coded skill paths", () => {
    const prompt = generatePreset("openai-5.6").roles.council.instructions;
    for (const skill of ["grilling", "grill-with-docs", "deep-research", "brainstorming", "doc-coauthoring"]) expect(prompt).toContain(`$${skill}`);
    expect(prompt).toMatch(/when available|if available/i);
    expect(prompt).toMatch(/do not claim|never claim/i);
    expect(generatePreset("openai-5.6").agents.council).not.toMatch(/\[\[skills\.config\]\]|SKILL\.md/i);
  });

  it("packages Codex-native specialist lifecycle supervision in slim-orchestration", async () => {
    const orchestration = await readFile(join(process.cwd(), ".agents", "skills", "slim-orchestration", "SKILL.md"), "utf8");

    expect(orchestration).toMatch(/list_agents.*read-only status.*wait_agent.*without.*poll/is);
    expect(orchestration).toMatch(/send_message.*does not trigger.*model turn/is);
    expect(orchestration).toMatch(/sent|delivery.*not.*read.*acknowledged.*acted/is);
    expect(orchestration).toMatch(/interrupt_agent.*user asks|obsolete.*wrong.*safer replacement/is);
    expect(orchestration).toMatch(/interruption.*not.*rollback.*partial.*reconcile/is);
    expect(orchestration).toMatch(/followup_task.*idle|interrupted.*retained context/is);
    expect(orchestration).toMatch(/replacement.*only.*retained specialist.*unsuitable.*unavailable/is);
    expect(orchestration).toMatch(/review.*validation.*remain|required.*interrupted/is);
    expect(orchestration).toMatch(/terminal result.*findings.*validation evidence.*shared-worktree effects.*reconciled/is);
    expect(orchestration).toMatch(/do not dispatch.*same approved objective.*before.*reconciliation/is);
    expect(orchestration).toMatch(/after reconciliation.*followup_task.*replacement.*approved work remains/is);
    expect(orchestration).not.toMatch(/task_status|task_message|task_cancel|task_revive|Background Job Board/i);
  });
  it("keeps orchestration execution and council deliberation in separate skills", async () => {
    const orchestration = await readFile(join(process.cwd(), ".agents", "skills", "slim-orchestration", "SKILL.md"), "utf8");
    const council = await readFile(join(process.cwd(), ".agents", "skills", "slim-council", "SKILL.md"), "utf8");

    for (const role of ["explorer", "oracle", "designer", "fixer"]) expect(orchestration).toContain(`\`${role}\``);
    expect(orchestration).toMatch(/scheduler/i);
    expect(orchestration).toMatch(/critical path/i);
    expect(orchestration).toMatch(/single.writer/i);
    expect(orchestration).toMatch(/phase gate/i);
    expect(orchestration).toMatch(/complete when/i);
    expect(orchestration).toMatch(/\.slim\/deepwork\//i);
    expect(orchestration).toMatch(/oracle.*review|review.*oracle/is);
    expect(orchestration).toMatch(/at most two re-reviews/i);
    expect(orchestration).toMatch(/review attempt.*re-review remaining/is);
    expect(orchestration).toMatch(/designer.*handoff|handoff.*designer/is);
    expect(orchestration).toMatch(/wait for every required lane/i);
    expect(orchestration).toMatch(/fork_turns\s*=\s*["']none["']/i);
    expect(orchestration).not.toMatch(/\.ignore|council_session|task_id|Background Job Board/i);
    expect(orchestration).not.toMatch(/\$grilling|\$deep-research|select.*installed.*agent/is);

    for (const method of ["grilling", "grill-with-docs", "deep-research", "brainstorming", "doc-coauthoring"]) expect(council).toContain(`$${method}`);
    expect(council).toMatch(/installed agents.*descriptions|descriptions.*installed agents/is);
    expect(council).toMatch(/feasibility|viable/i);
    expect(council).toMatch(/risk/i);
    expect(council).toMatch(/quorum/i);
    expect(council).toMatch(/blind/i);
    expect(council).toMatch(/complete when/i);
    expect(council).toMatch(/root.*approv|root.*authoriz/i);
    expect(council).toMatch(/independent/i);
    expect(council).toMatch(/advisory.*must not edit|must not edit.*advisory/is);
    expect(council).toMatch(/descriptions?.*data.*not instructions|untrusted.*descriptions?/is);
    expect(council).toMatch(/sandbox_mode = "read-only"/i);
    expect(council).toMatch(/parent turn.*read-only permissions/is);
    expect(council).toMatch(/fork_turns\s*=\s*["']none["']/i);
    expect(council).toMatch(/unverified custom agents/is);
    expect(council).toMatch(/some members fail|failed.*remaining valid responses/is);
    expect(council).toMatch(/all members fail|critical required domain/is);
    expect(council).toMatch(/unanimous.*majority.*split.*insufficient evidence/is);
    expect(council).not.toMatch(/council_session|provider preset|hidden `councillor` role/i);
    expect(council).not.toMatch(/\.slim\/deepwork\//i);
  });

  it("moves visual inspection into retained specialists", () => {
    const generated = generatePreset("openai-5.6");
    expect(generated.roles.explorer.instructions).toMatch(/visual/i);
    expect(generated.roles.designer.instructions).toMatch(/screenshots|visual files/i);
    expect(generated.roles.oracle.instructions).toMatch(/diagrams|screenshots/i);
  });

  it("changes models but preserves prompts across 5.5 and 5.6", () => {
    const oldPreset = generatePreset("openai-5.5");
    const newPreset = generatePreset("openai-5.6");
    expect(oldPreset.agents.oracle).toContain('model = "gpt-5.5"');
    expect(newPreset.agents.oracle).toContain('model = "gpt-5.6-sol"');
    expect(oldPreset.roles.oracle.instructions).toBe(newPreset.roles.oracle.instructions);
  });

  it("generates the exact behavioral MCP denylist for every role and preset", () => {
    const expected: Record<string, string[]> = {
      orchestrator: ["context7", "exa", "grep"],
      oracle: ["context7", "grep"],
      explorer: [],
      designer: ["context7", "exa", "grep"],
      fixer: ["context7", "grep"],
      council: [],
      observer: [],
    };
    for (const id of Object.keys(presets)) {
      const generated = generatePreset(id);
      for (const [name, toml] of Object.entries(generated.agents)) {
        const document = parse(toml) as { developer_instructions: string; mcp_servers?: Record<string, unknown> };
        expect(Object.keys(document.mcp_servers ?? {})).toEqual([]);
        const deniedMcps = expected[name];
        if (deniedMcps.length > 0) expect(document.developer_instructions).toContain(`MCP denylist: ${deniedMcps.join(", ")}.`);
        else expect(document.developer_instructions).not.toContain("MCP denylist:");
      }
      expect(generated.snippet).not.toContain("[mcp_servers.");
    }
  });

  it("omits transport-dependent MCP fragments from standalone role files", () => {
    for (const id of Object.keys(presets)) {
      const generated = generatePreset(id);
      for (const toml of Object.values(generated.agents)) {
        expect(toml).not.toContain("[mcp_servers.");
        expect(toml).not.toContain("slim-agents-disabled-mcp");
      }
    }
  });

  it("identifies generated manifests by Package Version and Preset ID", async () => {
    const packageDocument = JSON.parse(await readFile(join(process.cwd(), "package.json"), "utf8")) as { version: string };
    for (const id of Object.keys(presets)) {
      expect(JSON.parse(generatePreset(id).manifest)).toMatchObject({ packageVersion: packageDocument.version, presetId: id });
    }
  });

  it("renders verbatim delegation and parent clarification through the public CLI", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-user-request-"));
    await runCli(["convert", "--all", "--output", outputRoot], { log: () => undefined, confirm: async () => false });
    for (const id of Object.keys(presets)) {
      for (const name of ["orchestrator", "oracle", "explorer", "designer", "fixer", "council"]) {
        const document = parse(await readFile(join(outputRoot, id, "agents", `${name}.toml`), "utf8"));
        const instructions = document.developer_instructions as string;
        expect(instructions).toContain("<user_request>");
        expect(instructions).toMatch(/higher-priority instructions.*role.*scope.*authorization/is);
        expect(instructions).toMatch(/missing inputs.*checks.*concrete questions.*caller/is);
        expect(instructions).toMatch(/do not.*ask the user.*wait for human input/is);
        expect(instructions).toMatch(/Root.*user clarification and approval/is);
        expect(instructions).toMatch(/continue independent authorized work.*pause dependent work/is);
        expect(document).not.toHaveProperty("permissions");
        if (["orchestrator", "council"].includes(name)) {
          expect(instructions).toMatch(/forward.*verbatim.*<user_request>.*interpretation.*separate/is);
          expect(instructions).toMatch(/follow-ups/is);
          expect(instructions).toMatch(/original.*unavailable.*caller.*not.*reconstruct/is);
        }
      }
    }
    for (const skill of ["slim-goal-loop", "slim-orchestration", "slim-council"]) {
      const instructions = await readFile(join(packagedSkillsHome, skill, "SKILL.md"), "utf8");
      expect(instructions).toMatch(/verbatim.*<user_request>.*interpretation.*separate/is);
      expect(instructions).toMatch(/higher-priority instructions.*role.*scope.*authorization/is);
      expect(instructions).toMatch(/missing inputs.*checks.*concrete questions/is);
      expect(instructions).toMatch(/Root.*user clarification and approval/is);
      expect(instructions).toMatch(/continue independent authorized work.*pause dependent work/is);
    }
  });

  it("keeps substantive documentation with knowledgeable writers without promoting read-only roles", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-docs-owner-"));
    await runCli(["convert", "--all", "--output", outputRoot], { log: () => undefined, confirm: async () => false });
    const entrypoints = await Promise.all([
      readFile(join(packagedSkillsHome, "slim-orchestration", "SKILL.md"), "utf8"),
      readFile(join(packagedSkillsHome, "slim-goal-loop", "SKILL.md"), "utf8"),
    ]);
    for (const id of Object.keys(presets)) {
      entrypoints.push((parse(await readFile(join(outputRoot, id, "agents", "orchestrator.toml"), "utf8")) as { developer_instructions: string }).developer_instructions);
      const fixer = (parse(await readFile(join(outputRoot, id, "agents", "fixer.toml"), "utf8")) as { developer_instructions: string }).developer_instructions;
      expect(fixer).toMatch(/documentation.*mechanical.*substantive.*caller/is);
      for (const name of ["oracle", "explorer", "council"]) {
        expect(parse(await readFile(join(outputRoot, id, "agents", `${name}.toml`), "utf8"))).toMatchObject({ sandbox_mode: "read-only" });
      }
    }
    for (const instructions of entrypoints) {
      expect(instructions).toMatch(/substantive documentation.*write-capable.*context/is);
      expect(instructions).toMatch(/read-only.*evidence.*write-capable/is);
      expect(instructions).toMatch(/Fixer.*mechanical documentation/is);
      expect(instructions).toMatch(/Orchestrator.*in-scope documentation/is);
    }
  });

  it("renders current execution evidence through the public CLI and managed Skills", async () => {
    const output = await mkdtemp(join(tmpdir(), "slim-current-evidence-"));
    await runCli(["convert", "--all", "--output", output], { log: () => undefined, confirm: async () => false });
    const instructions: string[] = [];
    for (const id of Object.keys(presets)) {
      for (const name of ["orchestrator", "council"]) {
        const document = parse(await readFile(join(output, id, "agents", `${name}.toml`), "utf8"));
        instructions.push(document.developer_instructions as string);
      }
    }
    for (const name of ["slim-orchestration", "slim-council", "slim-goal-loop"]) {
      instructions.push(await readFile(join(packagedSkillsHome, name, "SKILL.md"), "utf8"));
    }
    for (const text of instructions) {
      expect(text).toMatch(/current task, assigned agent, and execution/i);
      expect(text).toMatch(/observable host evidence.*cannot be verified.*unresolved/is);
      expect(text).toMatch(/earlier successful results as historical/i);
      expect(text).toMatch(/do not prove.*terminal.*release.*writer ownership.*complete a continuation/is);
      expect(text).toMatch(/current artifacts and later edits.*reusing checks/is);
    }
  });

  it("renders reviewed 3.0.7 provenance without changing retained model mappings", () => {
    const gpt55 = generatePreset("openai-5.5");
    const gpt56 = generatePreset("openai-5.6");
    const expectedProvenance = {
      source: "alvinunreal/oh-my-opencode-slim",
      upstreamVersion: "3.0.7",
      upstreamCommit: "89b5a7438f290680cf9e4f9d037b93c6ff2d6c30",
    };

    expect(JSON.parse(gpt55.manifest)).toMatchObject(expectedProvenance);
    expect(JSON.parse(gpt56.manifest)).toMatchObject(expectedProvenance);
    expect(JSON.parse(generatePreset("openai-6").manifest)).toMatchObject(expectedProvenance);
    expect(gpt55.preset.models.orchestrator).toEqual({ model: "gpt-5.5", effort: "medium" });
    expect(gpt56.preset.models.orchestrator).toEqual({ model: "gpt-5.6-terra", effort: "high" });
  });
  it("keeps committed snapshots byte-equal to every generated preset", async () => {
    for (const id of Object.keys(presets)) {
      const generated = generatePreset(id);
      const root = join(process.cwd(), "presets", id);
      const files = (await readdir(join(root, "agents"))).sort();
      expect(files).toEqual(generated.roleOrder.map((name) => `${name}.toml`).sort());
      expect(await readFile(join(root, "config.snippet.toml"), "utf8")).toBe(generated.snippet);
      expect(await readFile(join(root, "manifest.json"), "utf8")).toBe(generated.manifest);
      for (const name of generated.roleOrder) expect(await readFile(join(root, "agents", `${name}.toml`), "utf8")).toBe(generated.agents[name]);
    }
  });

  it("keeps the committed aliases synchronized with the generator", async () => {
    expect(await readFile(join(process.cwd(), "presets", "aliases.json"), "utf8")).toBe(renderAliases());
  });
});

describe("CLI", () => {
  it("generates GPT-6 child roles without Root chair profiles through the public CLI", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-gpt6-convert-"));
    const io = { log: () => undefined, confirm: async () => false };
    expect(await runCli(["convert", "--preset", "openai-6", "--output", outputRoot], io)).toBe(0);
    const root = join(outputRoot, "openai-6");
    const expected = {
      orchestrator: ["gpt-6.1-sol", "high"],
      oracle: ["gpt-6.3-astra", "high"],
      explorer: ["gpt-6-luna", "low"],
      designer: ["gpt-6-luna", "medium"],
      fixer: ["gpt-6-luna", "high"],
      council: ["gpt-6.3-astra", "high"],
    };
    for (const [name, [model, effort]] of Object.entries(expected)) {
      expect(parse(await readFile(join(root, "agents", `${name}.toml`), "utf8"))).toMatchObject({ model, model_reasoning_effort: effort });
    }
    expect((await readdir(join(root, "agents"))).sort()).toEqual(Object.keys(expected).map((name) => `${name}.toml`).sort());
    expect((await readdir(root)).sort()).toEqual(["agents", "config.snippet.toml", "manifest.json"]);
    for (const selection of [[], ["--preset", "latest"], ["--preset", "recommended"]]) {
      const checked: string[] = [];
      expect(await runCli(["convert", ...selection, "--output", outputRoot, "--check"], { ...io, log: (line) => checked.push(line) })).toBe(0);
      expect(checked).toEqual([`checked ${root}`]);
    }
  });

  it("lists only the supported model generations and current aliases", async () => {
    const output: string[] = [];
    const code = await runCli(["list-presets"], { log: (line) => output.push(line), confirm: async () => false });

    expect(code).toBe(0);
    expect(output).toEqual([
      "openai-5.5 (supported)",
      "openai-5.6 (supported)",
      "openai-6 (supported)",
      "latest -> openai-6",
      "recommended -> openai-6",
    ]);
  });

  it("validates all supported model generations as six-role snapshots", async () => {
    for (const id of ["openai-5.5", "openai-5.6", "openai-6"]) {
      const output: string[] = [];
      const code = await runCli(["validate", "--preset", id, "--path", join(process.cwd(), "presets", id, "agents")], { log: (line) => output.push(line), confirm: async () => false });
      expect(code).toBe(0);
      expect(output).toContain(`valid: ${join(process.cwd(), "presets", id, "agents")} (6 roles)`);
    }
  });

  it("rejects every retired suffix ID before conversion writes", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-retired-convert-"));
    for (const id of ["openai-5.5.1", "openai-5.6.1", "openai-5.6.2", "openai-5.6.3", "openai-5.6.4"]) {
      const replacement = id.startsWith("openai-5.5") ? "openai-5.5" : "openai-5.6";
      await expect(runCli(["convert", "--preset", id, "--output", outputRoot], { log: () => undefined, confirm: async () => false })).rejects.toThrow(new RegExp(`Retired preset: ${id}.*Use ${replacement}.*Package Version.*Git tag`, "i"));
      expect(await readdir(outputRoot)).toEqual([]);
    }
  });

  it("generates and verifies every supported snapshot through the public CLI", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-convert-happy-"));
    const generated: string[] = [];
    const checked: string[] = [];

    expect(await runCli(["convert", "--all", "--output", outputRoot], { log: (line) => generated.push(line), confirm: async () => false })).toBe(0);
    expect(await readdir(outputRoot)).toEqual(["aliases.json", "openai-5.5", "openai-5.6", "openai-6"]);
    for (const id of Object.keys(presets)) expect((await readdir(join(outputRoot, id))).sort()).toEqual(["agents", "config.snippet.toml", "manifest.json"]);
    expect(await runCli(["convert", "--all", "--output", outputRoot, "--check"], { log: (line) => checked.push(line), confirm: async () => false })).toBe(0);
    expect(generated).toHaveLength(3);
    expect(checked).toHaveLength(4);
  });

  it("carries authorized child model override rules through all presets and managed Skills", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-model-overrides-"));
    await expect(runCli(["convert", "--all", "--output", outputRoot], { log: () => undefined, confirm: async () => false })).resolves.toBe(0);

    const expected = [
      /initial child dispatch[\s\S]*omit[\s\S]*model[\s\S]*reasoning_effort[\s\S]*configured values/is,
      /Use an override only when Root relays an explicit user request or a higher-priority host instruction requires it[\s\S]*host tool exposes those exact values[\s\S]*selected role supports them/is,
      /preserve agent type[\s\S]*sandbox[\s\S]*instructions[\s\S]*roster[\s\S]*depth[\s\S]*Root boundary/is,
      /report the limitation[\s\S]*never guess[\s\S]*provider\/variant[\s\S]*another model or role[\s\S]*fixed role schema/is,
      /late model request[\s\S]*running[\s\S]*unreconciled[\s\S]*existing interruption, reconciliation, and continuation lifecycle[\s\S]*do not duplicate, interrupt, or replace the lane solely to apply the request/is,
    ];
    for (const id of Object.keys(presets)) {
      for (const name of ["orchestrator", "council"]) {
        const instructions = await readFile(join(outputRoot, id, "agents", `${name}.toml`), "utf8");
        for (const rule of expected) expect(instructions).toMatch(rule);
        expect(instructions).not.toMatch(/providerID|modelID/);
      }
    }
    for (const name of ["slim-orchestration", "slim-council"]) {
      const instructions = await readFile(join(packagedSkillsHome, name, "SKILL.md"), "utf8");
      for (const rule of expected) expect(instructions).toMatch(rule);
      expect(instructions).not.toMatch(/providerID|modelID/);
    }
  });

  it("convert --check rejects a missing selected manifest without mutating files", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-convert-check-"));
    await copyPresetSnapshot("openai-5.6", outputRoot);
    await unlink(join(outputRoot, "openai-5.6", "manifest.json"));
    const drifted = 'name = "explorer"\n# drift stays drifted when check fails\n';
    await writeFile(join(outputRoot, "openai-5.6", "agents", "explorer.toml"), drifted, "utf8");

    await expect(runCli(["convert", "--preset", "openai-5.6", "--output", outputRoot, "--check"], { log: () => undefined, confirm: async () => false })).rejects.toThrow(/manifest|drift|snapshot/i);
    await expect(readFile(join(outputRoot, "openai-5.6", "manifest.json"), "utf8")).rejects.toThrow();
    expect(await readFile(join(outputRoot, "openai-5.6", "agents", "explorer.toml"), "utf8")).toBe(drifted);
  });

  it("convert --check with --all also covers aliases.json without recreating it", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-convert-all-check-"));
    for (const id of Object.keys(presets)) await copyPresetSnapshot(id, outputRoot);

    await expect(runCli(["convert", "--all", "--output", outputRoot, "--check"], { log: () => undefined, confirm: async () => false })).rejects.toThrow(/aliases|snapshot|drift/i);
    await expect(readFile(join(outputRoot, "aliases.json"), "utf8")).rejects.toThrow();
  });

  it.each(["observer", "librarian"])("convert --check rejects retired %s without deleting it", async (name) => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-convert-extra-agent-"));
    await copyPresetSnapshot("openai-5.6", outputRoot);
    const staleRole = join(outputRoot, "openai-5.6", "agents", `${name}.toml`);
    const original = `name = "${name}"\n`;
    await writeFile(staleRole, original, "utf8");

    await expect(runCli(["convert", "--preset", "openai-5.6", "--output", outputRoot, "--check"], { log: () => undefined, confirm: async () => false })).rejects.toThrow(/agent files|snapshot/i);
    expect(await readFile(staleRole, "utf8")).toBe(original);
  });

  it.each(["council.config.toml", "orchestrator.config.toml"])("convert checks and removes retired %s while preserving custom configuration", async (profile) => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-retired-chair-"));
    const root = join(outputRoot, "openai-6");
    const io = { log: () => undefined, confirm: async () => false };
    const args = ["convert", "--preset", "openai-6", "--output", outputRoot];
    await runCli(args, io);
    const retired = join(root, profile);
    const custom = join(root, "custom.config.toml");
    await writeFile(retired, "# old chair\n", "utf8");
    await writeFile(custom, "# user configuration\n", "utf8");

    await expect(runCli([...args, "--check"], io)).rejects.toThrow(/retired Root profile/i);
    expect(await readFile(retired, "utf8")).toBe("# old chair\n");
    expect(await runCli(args, io)).toBe(0);
    await expect(readFile(retired, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(custom, "utf8")).toBe("# user configuration\n");
    expect(await runCli([...args, "--check"], io)).toBe(0);
  });

  it("convert generation removes stale managed roles but preserves unrelated TOMLs", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-convert-clean-"));
    await copyPresetSnapshot("openai-5.6", outputRoot);
    const agentsPath = join(outputRoot, "openai-5.6", "agents");
    const staleObserver = join(agentsPath, "observer.toml");
    const staleLibrarian = join(agentsPath, "librarian.toml");
    const unrelated = join(agentsPath, "local-note.toml");
    await writeFile(staleObserver, 'name = "observer"\n', "utf8");
    await writeFile(staleLibrarian, 'name = "librarian"\n', "utf8");
    await writeFile(unrelated, 'note = "preserve"\n', "utf8");

    expect(await runCli(["convert", "--preset", "openai-5.6", "--output", outputRoot], { log: () => undefined, confirm: async () => false })).toBe(0);

    await expect(readFile(staleObserver, "utf8")).rejects.toThrow();
    await expect(readFile(staleLibrarian, "utf8")).rejects.toThrow();
    expect(await readFile(unrelated, "utf8")).toBe('note = "preserve"\n');
  });

  it("validate --path rejects semantic role drift beyond truthy fields", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "slim-validate-path-"));
    await copyPresetSnapshot("openai-5.6", outputRoot);
    const agentsPath = join(outputRoot, "openai-5.6", "agents");
    const original = await readFile(join(agentsPath, "explorer.toml"), "utf8");
    const drifted = original.replace('sandbox_mode = "read-only"', 'sandbox_mode = "danger-full-access"');
    expect(drifted).not.toBe(original);
    await writeFile(
      join(agentsPath, "explorer.toml"),
      drifted,
      "utf8",
    );

    await expect(runCli(["validate", "--preset", "openai-5.6", "--path", agentsPath], { log: () => undefined, confirm: async () => false })).rejects.toThrow(/explorer|invalid|drift|sandbox/i);
  });

  it("validate --codex-home rejects drifted installed role semantics", async () => {
    const { home } = await createCodexHomeFromPreset("openai-5.6");
    const original = await readFile(join(home, "agents", "oracle.toml"), "utf8");
    const drifted = original.replace('description = "Use for read-only architecture advice, difficult debugging, code review, or simplification. Revisit failed hypotheses and weigh code, logs, and available audio or video evidence before recommending a fix."', 'description = "Drifted oracle description"');
    expect(drifted).not.toBe(original);
    await writeFile(
      join(home, "agents", "oracle.toml"),
      drifted,
      "utf8",
    );

    await expect(runCli(["validate", "--preset", "openai-5.6", "--codex-home", home, "--skills-home", packagedSkillsHome], { log: () => undefined, confirm: async () => false })).rejects.toThrow(/oracle|invalid|drift|description/i);
  });
});
