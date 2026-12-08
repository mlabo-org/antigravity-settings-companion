# Antigravity Settings Companion

[日本語](README.ja.md)

An unofficial, zero-dependency, multilingual browser & PWA companion for **Google Antigravity Desktop App Settings**. It mirrors the native Settings hierarchy from JSON schemas, keeps the exact English UI labels alongside **5-language explanations (`en`, `ja`, `zh-CN`, `ko`, `es`)**, stays in sync with official Antigravity Markdown documentation (`https://antigravity.google/docs/*.md`), and lets you safely inspect and selectively patch verified keys in `~/.gemini/config/config.json`.

> **Live Web Demo (Read-Only)**: https://mlabo-org.github.io/antigravity-settings-companion/
>
> | Feature | Web Demo (GitHub Pages) | Local Mode (`./tools/launch.mjs`) |
> | :--- | :--- | :--- |
> | 5-language Settings mirror, search & Setup Recipes | Available | Available |
> | In-browser `config.json` file picker diagnosis (zero upload) | Available | Available |
> | Diff preview & copyable CLI patch command | Available | Available |
> | Auto-read local `~/.gemini/config/config.json` | Disabled (static site) | Available |
> | One-click apply with `.bak` backup & live official docs sync | Disabled (static site) | Available |

![Antigravity Settings Companion — Main Settings Mirror (Dark Mode)](docs/screenshot-main-en.png)

## Highlights

- **Native-Faithful Mirroring (54 Settings / 12 Tabs)**: Dynamically renders Global Settings, Project Settings, and Standalone Conversations from `data/surfaces/antigravity-app.json` with conditional visibility rules (`Software Engineering` / `Knowledge Work`, `Personal` / `Business & Enterprise`, `Remote Agents`).
- **English-First Bilingual Labels**: Every setting keeps its exact English UI label and navigation path next to localized descriptions so non-English users can match the English-only desktop app 1:1.
- **Read-Only Live Inspection & Safe Selective Apply (15 Verified Keys)**:
  - Inspects your real `~/.gemini/config/config.json` locally (via localhost server or in-browser file picker with zero network upload).
  - Edits **15 allowlisted `userSettings` keys** with top-of-page diff preview (`Before → After`), automatic timestamped `.bak` backups, atomic writes (`0600`), and session CSRF protection.
  - Explicitly marks non-writable, cloud-stored, or Keychain-stored items with **`ReadOnly`** badges next to headings.
- **Official Docs Auto-Sync + On-Demand Fetch**: Tracks 10 official Markdown docs plus `changelog.md` via `ETag` and SHA-256 hashes (local live sync API, GitHub Actions workflow, or optional CORS proxy).
- **5 Languages & Light/Dark Mode**: Built-in `en`, `ja`, `zh-CN`, `ko`, and `es` locales plus Light/Dark themes persisted in `localStorage`.
- **Zero Dependencies & Offline PWA**: Pure HTML/CSS/ES Modules and Node.js standard library only—no `npm install`, no build step, and system fonts only.

### Local Config Inspector & Safe Selective Apply

![Local Config Inspector and Diff Preview](docs/screenshot-config-en.png)

### Goal-Based Setup Recipes (Light Mode)

![Setup Recipes in Light Mode](docs/screenshot-recipes-en.png)

## Requirements

- **Node.js 18+** (zero external npm packages required)
  ```bash
  node -v
  ```
- **Modern browser** (Chrome, Brave, Safari, Edge, or Firefox)
- **Optional (macOS Desktop `.app` icon installer only)**: macOS 13+ with built-in `/usr/bin/swift`, `/usr/bin/sips`, and `/usr/bin/iconutil` (no extra installs needed).

## Quick Start

### 1. Dedicated Launcher (Auto-Start or Reuse Local Server)

Starts the background companion server on `http://127.0.0.1:4173/` if it is not running, or reuses the existing server process, then opens the UI:

```bash
# Open in standalone Brave app window (falls back to default browser if Brave is absent)
./tools/launch.mjs --app

# Open in default browser tab
./tools/launch.mjs

# Start/switch to read-only mode (disables in-browser config writes)
./tools/launch.mjs --read-only

# Check server status / stop background server
./tools/launch.mjs --status
./tools/launch.mjs --stop
```

Tip: Symlink `tools/launch.mjs` into your `PATH` (for example `~/.local/bin/agy-settings`) to launch from anywhere.

### 2. macOS Desktop App Icon (`.app` Launcher)

Install a double-clickable `Antigravity Settings.app` icon on your macOS Desktop (no lingering Terminal window; automatically starts or reuses the local server):

```bash
./tools/install-macos-app-icon.sh
# Default destination: ~/Desktop/Antigravity Settings.app
# Custom destination:  ./tools/install-macos-app-icon.sh --dest "$HOME/Applications/Antigravity Settings.app"
```

You can also double-click `Open Antigravity Settings.command` directly from the repository folder.

### 3. Manual Local Server (Read-Only by Default)

```bash
# Read-only mode (live official docs sync + config inspection, no write API)
node tools/sync-official-docs.mjs --serve --port 4173

# Opt-in guarded write mode (localhost + same-origin + session CSRF + automatic .bak backup)
node tools/sync-official-docs.mjs --serve --port 4173 --enable-write
```

Then open `http://127.0.0.1:4173/` in your browser.

## CLI Commands & Verification

```bash
# Check official Antigravity Markdown docs for updates (no file changes)
node tools/sync-official-docs.mjs --check

# Fetch latest official docs & update data/sync-state.json
node tools/sync-official-docs.mjs --write

# Validate schema structure & 100% key parity across all 5 locales
node tools/validate-data.mjs

# Inspect ~/.gemini/config/config.json (read-only; redacts raw permission grant paths)
node tools/apply-config-patch.mjs --inspect

# Preview a selective patch (dry-run by default; add --apply to write with .bak backup)
node tools/apply-config-patch.mjs --patch '{"fontSize":14,"contextUsageIndicatorEnabled":true}'

# Run automated config engine, HTTP security, and launcher tests (isolated temp copies only)
node --test tools/test-config-engine.mjs
```

## Known Limitations & Privacy Notes

- **Unofficial Community Tool**: Not affiliated with or endorsed by Google. Setting definitions track official `https://antigravity.google/docs/*.md` pages and observed Desktop App `config.json` behavior (`v2.38.0` baseline).
- **Local-Only Config Access**: The local server binds strictly to `127.0.0.1`. Selecting `config.json` via the in-browser file picker reads the file in memory only and never uploads it anywhere.
- **Scoped Safe Writes (15 Allowlisted Keys)**: Only 15 verified `userSettings` keys can be patched (`permissionPreset`, `queuedMessageDeliveryStrategy`, `voiceName`, `themeMode`, `fontSize`, `conversationWidth`, `contextUsageIndicatorEnabled`, `screenReaderMode`, `useAiCredits`, `remoteControlEnabled`, `remoteControlHostname`, `enableSoundsForSpecialEvents`, `enableTerminalSandbox`, `autoExecutionPolicy`, `nonWorkspaceFileAccessPolicy`). Unknown keys, `plugins`, `sidecars`, and `globalPermissionGrants` are always preserved verbatim, and a `.bak.<timestamp>` backup is created before every write.
- **Read-Only Settings**: Settings stored in the cloud (Telemetry, Account/License, Model Quota), in macOS Keychain (BYOK API keys), or in internal app state without a verified `config.json` key are intentionally marked `ReadOnly` and cannot be modified from this tool.
- **Official Docs CORS**: `https://antigravity.google/docs/*.md` does not return `Access-Control-Allow-Origin` headers, so direct browser fetches from static hosting (such as GitHub Pages) require either the local sync server, the included GitHub Actions workflow (`.github/workflows/sync-and-deploy.yml`), or an optional CORS proxy URL configured in the Official Sync dialog.
- **UI & Platform Scope**: The web UI supports 5 locales (`en`, `ja`, `zh-CN`, `ko`, `es`). `tools/launch.mjs` supports macOS, Linux, and Windows; `tools/install-macos-app-icon.sh` and `Open Antigravity Settings.command` are macOS-only.

## Adding a New Language

1. Copy `data/locales/en.json` to `data/locales/<code>.json` (for example `fr.json` or `de.json`).
2. Translate the strings while keeping all keys identical.
3. Register the locale in `data/locales/index.json`.
4. Run `node tools/validate-data.mjs` to confirm `0` missing keys.

## License

MIT License — see [LICENSE](LICENSE).
