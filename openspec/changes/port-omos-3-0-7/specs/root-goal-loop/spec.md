# Spec Delta

## ADDED Requirements

### Requirement: Root accepts only current attributable evidence
Root SHALL 在恢復、後續回合及最終驗收時核對證據的任務、代理與執行歸屬，檢視實際產物及後續修改。歷史成功 MUST NOT 結束新的指派、釋放尚未確認的 writer 或取代受影響檢查；缺少宿主證據 SHALL 明確保留未驗證狀態。

#### Scenario: Resume record contains an earlier success
- **WHEN** task record 記載歷史成功，但目前指派或執行回合仍有工作
- **THEN** Root 重新檢查目前 agent status 與產物，繼續未完成工作並保留歷史紀錄

#### Scenario: Evidence cannot be attributed
- **WHEN** 無法用可觀察紀錄確認結果對應目前工作
- **THEN** Root 說明缺少的證據，不宣稱目前工作已通過驗收
