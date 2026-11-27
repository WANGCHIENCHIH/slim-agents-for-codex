# managed-preset-installation Specification

## Purpose

Defines how managed preset installation and preset switching commit validated state, recover from caught failures, preserve user-owned files, and report whether rollback completed.

## Requirements

### Requirement: Preview drift prevents mutation

The installer SHALL revalidate the previewed config and package-managed agent and Skill state immediately before the first live mutation. If that state has changed, the installer SHALL fail without creating or changing config, agent, Skill, backup, archive, or temporary installation paths.

#### Scenario: Config changes after preview

- **WHEN** config content differs from the content observed during preview before installation begins
- **THEN** installation fails before the first mutation and all installation paths remain unchanged

#### Scenario: Managed path changes after preview

- **WHEN** a package-managed agent or Skill path differs from the state observed during preview before installation begins
- **THEN** installation fails before the first mutation and all installation paths remain unchanged

### Requirement: Successful installation is validated

The installer SHALL treat install and preset switch as committed only after the resulting managed config, agents, and Skills pass the same installed-preset validation used by the public validate command.

#### Scenario: Install passes validation

- **WHEN** every live mutation completes and the resulting managed installation passes validation
- **THEN** the CLI reports installation success and returns exit code 0

#### Scenario: Preset switch passes validation

- **WHEN** a preset switch completes and the resulting managed installation passes validation
- **THEN** the CLI reports the resolved Preset ID as installed and returns exit code 0

#### Scenario: Post-apply validation fails

- **WHEN** live mutations complete but installed-preset validation fails
- **THEN** the failure remains inside the rollback window and the installer attempts scoped restoration

### Requirement: Caught failures trigger scoped restoration

For a filesystem or validation failure caught by the running install process, the installer SHALL restore the exact pre-apply config bytes or remove a config newly created by the failed attempt. It SHALL restore or remove only package-managed agent files and package-managed Skill directories, and SHALL preserve unrelated agents, Skills, and sibling files.

#### Scenario: Failure after agents and Skills change

- **WHEN** a caught failure occurs after managed agents and Skills have been changed
- **THEN** the installer restores the prior managed config, agent, and Skill state and preserves unrelated entries

#### Scenario: Failed fresh install created managed paths

- **WHEN** a caught failure occurs during a fresh install with no prior managed config, agent, or Skill path
- **THEN** the installer removes the managed live paths created by the failed attempt without removing unrelated paths

#### Scenario: Rollback completes

- **WHEN** every required restoration and restoration verification succeeds
- **THEN** the installer reports rollback complete and does not report installation success

### Requirement: Rollback attempts every independent restoration

The installer SHALL continue attempting independent config, agent, Skill, and temporary-file restoration after any one restoration fails. It SHALL retain the original install failure and every rollback failure, and SHALL NOT claim that the prior managed state was restored when any required restoration or verification fails.

#### Scenario: One agent restoration fails

- **WHEN** restoring one managed agent fails and other managed paths remain independently restorable
- **THEN** the installer attempts all other restorations and reports rollback incomplete with both the original failure and the failed restoration category

#### Scenario: Multiple restorations fail

- **WHEN** more than one independent restoration or verification fails
- **THEN** every failure is retained in the rollback-incomplete result

### Requirement: Recovery evidence is retained

The installer SHALL retain backup and archive artifacts created for a failed attempt whether rollback completes or remains incomplete. It SHALL attempt to remove temporary commit files, and a temporary-file cleanup failure SHALL make rollback incomplete.

#### Scenario: Rollback completes with recovery artifacts

- **WHEN** a failed installation is fully restored and verified
- **THEN** existing backup and archive artifacts remain available and temporary commit files are absent

#### Scenario: Temporary cleanup fails

- **WHEN** a temporary commit file cannot be removed during rollback
- **THEN** the CLI reports rollback incomplete and identifies temporary state as unresolved

### Requirement: CLI distinguishes rollback outcomes

A failed install or preset switch SHALL return exit code 1 and report either rollback complete or rollback incomplete. The failure output SHALL include a controlled failure reason and only recovery artifact paths that exist. Rollback-incomplete output SHALL identify unresolved package-managed categories. Neither outcome SHALL print the normal installation success line or expose unrelated filesystem paths.

#### Scenario: Complete rollback is reported

- **WHEN** installation fails and scoped restoration is verified
- **THEN** the CLI reports rollback complete, the controlled failure reason, and available recovery artifacts with exit code 1

#### Scenario: Incomplete rollback is reported

- **WHEN** installation fails and any required restoration or verification fails
- **THEN** the CLI reports rollback incomplete, unresolved managed categories, the controlled original and rollback failures, and available recovery artifacts with exit code 1

### Requirement: Rollback guarantee has a single-writer process scope

The automatic rollback guarantee SHALL apply to caught failures within one running install or preset-switch process under a single-writer contract. The installer SHALL NOT claim crash, power-loss, forced-termination, or concurrent-writer recovery.

#### Scenario: Process catches a filesystem failure

- **WHEN** the running process catches an installation filesystem failure and no concurrent writer changes the managed state
- **THEN** the installer applies the scoped rollback contract

#### Scenario: Unsupported failure model

- **WHEN** the process is terminated, power is lost, or another writer changes managed state during mutation
- **THEN** the CLI does not claim the automatic rollback guarantee covers that event

### Requirement: Retired Librarian is managed only for safe cleanup
安裝器 SHALL 將 `librarian` 與既有 `observer` 視為 retired managed names，僅供 preview、歸檔、清除、唯讀驗證與 rollback。切換 SHALL 從 active agents 與 config 移除 Librarian，保留其歷史備份／歸檔內容以及無關自訂 roles、Skills；MUST NOT 新增 alias 或自動遷移自訂模型／指引。既有 single-writer、caught-failure rollback 邊界 MUST 維持。

#### Scenario: Seven-role installation is switched
- **WHEN** 使用者將含 `librarian.toml` 與 `agents.librarian` 的舊安裝切換至目前 preset
- **THEN** preview 包含舊受管理內容，成功切換後舊內容保留於備份／歸檔，active 安裝只含目前六個受管理角色，無關自訂 roles 與 Skills 保持不變

#### Scenario: Retired Librarian remains during validation
- **WHEN** 唯讀 `validate` 發現 active agent discovery path 或 config 殘留 Librarian
- **THEN** 驗證失敗並保持全部內容不變

#### Scenario: Nested retired role blocks mutation
- **WHEN** preview 或首次寫入前檢查發現 active `agents/` 目錄樹的巢狀位置含有 `librarian.toml` 或 `observer.toml`，例如 `agents/legacy/librarian.toml`
- **THEN** 操作在任何寫入前失敗並保留全部內容，要求使用者先人工移至 active `agents/` 目錄樹以外再重試
- **AND** 自動歸檔與刪除 SHALL 僅處理最上層 package-managed 檔案，MUST NOT 搬移或刪除未知巢狀內容

#### Scenario: Switch fails after retired role cleanup
- **WHEN** 移除 Librarian 後發生 running process 可捕捉的安裝失敗，且沒有 concurrent writer
- **THEN** 既有 scoped rollback 還原舊 Librarian 檔案與 config 的原始內容，保留備份／歸檔與無關自訂 roles／Skills，並如實回報 rollback 結果

#### Scenario: Historical recovery content is inspected
- **WHEN** 使用者檢查切換前內容的備份／歸檔
- **THEN** Librarian 自訂指引與模型維持原樣，可供人工選擇性遷移至 Explorer，不被重寫成新角色契約


### Requirement: Existing agents table may omit package controls
對恰有一個 `[agents]` table 的既有 config，安裝器 SHALL 僅補入缺少的 `max_threads = 6` 與 `max_depth = 2`。明確指定值仍 SHALL 通過原有 controls 驗證；其他 config、BOM／換行、自訂 agents／Skills、preview drift 與 scoped rollback 契約 MUST 保持不變。

#### Scenario: Only enabled is configured
- **WHEN** install 或 switch-preset 收到只有 `enabled` 與其他無關設定的 `[agents]` table
- **THEN** preview 不寫入，apply 補齊 controls 並保留其他內容，備份保留原始 bytes，公開 validate 通過

#### Scenario: Explicit invalid controls exist
- **WHEN** 既有 config 明確指定不符合原契約的 thread 或 depth 值
- **THEN** preview 在任何寫入前拒絕，不以預設值覆寫該值

#### Scenario: Config has no agents table
- **WHEN** 既有 config 不含 `[agents]` table 或含重複 table
- **THEN** 維持原有拒絕行為，本次不自行推測插入位置或擴大可接受格式

### Requirement: Configuration links survive installation and rollback
安裝與切換 SHALL 保留現有 config symlink，將更新與 caught-failure rollback 套用至 preview 已核對的實體目標。備份及相對 agent path SHALL 維持使用者指定的 config 位置語意。無法解析的現有連結與 preview 後改變的目標 MUST 在任何安裝寫入前拒絕；既有 single-writer 邊界維持不變。

#### Scenario: Linked config is installed or switched
- **WHEN** install 或 switch-preset 的 config 是指向現有檔案的相對或絕對 symlink
- **THEN** link 保持原樣，實體目標包含更新後設定，備份保留原始 bytes，agent 路徑仍相對邏輯 config，公開 validate 通過

#### Scenario: Linked config fails post-apply validation
- **WHEN** 寫入連結目標後發生 running process 可捕捉的失敗，且沒有 concurrent writer
- **THEN** link 保持原樣，實體目標與 managed state 回復原狀，保留備份並如實回報 rollback 結果

#### Scenario: Link target changes after preview
- **WHEN** config symlink 在 preview 後改指另一個目標，即使目標 bytes 相同
- **THEN** 首次寫入前拒絕，不改變任一目標或任何安裝路徑

#### Scenario: Existing link cannot be resolved
- **WHEN** config 是 dangling 或無法解析的現有 symlink
- **THEN** preview 回報錯誤而不將其視為缺少的新 config，且不建立或改變任何安裝路徑
