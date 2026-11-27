# Model Generation Presets Specification

## Purpose

Defines stable OpenAI model-generation selectors while making the package version the exact configuration-history boundary for generated Slim Codex agents.

## Requirements

### Requirement: Preset IDs identify model generations
The package SHALL expose one unsuffixed Preset ID for each supported OpenAI model generation and SHALL NOT use the Preset ID to identify prompt, policy, mapping, or snapshot revisions within that generation.

#### Scenario: Supported model generations are listed
- **WHEN** a user lists the presets in the latest package
- **THEN** CLI 列出 `openai-5.5`、`openai-5.6` 與 `openai-6` 三個受支援 Preset IDs

#### Scenario: Same-generation maintenance is released
- **WHEN** a maintainer changes a role description, instruction, policy, model mapping, or effort mapping without adopting a new OpenAI model generation
- **THEN** the change uses a new Package Version without adding a suffixed Preset ID

#### Scenario: New model generation is adopted
- **WHEN** a maintainer intentionally supports a new OpenAI model generation
- **THEN** the package introduces one new unsuffixed Preset ID for that generation

### Requirement: Package Version identifies the exact configuration
The exact generated configuration SHALL be identified by the combination of Package Version and Preset ID. Historical configurations SHALL remain reproducible from their historical package or Git tag and SHALL NOT be selectable as historical configuration variants in the latest package.

#### Scenario: Exact current configuration is reproduced
- **WHEN** the same Preset ID is generated twice from the same Package Version
- **THEN** the generated agent files, configuration snippet, manifest, and aliases are byte-identical

#### Scenario: Historical configuration is requested
- **WHEN** a user needs the exact output formerly published under a suffix Preset ID
- **THEN** the documented migration directs the user to the corresponding historical Package Version or Git tag

#### Scenario: Latest package contents are inspected
- **WHEN** a release package is built
- **THEN** it contains generated snapshot directories only for the supported unsuffixed Preset IDs

### Requirement: Supported presets share the Current Role Contract
每個受支援 Preset ID SHALL 產生相同的六角色 Current Role Contract：`orchestrator`、`oracle`、`explorer`、`designer`、`fixer`、`council`。角色名稱、描述、指引、sandbox、順序與生命週期政策 MUST 跨模型世代一致，只有 model 與 effort 映射 MAY 不同。Explorer SHALL 合併本地導航與外部研究職責，保持 read-only，並可使用外部研究所需的 MCP 工具；套件 SHALL 不再產生 Librarian 角色、別名或自動模型／自訂指引遷移。

#### Scenario: GPT-5.5 and GPT-5.6 outputs are compared
- **WHEN** 從相同 Package Version 產生 `openai-5.5`、`openai-5.6` 與 `openai-6`
- **THEN** 三者包含相同六個受管理角色與 Current Role Contract，只有 model 與 effort 映射可以不同

#### Scenario: Current policy is rendered
- **WHEN** any supported Preset ID is generated
- **THEN** role-specific MCP guidance, optional Skill routing, and lifecycle supervision policy come from the Current Role Contract without behavior selected by a suffix Preset ID

#### Scenario: Existing eight-role installation is switched
- **WHEN** a user switches an existing managed eight-role installation to a supported unsuffixed Preset ID
- **THEN** 已退役的 managed Observer 與 Librarian 角色被歸檔並從 active config 與 agent discovery path 移除，無關自訂角色維持不變

#### Scenario: Same-generation lifecycle maintenance is released
- **WHEN** the Current Role Contract prevents redispatch of a terminal-but-unreconciled objective without changing model generations
- **THEN** all supported unsuffixed Preset IDs receive the same lifecycle policy under a new Package Version

#### Scenario: Explorer performs combined research
- **WHEN** 任務需要本地程式導航或外部文件研究
- **THEN** Explorer 可在 read-only 邊界內使用本地搜尋、CodeGraph 或外部研究 MCP，回報來源、適用版本與證據限制，不修改檔案

#### Scenario: Older Librarian customization exists
- **WHEN** 舊安裝含有 Librarian 自訂模型或指引
- **THEN** 切換保留歷史內容於備份／歸檔，不建立 Librarian alias、不自動將其套用至 Explorer，人工遷移指引說明改用 Explorer

### Requirement: Generated roles preserve designated user task text
每個支援的 Preset SHALL 在六個角色 prompt 中產生相同的派工契約。使用者指定的請求 MUST 在 `<user_request>` 中逐字保留，協調者解讀另行標示，且 MUST NOT 覆寫 higher instructions、授權、角色 permissions 或 host limits。

#### Scenario: Supported Presets are compared
- **WHEN** 同一 package version 產生所有支援的 Presets
- **THEN** 六個角色 prompt 都包含相同的任務原文保留與權限契約，既有 model 與 effort mappings 維持不變

### Requirement: Council output honors host checkpoint templates
Council 的生成角色提示與受管理的 `slim-council` Skill SHALL 將三段報告格式限定於一般 Council synthesis。當宿主明確要求依指定模板產生 session checkpoint 或 compaction summary 時，Council SHALL 遵守宿主模板；此格式例外 MUST NOT 改變唯讀、審議或 Root 權限邊界。

#### Scenario: Normal Council synthesis is returned
- **WHEN** Council 回傳一般審議結論
- **THEN** 報告包含且僅包含 `Council Response`、`Perspective Details` 與 `Council Summary` 三個頂層區段

#### Scenario: Host requests a checkpoint template
- **WHEN** 宿主要求以指定模板產生 session checkpoint 或 compaction summary
- **THEN** Council 遵守該模板，不額外套用一般 Council 報告的三段格式

#### Scenario: Both Council entrypoints are inspected
- **WHEN** 檢查任一支援 Preset 的 Council 提示與封裝的 `slim-council` Skill
- **THEN** 兩者均包含相同的宿主摘要格式例外，且保留一般審議與權限規則

### Requirement: Coordinators preserve configured models unless an override is authorized

Council 與 Orchestrator 的生成提示及受管理 Skills SHALL 在初次派送時預設省略 `model` 與 `reasoning_effort`，使用所選角色的既有設定。只有使用者明確指定，或上位宿主指示要求時，才 SHALL 使用宿主工具已揭露且該角色支援的精確模型與 effort；子協調者 SHALL 由 Root 的任務指派取得此授權。無法確認指定值或覆寫能力時，協調者 SHALL 向 Root 回報限制，不猜測 ID、不自動替換模型，也不改變角色、權限、專家名單或深度限制。

#### Scenario: No model override is requested
- **WHEN** 協調者初次派送已選定的專家，且沒有明確模型或 effort 指定
- **THEN** 派送省略 `model` 與 `reasoning_effort`，保留該角色的既有設定

#### Scenario: An authorized supported override is requested
- **WHEN** Root 傳達使用者指定的模型或 effort，或上位宿主指示要求覆寫，且目前工具與所選角色支援該指定
- **THEN** 協調者使用宿主揭露的精確值，同時保留 agent type、sandbox、instructions、roster、depth 與 Root 決策邊界

#### Scenario: The requested override cannot be verified or applied
- **WHEN** 指定模型／effort 未出現在宿主可用資訊中，或所選角色／工具不允許覆寫
- **THEN** 協調者回報限制，不猜測模型 ID、不套用 OpenCode 的 provider／variant 語法，也不自動使用替代模型

#### Scenario: A model request arrives after dispatch
- **WHEN** 專家仍在執行或其終止結果尚未核對時收到模型變更要求
- **THEN** 協調者遵守既有 interruption、reconciliation 與 continuation 規則，不僅為套用模型偏好就重複派送、打斷或替換該工作

#### Scenario: Both coordinator entrypoints are inspected
- **WHEN** 檢查所有支援 Presets 的 Council、Orchestrator 生成提示及對應受管理 Skills
- **THEN** 所有生成提示與對應 Skills 均表達相同的預設、覆寫授權、宿主能力確認與既有生命週期邊界

### Requirement: Generated manifests identify reviewed upstream provenance

每個受支援 preset manifest SHALL 標示該 Package Version 所採用的已審閱 oh-my-opencode-slim release 與完整 commit，作為 Current Role Contract 的 provenance。Provenance metadata MUST NOT 選擇 preset 行為，亦不代表已移植上游宿主 runtime。

#### Scenario: Version 2.2.15 provenance is rendered
- **WHEN** either supported preset is generated from historical Package Version `0.4.1`
- **THEN** its manifest identifies upstream version `2.2.15` and commit `dafee9849fbae6fecaa51c5f406083cad4dfd08b`

#### Scenario: Version 2.2.17 provenance is rendered
- **WHEN** either supported preset is generated from historical Package Version `0.4.2`
- **THEN** its manifest identifies upstream version `2.2.17` and commit `7ea8f3ef95ec9c6be565446932c8ad8ee353e9d1`

#### Scenario: Version 2.2.21 provenance is rendered
- **WHEN** 從 Package Version `0.4.4` 生成任一支援 Preset
- **THEN** manifest 標示已審閱的 upstream version `2.2.21` 與 commit `f34d7ae22af0985bec257d72d0b6213f2aed3e48`，不改變模型與 effort 映射

#### Scenario: Version 2.2.22 provenance is rendered
- **WHEN** 從 Package Version `0.4.5` 生成任一支援 Preset
- **THEN** manifest 標示已審閱的 upstream version `2.2.22` 與 commit `3685293ae6896deca1d85a14a38ba47510a50add`，不改變模型與 effort 映射

#### Scenario: Supported manifests are compared
- **WHEN** 比較相同 Package Version 下的 `openai-5.5`、`openai-5.6` 與 `openai-6` manifests
- **THEN** their upstream version and commit are identical and neither value changes the selected model mapping

#### Scenario: Version 3.0.5 provenance is rendered
- **WHEN** 從 Package Version `0.4.7` 生成任一支援 Preset
- **THEN** manifest 標示 upstream version `3.0.5` 與 commit `fc76b4fc1f41520c0923916564f7a3ef51f5bc7b`，只代表已核對的可攜契約，不改變角色、模型與 effort

#### Scenario: Version 3.0.6 provenance is rendered
- **WHEN** 從 Package Version `0.4.8` 生成任一支援 Preset
- **THEN** manifest 標示 upstream version `3.0.6` 與 commit `5d16655ce768eb43db893e25ac88e27ab9d2fb2e`，只代表已核對的可攜契約，不改變角色、模型與 effort

#### Scenario: Version 3.0.7 provenance is rendered
- **WHEN** 從 Package Version `0.4.10` 生成任一支援 Preset
- **THEN** manifest 標示 upstream version `3.0.7` 與 commit `89b5a7438f290680cf9e4f9d037b93c6ff2d6c30`，只代表已核對的可攜契約，不改變角色、模型與 effort

### Requirement: Retired suffix Preset IDs fail before mutation
Commands that accept a Preset ID MUST reject `openai-5.5.1` and `openai-5.6.1` through `openai-5.6.4` before writing files. The error MUST identify the retired ID, recommend the corresponding unsuffixed ID, and explain that an exact historical configuration requires its historical Package Version or Git tag.

#### Scenario: Retired GPT-5.5 ID is used
- **WHEN** a user invokes a command with `openai-5.5.1`
- **THEN** the command fails before mutation and directs the user to `openai-5.5` or the historical package/tag

#### Scenario: Retired GPT-5.6 ID is used
- **WHEN** a user invokes a command with any ID from `openai-5.6.1` through `openai-5.6.4`
- **THEN** the command fails before mutation and directs the user to `openai-5.6` or the historical package/tag

#### Scenario: Retired ID is used for installation
- **WHEN** an installation or preset switch receives a retired suffix Preset ID
- **THEN** no config, agent, Skill, backup, archive, or temporary installation file is created or changed

### Requirement: Aliases resolve to the recommended model generation
The `latest` and `recommended` aliases SHALL resolve to `openai-6`. The `install` and `switch-preset` commands SHALL display the resolved unsuffixed Preset ID before confirmation.

#### Scenario: Aliases are listed
- **WHEN** a user lists presets and aliases
- **THEN** both `latest` and `recommended` are shown as resolving to `openai-6`

#### Scenario: Alias is used for a write-capable command
- **WHEN** a user invokes `install` or `switch-preset` with `latest` or `recommended`
- **THEN** the preview identifies `openai-6` as the resolved Preset ID before confirmation

#### Scenario: No preset is specified
- **WHEN** 使用者未指定 `--preset` 執行 `convert`、`install`、`switch-preset` 或 `validate`
- **THEN** CLI 使用 `openai-6`；`install` 與 `switch-preset` 在確認前顯示該 Preset ID，`convert` 則在產生檔案後回報輸出位置

### Requirement: Public CLI behavior is the acceptance seam
The change SHALL be accepted through public CLI behavior rather than tests coupled to historical role-source modules or renderer implementation details.

#### Scenario: Complete public contract is verified
- **WHEN** the automated acceptance checks exercise preset listing, generation, retired-ID rejection, and committed snapshot comparison
- **THEN** the checks use the public CLI seam and verify the externally observable requirements of this capability

### Requirement: GPT-6 preset preserves reviewed role mappings

`openai-6` SHALL 使用以下模型與 effort，保留共用六角色行為與權限。`openai-5.6` 的 explorer、designer、fixer MUST 使用 `gpt-6-luna`；其餘 `openai-5.5`、`openai-5.6` 模型與所有 effort MUST 保持不變。

| Role | Model | Effort |
| --- | --- | --- |
| orchestrator | gpt-6.2-sol | high |
| oracle | gpt-6.2-astra | high |
| explorer | gpt-6-luna | low |
| designer | gpt-6-luna | medium |
| fixer | gpt-6-luna | high |
| council | gpt-6.2-astra | high |

#### Scenario: GPT-6 agents are generated
- **WHEN** 使用者選擇 `openai-6` 產生或安裝 agents
- **THEN** 六個角色採用表列的精確 model 與 effort，不自動替換模型

#### Scenario: GPT-6 Root profiles are generated
- **WHEN** 使用者依舊版流程產生 `openai-6`，期待取得 Root profiles
- **THEN** 新版不再提供兩個 Root profiles；協調工作使用一般 Root 與 `slim-goal-loop`，兩個 child agents 維持表列映射

#### Scenario: Existing model generation is explicitly selected
- **WHEN** 使用者明確選擇 `openai-5.5` 或 `openai-5.6`
- **THEN** 仍能產生、安裝與驗證該 preset；`openai-5.6` 的三個 Luna 角色使用 `gpt-6-luna`，其餘模型與 effort 保持不變

### Requirement: Generated presets omit retired Root chairs

所有支援的 presets SHALL 停止產生或封裝 `council.config.toml` 與 `orchestrator.config.toml`，同時保留六個 child agents 及三個受管理 Skills。重新產生所選 preset 時 SHALL 清除該輸出根目錄中的兩個舊檔案並保留無關檔案；唯讀檢查 MUST 拒絕殘留的 Root profiles 而不修改檔案。

#### Scenario: Fresh generation and packaging
- **WHEN** 使用者產生任一支援 preset 或安裝發布的封裝
- **THEN** preset 不含兩個 Root profile 檔案，Council、Orchestrator 代理與三個 Skills 仍可使用

#### Scenario: Existing generated directory is reused
- **WHEN** 使用者重新產生含有舊 Root profile 檔案的所選 preset 目錄
- **THEN** 移除該目錄的兩個舊 profile，保留自訂 TOML 與 child agents

#### Scenario: Read-only check finds a retired profile
- **WHEN** 使用者對含有任一舊 Root profile 的 preset 執行 `convert --check`
- **THEN** CLI 回報錯誤，目錄內容保持不變
