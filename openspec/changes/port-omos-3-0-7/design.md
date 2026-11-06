# Design

## Context

範圍與動機見 [proposal.md](proposal.md)。安裝器已有 preview drift、atomic rename、scoped rollback；目前 rename 的目的地是邏輯 config 路徑。代理契約已有終態核對、context reuse 與驗證 owner，缺少明確的歷史結果歸屬條件。

## Goals / Non-Goals

**Goals:** 修正 config 檔案連結的寫入語意，並在現有代理契約中補上可觀察的證據歸屬判斷。

**Non-Goals:** 不新增跨程序 lock、TOCTOU 防護保證、runtime scheduler、board 或新的代理／驗證框架。

## Decisions

1. 保留邏輯 `configPath` 供 CLI、備份與相對 agent 解析；另記錄 preview 解析的實體寫入目標，temp file 與目標在同一目錄。publish 與 rollback 使用該目標，避免 rename 替換 symlink。只改 rename 不能正確處理 rollback 與跨目錄 temp，故這些路徑一起修改。
2. 以 lstat 區分不存在與 dangling link，再解析實體目標；首次寫入前核對目標與 bytes，拒絕 byte-identical retarget。保留既有 single-writer 限制，不加入通用 filesystem transaction。
3. 在協調者 canonical instructions 與各自可獨立使用的 Skills 中放入簡短的目前執行核對。只使用宿主可觀察的 task／agent／turn 資訊；缺少時保持未確認，不要求不存在的 generation API。
4. 公開生成測試確認提示契約，既有 behavior evaluation 新增第四案觀察同一代理後續回合。兩者證據分開；未執行的 live smoke 維持 needs-review。
5. 同世代更新使用 Package Version 0.4.10，更新 provenance 後重產既有三組 snapshots；不更動 model／effort、權限或 global installation。

## Risks / Trade-offs

- Windows symlink 權限不足 → 在隔離合成 fixture 以正常權限或受審核的命令執行；環境不支援時明確記錄，不以 mock 當作真實連結驗證。
- Publish 後仍有 concurrent retarget 可能 → 維持現有 single-writer 邊界，未宣稱跨程序安全。
- Prompt 不能強制 runtime → 生成與封裝檢查不宣稱真實模型遵循，live smoke 需獨立 trace。

## Migration Plan

完成 focused regressions、整合檢查與兩軸獨立 review；同步 main specs，保留 change 待使用者另行授權 archive。這次不安裝、發布或提交。
