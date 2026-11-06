# Proposal

## Why

上游 v3.0.7 修正 atomic config write 取代 symlink 的問題，並將歷史成功結果與目前工作狀態分開。本地安裝器有相同寫入模式；代理契約已有終態核對，可補強結果歸屬與恢復時的證據判定。

## What Changes

- 保留設定檔 symlink，將 atomic publish 與 rollback 指向 preview 核對的實體目標；拒絕 dangling link 與 preview 後的目標變更。
- 補強 Orchestrator、Council 及 Root 對目前 task／agent／執行回合與產物的證據核對；歷史成功不能證明目前完成或 writer 已釋放。
- 新增可觀察的歷史結果／後續回合行為案例；保留未驗證狀態，不將 prompt tests 當成模型行為證據。
- Package Version 更新為 0.4.10，provenance 指向已審閱的 upstream v3.0.7 commit `89b5a7438f290680cf9e4f9d037b93c6ff2d6c30`，重新產生既有 presets。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `managed-preset-installation`：symlink config 的 publish、rollback 與 preview drift 邊界。
- `agent-lifecycle-orchestration`：目前執行證據與歷史結果的區別。
- `root-goal-loop`：恢復與驗收時重新核對證據所屬工作。
- `model-generation-presets`：新 Package Version 的相同角色／映射及 upstream provenance。
- `agent-behavior-evaluation`：增加歷史成功不能結束後續工作的固定觀察案例。

## Impact

修改既有安裝器、tests、canonical role source、三個 managed Skills、既有文件與生成快照。保留六角色、所有 model／effort、sandbox、MCP 與深度設定。不新增 runtime state machine、Validator、dependency、全域安裝、commit、push、archive 或 release。

來源：[symlink fix #1733](https://github.com/alvinunreal/oh-my-opencode-slim/pull/1733)、[retained evidence #1786](https://github.com/alvinunreal/oh-my-opencode-slim/pull/1786)。
