# Tasks

## 1. 共用角色契約

- [x] 1.1 新增 focused contract tests，涵蓋逐字保留 `<user_request>`、分開標示協調者解讀、權限限制與 follow-up 傳遞；確認舊 prompt 會使測試失敗。
- [x] 1.2 更新六角色 canonical contract 與受管理 Skills，涵蓋原文保留、子代理缺少輸入時向父代理升級及文件責任；重新產生所有支援 snapshots，確認新契約一致，且角色、模型、effort、權限與派工深度不變。

## 2. Requirements 與使用者文件

- [x] 2.1 將三份 main capability specs 同步至已接受的 deltas；確認 `openspec validate --specs --strict --json` 成功。
- [x] 2.2 更新英文與繁體中文 README、preset lifecycle 與架構說明；依既有文件 baseline 檢查命令／版本引用、連結、UTF-8/BOM、換行與 whitespace。

## 3. Provenance 與整合

- [x] 3.1 將 package provenance 更新為 upstream v3.0.6 commit `5d16655ce768eb43db893e25ac88e27ab9d2fb2e`；確認每個支援 Preset 的 manifest 都回報精確 provenance，並保留現有 model／effort mappings。
- [x] 3.2 執行適用的 focused tests、typecheck、build、snapshot checks、package checks 與 `openspec validate port-omos-3-0-6 --strict`；處理失敗，並在標記完成前依已保存的 dirty baseline 完成獨立 review。

## Delivery status

2026-10-27：本地來源與生成產物已更新為 Package Version `0.4.8`，六項工作完成。使用者後續已授權本次獨立 commit；不 push、archive、發布或變更 live Codex 安裝，原有 staged patch 與無關 dirty files 保留。

## Evidence

- 新增／更新的三項契約測試先在舊來源重現 3 個失敗（`.tmp/port306-red.log`），更新後 3 項通過。`npm test -- --exclude '.tmp/**' --testTimeout 30000` exit 0，3 個檔案、73/73 通過；排除已存在的歷史 checkout 與本次 baseline，避免重複蒐集測試。
- `npm run typecheck`、`npm run build`、`npm run snapshots` 全部 exit 0。對起始 dirty baseline 解析比較 18 份 TOML，角色 metadata、model／effort、sandbox、MCP 指引與三份 config snippet（含並行／深度）不變；package dependencies 不變。三份 manifest 精確標示 0.4.8／v3.0.6／`5d16655ce768eb43db893e25ac88e27ab9d2fb2e`。
- 文件定稿後，以專案 `.npm-cache` 與 offline 模式執行 `npm run pack:check`、`npm run pack:smoke`，均 exit 0。實際 tarball 安裝、recommended preset 驗證、舊 Librarian 切換／歸檔與 custom agent／Skill 保存通過；封裝含 18 份 agent snapshots 與 3 個 Skills，沒有開發／暫存內容。完整輸出在 `.tmp/port306-final-pack-check.log` 與 `.tmp/port306-final-pack-smoke.log`。
- `openspec validate --specs --strict --json` 5/5 有效，`openspec validate port-omos-3-0-6 --strict` exit 0。46 個變更檔案通過 UTF-8、BOM／換行保留、whitespace 與新增本地連結／anchor 檢查。命令僅在該次環境停用 OpenSpec 遙測／update check；未改全域設定。
- 依起始 dirty baseline 與唯讀 review snapshot 完成獨立 Standards／Spec review：各 0 findings；未要求額外修改。`.tmp/port306-review/` 保留 scoped diff 與 before／after 對照。原有 Git index patch 與無關檔案 hash 保持一致。

## Evidence limits

以上證據限於 Windows 上的 prompt 契約、CLI、生成快照、文件及隔離封裝安裝。未驗證 live Codex 載入、真實模型遵循、其他 OS 或硬性的問題工具／MCP 權限隔離；本次沒有新增 runtime hooks 或 eval harness。

## Scoped commit acceptance

本次獨立提交以原 HEAD `b5ce572b835b67257b538d3e7d2f96a96136c2a8` 加上 41 個本次檔案建立候選版本，涵蓋程式、三個 Skills、三組 snapshots、README 與本 change 的七個新檔案。其餘已暫存及未提交內容不納入。

`docs/preset-lifecycle.md`、`docs/slim-codex-architecture.md` 與 `openspec/specs/` 下的 `agent-lifecycle-orchestration`、`model-generation-presets`、`root-goal-loop` 五份文件在原 HEAD 尚不存在，且含先前未提交的基底；整份提交會夾帶其他工作，因此完整保留於本地，不納入此次 commit。相對應的 0.4.8 delta specs 與設計／驗收紀錄包含在本 change 中。

從該候選版本隔離匯出後，`npm test -- --testTimeout 30000` 72/72 通過，`npm run typecheck`、`npm run build`、`npm run snapshots`、offline `npm run pack:check` 與 `npm run pack:smoke` 均 exit 0。候選版本保留其他測試的 HEAD 版本，沒有納入工作區其他未提交的測試改動。`openspec validate port-omos-3-0-6 --strict` 通過；工具另提示該候選版本尚無既有 main specs，因此目前不能 archive，與本次不 archive 的範圍一致。
