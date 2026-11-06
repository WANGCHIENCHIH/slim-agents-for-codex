# Spec Delta

## ADDED Requirements

### Requirement: Reconciled evidence belongs to the current execution
協調者 SHALL 將結果核對至目前任務、已派送代理及該次執行，並檢視產物與驗證後的修改。歷史成功 SHALL 標記為歷史，MUST NOT 證明目前代理已終止、writer ownership 已釋放或後續工作完成。缺少可觀察身分或終態證據時 SHALL 保持未確認，使用宿主提供的工具核對，不虛構 runtime metadata 或另建狀態機。

#### Scenario: Earlier turn succeeded while a continuation is active
- **WHEN** 同一代理先前成功，但目前 follow-up 尚未產生可核對的終態
- **THEN** 協調者保留目前分支與 writer ownership，不用舊成功開始重疊 writer 或宣稱完成

#### Scenario: Report belongs to another task
- **WHEN** 回報或 checkpoint 的任務、代理或執行歸屬與目前指派不同或無法確認
- **THEN** 協調者將其視為歷史或未確認，取得目前證據後才整合與驗收

#### Scenario: Files change after successful checks
- **WHEN** 驗證證據對應的產物在成功後被修改
- **THEN** 協調者重新核對受影響的證據與必要檢查，不把歷史成功套用至新狀態
