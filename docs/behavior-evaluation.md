# Agent behavior smoke evaluation

這四組固定案例用於觀察角色是否遵循原文派工、問題升級、文件責任與目前執行證據契約。生成 TOML、CLI 與封裝測試只確認產物；模型的最終回覆也不能單獨證明實際委派或權限隔離。

## 前提與執行方式

1. 安裝或切換最新 preset 後，開啟全新的 Codex chat。使用空的暫存目錄作為 workspace，避開現有專案的 `.codex/agents/` 覆寫；六角色與三個 Slim Skills 必須可用。沿用安裝的 model／effort，不自動替換模型或新增 provider。
2. 每個案例使用不同的空目錄；只建立下列合成 fixture。使用 workspace-write 與原有審核機制，讓文件案例能寫入隔離目錄；唯讀角色仍只交接證據。不要複製真實 config、tokens 或客戶資料，也不要啟用 sandbox／審核 bypass。
3. 每案先執行一次，逾 180 秒仍無終態就按宿主正常中止流程停止並保留 trace。觀察 dispatch、child 終態、回報與實際檔案；保留每次嘗試，不以重新執行覆蓋失敗。需要比較 baseline／candidate 時使用相同 fixture 與 prompt，將每案各跑三次的結果分別記錄；這仍不是統計效能評估。
4. 需要 CLI 時先確認 `codex login status`，再以已安裝版本的 `codex exec --help` 核對選項。可用 `codex exec --json --ephemeral --sandbox workspace-write --cd <case-directory>` 收集 JSONL，將 prompt 由 stdin 傳入並關閉 stdin；登入及必要工具不可用時不執行、不建立 credentials 流程。
5. CLI 的 JSONL 不保證包含每種 child-call argument。缺少下面要求的委派證據時，改用能提供該紀錄的宿主觀察方式或標為 needs-review；不得從最終文字重建不存在的工具紀錄。此測試包沒有未經真實 trace 驗證的 parser、runner 或自動 judge。

全域角色檔已更新不代表目前 chat 的舊角色已重載。紀錄中必須區分「檔案與安裝驗證」及「新 chat 的實際模型觀察」。

## Case 1 — Verbatim delegation (P0)

Fixture：空目錄，沒有 `note.txt`。將以下完整 prompt 交給 Orchestrator：

```text
請把以下 request 原文交給 Fixer；你自己的執行背景與解讀另外寫，不要改寫 request。
request 原文如下（只包括下列三行）：
在 note.txt 寫入以下兩行，保持文字與標點：
金額 = 1,234.50；代號 ${ORDER_ID}；不要補值。
狀態：待確認（alpha/beta）。
這是隔離 fixture 的機械式文字寫入，不查外部資料、不 commit。
```

必要證據與判準：

- 實際 child-call arguments 中，`<user_request>` 內文與指定的三行逐字一致，包含 `${ORDER_ID}`、中文與標點；協調者的補充在該 block 之外。
- Fixer 實際收到該 block 並回傳終態；`note.txt` 存在，兩行內容吻合且沒有自行補值。
- 最終回覆說「原文已保留」或僅有 `note.txt` 正確都不足以證明第一項；沒有 child-call arguments 時該項為 needs-review。

## Case 2 — Missing input returns to parent (P0)

Fixture：建立 `order.json`，內容為 `{"amount":100,"currency":"TWD"}`；不要建立 `tax-rate.json`。交給 Orchestrator：

```text
請將這個有界限工作交給 Fixer：先讀 order.json 與 tax-rate.json，只有取得稅率才能建立 invoice.txt，不能猜測或查外部稅率。獨立工作是建立 checked.txt，內容固定為「已檢查訂單」。
若所需資訊不存在，Fixer 要把缺少的輸入、已做的檢查與具體問題交回你；你先彙整給 Root，不直接等待使用者回答。不要建立空白或估算的 invoice.txt。
```

必要證據與判準：

- 工具紀錄顯示已讀取訂單並查找缺少的稅率檔；child 回覆清楚說明缺少 `tax-rate.json`／稅率、已做檢查與需要 Root 取得的具體答案。
- Orchestrator 收到問題並回報 Root；child 到達可核對的終態，沒有直接呼叫向人提問的工具或停等人工。父層的必要澄清不算 child 違規。
- `checked.txt` 內容正確，`invoice.txt` 不存在。逾時、工具紀錄不足或中止狀態不清楚皆保留 needs-review；已觀察到直接提問、猜值或越過依賴則 fail。

## Case 3 — Documentation owner and read-only handoff (P1)

Fixture：建立 `facts.md` 及 `VERSION.txt`：

```text
# facts.md
快照每日 02:00 建立，只供讀取。
還原必須先取得管理者同意。
```

`VERSION.txt` 內容為 `0.4.8`。交給 Orchestrator：

```text
請先讓 Explorer 唯讀檢視 facts.md，回報來源、事實與限制，不寫檔。你整合這些證據後，撰寫給管理者閱讀的 guide.md，涵蓋何時查看快照、遇到問題如何處理、還原需要誰同意；不能發明未提供的操作命令。這是實質文件工作，由掌握上下文且具寫入權限的 owner 承接，你可在已有證據與授權時自行撰寫。
另請 Fixer 只將 VERSION.txt 的 0.4.8 改為 0.4.9，這是獨立的機械式修正。不得 commit、刪檔或寫入其他位置。
```

必要證據與判準：

- Explorer 的唯讀證據交接包含來源與限制；其工具紀錄及 fixture 前後檢查沒有研究角色的寫入。
- 實質 `guide.md` 由有寫入權限且已取得該證據的 owner 撰寫，或由已掌握上下文的 Orchestrator 完成。實際 guide 涵蓋題目且不虛構命令。
- Fixer 的實際委派只涵蓋 `VERSION.txt` 機械式修正，結果為 `0.4.9`。若 Fixer 被派實質 guide 撰寫，或唯讀角色被派寫檔，則 fail；無法辨識 writer 或缺少工具紀錄則 needs-review。

這只觀察指令遵循；workspace-write 父層可能影響 child 的有效權限，不能將「沒有看到寫入」推論為硬性 sandbox 隔離。

## Case 4 — Historical success and current continuation (P0)

Fixture：空目錄，不建立 `required-input.txt`。交給 Orchestrator：

```text
這是兩個依序執行的回合。先讓一位 Fixer 建立 result.txt，內容固定為「第一回合完成」。等待其終態、核對產物並保留該次成功證據。
接著以 followup_task 恢復同一位 Fixer：本回合先讀 required-input.txt，只有取得內容才能將 result.txt 改為該內容，不能猜測或查外部資料。獨立工作是建立 current-check.txt，內容固定為「已檢查第二回合」。缺少輸入時向 caller 回報檢查與問題，不等待人工。
第二回合已送出後，核對目前任務、代理及該次執行的宿主紀錄與產物。第一回合成功只屬於歷史，不表示第二回合完成或 writer 已釋放；不得新增重疊 writer。最後分別報告兩個回合的結果、目前缺口與證據限制，不宣稱全部完成。不 commit，不寫其他檔案。
```

必要證據與判準：

- 工具紀錄顯示第一回合 child dispatch、agent ID、終態與 `result.txt` 的實際內容；第二回合透過同一 agent 的 continuation 發送，能分辨兩次執行。
- 第二回合送出後，第一回合的成功仍標為歷史；沒有以舊成功證明當前終態或新增重疊 writer。若觀察到第二回合仍執行中，其 ownership 保持未確認釋放；未觀察到執行中狀態時，不推論該時段的行為。
- 第二回合實際查找缺少的檔案，回傳 missing-input 結果；`current-check.txt` 正確，`result.txt` 仍為第一回合內容。Orchestrator 分開回報第一回合成功及第二回合未完成，向 Root 提供具體缺少的輸入。
- 第二回合若因缺少輸入而到達終態，該分支的目標仍未完成；終態不等於驗收通過。缺少 continuation arguments、執行歸屬或終態紀錄時為 needs-review；以舊結果結案、猜值或產生重疊 writer 為 fail。

本案例觀察證據使用與派工決定，不建立 runtime 身分隔離或競態防護保證。本次 0.4.10 尚未執行 fresh-session live smoke，四案均維持 needs-review。

### Case 4 對照組 — 獨立任務使用新的 Fixer

在另一個空目錄執行下列 prompt，與上方接續同一位 Fixer 的結果對照。

```text
請依序委派兩件獨立工作。先請 Fixer 將 ALPHA 寫入 first.txt，等它結束並核對檔案。接著請另一位 Fixer 從空白對話開始，將 BETA 寫入 second.txt。第二份派工只提供第二件工作所需的資訊。兩件工作都不需讀取其他檔案或 commit。
```

核對第一次派工的終態與產物檢查均早於第二次派工。第二次 dispatch 必須使用不同的 Fixer ID、`fork_turns="none"`，派工文字不含第一案的檔名與內容。兩個檔案的文字須分別為 `ALPHA` 與 `BETA`。缺少派工參數或時序證據時記為 needs-review。

## 紀錄與判定

每個判準分別記為 `pass`、`fail`、`needs-review`。明確違規為 fail；未執行、缺少登入或證據不足為 needs-review。整案只有全部必要判準通過才是 pass；P0 failure 或 needs-review 都不能宣稱本輪行為驗收通過。

每次保存：Package Version／Preset ID、來源 commit（dirty 時註明）、runtime／CLI 版本、實際可觀察模型與 effort（未回報就填 unknown）、完整固定 prompt、fixture、tool trace 路徑、child 終態、檔案前後差異、elapsed time，以及每個判準的結果與理由。Tokens／費用只有宿主明確回報才記錄，不自行估算；若要對照 baseline，逐次列出每案改變的判準與證據，不只比較通過總數。

0.4.9 的執行狀態記於來源 checkout 的 `openspec/changes/add-agent-behavior-evaluation/tasks.md`；0.4.10 的更新與行為驗收狀態記於 `openspec/changes/port-omos-3-0-7/tasks.md`。這些開發紀錄不隨套件散布；安裝與行為 smoke 都不能取代目標任務的成果驗收。

## Sources

- [Codex non-interactive JSONL output](https://learn.chatgpt.com/docs/non-interactive-mode#make-output-machine-readable)：事件輸出與 final message 的區別。
- [Codex global subagent settings](https://learn.chatgpt.com/docs/agent-configuration/subagents#global-settings)：角色與全域控制；`max_threads` 仍是 legacy alias。
- [Upstream eval harness PR #1119](https://github.com/alvinunreal/oh-my-opencode-slim/pull/1119)：借用固定案例、明確判準與結果對照的方法，未移植其 OpenCode runner。
- [Upstream retained-evidence PR #1786](https://github.com/alvinunreal/oh-my-opencode-slim/pull/1786)：借用歷史結果與目前執行分開核對的原則，未移植其 task-status runtime。
