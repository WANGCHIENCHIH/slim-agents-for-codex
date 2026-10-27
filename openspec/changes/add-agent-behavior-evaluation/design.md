# Design

## Context

需求與範圍見 proposal.md。現有全域六角色模型／effort 與 `openai-6` 相同，但 config 的 agents table 只有 `enabled`，安裝預覽因缺少 controls 失敗。CLI 0.164.0 可輸出 JSONL，卻尚未登入；目前也沒有足以實證委派參數格式的 trace。

## Goals / Non-Goals

提供可操作的三案例 smoke test pack，修復省略 controls 的安裝相容性並完成全域安全切換。保留現有角色與模型，不新增 trace adapter、執行器、SDK、評分模型或 credential 流程。

## Decisions

1. 將固定 prompt、fixture 與判準放在一份獨立開發文件，從既有架構與 README 連結並包含於套件。先觀察真實 trace 再考慮 parser；不依未驗證的 JSON event schema 建立 runner，也不將模型自述當實測。
2. 缺少 controls 的處理留在既有 config 更新與交易流程，保留其他顯式值的原有驗證。只修已證實的單一 `[agents]` table 情況，不新增 fallback config 或 migration wrapper。
3. 沿用公開 switch-preset 的備份、managed 歸檔、漂移檢查與 rollback，檢查 source／全域六角色 metadata 相同後更新；對未管理 agent／Skill 及其他 config 做前後核對，不列印 credentials。
4. Package Version 改為 0.4.9 並重新生成 manifest；角色 prompt、模型、effort 與 upstream v3.0.6 SHA 維持。初始更新只變更本地與全域檔案；使用者後續授權本次獨立 commit，保留其他未提交修改，不 push 或發布。

## Risks / Trade-offs

- CLI 登入或 trace 不足 → 真實行為保持 needs-review，安裝與靜態驗證可獨立完成。
- 真實全域 config 含私人設定 → 原始備份留在原全域位置，只保存必要的 hash／path／非敏感欄位證據。
- 全域更新不會改寫已載入的角色 → 新 chat 重新載入後才能做 fresh-session 行為驗收，不用目前 chat 的舊角色冒充新版。

## Migration Plan

先以失敗測試鎖定相容性問題，完成來源與隔離封裝驗證、獨立 review，再預覽並執行全域切換。檢查 config backup、managed archives、自訂內容 hash 與公開 validate；失敗沿用原有 scoped rollback 並保留 recovery evidence。真實模型案例等可用登入與新 chat 後執行，這部分不標為已通過。
