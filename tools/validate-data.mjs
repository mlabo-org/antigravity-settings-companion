#!/usr/bin/env node
/**
 * Antigravity Settings Companion — Data & Locale Integrity Validator
 * Verifies:
 *  1. Surface schema structure, unique IDs, valid controlType/risk/docUrl
 *  2. Recipes reference valid item IDs
 *  3. 100% key parity across all registered locales (en, ja, zh-CN, ko, es)
 *  4. Sync state structure and official source mapping
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const VALID_CONTROLS = new Set(['toggle', 'segmented', 'select', 'slider', 'input', 'rules', 'action', 'info']);
const VALID_RISKS = new Set(['safe', 'caution', 'high']);

async function readJson(relPath) {
  const full = path.join(ROOT_DIR, relPath);
  const raw = await fs.readFile(full, 'utf-8');
  return JSON.parse(raw);
}

async function main() {
  const errors = [];
  const warnings = [];

  const surfaceIndex = await readJson('data/surfaces/index.json');
  const localeIndex = await readJson('data/locales/index.json');
  const sourcesDoc = await readJson('data/sources.json');
  const syncState = await readJson('data/sync-state.json');

  if (!Array.isArray(sourcesDoc.sources) || sourcesDoc.sources.length === 0) {
    errors.push('data/sources.json has no sources');
  }
  if (!syncState || !syncState.lastSyncedAt || !syncState.sources) {
    errors.push('data/sync-state.json is missing required sync metadata');
  }

  // Load locales
  const locales = {};
  for (const loc of localeIndex.locales || []) {
    locales[loc.code] = await readJson(loc.file);
  }
  const localeCodes = Object.keys(locales);
  if (!locales.en) {
    errors.push('Base locale "en" is missing');
  }

  // Verify UI & modes keys match en.json across all locales
  const baseUiKeys = Object.keys(locales.en?.ui || {});
  for (const code of localeCodes) {
    const loc = locales[code];
    for (const k of baseUiKeys) {
      if (typeof loc.ui?.[k] !== 'string' || loc.ui[k].trim() === '') {
        errors.push(`[locale:${code}] Missing or empty ui.${k}`);
      }
    }
    for (const modeId of Object.keys(locales.en?.modes || {})) {
      if (!loc.modes?.[modeId]?.label) {
        errors.push(`[locale:${code}] Missing modes.${modeId}.label`);
      }
      for (const optKey of Object.keys(locales.en.modes[modeId].options || {})) {
        if (!loc.modes?.[modeId]?.options?.[optKey]) {
          errors.push(`[locale:${code}] Missing modes.${modeId}.options.${optKey}`);
        }
      }
    }
  }

  // Validate each registered surface + recipes
  let totalItems = 0;
  let totalRecipes = 0;
  for (const sEntry of surfaceIndex.surfaces || []) {
    const surface = await readJson(sEntry.file);
    const recipesDoc = await readJson(sEntry.recipesFile);

    const itemIds = new Set();
    const scopeIds = new Set();
    const tabIds = new Set();
    const sectionIds = new Set();

    for (const scope of surface.scopes || []) {
      if (scopeIds.has(scope.id)) errors.push(`Duplicate scope id: ${scope.id}`);
      scopeIds.add(scope.id);

      for (const tab of scope.tabs || []) {
        if (tabIds.has(tab.id)) errors.push(`Duplicate tab id: ${tab.id}`);
        tabIds.add(tab.id);

        for (const section of tab.sections || []) {
          if (sectionIds.has(section.id)) errors.push(`Duplicate section id: ${section.id}`);
          sectionIds.add(section.id);

          const allSecItems = [...(section.items || []), ...(section.advancedItems || [])];
          for (const item of allSecItems) {
            if (itemIds.has(item.id)) errors.push(`Duplicate item id: ${item.id}`);
            itemIds.add(item.id);
            totalItems++;

            if (!item.englishLabel) errors.push(`Item ${item.id} missing englishLabel`);
            if (!item.englishPath) errors.push(`Item ${item.id} missing englishPath`);
            if (!VALID_CONTROLS.has(item.controlType)) {
              errors.push(`Item ${item.id} invalid controlType: ${item.controlType}`);
            }
            if (!VALID_RISKS.has(item.risk)) {
              errors.push(`Item ${item.id} invalid risk: ${item.risk}`);
            }
            if (!item.docUrl || !item.docUrl.startsWith('https://antigravity.google/docs/')) {
              errors.push(`Item ${item.id} invalid docUrl: ${item.docUrl}`);
            }
          }
        }
      }
    }

    // Check locale coverage for scopes, tabs, sections, items
    for (const code of localeCodes) {
      const loc = locales[code];
      for (const id of scopeIds) {
        if (!loc.scopes?.[id]) errors.push(`[locale:${code}] Missing scopes.${id}`);
      }
      for (const id of tabIds) {
        if (!loc.tabs?.[id]) errors.push(`[locale:${code}] Missing tabs.${id}`);
      }
      for (const id of sectionIds) {
        if (!loc.sections?.[id]) errors.push(`[locale:${code}] Missing sections.${id}`);
      }
      for (const id of itemIds) {
        const entry = loc.items?.[id];
        if (!entry) {
          errors.push(`[locale:${code}] Missing items.${id}`);
          continue;
        }
        for (const field of ['title', 'summary', 'detail', 'guidance']) {
          if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
            errors.push(`[locale:${code}] Missing items.${id}.${field}`);
          }
        }
        if (!Array.isArray(entry.keywords) || entry.keywords.length === 0) {
          warnings.push(`[locale:${code}] items.${id}.keywords is empty`);
        }
      }
    }

    // Check recipes
    for (const recipe of recipesDoc.recipes || []) {
      totalRecipes++;
      if (!VALID_RISKS.has(recipe.badgeRisk)) {
        errors.push(`Recipe ${recipe.id} invalid badgeRisk: ${recipe.badgeRisk}`);
      }
      for (const step of recipe.steps || []) {
        if (!itemIds.has(step.itemId)) {
          errors.push(`Recipe ${recipe.id} references unknown itemId: ${step.itemId}`);
        }
      }
      for (const code of localeCodes) {
        const locRec = locales[code].recipes?.[recipe.id];
        if (!locRec) {
          errors.push(`[locale:${code}] Missing recipes.${recipe.id}`);
          continue;
        }
        if (!locRec.title || !locRec.summary) {
          errors.push(`[locale:${code}] Missing title/summary for recipes.${recipe.id}`);
        }
        if (!Array.isArray(locRec.steps) || locRec.steps.length !== recipe.steps.length) {
          errors.push(
            `[locale:${code}] Recipe ${recipe.id} steps length mismatch (${locRec.steps?.length} vs ${recipe.steps.length})`
          );
        }
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        ok: errors.length === 0,
        locales: localeCodes,
        totalItems,
        totalRecipes,
        detectedAppVersion: syncState?.detectedAppVersion || null,
        errorCount: errors.length,
        warningCount: warnings.length,
        errors,
        warnings,
      },
      null,
      2
    )
  );

  if (errors.length > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
