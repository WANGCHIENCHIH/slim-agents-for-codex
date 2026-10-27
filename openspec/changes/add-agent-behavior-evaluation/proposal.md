# Proposal

## Why

0.4.8 已加入文件責任、原文派工及問題升級規則，但契約測試不能證明真實模型遵循。使用者要求繼續這項評測工作並更新全域 agents；現有全域 `[agents]` 只有 `enabled`，亦暴露安裝器對可省略 controls 的不必要前提。

## What Changes

- 提供三組固定行為評測案例、fixture 內容、可觀察證據及 pass／fail／needs-review 判準；缺少真實工具紀錄時保持未驗證，不新增未經實證的 trace adapter 或評分模型。
- 對已有單一 `[agents]` table 的 config，僅補齊缺少的 `max_threads = 6` 與 `max_depth = 2`，保留明確值的既有檢查及其他內容。
- 以新版 `openai-6` 來源更新全域六角色與三個 Skills；先備份／歸檔並完成驗證，保留無關自訂內容及現有模型／effort。
- Package Version 更新為 `0.4.9`；角色契約與 upstream v3.0.6 provenance 不變。

## Capabilities

### New Capabilities

- `agent-behavior-evaluation`：固定案例、證據與可重跑的人工行為驗收程序，明確區分產物檢查與模型觀察。

### Modified Capabilities

- `managed-preset-installation`：接受省略 thread／depth controls 的既有 agents table，保留安全切換與原內容。

## Impact

安裝器、公開 CLI 測試、開發評測文件、版本／快照與全域 managed agent／Skill 安裝。沒有新 dependency、角色、模型替換、runtime hook 或 API credential 設定；初始更新後，依使用者後續授權建立 0.4.9 獨立 commit，保留其他未提交修改，仍不 push。真實模型案例須有可用登入與足夠 trace；目前 CLI 未登入，這部分保留 needs-review，先完成可獨立驗證的工作。
