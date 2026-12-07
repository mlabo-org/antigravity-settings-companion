# Antigravity Settings Companion — Specification (SSOT)

## Goal
Build a fully data-driven, browser-based (PWA) settings companion that mirrors the structure, hierarchy, and conditional visibility of the Google Antigravity Desktop App Settings UI, tracks official Antigravity documentation (`antigravity.google/docs/*.md` + `changelog.md`) automatically and on demand, and explains every setting in multiple languages (`en`, `ja`, `zh-CN`, `ko`, `es`) while always preserving the exact English UI labels.

## Principles & Constraints
1. **100% Data-Driven Generic Engine**: No hardcoded setting items or tool-specific copy in `app.js`. All navigation groups, sections, controls, visibility conditions, defaults, risk badges, and official doc links come from `data/surfaces/*.json` and `data/locales/*.json`. Additional surfaces (`cli`, `ide`, or other tools) can be added via JSON only.
2. **Always Preserve English Source Labels**: Every setting item displays its exact English UI label and canonical navigation path (e.g., `Settings > General > Global Permissions > Permission Preset`) alongside localized explanations so users can match the English-only app UI 1:1.
3. **Faithful Conditional UI Mirroring**: Dynamically mirrors Antigravity App visibility rules:
   - `Interface Layout`: `software-engineering` vs `knowledge-work` (tucking developer subsections and advanced rules behind `Advanced Settings`, toggling `Appearance > Conversation Steps`, etc.)
   - `Account Type`: `personal` vs `enterprise` (updated `Permission Preset` vs legacy `Previous permission settings`, visibility of `Interface Layout` and `API Keys`)
   - `Remote Agents`: `disabled` vs `enabled` (`Global Permissions` vs `Permissions > This Computer / Remote`)
4. **Official Auto-Sync + On-Demand Fetch (CORS-Safe)**:
   - Official docs (`https://antigravity.google/docs/*.md`) do not return `Access-Control-Allow-Origin` headers, but do provide `ETag` and `Last-Modified`.
   - `tools/sync-official-docs.mjs` (zero-dependency Node.js) supports:
     - `--check`: check official docs for changes without modifying files
     - `--write`: fetch official docs, update `data/sync-state.json` (hashes, ETags, detected latest App version, changelog setting candidates, doc excerpts)
     - `--serve [--port 4173]`: serve the static app locally and expose `GET /api/status` and `POST /api/sync` so the browser UI can trigger live official doc sync on demand
   - Public static hosting supports:
     - `.github/workflows/sync-and-deploy.yml`: scheduled cron + manual `workflow_dispatch`
     - Configurable optional CORS proxy URL in the browser sync modal for direct on-demand checks from public static deployments
5. **Graceful Untranslated Fallback**: Any setting or changelog-detected item missing a translation key renders safely with its English source text plus a `NEW / Untranslated` badge.
6. **Zero External Runtime Dependencies & HTML Deliverables Policy**:
   - System fonts only (no Google Fonts or external CDNs).
   - `localStorage`-persisted language (`system` / `en` / `ja` / `zh-CN` / `ko` / `es`) and theme (`system` / `light` / `dark`) toggles.
   - Offline-capable PWA (`manifest.webmanifest` + `sw.js`) optimized for both desktop side-by-side narrow/wide layouts and mobile side-by-side use.
   - Read-only companion: never modifies Antigravity binaries or local secrets.

## Architecture (Single Public Root — Zero Duplicate Copies)
```text
antigravity-settings-companion/
├── index.html                        # Static PWA entry
├── styles.css                        # System-font, Light/Dark, responsive Antigravity-mirror styles
├── app.js                            # Generic data-driven UI engine (ES Module)
├── manifest.webmanifest              # PWA manifest
├── sw.js                             # Service Worker (offline cache)
├── icons/
│   └── icon.svg                      # App icon
├── data/
│   ├── sources.json                  # Official .md sources (10 docs + changelog)
│   ├── sync-state.json               # Live sync metadata, hashes, ETags, detected candidates
│   ├── surfaces/
│   │   ├── index.json                # Registered surfaces catalog
│   │   └── antigravity-app.json      # Antigravity App dynamic settings schema
│   ├── recipes/
│   │   └── antigravity-app.json      # Goal-based recommended setup checklists
│   └── locales/
│       ├── index.json                # Registered locales metadata
│       ├── en.json
│       ├── ja.json
│       ├── zh-CN.json
│       ├── ko.json
│       └── es.json
├── tools/
│   ├── sync-official-docs.mjs        # Official docs fetcher, diff detector & local sync server
│   └── validate-data.mjs             # Schema + 5-locale completeness + anchor validator
├── docs/
│   ├── SPEC.md                       # This file (SSOT)
│   └── PROGRESS.md                   # Evidence-backed progress checklist
├── .github/workflows/
│   └── sync-and-deploy.yml           # Scheduled & manual official sync + GitHub Pages deploy
└── README.md                         # Bilingual/English overview & usage guide
```

## Verification Criteria
1. `node tools/validate-data.mjs` exits `0` with 0 schema errors and 100% key parity across all 5 locales.
2. `node tools/sync-official-docs.mjs --check` and live `POST /api/sync` succeed against `https://antigravity.google/docs/*.md`.
3. Live browser verification (desktop & mobile viewports) passes all main paths: dynamic tab rendering, English label retention, Layout/Account/Remote Agents dynamic switching, 5-language & Light/Dark persistence across reload, dual search (English + localized goal), risk filter, goal recipes jump, untranslated fallback rendering, on-demand sync modal, and clean console/PWA registration.

## Phase 6 Extension: Local Config Inspector & Safe Selective Apply (Added 2026-12-07)
- **Reason**: User requested reading actual Antigravity `config.json` values and selectively applying chosen settings safely, with automated tests.
- **Read-Only Live Diagnosis (Default Safe Mode)**:
  - Browser file picker (`config.json` loaded purely in client memory, zero network upload) and local sync server read-only endpoint (`GET /api/config/inspect`) parse `userSettings` and overlay `[Current Value]` badges on the Settings Mirror plus match/diff indicators on Setup Recipes.
- **Guarded Selective Apply Engine (`tools/apply-config-patch.mjs`)**:
  - Strict allowlist of verified `userSettings` keys with runtime type/enum validation (unknown keys, `plugins`, `sidecars`, and permission grants are always preserved verbatim).
  - Atomic write (`temp -> rename`, `0600` permissions) with mandatory timestamped backup (`config.json.bak.<timestamp>`) and `--restore` support.
  - CLI defaults to `--dry-run` (diff preview only) and requires explicit `--apply`.
  - Local HTTP write API (`POST /api/config/apply`) is disabled by default (`--enable-write` opt-in), binds `127.0.0.1` only, enforces same-origin `Host`/`Origin` + per-session random CSRF token (`X-Companion-Token`), and rejects unknown keys or invalid types.
- **Automated Test Suite (`tools/test-config-engine.mjs`)**:
  - Runs strictly against isolated temporary copies of `config.json` (never mutates user's live `~/.gemini/config/config.json`), verifying allowlist merge, unknown-key preservation, backup + restore, invalid type rejection, and HTTP CSRF/opt-in write guard.
