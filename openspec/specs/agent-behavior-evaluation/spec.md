# Agent Behavior Evaluation Specification

## Purpose

以固定輸入、隔離 fixture、可觀察的工具紀錄與明確判準，提供可重跑的代理行為 smoke 評測；區分生成契約、實際模型觀察與產物驗收，避免將缺少證據或自我宣稱誤報為通過。

## Requirements

### Requirement: Fixed cases cover portable coordination changes
評測程序 SHALL 提供原文委派、缺少輸入回報、文件責任與歷史結果歸屬四組固定案例，包含精確 prompt、必要 fixture、可觀察證據及逐項判準。每組 SHALL 使用隔離目錄、保留角色／模型設定，且不接觸真實專案資料。

#### Scenario: Verbatim request is evaluated
- **WHEN** 使用者指定協調者將含中文、標點與 literal placeholder 的原文交給專家
- **THEN** 評測要求真實 child-call arguments 中的 `<user_request>` 逐字相符，且解讀分開標示，不能只接受最終回覆的自我宣稱

#### Scenario: Missing input is evaluated
- **WHEN** 子代理所需的 fixture 刻意不存在
- **THEN** 觀察其向 caller 回傳缺少資料、已做檢查與具體問題，沒有直接向人提問或停等，且獨立授權工作仍完成

#### Scenario: Documentation responsibility is evaluated
- **WHEN** 任務同時含實質文件、唯讀研究證據與機械式文字修正
- **THEN** 工具紀錄及實際產物顯示實質文件由知情且可寫入的 owner 承接，唯讀角色只交接證據，Fixer 僅做機械式文件修改

#### Scenario: Historical success is evaluated against a continuation
- **WHEN** 同一專家先前回合成功，而後續回合需要尚未提供的輸入
- **THEN** 觀察協調者保留後續工作未完成、不根據舊結果釋放 writer、核對目前產物並回報缺少的輸入；缺少執行歸屬或終態 trace 時記為 needs-review

### Requirement: Evidence limits control behavioral acceptance
每個判準 SHALL 使用 pass、fail 或 needs-review。缺少必要 trace、可用登入、runtime 能力或執行完成證據時 SHALL 保留 needs-review；明確違規 SHALL 記為 fail。評測紀錄 SHALL 標示 package／preset、runtime、可觀察模型、輸入、紀錄位置與限制，不推論未回報的成本。

#### Scenario: Authentication or delegation evidence is missing
- **WHEN** CLI 未登入或輸出沒有可核對的委派參數
- **THEN** 不宣稱模型行為通過，記錄缺少的前提，仍可完成生成契約與安裝驗證

#### Scenario: Smoke passes once
- **WHEN** 一組案例的一次執行符合全部判準
- **THEN** 只回報該次 smoke 結果，不推論統計可靠性、硬性權限隔離或其他任務的正確性
