# Spec Delta

## ADDED Requirements

### Requirement: Generated roles preserve designated user task text
每個支援的 Preset SHALL 在六個角色 prompt 中產生相同的派工契約。使用者指定的請求 MUST 在 `<user_request>` 中逐字保留，協調者解讀另行標示，且 MUST NOT 覆寫 higher instructions、授權、角色 permissions 或 host limits。

#### Scenario: Supported Presets are compared
- **WHEN** 同一 package version 產生所有支援的 Presets
- **THEN** 六個角色 prompt 都包含相同的任務原文保留與權限契約，既有 model 與 effort mappings 維持不變

## MODIFIED Requirements

### Requirement: Generated manifests identify reviewed upstream provenance
每個受支援 preset manifest SHALL 標示該 Package Version 所採用的已審閱 oh-my-opencode-slim release 與完整 commit，作為 Current Role Contract 的 provenance。Provenance metadata MUST NOT 選擇 preset 行為，亦不代表已移植上游宿主 runtime。

#### Scenario: Version 2.2.15 provenance is rendered
- **WHEN** either supported preset is generated from historical Package Version `0.4.1`
- **THEN** its manifest identifies upstream version `2.2.15` and commit `dafee9849fbae6fecaa51c5f406083cad4dfd08b`

#### Scenario: Version 2.2.17 provenance is rendered
- **WHEN** either supported preset is generated from historical Package Version `0.4.2`
- **THEN** its manifest identifies upstream version `2.2.17` and commit `7ea8f3ef95ec9c6be565446932c8ad8ee353e9d1`

#### Scenario: Version 2.2.21 provenance is rendered
- **WHEN** 從 Package Version `0.4.4` 生成任一支援 Preset
- **THEN** manifest 標示已審閱的 upstream version `2.2.21` 與 commit `f34d7ae22af0985bec257d72d0b6213f2aed3e48`，不改變模型與 effort 映射

#### Scenario: Version 2.2.22 provenance is rendered
- **WHEN** 從 Package Version `0.4.5` 生成任一支援 Preset
- **THEN** manifest 標示已審閱的 upstream version `2.2.22` 與 commit `3685293ae6896deca1d85a14a38ba47510a50add`，不改變模型與 effort 映射

#### Scenario: Supported manifests are compared
- **WHEN** 比較相同 Package Version 下的 `openai-5.5`、`openai-5.6` 與 `openai-6` manifests
- **THEN** their upstream version and commit are identical and neither value changes the selected model mapping

#### Scenario: Version 3.0.5 provenance is rendered
- **WHEN** 從 Package Version `0.4.7` 生成任一支援 Preset
- **THEN** manifest 標示 upstream version `3.0.5` 與 commit `fc76b4fc1f41520c0923916564f7a3ef51f5bc7b`，只代表已核對的可攜契約，不改變角色、模型與 effort

#### Scenario: Version 3.0.6 provenance is rendered
- **WHEN** 從 Package Version `0.4.8` 生成任一支援 Preset
- **THEN** manifest 標示 upstream version `3.0.6` 與 commit `5d16655ce768eb43db893e25ac88e27ab9d2fb2e`，只代表已核對的可攜契約，不改變角色、模型與 effort
