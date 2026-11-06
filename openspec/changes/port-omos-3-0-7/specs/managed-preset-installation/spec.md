# Spec Delta

## ADDED Requirements

### Requirement: Configuration links survive installation and rollback
安裝與切換 SHALL 保留現有 config symlink，將更新與 caught-failure rollback 套用至 preview 已核對的實體目標。備份及相對 agent path SHALL 維持使用者指定的 config 位置語意。無法解析的現有連結與 preview 後改變的目標 MUST 在任何安裝寫入前拒絕；既有 single-writer 邊界維持不變。

#### Scenario: Linked config is installed or switched
- **WHEN** install 或 switch-preset 的 config 是指向現有檔案的相對或絕對 symlink
- **THEN** link 保持原樣，實體目標包含更新後設定，備份保留原始 bytes，agent 路徑仍相對邏輯 config，公開 validate 通過

#### Scenario: Linked config fails post-apply validation
- **WHEN** 寫入連結目標後發生 running process 可捕捉的失敗，且沒有 concurrent writer
- **THEN** link 保持原樣，實體目標與 managed state 回復原狀，保留備份並如實回報 rollback 結果

#### Scenario: Link target changes after preview
- **WHEN** config symlink 在 preview 後改指另一個目標，即使目標 bytes 相同
- **THEN** 首次寫入前拒絕，不改變任一目標或任何安裝路徑

#### Scenario: Existing link cannot be resolved
- **WHEN** config 是 dangling 或無法解析的現有 symlink
- **THEN** preview 回報錯誤而不將其視為缺少的新 config，且不建立或改變任何安裝路徑
