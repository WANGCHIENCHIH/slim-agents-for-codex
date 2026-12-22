# slim-agents-for-codex

繁體中文 | [English](README.md)

這是一組經過整理、可重現的 Codex 代理預設，改編自 [alvinunreal/oh-my-opencode-slim](https://github.com/alvinunreal/oh-my-opencode-slim)。原始代理角色概念與行為設計是該專案的工作成果；本 Repository 提供針對 Codex 的轉換版本。本社群專案與 OpenAI 及原始上游專案沒有隸屬關係。

關於 subagent workflow、自訂代理 TOML、模型與 reasoning 設定，以及 `[agents]` 全域控制的官方說明，請參考 [Subagents｜ChatGPT Learn](https://learn.chatgpt.com/docs/agent-configuration/subagents)。

## 快速開始

本專案透過 GitHub 發布，不會上架 npm Registry。

### 安裝 GitHub Release 套件

從對應的 GitHub Release 下載 [slim-agents-for-codex-0.4.6.tgz](https://github.com/WANGCHIENCHIH/slim-agents-for-codex/releases/download/v0.4.6/slim-agents-for-codex-0.4.6.tgz)，然後執行：

```bash
npm install --global ./slim-agents-for-codex-0.4.6.tgz
slim-agents-codex list-presets
slim-agents-codex install --preset openai-6 --scope global
```

已有安裝時，請改用 `slim-agents-codex switch-preset --preset openai-6 --scope global`，確認前先檢查預覽並備份自訂內容。

### 從原始碼執行

`0.4.6` 預設安裝八個獨立代理。儲存庫的 `.codex/agents/` 另有 157 份專案 TOML，包含專案版 Council、Orchestrator 與 155 位領域專家，隨 Git 提供，不包含在發布套件內。如需額外專家，請先檢視個別 TOML 再複製，避免覆蓋既有同名角色。

```bash
npm ci
npm run build
node dist/cli.js list-presets
node dist/cli.js convert --preset openai-6 --output generated
node dist/cli.js install --preset openai-6
```

若已有安裝，請改用 `node dist/cli.js switch-preset --preset openai-6`，先封存再替換受管 agents。

`install` 會先顯示 preset、設定檔與備份路徑。全域安裝使用 `--scope global`，專案安裝使用 `--scope project`。可用 `--codex-home PATH` 指定目標，非互動安裝使用 `--yes`。

安裝器保留既有共用設定，必要時建立 `[agents]` 表並補入缺少的預設控制項。

## 手動安裝

GitHub 原始碼與 `.tgz` 套件都包含 `presets/<id>/agents/` 與 `config.snippet.toml`，因此不一定要使用 CLI。

1. 全域安裝時，將選定 preset 的全部 TOML 複製到 `CODEX_HOME/agents/`；專案安裝時，複製到 `<project>/.codex/agents/`。目前原始碼的受支援 preset 包含六個核心角色，`openai-6` 另包含兩個 worker，已發布套件保留各自的歷史契約；精確的歷史設定應由對應的歷史 Package Version 或 Git tag 取得。
2. 備份對應的 `CODEX_HOME/config.toml` 或 `<project>/.codex/config.toml`。
3. 將該版本的 `config.snippet.toml` 合併進對應的 `config.toml`。Codex 會自動探索目錄內的獨立 TOML。snippet 包含共用設定，請保留既有值，勿重複加入 `[agents.<name>]` 註冊。

5. 保留原始 UTF-8 編碼、BOM 狀態與換行格式。
6. 重新開啟 Codex 工作。

從七角色安裝手動升級時，先備份，再移除 `agents/librarian.toml` 或移至 active agent discovery path 以外，並從對應 `config.toml` 移除 `[agents.librarian]`，將角色引用改為 `explorer`。Explorer 現在以 read-only 方式負責本地導航及外部研究，也可使用研究 MCP 工具。舊 Librarian 的自訂指引與模型請人工檢視，不會自動合併。`switch-preset` 會代為處理最上層受管檔案的備份、歸檔、清除及驗證。若發現 `agents/legacy/librarian.toml` 或 `agents/legacy/observer.toml` 等巢狀舊角色檔案，preview 與寫入前檢查會拒絕操作且不寫入；請先人工歸檔至 active `agents/` 目錄樹以外，再重試。巢狀內容不會被自動搬移或刪除。

CLI 也使用相同布局。全域位置使用 `--scope global`，在專案根目錄使用 `--scope project`；只有需要明確指定其他位置時才使用 `--codex-home DIR`。

安裝會保留現有 `config.toml` 檔案的 symlink，並更新解析後的實體目標。備份留在使用者指定的 config 路徑旁，相對 agent 路徑仍以該 config 位置為基準。Dangling link 或 preview 後改變的目標會在任何安裝寫入前拒絕。可捕捉的失敗會依既有 single-writer 契約還原 preview 的目標；寫入中的 concurrent writer 或連結變更不在此保證內。

不要把未啟用的舊版預設放在 `CODEX_HOME/agents/` 下，因為 Codex 會遞迴探索其中的 TOML 角色。請將非作用中的版本存放於 `CODEX_HOME/agent-presets/`。

## Preset 生命週期

目前原始碼支援 `openai-5.5`、`openai-5.6` 與 `openai-6`，各自代表一個 OpenAI 模型世代。三者都包含六個核心角色。`openai-6` 另包含 `luna_worker` 與 `terra_worker`，檔名使用連字號且 sandbox 繼承 parent 權限；`latest`、`recommended` 與未指定 `--preset` 的指令都使用 `openai-6`。GPT-6 角色映射請參考 [Preset lifecycle](docs/preset-lifecycle.md)。

精確輸出由 `(Package Version, Preset ID)` 識別。同世代的 prompt、policy、角色、model 或 effort 維護只增加 Package Version，不新增 suffix ID。退休的 `openai-5.5.1` 與 `openai-5.6.1` 至 `openai-5.6.4` 會在任何寫入前失敗，並指向 unsuffixed ID 或對應的歷史 package/tag。本專案不會自動替換或降級模型。

## 協調架構

請以一般 Root Codex agent 執行工作。Root 根據需求選擇專家，負責整合與最終驗證。

- `council` 判斷需要哪些專業，依已安裝 custom agent 的 description 選出議員，讓這些直接子代理分別研究可行性、風險與解法。
- `orchestrator` 可選用具實作權限的領域專家、worker、Designer 和 Fixer，並交由 Explorer 或 Oracle 獨立調查或審查。

Council 與 Orchestrator 不會互相呼叫。專家遵守指派範圍及宿主的並行和巢狀限制。後端、資安、資料庫、Docker、CI/CD、UI/UX 等額外專家可作為一般 TOML 安裝在 `.codex/agents/` 或 `CODEX_HOME/agents/`，Council 只會從 Root 預先核可的 advisory agent description 中選擇議員。Council 議員 TOML 應設定 `sandbox_mode = "read-only"`；若需要硬性的唯讀隔離，parent turn 也必須使用 read-only 權限，因為 Codex 會把即時 permission override 套用到子代理。

`.codex/agents/` 內部分專案級專家代理設定改編自 [VoltAgent/awesome-codex-subagents](https://github.com/VoltAgent/awesome-codex-subagents)，並沿用其 MIT License；詳見隨附的[授權聲明](.codex/agents/awesome-codex-subagents.LICENSE)。

完整 runtime graph、Current Role Contract、Package Version 邊界與角色分工請參考 [Slim Codex architecture](docs/slim-codex-architecture.md)。

Council 專用 read-only custom-agent TOML、model 繼承政策、批次模型更新腳本與 parent permission 限制請參考 [Council expert agents](docs/council-expert-agents.md)。

### 日常使用

安裝後開啟新的 Codex 工作，直接說明目標、驗收條件和範圍。Root 會處理簡單工作，並在有助於品質、效率或驗證時依專長委派。Council 提供獨立決策建議，Orchestrator 使用適當的領域實作專家協調多階段工作，Root 負責整合驗收。

可將以下範例加入適用的 Root `AGENTS.md`，讓 Root 主動判斷委派。安裝程式不會自動寫入此內容。

```markdown
小型任務直接處理。當獨立工作能改善品質、效率或驗證時，依專長委派。需要協調執行時使用 Orchestrator，重大決策需要獨立意見時使用 Council。重大風險安排獨立審查，將可執行的問題交回負責者修正並驗證。Root 負責整合與驗收。
```

套件不再安裝或更新三個 Slim Skills。既有 Skill 目錄由安裝程式保留，可在確認不再需要後另行移除。

需要新增其他模型世代時，請參考[新增模型預設維護指南](docs/adding-a-preset.zh-TW.md)。

## 指令

- `list-presets`
- `convert --preset ID --output DIR`
- `convert --all --output DIR`
- `convert --all --output DIR --check`
- `validate --path DIR [--preset ID]`
- `validate --codex-home DIR [--preset ID]`
- `install --preset ID [--scope global|project] [--codex-home DIR] [--yes]`
- `switch-preset --preset ID [--scope global|project] [--codex-home DIR] [--yes]`

`convert --check` 以唯讀方式比較產生結果。`validate` 比較已安裝角色與來源。`switch-preset` 備份設定、封存受管角色，保留無關自訂內容並驗證結果。安裝驗證不代表模型可用或子代理權限已強制隔離。

既有受管安裝請使用 `switch-preset`。它只移除欄位及路徑符合預期的舊受管註冊。自訂欄位或路徑會使操作在寫入前停止，供人工檢查。共用設定會保留，缺少的控制項會補入預設值。`install` 遇到既有受管檔案或註冊時會拒絕並提示使用切換指令。

自動探索讓 Codex 可以使用角色，實際委派仍由主代理決定。小任務直接處理，獨立工作在專長明顯改善品質、效率或驗證時委派。為寫入者指定範圍與驗收條件，保留他人修改，並由主代理整合驗證。

Oracle、Explorer 與 Council 的用途是唯讀調查和建議。Orchestrator、Designer 與 Fixer 可在授權範圍內實作。Codex 將 parent session 的 sandbox 和 MCP 設定套用到子代理，因此需要硬性唯讀邊界時，應使用唯讀 parent session。兩個 worker 繼承該邊界，也能在可寫入的 session 執行授權實作。詳見 [Codex 子代理文件](https://learn.chatgpt.com/docs/agent-configuration/subagents)。

## 開發

```bash
npm install
npm test
npm run typecheck
npm run build
npm pack --dry-run
npm run pack:smoke
```

需要 Node.js 22.23.4 以上的 22.x、24.22.1 以上的 24.x，或 26.12.1 以上版本。建置後執行 `npm run pack:smoke`，在暫存目錄驗證封裝安裝。實際模型存取和代理行為需另行驗證。

真實委派、缺少輸入回報、文件責任與目前執行證據可依[行為 smoke 評測](docs/behavior-evaluation.md)的四組固定案例執行。程序要求可觀察的工具證據；登入不可用或 trace 不足時，行為結果維持未驗證。

## 維護狀態

這是採按需維護的社群實驗性專案，不承諾立即支援每一個新 Codex 模型或設定格式變更。Preset ID 對同一模型世代保持穩定；同世代的 contract 或 mapping 維護發布新的 Package Version，只有採用新模型世代時才新增 unsuffixed Preset ID。

套件已刻意設定為 private，以防止意外發布到 npm Registry；這不影響 `npm pack` 或安裝產生的 `.tgz`。
