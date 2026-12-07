# Antigravity Settings Companion — Progress Checklist

## Phase 0: Project Setup & SSOT
- [x] Create project root and Repository SSOT (`docs/SPEC.md`, `docs/PROGRESS.md`) (2026-12-06, initialized repo structure and deployed to `antigravity-settings-companion`)

## Phase 1: Official Docs Audit & Sync CLI
- [x] Audit all 10 official setting docs + `changelog.md` (Antigravity App sections) (2026-12-06, extracted all App settings paths & v2.38.0 updates)
- [x] Implement `data/sources.json` and `tools/sync-official-docs.mjs` (`--check` / `--write` / `--serve`) (2026-12-06, zero-dependency Node CLI + local sync/proxy server)
- [x] Run live `--write` sync and verify `data/sync-state.json` captures latest version, ETags, hashes, and changelog candidates (2026-12-06, `node tools/sync-official-docs.mjs --write` succeeded 11/11, detected `v2.38.0`)

## Phase 2: Dynamic Settings Schema & Recipes
- [x] Author `data/surfaces/index.json` and `data/surfaces/antigravity-app.json` (Global Settings, Project Settings, Standalone Conversations with UI control types, visibility conditions, defaults, risk badges, and official anchors) (2026-12-06, 12 tabs / 41 settings / 3 mode switches; 16/18 changelog mentions matched)
- [x] Author `data/recipes/antigravity-app.json` (goal-based recommended setup checklists) (2026-12-06, 5 recipes covering starter, daily, privacy, remote/mobile, autonomous)

## Phase 3: 5-Language Locales & Validator
- [x] Author `data/locales/index.json` and full translations for `en`, `ja`, `zh-CN`, `ko`, `es` (2026-12-07, 53 settings + 5 recipes + full UI in all 5 locales)
- [x] Implement and pass `tools/validate-data.mjs` (0 schema errors, 100% 5-locale key coverage) (2026-12-07, `node tools/validate-data.mjs` ok=true, errorCount=0, warningCount=0)

## Phase 4: Dynamic Settings Companion Web UI & PWA
- [x] Implement `index.html`, `styles.css`, `app.js` (Antigravity Settings mirror layout, dynamic mode switches, dual search, risk filter, recipe runner, official sync modal, untranslated fallback) (2026-12-07, zero-dependency ES Module data-driven renderer)
- [x] Implement `localStorage`-persisted 5-language (`system` + 5 locales) and Light/Dark (`system` / `light` / `dark`) toggles with system fonts only (2026-12-07, persisted under `agy_companion_lang` & `agy_companion_theme`)
- [x] Implement PWA assets (`manifest.webmanifest`, `sw.js`, `icons/icon.svg`) and desktop/mobile responsive layout (2026-12-07, offline SW + responsive drawer)

## Phase 5: Automation Workflow & Live Verification
- [x] Add `.github/workflows/sync-and-deploy.yml` and `README.md` (2026-12-07, daily cron + manual `workflow_dispatch` + GitHub Pages deploy)
- [x] Start local sync server (`node tools/sync-official-docs.mjs --serve`) and run live browser verification (2026-12-07, verified live in Brave at `http://127.0.0.1:4173` + visual screenshot inspection; mobile viewport CSS `@media (max-width: 860px)` implemented, real iPhone viewport left for device check)
- [x] Verify live on-demand official sync, 5-language & theme persistence, mode switching, search, recipes, and validator pass (2026-12-07, live `POST /api/sync` returned `v2.38.0 (11/11)`, `persistedLang=ja`, `persistedTheme=dark`, `swRegisteredCount=1`, final `node tools/validate-data.mjs` ok=true / 0 errors)

## Phase 6: Local Config Inspector, Safe Selective Apply & Automated Tests
- [x] Inspect `~/.gemini/config/config.json` `userSettings` key schema (read-only) and map verified keys in `antigravity-app.json` (2026-12-07, audited 21 `userSettings` keys read-only without exposing secrets)
- [x] Implement `tools/apply-config-patch.mjs` (allowlist, type/enum check, unknown-key preservation, atomic backup/restore) and guarded `/api/config/*` endpoints in `tools/sync-official-docs.mjs` (2026-12-07, 8 allowlisted safe keys + session CSRF + opt-in `--enable-write`)
- [x] Implement & pass `tools/test-config-engine.mjs` on isolated temp fixtures (merge, unknown-key preservation, backup/restore, validation rejection, CSRF & opt-in write guard) (2026-12-07, `node --test tools/test-config-engine.mjs` 4/4 pass)
- [x] Add Read-Only Config Inspector + Selective Patch Preview/Apply UI (with 5-language locales) to `app.js` / `styles.css` (2026-12-07, added `My Config` view, current-value overlays on mirror & recipes, selective 8-key patch builder + CLI command generator, fixed `sw.js` to network-first)
- [x] Re-run `validate-data.mjs`, `test-config-engine.mjs`, and live browser verification of config inspection, recipe diff, and patch preview (2026-12-07, `validate-data.mjs` ok=true / 54 items / 0 errors, `test-config-engine.mjs` 4/4 pass, rebuilt UI to match native Antigravity Settings screenshot pixel-faithfully & verified live in Brave)
