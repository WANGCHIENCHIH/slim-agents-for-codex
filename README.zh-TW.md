# slim-agents-for-codex

繁體中文 | [English](README.md)

這是一組經過整理、可重現的 Codex 代理預設，改編自 [alvinunreal/oh-my-opencode-slim](https://github.com/alvinunreal/oh-my-opencode-slim)。原始代理角色概念與行為設計是該專案的工作成果；本 Repository 提供針對 Codex 的轉換版本。本社群專案與 OpenAI 及原始上游專案沒有隸屬關係。

關於 subagent workflow、自訂代理 TOML、模型與 reasoning 設定，以及 `[agents]` 全域控制的官方說明，請參考 [Subagents｜ChatGPT Learn](https://learn.chatgpt.com/docs/agent-configuration/subagents)。

## 快速開始

本專案透過 GitHub 發布，不會上架 npm Registry。

### 安裝 GitHub Release 套件

從對應的 GitHub Release 下載 [slim-agents-for-codex-0.4.5.tgz](https://github.com/WANGCHIENCHIH/slim-agents-for-codex/releases/download/v0.4.5/slim-agents-for-codex-0.4.5.tgz)，然後執行：

```bash
npm install --global ./slim-agents-for-codex-0.4.5.tgz
slim-agents-codex list-presets
slim-agents-codex install --preset openai-6 --scope global
```

如果已安裝先前版本，請改用 `slim-agents-codex switch-preset --preset openai-6 --scope global`。切換時會先封存即將被替換的受管 agents 與 Skills，再對新安裝執行 post-validation。

### 從原始碼執行

已發布的 `0.4.5` release 透過 `openai-6` 支援 GPT-6。目前原始碼為 `0.4.10`，採用以下六角色契約；上方下載的歷史 release 仍保留原本七角色契約。

```bash
npm ci
npm run build
node dist/cli.js list-presets
node dist/cli.js convert --preset openai-6 --output generated
node dist/cli.js install --preset openai-6
```

若已有安裝，請改用 `node dist/cli.js switch-preset --preset openai-6`，先封存再替換受管 agents 與 Skills。

`install` 寫入前會顯示實際解析出的 Preset ID、設定檔路徑、Skill 路徑與備份路徑，並要求確認；它會同時安裝選定的 agent preset 與三個受管 Slim Skills。`--scope global` 使用 `CODEX_HOME`（或 `~/.codex`）及 `$HOME/.agents/skills`，`--scope project` 使用目前專案的 `.codex` 及 `.agents/skills`；明確提供的 `--codex-home PATH`、`--skills-home PATH` 會覆寫對應目標。只有在明確需要非互動式安裝時才使用 `--yes`。

既有 config 需要一個 `[agents]` table。若省略 `max_threads` 或 `max_depth`，安裝器會分別補入 `6` 與 `2`，保留其他設定；明確指定的不支援值會在寫入前被拒絕。

## 手動安裝

GitHub 原始碼與 `.tgz` 套件都包含 `presets/<id>/agents/`、`config.snippet.toml` 與 `.agents/skills/`，因此不一定要使用 CLI。

1. 全域安裝時，將選定 preset 的全部 TOML 複製到 `CODEX_HOME/agents/`；專案安裝時，複製到 `<project>/.codex/agents/`。目前原始碼的受支援 preset 採用六角色 Current Role Contract，已發布套件保留各自的歷史契約；精確的歷史設定應由對應的歷史 Package Version 或 Git tag 取得。
2. 備份對應的 `CODEX_HOME/config.toml` 或 `<project>/.codex/config.toml`。
3. 將該版本的 `config.snippet.toml` 合併進對應的 `config.toml`。兩種 scope 都使用 `config_file = "agents/<role>.toml"`，並依 [Codex Configuration Reference](https://learn.chatgpt.com/docs/config-file/config-reference) 的規則，由宣告角色的 config 檔所在位置解析。
4. 將 `slim-council`、`slim-goal-loop`、`slim-orchestration` 複製到全域 `$HOME/.agents/skills/` 或專案 `<project>/.agents/skills/`。
5. 保留原始 UTF-8 編碼、BOM 狀態與換行格式。
6. 重新開啟 Codex 工作。

從七角色安裝手動升級時，先備份，再移除 `agents/librarian.toml` 或移至 active agent discovery path 以外，並從對應 `config.toml` 移除 `[agents.librarian]`，將角色引用改為 `explorer`。Explorer 現在以 read-only 方式負責本地導航及外部研究，也可使用研究 MCP 工具。舊 Librarian 的自訂指引與模型請人工檢視，不會自動合併。`switch-preset` 會代為處理最上層受管檔案的備份、歸檔、清除及驗證。若發現 `agents/legacy/librarian.toml` 或 `agents/legacy/observer.toml` 等巢狀舊角色檔案，preview 與寫入前檢查會拒絕操作且不寫入；請先人工歸檔至 active `agents/` 目錄樹以外，再重試。巢狀內容不會被自動搬移或刪除。

CLI 也使用相同布局。全域位置使用 `--scope global`，在專案根目錄使用 `--scope project`；只有需要明確指定其他位置時才使用 `--codex-home DIR`。

安裝會保留現有 `config.toml` 檔案的 symlink，並更新解析後的實體目標。備份留在使用者指定的 config 路徑旁，相對 agent 路徑仍以該 config 位置為基準。Dangling link 或 preview 後改變的目標會在任何安裝寫入前拒絕。可捕捉的失敗會依既有 single-writer 契約還原 preview 的目標；寫入中的 concurrent writer 或連結變更不在此保證內。

不要把未啟用的舊版預設放在 `CODEX_HOME/agents/` 下，因為 Codex 會遞迴探索其中的 TOML 角色。請將非作用中的版本存放於 `CODEX_HOME/agent-presets/`。

## Preset 生命週期

目前原始碼支援 `openai-5.5`、`openai-5.6` 與 `openai-6`，各自代表一個 OpenAI 模型世代。三者產生相同的六角色 Current Role Contract，只有 model／effort mapping 可以不同；`latest`、`recommended` 與未指定 `--preset` 的指令都使用 `openai-6`。GPT-6 角色映射請參考 [Preset lifecycle](docs/preset-lifecycle.md)。

精確輸出由 `(Package Version, Preset ID)` 識別。同世代的 prompt、policy、角色、model 或 effort 維護只增加 Package Version，不新增 suffix ID。退休的 `openai-5.5.1` 與 `openai-5.6.1` 至 `openai-5.6.4` 會在任何寫入前失敗，並指向 unsuffixed ID 或對應的歷史 package/tag。本專案不會自動替換或降級模型。

## 協調架構

請以一般 Root Codex agent 執行工作，並使用 `$slim-goal-loop` 協調目標與驗收。Root 負責使用者需求與最終驗證；Skill 會視需要使用 Council 與 Orchestrator 這兩個同層子代理。協調者會在 `<user_request>` 逐字保留使用者指定交給專家的工作，並將自身解讀分開標示；這些文字不會擴大授權，也不會覆寫角色與 host 限制。子代理會將缺少的輸入、已做檢查與具體問題交回 caller；只有 Root 決定是否詢問使用者，且獨立、已授權的工作會繼續進行：

- `council` 判斷需要哪些專業，依已安裝 custom agent 的 description 選出議員，讓這些直接子代理分別研究可行性、風險與解法。
- `orchestrator` 接收已選定方案，透過四個固定 Slim specialist 實作：`oracle`、`explorer`、`designer`、`fixer`。

Council 與 Orchestrator 不會互相呼叫。`agents.max_depth = 2` 時，它們選出的專家是 Root 的孫代理，不能再繼續委派。後端、資安、資料庫、Docker、CI/CD、UI/UX 等額外專家可作為一般 TOML 安裝在 `.codex/agents/` 或 `CODEX_HOME/agents/`，Council 只會從 Root 預先核可的 advisory agent description 中選擇議員。Council 議員 TOML 應設定 `sandbox_mode = "read-only"`；若需要硬性的唯讀隔離，parent turn 也必須使用 read-only 權限，因為 Codex 會把即時 permission override 套用到子代理。

`.codex/agents/` 內部分專案級專家代理設定改編自 [VoltAgent/awesome-codex-subagents](https://github.com/VoltAgent/awesome-codex-subagents)，並沿用其 MIT License；詳見隨附的[授權聲明](.codex/agents/awesome-codex-subagents.LICENSE)。

完整 runtime graph、Current Role Contract、Package Version 邊界與 skill 邊界請參考 [Slim Codex architecture](docs/slim-codex-architecture.md)。

Council 專用 read-only custom-agent TOML、model 繼承政策、批次模型更新腳本與 parent permission 限制請參考 [Council expert agents](docs/council-expert-agents.md)。

原始碼 checkout 提供三個 workflow：`.agents/skills/slim-orchestration/` 負責四個 specialist 的執行編排，`.agents/skills/slim-council/` 負責按任務組成專家議會，`.agents/skills/slim-goal-loop/` 讓 Root 協調目標直到驗收。Release package 會包含三個目錄，`install`、`switch-preset` 會把它們部署到選定的 Skill scope；仍可選擇手動複製。安裝後請開啟新的 Codex 工作。

### 使用 Slim Goal Loop

1. 依照[從原始碼執行](#從原始碼執行)，或使用包含 `slim-goal-loop` 的 Release package，安裝或更新 agents 與三個 Skills。未包含此 Skill 的舊套件需要更新；原始碼 checkout 已提供 `.agents/skills/slim-goal-loop/`。
2. 在目標專案以一般 Root 開啟新的 Codex 工作，並保留已安裝的子代理角色。
3. 將下列內容貼到 **Codex 訊息輸入框**，填入目標與可核對的驗收條件後送出。這是 Skill 呼叫方式，不是終端機指令；範圍限制可視需要填寫。

```text
$slim-goal-loop
目標：[希望完成的結果]
驗收條件：
1. [可以透過檔案、指令輸出或操作流程確認的結果]
2. [另一項必要結果]
範圍限制：[可修改的檔案、不處理的項目，或需要核准的動作]
```

例如，要補齊本專案的使用說明：

```text
$slim-goal-loop
目標：在英文與繁體中文 README 加入這個 Skill 的使用說明。
驗收條件：
1. 兩份 README 都說明使用前提、指令貼上的位置，以及驗收條件的寫法。
2. 兩份文件都有可直接複製的範例，且描述的行為與限制一致。
範圍限制：只更新 README.md 與 README.zh-TW.md，保留既有修改；不要 commit 或發布。
```

Root 會逐項核對交付結果，仍有驗收缺口就繼續已授權工作。Council 在重大決策或風險需要審議時提供建議，Orchestrator 處理需要編排的執行工作。例行文件更新或小型修正可依既有編排規則由 Root 直接處理，因此每次使用不一定都會呼叫兩個協調代理。

若找不到 Skill，先確認它的目錄已安裝到選定的專案或全域 Skill 位置，再開啟新的 Codex 工作。若因決策或權限暫停，在同一個工作補上要求的資訊即可。工作中斷後，可要求從既有任務紀錄繼續同一目標，重新核對未完成條件。此 Skill 無法在宿主停止後自行喚醒，也不會額外授權 commit、發布或部署。

需要新增其他模型世代時，請參考[新增模型預設維護指南](docs/adding-a-preset.zh-TW.md)。

## 指令

- `list-presets`
- `convert --preset ID --output DIR`
- `convert --all --output DIR`
- `convert --all --output DIR --check`
- `validate --path DIR [--preset ID]`
- `validate --codex-home DIR --skills-home DIR [--preset ID]`
- `install --preset ID [--scope global|project] [--codex-home DIR] [--skills-home DIR] [--yes]`
- `switch-preset --preset ID [--scope global|project] [--codex-home DIR] [--skills-home DIR] [--yes]`

`convert --check` 不會寫檔；只要產生的 agent TOML、`config.snippet.toml`、manifest 或 aliases 與已提交 snapshot 不同就會失敗。`validate --preset ID` 會把解析後的角色語意與指定 generator source 精確比較；`validate --codex-home DIR` 也會從該目錄的 `config.toml` 解析已安裝的 `agents/<role>.toml`，並要求提供 `--skills-home DIR`，避免靜默跳過套件內受管 Skills 的精確驗證。Explorer 不設 MCP denylist，仍保持 read-only；其他可攜式角色檔會把經審核的 MCP denylist 放在 `developer_instructions`，不產生局部 `mcp_servers` table，因為 standalone parsing 與 parent transport merge 會讓 partial 或 dummy transport 失效。`switch-preset` 會先備份 config，再變更 live agents 或 Skills；它也會把既有受管角色檔案與受管 Skills 封存到 `agent-presets/slim-agents-for-codex/`，移除 Observer、Librarian 等已停用受管角色，只替換三個受管 Slim Skills，保留無關的自訂角色與 Skills，最後再驗證安裝結果。這些檢查不代表使用者帳號一定具備指定模型權限或硬性的 MCP 隔離。變更 agent 設定後，請開啟新的 Codex 工作。

## 開發

```bash
npm install
npm test
npm run typecheck
npm run build
npm pack --dry-run
npm run pack:smoke
```

需要 Node.js 22.x 的 22.23.4 以上、24.x 的 24.22.1 以上，或 26.12.1 以上版本；建議使用 Node.js 24 LTS。這些最低版本已包含 [2026 年 10 月安全修補](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)。建置後執行 `pack:smoke`，會打包目前 checkout、安裝到暫存目錄，並驗證 recommended preset 與三個受管 Skills。CI 會在 push 與 pull request 執行；release 使用相同指令加上 `-- path/to/package.tgz`，驗證實際要發布的封裝檔。此檢查不代表已驗證 Codex 模型存取或代理執行行為。

真實委派、缺少輸入回報、文件責任與目前執行證據可依[行為 smoke 評測](docs/behavior-evaluation.md)的四組固定案例執行。程序要求可觀察的工具證據；登入不可用或 trace 不足時，行為結果維持未驗證。

## 維護狀態

這是採按需維護的社群實驗性專案，不承諾立即支援每一個新 Codex 模型或設定格式變更。Preset ID 對同一模型世代保持穩定；同世代的 contract 或 mapping 維護發布新的 Package Version，只有採用新模型世代時才新增 unsuffixed Preset ID。

套件已刻意設定為 private，以防止意外發布到 npm Registry；這不影響 `npm pack` 或安裝產生的 `.tgz`。
