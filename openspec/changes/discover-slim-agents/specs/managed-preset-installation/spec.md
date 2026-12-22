## MODIFIED Requirements

### Requirement: Existing agents table may omit package controls
對恰有一個 `[agents]` table 的既有 config，安裝器 SHALL 僅補入缺少的 `max_threads = 6` 與 `max_depth = 2`。既有正整數 SHALL 保留，無效值拒絕；其他 config、BOM／換行、自訂 agents／Skills、preview drift 與 scoped rollback 契約 MUST 保持不變。

#### Scenario: Only enabled is configured
- **WHEN** install 或 switch-preset 收到只有 `enabled` 與其他無關設定的 `[agents]` table
- **THEN** preview 不寫入，apply 補齊 controls 並保留其他內容，備份保留原始 bytes，公開 validate 通過

#### Scenario: Explicit invalid controls exist
- **WHEN** 既有 config 明確指定非正整數的 thread 或 depth 值
- **THEN** preview 在任何寫入前拒絕，不以預設值覆寫該值

#### Scenario: Config has no agents table
- **WHEN** 既有 config 沒有 agents 設定
- **THEN** 保留原設定並新增共用表及預設值，重複表則在解析時拒絕

## ADDED Requirements

### Requirement: Discover standalone agents
安裝器 SHALL 以獨立檔案提供角色，每份含唯一 name、description、developer_instructions。不得新增角色註冊表。

#### Scenario: Legacy switch
- **WHEN** 切換既有安裝
- **THEN** 備份後移除可識別的舊註冊，保留自訂設定與共用控制，拒絕自訂路徑、額外欄位或重複探索名稱
