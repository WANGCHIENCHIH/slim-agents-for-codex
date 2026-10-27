# Spec Delta

## ADDED Requirements

### Requirement: Existing agents table may omit package controls
對恰有一個 `[agents]` table 的既有 config，安裝器 SHALL 僅補入缺少的 `max_threads = 6` 與 `max_depth = 2`。明確指定值仍 SHALL 通過原有 controls 驗證；其他 config、BOM／換行、自訂 agents／Skills、preview drift 與 scoped rollback 契約 MUST 保持不變。

#### Scenario: Only enabled is configured
- **WHEN** install 或 switch-preset 收到只有 `enabled` 與其他無關設定的 `[agents]` table
- **THEN** preview 不寫入，apply 補齊 controls 並保留其他內容，備份保留原始 bytes，公開 validate 通過

#### Scenario: Explicit invalid controls exist
- **WHEN** 既有 config 明確指定不符合原契約的 thread 或 depth 值
- **THEN** preview 在任何寫入前拒絕，不以預設值覆寫該值

#### Scenario: Config has no agents table
- **WHEN** 既有 config 不含 `[agents]` table 或含重複 table
- **THEN** 維持原有拒絕行為，本次不自行推測插入位置或擴大可接受格式
