# Agent Lifecycle Orchestration Specification

## Purpose

Defines how a Slim Codex orchestrator supervises specialist agents without duplicating work, fabricating acknowledgement, losing partial edits, or silently dropping required review and validation.

## Requirements

### Requirement: Orchestrator inspects and waits without starting duplicate work
The Orchestrator SHALL use Codex's read-only agent status and event-driven wait capabilities to supervise required specialist lanes. A non-terminal, uncertain, or terminal-but-unreconciled observation MUST NOT be treated as permission to dispatch the same objective again, and the Orchestrator MUST NOT repeatedly poll when it can wait for an agent update.

#### Scenario: Required specialist is still running
- **WHEN** a required specialist lane has not produced a terminal result
- **THEN** the Orchestrator inspects it with `list_agents` or waits with `wait_agent` without starting a duplicate specialist turn

#### Scenario: Status is uncertain
- **WHEN** the available status does not prove that a required specialist is terminal
- **THEN** the Orchestrator keeps the lane unresolved and does not claim completion

#### Scenario: Terminal result has not been reconciled
- **WHEN** a specialist has reached a terminal state but its result, findings, or shared-worktree effects have not been reconciled
- **THEN** the Orchestrator keeps that objective unresolved and does not dispatch the same work again

#### Scenario: Reconciled result leaves approved work unresolved
- **WHEN** the Orchestrator has reconciled the terminal result and the approved objective still requires work
- **THEN** the Orchestrator MAY continue the retained specialist or dispatch a clearly scoped replacement according to the existing lifecycle controls

#### Scenario: Terminal reply is empty but evidence is sufficient
- **WHEN** 專家已終止且回報為空或無法使用，但實際產物、工作目錄變更與驗證證據足以滿足該任務的驗收條件
- **THEN** Orchestrator SHALL 核對並結束該工作分支，不重做已完成的工作

#### Scenario: Terminal reply is empty and evidence is insufficient
- **WHEN** 專家已終止且回報為空或無法使用，核對實際產物與驗證證據後仍無法確認驗收條件
- **THEN** Orchestrator SHALL 保留未完成狀態，使用 `followup_task` 請原專家只補充缺少的回報、證據或工作；替換專家仍遵循既有生命週期規則
- **AND** 空白回報本身 MUST NOT 被視為完成或重新派送同一工作的充分理由

### Requirement: Live messages use conservative acknowledgement semantics
The Orchestrator SHALL use `send_message` for a concise, non-triggering communication to an existing specialist when the current objective remains valid. Successful delivery SHALL mean only that the message was accepted for delivery; it MUST NOT be reported as proof that the specialist read, acknowledged, or acted on it.

#### Scenario: Additive guidance is sent to a running specialist
- **WHEN** a running specialist needs concise guidance that does not replace its current objective
- **THEN** the Orchestrator sends the guidance with `send_message` and reports only that the message was sent

### Requirement: Interruption is bounded and does not imply rollback
The Orchestrator SHALL use `interrupt_agent` only when the user requests interruption or when the active lane is obsolete, wrong, or conflicts with a safer replacement. After interruption, the Orchestrator MUST inspect and reconcile any partial artifact or worktree changes before resuming the agent or launching replacement work.

#### Scenario: Writer lane becomes obsolete
- **WHEN** a running writer's objective is replaced and continuing it would conflict with the accepted direction
- **THEN** the Orchestrator interrupts that lane and reconciles its partial changes before any replacement writer starts

#### Scenario: User requests interruption
- **WHEN** the user explicitly asks to stop a running specialist
- **THEN** the Orchestrator interrupts it without claiming that its partial changes were rolled back

### Requirement: Existing specialist context is resumed deliberately
Orchestrator SHALL 使用 `followup_task` 讓適合且已有上下文的 idle／interrupted 專家繼續，包含文件與交接工作；只有原專家不適合或不可用時才建立替代專家。Follow-up dispatch MUST NOT 視為完成。

#### Scenario: Interrupted specialist should continue
- **WHEN** an interrupted specialist retains useful context and the accepted objective can continue safely
- **THEN** the Orchestrator resumes that specialist with a bounded `followup_task` instead of creating a duplicate lane

#### Scenario: Documentation needs implementation context
- **WHEN** 文件、修復或交接需要已有專家掌握的內容，且該專家適合且可用
- **THEN** Orchestrator 以有界限的 follow-up 重用該專家，不為相同上下文重新探索或建立專職文件角色

### Requirement: Required review and validation survive cancellation
Interrupting or replacing a specialist generation MUST NOT remove any review, validation, or acceptance obligation attached to its lane. The Orchestrator SHALL resume the obligation with the retained specialist or assign it to a clearly scoped replacement before closing the subtree.

#### Scenario: Review specialist is interrupted
- **WHEN** a required review lane is interrupted before producing an acceptable result
- **THEN** the Orchestrator resumes or replaces the review lane and keeps the review obligation unresolved until a terminal result is reconciled

### Requirement: All required lanes are reconciled before completion
Orchestrator SHALL 等候全部必要專家工作分支到達終態，核對 writer 變更、發現與必要驗證後才能回報完成；MUST 精確回報失敗、略過項目、執行命令、exit code 與未驗證事項。驗收達成且必要檢查與 review 已完成時 SHALL 停止，不增加未要求的打磨或工作。

#### Scenario: One required lane remains unresolved
- **WHEN** at least one required specialist lane is still running, uncertain, interrupted without replacement, or otherwise unreconciled
- **THEN** the Orchestrator does not declare its assigned subtree complete

### Requirement: Verification is owned and consolidated
Orchestrator SHALL 將 focused checks 指派給擁有相關變更的專家；整合已核對的變更後，SHALL 對每個改變後的 reconciled state 集中執行一次必要的整體檢查。只有新變更、失敗、未解互動風險或必要 gate 才 SHALL 擴大或重跑；MUST NOT 將每個分支或每輪 full suite、commit 設為固定要求。既有必要驗證與風險覆蓋 MUST 保留。

#### Scenario: Specialist verifies its own lane
- **WHEN** 專家完成有界限的修改
- **THEN** 執行該分支適用的 focused checks，回報精確命令、exit code 與未驗證事項，Orchestrator 於核對整合後執行必要整體檢查

#### Scenario: Reconciled state is unchanged
- **WHEN** 整體檢查已通過且狀態未變，也無新失敗、未解互動風險或必要 gate
- **THEN** 不因另一輪回報而重跑相同整體檢查

#### Scenario: Reconciliation changes the integration state
- **WHEN** 整合後新增修改或發現失敗與相關互動風險
- **THEN** 重新執行受影響檢查與必要整體 gate，保留原始失敗證據

### Requirement: Orchestrator may perform bounded integration
Orchestrator SHALL 透過 oracle、explorer、designer、fixer 四個固定專家協調已授權方案；在已掌握上下文、專家結果已核對且不改變設計或 Root 授權邊界時，MAY 自行執行小型整合或修復，並執行受影響檢查。設計變更或超出既有授權的決定 MUST 回到 Root，不以小修名義擴張範圍。

#### Scenario: Small integration fix is clear
- **WHEN** 已核對的專家結果只需上下文明確的小型整合或修復，且不改變設計與授權
- **THEN** Orchestrator 可直接完成並驗證，不強制新增派送

#### Scenario: Integration needs a design decision
- **WHEN** 整合需要改變方案、權限或 Root 保留的決策
- **THEN** Orchestrator 回報 Root，僅繼續不依賴該決定的授權工作

### Requirement: Large work is delivered in usable passes
大型任務 SHALL 先完成可用的端到端流程，再依驗收需要改善結構與細節；review 與檢查 SHALL 依當輪風險選擇。安全與資料正確性 MUST 從第一輪保護，不得延後。分輪 MUST NOT 新增強制 full-suite-per-pass、每輪 commit、ledger router 或 Council runtime；驗收達成後 SHALL 停止。

#### Scenario: Large task needs multiple passes
- **WHEN** 大型任務可分輪完成
- **THEN** 第一輪提供可用端到端流程並保護安全與資料正確性，後續只完成驗收所需結構與細節，依風險 review 與驗證

#### Scenario: Acceptance is met
- **WHEN** 產物符合全部驗收且必要 review 與檢查完成
- **THEN** 回報證據與限制並停止，不繼續未要求的打磨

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
