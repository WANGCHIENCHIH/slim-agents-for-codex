## Context

Codex 從個人或專案 agents 目錄探索角色，父回合決定實際權限。

## Goals / Non-Goals

統一角色檔與安裝行為。本次依明確授權同步全域 AGENTS.md 及角色並備份移出三份 Skills。一般安裝不改 AGENTS.md 或既有 Skills，不進行發布。

## Decisions

六個核心角色保留 sandbox 宣告及行為指令。兩個 worker 省略 sandbox，以支援父回合授權的讀取或實作。小任務直接處理，獨立工作依專長與效益委派，由主代理驗收。

## Risks / Trade-offs

角色宣告無法強制隔離，必要時使用唯讀父回合。舊設定有自訂路徑或額外欄位時中止遷移。切換沿用備份、歸檔與回滾。
