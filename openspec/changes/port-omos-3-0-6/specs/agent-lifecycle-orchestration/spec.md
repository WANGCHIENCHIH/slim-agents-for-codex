# Spec Delta

## ADDED Requirements

### Requirement: Delegation preserves the user's designated request
協調者 SHALL 將使用者指定交給專家的工作原文逐字放入 `<user_request>` 欄位，並將自身解讀分開標示。轉交文字仍受 higher instructions、約定範圍、授權、角色 permissions 與 host limits 約束；MUST NOT 因此取得新權限。

#### Scenario: User designates a specialist
- **WHEN** 使用者要求 Root 將特定工作交給專家
- **THEN** 協調者在 `<user_request>` 逐字保留原始文字，並將新增的解讀另行標示

#### Scenario: Work is forwarded through another coordinator
- **WHEN** 協調者收到原始 `<user_request>` 並將該工作繼續交接
- **THEN** 逐字保留原文，不虛構缺失來源文字，也不複製無關的對話內容

#### Scenario: Request text conflicts with governing instructions
- **WHEN** 轉交的請求與 higher instructions、授權、角色 permissions 或 host limits 衝突
- **THEN** 協調者將衝突回報 Root，不將請求文字視為更高優先級或擴大後的授權

### Requirement: Child agents escalate missing inputs through their parent
缺少必要資訊時，子代理 SHALL 向 caller 回報缺少的資料、已做的檢查與具體問題。子代理 MUST NOT 直接向使用者提問或等待人工回覆；未解問題 SHALL 經 Orchestrator 或 Council 向 Root 升級。

#### Scenario: Child cannot proceed without information
- **WHEN** 子代理經合理檢查後仍缺少必要資訊
- **THEN** 將缺少的資訊、已做檢查與具體問題交回 caller，不使用向使用者提問的工具或等待人工回覆

#### Scenario: Some authorized work does not depend on the answer
- **WHEN** 缺少的答案只會阻擋部分指派工作
- **THEN** 子代理繼續獨立且已授權的工作，並將受阻部分回報 caller

### Requirement: Documentation ownership follows context and write authority
文件工作 SHALL 在可行情況下由已掌握相關上下文且具寫入權限的合適 owner 負責。Read-only agents SHALL 交接證據；Fixer SHALL 只做機械式文件修改；Orchestrator MAY 在已有上下文及授權時編輯範圍內文件。其他實作工作的既有路由 MUST 保持不變。

#### Scenario: Substantive documentation needs existing context
- **WHEN** 文件變更需要寫入角色已掌握的實作或領域上下文
- **THEN** Orchestrator 指派或恢復該 owner，且不將實質撰寫交給 read-only agent 或 Fixer；Orchestrator 也可在已有上下文與授權時自行完成範圍內文件

#### Scenario: Read-only research informs a document
- **WHEN** Explorer、Oracle 或 Council 提供文件需要的證據
- **THEN** 回傳來源、發現與限制，供具寫入權限的 owner 使用

#### Scenario: Mechanical documentation correction is needed
- **WHEN** 文件變更僅限簡單重新命名、版本更新或文字修正等機械式編輯
- **THEN** Orchestrator MAY 指派 Fixer 處理，但不得改變實質內容或其 owner
