# Design

## Context

已接受行為見 [proposal.md](proposal.md) 與三份 capability deltas。套件目前以一份 Current Role Contract 產生六個角色並散布三個受管理 Skills；本次只新增可攜 prompt 指引，不改變 runtime permissions。

## Goals / Non-Goals

**Goals:** 在協調者交接時保留使用者指定原文、將子代理問題交由 Root 處理，並由具備所需知識與寫入權限的角色撰寫實質文件。

**Non-Goals:** 不變更角色名單、model／effort mappings、sandbox、permissions 或派工深度；不新增 runtime 問題處理 hooks，也不宣稱 rendered prompt／package 證據以外的模型遵循保證。

## Decisions

1. 在既有 canonical role source 加入一份共用契約，讓六個生成角色與支援的 Presets 都取得相同指引。若逐角色實作，會重複政策並造成內容分歧；generated snapshots 維持為產物。
2. 將原文放入 `<user_request>`，並將協調者解讀放在獨立欄位。如此保留使用者指定任務，同時維持 higher instructions、範圍、授權及 host 限制的優先性。若原文不可取得，回報此缺口，不自行重建。
3. 子代理向 caller 回報缺少的資訊、已做檢查及具體問題。Orchestrator／Council 將未解問題上報 Root；只有 Root 決定是否詢問使用者。獨立且已授權的工作繼續進行；依賴答案的工作維持未完成。
4. 實質文件交由合適且具寫入權限、已有相關上下文的 owner。唯讀角色提供證據，Fixer 只做機械式修改；Orchestrator 在已有上下文時可處理範圍內的文件。沿用現有角色，不新增文件角色。
5. 將 manifest provenance 更新為已審閱的 upstream v3.0.6 commit `5d16655ce768eb43db893e25ac88e27ab9d2fb2e`；provenance 僅記錄來源審閱，不選擇行為，也不代表採用上游 runtime。

## Risks / Trade-offs

- Prompt 文字無法在 runtime 強制行為 → tests 與 package checks 只能確認生成契約和產物一致性；實際模型遵循情形仍未驗證。
- 逐字傳遞的任務文字可能含衝突指示 → 共用契約保留原文，但不改變授權、範圍、角色 permissions 或 host limits。
- 可能誤判文件 owner 的上下文 → 保留 Orchestrator 的協調責任；沒有合適 writer 掌握上下文時，使用唯讀證據交接。

## Migration Plan

不需 live migration。更新 canonical source 與受管理 Skills，重新產生並驗證所有支援 snapshots，同步 main specs 與文件，並保留所有角色／model mappings 及既有 permissions。本次不安裝至 live environment。
