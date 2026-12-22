## ADDED Requirements

### Requirement: Route authorized work by expertise
Orchestrator SHALL 依專長、權限及工作邊界選用已安裝的領域實作者，不限核心名單。唯讀角色只供審查，禁止遞迴調度。

#### Scenario: Independent review identifies a defect
- **WHEN** 領域實作者交付的結果經獨立審查發現缺陷
- **THEN** 由原責任人修正，重驗原始情境，未解決的重大問題交 Root 決定。
