# Tasks

## 1. Linked config installation

- [x] 1.1 先以公開安裝入口重現 symlink 被替換，再完成 publish／rollback、dangling link 與 preview retarget 防護；focused installer tests 通過並保留原始失敗證據。
- [x] 1.2 更新既有安裝文件的連結語意、備份與 single-writer 限制，檢查相對 agent 路徑與文件連結。

## 2. Current execution evidence

- [x] 2.1 先新增失敗的公開生成契約測試，再補強協調者及三個 Skills 的目前執行證據判定；focused tests 通過，角色、模型與權限不變。
- [x] 2.2 在既有 behavior evaluation 加入可重跑的第四案、trace 判準與未執行狀態，檢查文件與 fixtures 不宣稱 live behavior 已通過。

## 3. Package integration and review

- [x] 3.1 更新 0.4.10／v3.0.7 provenance、必要文件與生成快照；tests、typecheck、build、snapshots 與隔離 package smoke 通過，對照 baseline 確認映射及無關工作未改變。
- [x] 3.2 完成 scoped Standards／Spec review、修正發現、同步 main specs 並通過 strict validation；記錄實際證據與限制，保留 Git index。

## Workflow follow-up

- 真實模型行為驗收需可用登入、新 chat 與足夠 trace；未執行時保持 needs-review。
- 使用者後續已授權 0.4.10 獨立 commit；保留其他未提交內容，先不 push。Archive、global installation 與 release 仍不在本次授權內。

## Delivery evidence

2026-11-06：本地 source 更新為 0.4.10，保留原有 dirty baseline；沒有 commit、push、archive、全域安裝或 release。Scoped before／after 與 diff 位於 `.tmp/port307/review/`。

- Red evidence：新增的 5 個 resolved-path installer regressions 先失敗，修正後通過；兩個目前執行契約／provenance 測試先失敗再通過。紀錄在 `.tmp/port307/symlink-red.log`、`symlink-green.log`、`evidence-red.log` 與 `evidence-green.log`。舊 `.tmp/` checkout 重複蒐集的起始 runner failure 另保留於 `symlink-red-discovery.log`，依已確認原因排除暫存目錄，未排除 `tests/`。
- Windows `npm test -- --exclude '.tmp/**' --testTimeout 30000`：3 個檔案、87 passed／5 skipped，exit 0。五個 skips 都是真實 file-symlink 建立遇到 `EPERM`，詳細原因見 `symlink-green.log`；沒有將其計為 runtime 通過。
- `npm run typecheck`、`npm run build`、`npm run snapshots` 均 exit 0。對起始 baseline 比較 18 份角色 TOML 的 metadata、model／effort、sandbox 與 3 份 config snippet，均維持不變；package dependencies 不變。三份 manifests 精確標示 0.4.10／3.0.7／`89b5a7438f290680cf9e4f9d037b93c6ff2d6c30`。
- 以專案 cache／offline 執行 `npm run pack:check`、`npm run pack:smoke`，均 exit 0。實際 tarball 的 install、舊角色切換、managed／custom 內容保存與公開 validate 通過；60 個 package entries 不含暫存、tests 或 OpenSpec 開發紀錄。封裝包含六角色及三個 Skills。
- 38 個 scoped files 通過 UTF-8、BOM／換行保留與 whitespace 檢查；18 個本地文件連結／anchors 有效。Change strict validation 通過，6/6 main specs strict 有效。起始 Git index patch 保持一致。
- Independent Standards／Spec review 各 0 findings，基準為起始工作目錄的 frozen scoped diff，未將其他既有 dirty work 納入 review 或修改。

## Real symlink runtime evidence

在隔離 WSL `/tmp/` 使用符合 engines 的 Linux Node 24.22.2，未更動系統／全域套件。執行檔下載自 nodejs.org，依官方 `SHASUMS256.txt` 驗證 SHA256 `48cc0e21e048790e54c0cf5749c2725005313d652651c40b7a21feb9697aaf75`。測試使用複製的 compiled source、managed Skills 與既有 pure-JS smol-toml，沒有 npm install 或 dependency 變更。

- 從起始 dirty baseline 編譯的公開 CLI 真實重現：install 將 config symlink 換成普通檔案，而原實體目標保持舊內容。
- Candidate 六項真實連結檢查全部通過，exit 0：相對 file link install／validate、絕對 file link preset switch／matching validate、post-apply caught rollback、dangling link preview 無寫入、byte-identical file retarget 無寫入、byte-identical parent directory retarget 無寫入。完整紀錄在 `.tmp/port307/symlink-linux-smoke.log`，assert-based 檢查在同目錄的 `linux-symlink-smoke.mjs`。
- 起始 setup 的 shell expansion、驗證 fixture 漏帶切換後 `--preset`、跨 invocation 的 WSL `/tmp/` 不保留等失敗有分開留存。改用單次 file-based runner、對應 preset 驗證並只解出 `bin/node` 後通過；專案 source 沒有因 smoke fixture 修正而變動。所有意外留在 repo root 的下載／解壓／package artifacts 已清除，本次 runtime 與合成 fixtures 留在隔離暫存範圍。
- 這是 Linux 檔案系統證據，不代表原生 Windows file-symlink 已驗證；Windows 建立連結仍遇到 `EPERM`，相應五項 tests 保留 skips。

## Behavior smoke status

| Case | Status | Evidence limit |
| --- | --- | --- |
| Verbatim delegation | needs-review | 本次沒有安裝並在新 chat 取得 0.4.10 child-call trace |
| Missing input | needs-review | 本次沒有執行 0.4.10 fresh-session 模型案例 |
| Documentation ownership | needs-review | 本次沒有取得新版 writer／唯讀交接 trace |
| Historical success and continuation | needs-review | 已提供固定案例，尚未取得兩回合實際 dispatch／終態 trace |

上述生成、CLI 與封裝證據不代表真實模型遵循、模型 entitlement 或硬性權限隔離。Single-writer rollback 不涵蓋 concurrent writer、寫入中 retarget、crash、強制停止或斷電。

## Scoped commit acceptance

使用者已授權將本次 0.4.10 獨立提交，先不 push。候選以 HEAD `86c336f3ee81797c2afdaeac0f68251120a09842` 加上 32 個本次檔案建立；涵蓋安裝器與測試、協調契約與三個 Skills、package／快照、README／評測文件、既有行為評測 main spec 與本 change 的九個新檔案。

`docs/preset-lifecycle.md`、`docs/slim-codex-architecture.md` 及 `openspec/specs/` 下的 `agent-lifecycle-orchestration`、`managed-preset-installation`、`model-generation-presets`、`root-goal-loop` 六份文件在原 HEAD 尚不存在，且包含先前已暫存／未提交的基底；整份加入會夾帶其他工作，因此保留於本地。對應的 0.4.10 delta specs、設計與驗收紀錄包含在本 change 中。其他已暫存內容與工作目錄檔案不納入本次提交。

隔離匯出精確候選後，`npm test -- --testTimeout 30000` 為 86 passed／5 Windows symlink EPERM skips，3 個檔案、exit 0；比工作區少的一項是其他未提交測試，未納入本次。`npm run typecheck`、`npm run build`、`npm run snapshots`、offline `npm run pack:check` 與 `npm run pack:smoke` 均 exit 0，實際 tarball install／switch／validate 通過。此候選安裝器與前述 Linux 真實連結檢查所用 source 相同；未重跑相同 Linux 檢查。`openspec validate port-omos-3-0-7 --strict` 通過，並提示候選缺少先前未提交的 main spec，不能直接 archive；本次沒有 archive。候選檢查紀錄在 `.tmp/commit0410/candidate-*.log`。
