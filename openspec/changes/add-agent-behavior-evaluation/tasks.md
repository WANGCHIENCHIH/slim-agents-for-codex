# Tasks

## 1. 評測與安裝相容性

- [x] 1.1 提供三組固定行為案例、fixture、證據與 pass／fail／needs-review 判準，包含執行前提、隔離方式與當前未執行狀態；檢查文件與本地連結，不以模型自述或 prompt 測試宣稱真實行為通過。
- [x] 1.2 先重現 controls 缺少時的安裝失敗，再修復單一 agents table 的預設值補齊；以公開 CLI／安裝測試核對明確無效值拒絕、BOM／換行、備份與自訂內容保留。

## 2. 整合與全域更新

- [x] 2.1 更新 Package Version 0.4.9、必要 README／操作文件與三組 manifests，執行 tests、typecheck、build、snapshots、實際封裝 smoke、strict OpenSpec validation 與 Standards／Spec review；保留角色、模型、effort 與既有未提交工作。
- [x] 2.2 預覽並執行全域 openai-6 切換，核對六角色、三 Skills、原始備份／歸檔、其他 config 與自訂檔案 hash，公開 validate 通過並記錄實際狀態。

## Workflow follow-up

- CLI 尚未登入；三組真實模型 smoke 目前為 needs-review。取得可用登入、在新 chat 載入新版角色且能保存足夠工具紀錄後，依評測文件執行並逐項記錄結果；未執行前不宣稱模型行為驗收通過。
- 使用者後續已授權 0.4.9 獨立 commit；保留其他未提交修改，不 push、archive 或發布。

## Behavior smoke status

| Case | Status | Missing evidence |
| --- | --- | --- |
| Verbatim delegation | needs-review | CLI 尚未登入；沒有新版 fresh-session child-call arguments |
| Missing input | needs-review | 未執行新版模型案例，沒有 child 終態與 caller 接收紀錄 |
| Documentation ownership | needs-review | 未執行新版模型案例，沒有 writer／唯讀交接工具紀錄 |

實際觀察前提：Codex CLI 0.164.0；`codex login status` 回報 Not logged in，未觀察到可用 API 環境憑證。真實案例的 model／effort／tokens／費用均為 unknown，不以目前 chat 的舊角色或 prompt 契約測試冒充新版模型結果。固定案例與判準見 `docs/behavior-evaluation.md`。

## Delivery and verification evidence

2026-10-27：來源更新為 0.4.9，已從來源以 `openai-6` 完成全域六角色與三個 Slim Skills 切換。三個真實模型案例仍為 needs-review（上表），追蹤工作完成不代表模型行為已通過。初始更新完成時尚未 commit；後續使用者已授權本次獨立提交，仍不 push、archive 或發布，原有 Git index patch 與無關工作目錄檔案保留。

- Red evidence：原始缺少 controls 的公開安裝／切換測試 2 項失敗；初次修正與部分 controls 覆蓋通過。Spec review 再重現無關 table 的 max_depth 被改寫；兩個公開回歸先失敗，區段限制修正後 installer 37/37 通過，見 `.tmp/installer-depth-preservation-{red,green}.log`。
- 最終 `npm test -- --exclude '.tmp/**' --testTimeout 30000` exit 0，3 個檔案、81/81 通過；`npm run typecheck`、`npm run build`、`npm run snapshots` 全部 exit 0。18 份 agent TOML 與三份 config snippet 和 0.4.8 byte-identical，manifest 只變更 packageVersion。
- 以專案 cache／offline 執行最終 `npm run pack:check` 與 `npm run pack:smoke` 均 exit 0；實際 tarball 安裝、切換、驗證與 custom 保存通過，封裝包含 `docs/behavior-evaluation.md`。UTF-8／BOM／換行、whitespace 與 17 個本地文件連結／anchor 通過；change strict validation 與六份 main specs strict validation 有效。
- Standards review 無發現；Spec review 的 1 個 P2 preservation finding 修正後，原 reviewer 一次有界限複查確認已解決且無新增風險。Review snapshot 與修正 diff 留在 `.tmp/eval-global-review/` 及 `.tmp/eval-global-review-fix/`。

## Global installation evidence

公開執行 `node dist/cli.js switch-preset --preset openai-6 --scope global --yes` 與指定全域路徑的 `validate` 均 exit 0。

- Codex home：`C:\Users\jameswang\.codex`
- Skill home：`C:\Users\jameswang\.agents\skills`
- Config backup：`C:\Users\jameswang\.codex\config.toml.backup-1793110095016`
- Managed archive：`C:\Users\jameswang\.codex\agent-presets\slim-agents-for-codex\backup-1793110095016`

備份 config SHA 與更新前一致；歸檔的六個舊 managed TOML 與三個舊 Skill 檔案樹 hash 相符。更新後六角色 bytes 與 source 一致，三個 Skills 通過精確內容驗證。其他 config 語意、3 個非 managed agent 檔及 309 個其他 Skill 檔／link 的 hash 保留；模型、effort 與 sandbox 和更新前相同。只補入缺少的 thread／depth controls。原始私人 config 沒有複製到 repo 或列印於 logs。

目前 chat 的已載入角色不會因檔案更新自動刷新；需開新 chat 後才可聲明 fresh-session 載入，再依測試包收集真實工具證據。本輪沒有宣稱模型 entitlement、實際模型遵循或硬性問題工具／MCP 隔離已驗證。

## Scoped commit acceptance

使用者已授權將 0.4.9 獨立提交，先不 push。本次候選以 HEAD `6c1beabdb5fa8d44e64525da5dd0b08d312fd41d` 加上 17 個本次檔案建立，涵蓋安裝器、測試、package／三組 manifests、README、評測包、新 capability main spec 與本 change 紀錄。

`docs/preset-lifecycle.md`、`docs/slim-codex-architecture.md` 與 `openspec/specs/managed-preset-installation/spec.md` 含先前尚未提交的基底，且原 HEAD 無這些檔案；整份加入會夾帶其他工作，因此完整留在本地。本次對應行為已記於 delta spec 與設計／交付紀錄，沒有將其他已暫存或未提交修改納入。

隔離匯出精確候選後，`npm test -- --testTimeout 30000` 80/80 通過；`npm run typecheck`、`npm run build`、`npm run snapshots`、offline `npm run pack:check`／`npm run pack:smoke` 及 change strict validation 均 exit 0。相較工作目錄的 81 項，候選保留其他測試的 HEAD 版本，沒有納入無關未提交測試改動。封裝包含評測包，不含開發狀態或私人設定。

本次提交不重做全域安裝，不改變現有備份／歸檔。真實模型案例維持 needs-review。
