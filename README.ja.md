# Antigravity Settings Companion

[English](README.md)

**Google Antigravity デスクトップ版の「Settings」画面**を、英語原文ラベルを残したまま **5言語（日・英・簡体中・韓・西）** で分かりやすく解説し、手元の `~/.gemini/config/config.json` を安全に診断・選択反映できる非公式・ゼロ依存のブラウザ／PWA コンパニオンです。

> **オンライン Web デモ（読み取り専用）**: https://mlabo-org.github.io/antigravity-settings-companion/
>
> | 機能 | Web デモ（GitHub Pages） | ローカル起動（`./tools/launch.mjs`） |
> | :--- | :--- | :--- |
> | 5 言語の設定ミラー解説・検索・目的別レシピ | 利用可 | 利用可 |
> | ファイル選択によるブラウザ内 `config.json` 診断（外部送信なし） | 利用可 | 利用可 |
> | 変更差分プレビュー ＆ 適用 CLI コマンド生成 | 利用可 | 利用可 |
> | 手元の `~/.gemini/config/config.json` の自動読込 | 不可（静的サイトのため無効） | 利用可 |
> | `.bak` バックアップ付きワンクリック反映 ＆ 公式ドキュメント即時同期 | 不可（静的サイトのため無効） | 利用可 |

![Antigravity Settings Companion — 設定ミラー画面（ダークモード・日本語）](docs/screenshot-main-ja.png)

## 主な特徴

- **本物と同じ階層を再現（12タブ・54項目）**: Global Settings / Project Settings / Conversations の構造と表示条件（`Software Engineering` / `Knowledge Work`、個人 / 法人、`Remote Agents`）を `data/surfaces/antigravity-app.json` から動的に描画します。
- **英語原文ファーストの併記ラベル**: すべての項目で本物の英語 UI ラベルと階層パスを残しつつ日本語解説を並べるため、英語オンリーの公式アプリ画面と 1 対 1 で迷わず照合できます。
- **ローカル設定の読み取り診断 ＆ 安全ガード付き選択反映（検証済み 15 キー）**:
  - 手元の `~/.gemini/config/config.json` をローカル完結で読み込み、設定ミラーやレシピ上に現在値を表示します（ブラウザのファイル選択でもサーバー送信ゼロで診断可能）。
  - 検証済み **15 キー** を画面上から編集し、上部の差分プレビュー（変更前 → 変更後）を確認したうえで、自動タイムスタンプ付き `.bak` バックアップ・アトミック書き込み（`0600`）・セッション CSRF 保護付きで反映できます。
  - `config.json` への安全な書き戻しができない項目（クラウド保存や Keychain 管理など）は見出し横に **`ReadOnly`** バッジを明示します。
- **公式ドキュメント追従（自動 ＆ オンデマンド取得）**: 公式 Markdown ドキュメント 10 本と `changelog.md` を `ETag` と SHA-256 ハッシュで監視します（ローカル同期サーバー／GitHub Actions／任意 CORS プロキシ対応）。
- **5言語 ＆ ライト／ダーク切替**: `en`・`ja`・`zh-CN`・`ko`・`es` の 5 言語とライト／ダークテーマに対応し、`localStorage` に永続化します。
- **ゼロ依存 ＆ オフライン PWA**: 標準 Web 技術と Node.js 標準ライブラリのみで動作し、`npm install` もビルドも外部フォント読込も不要です。

### ローカル設定診断 ＆ 差分プレビュー付き選択反映

![ローカル設定診断と差分プレビュー](docs/screenshot-config-ja.png)

### 目的別セットアップレシピ（ライトモード）

![目的別レシピ（ライトモード）](docs/screenshot-recipes-ja.png)

## 動作要件

- **Node.js 18 以上**（外部パッケージのインストール不要）
  ```bash
  node -v
  ```
- **モダンブラウザ**（Brave / Chrome / Safari / Edge / Firefox）
- **任意（macOS デスクトップ `.app` アイコン生成のみ）**: macOS 13 以降（標準搭載の `/usr/bin/swift`・`/usr/bin/sips`・`/usr/bin/iconutil` を使用するため追加インストール不要）。

## クイックスタート

### 1. 専用ランチャー（裏サーバー自動起動 ＆ 再利用）

`http://127.0.0.1:4173/` にサーバーがいなければ裏で自動起動し、すでに起動中なら同じプロセスを再利用してブラウザを開きます。

```bash
# Brave の独立アプリウィンドウ（タブバーなし）で開く（Brave 未導入時は既定ブラウザにフォールバック）
./tools/launch.mjs --app

# 既定ブラウザの通常タブで開く
./tools/launch.mjs

# 読み取り専用モードで起動・切替（ブラウザからの設定書き込みを無効化）
./tools/launch.mjs --read-only

# 稼働状態の確認 / 裏サーバーの停止
./tools/launch.mjs --status
./tools/launch.mjs --stop
```

ヒント: `tools/launch.mjs` を `~/.local/bin/agy-settings` などにシンボリックリンクしておくと、どこからでも `agy-settings --app` で起動できます。

### 2. macOS デスクトップアイコン化（`.app` ランチャー）

デスクトップからダブルクリック一発で起動できる `Antigravity Settings.app` を生成・配置します（Terminal ウィンドウは残らず、裏サーバーの起動・再利用からアプリウィンドウ表示まで自動で行います）。

```bash
./tools/install-macos-app-icon.sh
# 既定の配置先: ~/Desktop/Antigravity Settings.app
# 配置先を変更する場合: ./tools/install-macos-app-icon.sh --dest "$HOME/Applications/Antigravity Settings.app"
```

リポジトリ直下の `Open Antigravity Settings.command` をダブルクリックして起動することもできます。

### 3. 手動でローカルサーバーを起動する場合（既定は読み取り専用）

```bash
# 読み取り専用モード（公式ドキュメント即時同期 ＋ 設定診断のみ）
node tools/sync-official-docs.mjs --serve --port 4173

# ガード付き書き込みモードを有効化（127.0.0.1 限定 ＋ CSRF 保護 ＋ 自動 .bak バックアップ）
node tools/sync-official-docs.mjs --serve --port 4173 --enable-write
```

起動後、ブラウザで `http://127.0.0.1:4173/` を開いてください。

## CLI コマンドとテスト

```bash
# 公式 Antigravity Markdown ドキュメントの更新有無を確認（ファイル変更なし）
node tools/sync-official-docs.mjs --check

# 公式ドキュメントを取得して data/sync-state.json を更新
node tools/sync-official-docs.mjs --write

# スキーマ整合性と 5 言語すべての翻訳キー一致（欠損 0）を検証
node tools/validate-data.mjs

# 手元の ~/.gemini/config/config.json を読み取り専用で診断（権限付与パスは伏せ字化）
node tools/apply-config-patch.mjs --inspect

# 選択パッチの差分プレビュー（既定は dry-run、--apply 追加で .bak バックアップ付き反映）
node tools/apply-config-patch.mjs --patch '{"fontSize":14,"contextUsageIndicatorEnabled":true}'

# 設定反映エンジン・HTTP セキュリティ・ランチャーの自動テストを実行（一時コピーのみ使用）
node --test tools/test-config-engine.mjs
```

## 既知の制限事項・プライバシーについて

- **非公式コミュニティツール**: Google 公式アプリ・公式ツールではありません。設定定義は `https://antigravity.google/docs/*.md` および実機の `config.json` 挙動（`v2.38.0` 基準）に基づいて整備しています。
- **ローカル完結のプライバシー設計**: ローカルサーバーは `127.0.0.1` にのみバインドします。ブラウザのファイル選択から `config.json` を読み込んだ場合もクライアントメモリ内のみで処理され、外部へ送信されません。
- **書き込み可能な 15 キー限定と完全保持**: 書き換え対象は検証済みの 15 キー（`permissionPreset`, `queuedMessageDeliveryStrategy`, `voiceName`, `themeMode`, `fontSize`, `conversationWidth`, `contextUsageIndicatorEnabled`, `screenReaderMode`, `useAiCredits`, `remoteControlEnabled`, `remoteControlHostname`, `enableSoundsForSpecialEvents`, `enableTerminalSandbox`, `autoExecutionPolicy`, `nonWorkspaceFileAccessPolicy`）のみに制限しています。未知のキー、`plugins`、`sidecars`、`globalPermissionGrants` は一切消さずそのまま保持し、書き込み前に必ず `.bak.<timestamp>` を作成します。
- **`ReadOnly` 項目の扱い**: クラウド側で管理される設定（Telemetry・アカウント・クォータ）、OS Keychain 管理の BYOK API キー、および `config.json` 上の対応キーが確認できていない設定は意図的に `ReadOnly` 表示としており、このツールからは変更できません。
- **公式ドキュメントの CORS 制約**: `https://antigravity.google/docs/*.md` は `Access-Control-Allow-Origin` ヘッダーを返さないため、GitHub Pages などの静的公開環境から直接最新取得する場合は、ローカル同期サーバー・付属の GitHub Actions（`.github/workflows/sync-and-deploy.yml`）・任意の CORS プロキシのいずれかを利用します。
- **UI 言語と対応 OS**: Web UI は 5 言語（`en`・`ja`・`zh-CN`・`ko`・`es`）に対応しています。`tools/launch.mjs` は macOS / Linux / Windows で動作し、`tools/install-macos-app-icon.sh` と `Open Antigravity Settings.command` は macOS 専用です。

## 新しい言語を追加するには

1. `data/locales/en.json` を `data/locales/<code>.json`（例: `fr.json`、`de.json`）としてコピーします。
2. キー構造を保ったまま文言を翻訳します。
3. `data/locales/index.json` に新しい言語を登録します。
4. `node tools/validate-data.mjs` を実行して欠損キーが `0` であることを確認します。

## ライセンス

MIT License — 詳細は [LICENSE](LICENSE) を参照してください。
