# Spec Delta

## ADDED Requirements

### Requirement: Root owns user clarification for child work
Root SHALL 處理子代理升級的使用者問題，僅在需要答案時詢問使用者，並保留既有範圍與授權。依賴答案的工作受阻時，Root SHALL 繼續獨立且已授權的工作。

#### Scenario: A child escalates a missing input
- **WHEN** Orchestrator 或 Council 回報子代理缺少的資訊、已做檢查與具體問題
- **THEN** Root 決定是否向使用者澄清，並在取得答案前維持相依工作未完成

#### Scenario: Clarification blocks only part of the goal
- **WHEN** 缺少的答案阻擋一項工作，但其他約定工作仍獲授權
- **THEN** Root 繼續或派送獨立工作，不宣稱受阻項目已完成

#### Scenario: Clarification would expand authority or scope
- **WHEN** 答案或請求會實質改變範圍、授權或 Root 保留的決策
- **THEN** Root 在相依工作開始前取得必要的使用者指示，並記錄仍受阻的部分
