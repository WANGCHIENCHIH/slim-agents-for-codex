## MODIFIED Requirements

### Requirement: General Root coordinates the goal
Root SHALL 依適用的 AGENTS.md 直接協調。小任務自行處理，獨立工作能明顯改善品質、效率或驗證時主動依專長委派。Root 保有授權判斷、整合與驗收責任。

#### Scenario: Goal requires deliberation and execution
- **WHEN** 重大決策需要多方意見，且後續執行有跨領域相依性
- **THEN** Root 將問題與核可的唯讀人選交給 Council，決定後交 Orchestrator 執行。兩者不得互相派工。

#### Scenario: Restricted profile or unavailable coordinator
- **WHEN** 受限 profile、角色、工具或必要權限不足
- **THEN** Root 說明缺口並繼續可獨立完成的授權工作。

## REMOVED Requirements

### Requirement: Goal loop is a managed packaged Skill
**Reason**: 由 Root 與角色直接執行，避免重複及衝突。
**Migration**: 將委派原則整合至 AGENTS.md，備份並移出三個舊 Skills。一般安裝、切換和驗證不讀寫 Skills 或 AGENTS.md。
