## MODIFIED Requirements

### Requirement: Supported presets share the Current Role Contract
每個受支援 Preset ID SHALL 產生共用的六個核心角色 Current Role Contract：`orchestrator`、`oracle`、`explorer`、`designer`、`fixer`、`council`。核心角色名稱、描述、指引、sandbox、順序與生命週期政策 MUST 跨模型世代一致，只有 model 與 effort 映射 MAY 不同。Explorer SHALL 合併本地導航與外部研究職責，保持 read-only，並可使用外部研究所需的 MCP 工具；套件 SHALL 不再產生 Librarian 角色、別名或自動模型／自訂指引遷移。

#### Scenario: GPT-5.5 and GPT-5.6 outputs are compared
- **WHEN** 從相同 Package Version 產生 `openai-5.5`、`openai-5.6` 與 `openai-6`
- **THEN** 三者包含相同六個核心角色與 Current Role Contract，只有 model 與 effort 映射可以不同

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

#### Scenario: GPT-6 worker discovery
- **WHEN** 產生 openai-6
- **THEN** 套件 SHALL 另含 luna-worker.toml 與 terra-worker.toml，名稱分別為 luna_worker、terra_worker，使用 gpt-6-luna/max 與 gpt-6.1-terra/low，省略 sandbox_mode 並繼承父回合權限
