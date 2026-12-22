## Why

獨立角色檔和設定表重複註冊，容易造成角色來源衝突。需要區分自動探索、主動委派與實際權限。

## What Changes

保留六個核心角色，GPT-6 加入兩個 worker。安裝器只寫共用控制項，切換時遷移已辨識的舊表。

## Capabilities

### Modified Capabilities

- model-generation-presets：角色組合與權限。
- managed-preset-installation：探索、遷移及驗證。

- root-goal-loop：由 Root 直接控制審議、修正與驗收。
- agent-lifecycle-orchestration：允許調用已安裝且有適當權限的領域實作者。

## Impact

將三份 Slim Skills 整併至 Root 與角色，移出安裝與封裝。同步調整文件與驗收。保留舊世代模型及使用者自訂設定。
