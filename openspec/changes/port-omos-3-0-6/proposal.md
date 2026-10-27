# Proposal

## Why

上游 v3.0.6 的可攜協調契約可減少派工時的語意遺失，並讓子代理遇到缺少輸入時安全地回報上層處理。本地需要明確保留使用者原文與授權邊界，且讓合適的文件負責人延續已有上下文。

## What Changes

- 將使用者指定的工作原文逐字傳遞於 `<user_request>`；協調者的解讀分開標示，原文不提升優先級、不擴大授權，也不覆寫角色與宿主限制。
- 子代理遇到缺少輸入時回報已缺少的資料、已做檢查與具體問題；不得直接向使用者提問或等待人工回覆。問題沿 Orchestrator／Council 回報 Root，由 Root 決定是否向使用者澄清；不依賴該答案的已授權工作繼續進行。
- 強化文件撰寫責任：已有上下文且具寫入權限的角色負責實質內容；read-only 角色只交接證據；Fixer 僅處理機械式文件修改；Orchestrator 可處理其已掌握上下文中的授權文件。
- 更新 v3.0.6 reviewed upstream provenance 與必要操作文件；保留既有角色名單、模型、effort、權限與派工深度。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `agent-lifecycle-orchestration`：保留派工原文、管理缺少輸入的回報與升級，以及文件責任交接。
- `model-generation-presets`：要求每個支援 Preset 保持相同新增協調契約與既有角色／模型映射，更新 v3.0.6 provenance。
- `root-goal-loop`：由 Root 處理必要的使用者澄清，保留授權工作並推進不依賴答案的部分。

## Impact

影響六角色共用生成契約、三個受管理 Slim Skills、三個既有 OpenSpec capabilities、README 與 preset／架構文件。Package Version 由 `0.4.7` 更新至 `0.4.8`；不增加依賴、不改變角色／模型／effort／權限，不做 live install、archive 或 push。實作完成後，依使用者後續授權建立本次獨立 commit，保留其他未提交修改；範圍與證據見 tasks.md。
