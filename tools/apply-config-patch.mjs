#!/usr/bin/env node
/**
 * Antigravity Settings Companion — Safe Config Inspector & Guarded Patch Engine
 *
 * Safety invariants:
 *  1. Strict allowlist of config.json -> userSettings keys with runtime type/enum checks.
 *  2. Unknown keys, plugins, sidecars, and permission grants are always preserved verbatim.
 *  3. Defaults to dry-run (diff preview only). Writing requires explicit apply flag.
 *  4. Mandatory timestamped backup (0600) + atomic temp-file rename + restore support.
 */

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);

export const DEFAULT_CONFIG_PATH = path.join(os.homedir(), '.gemini', 'config', 'config.json');

/**
 * Editable userSettings keys in ~/.gemini/config/config.json.
 * Cloud-backed (Telemetry, License, Quota), Keychain-backed (BYOK API Key), and
 * app-runtime-only settings stay ReadOnly.
 */
export const SAFE_KEY_SPECS = {
  permissionPreset: {
    itemId: 'general.permission_preset',
    type: 'enum-string',
    allowed: [
      'AGENT_PERMISSION_PRESET_REQUEST_REVIEW',
      'AGENT_PERMISSION_PRESET_DEFAULT',
      'AGENT_PERMISSION_PRESET_AUTO',
      'AGENT_PERMISSION_PRESET_TURBO',
    ],
    risk: 'high',
    description: 'Global permission preset for This computer',
  },
  queuedMessageDeliveryStrategy: {
    itemId: 'general.queued_messages',
    type: 'enum-string',
    allowed: [
      'MESSAGE_DELIVERY_STRATEGY_QUEUE',
      'MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION',
    ],
    risk: 'safe',
    description: 'Queued messages delivery strategy (Queue vs Send Immediately)',
  },
  voiceName: {
    itemId: 'general.voice_speaker',
    type: 'voice-name',
    pattern: /^[A-Za-z][A-Za-z0-9 _-]{0,31}$/,
    risk: 'safe',
    description: 'Gemini Live voice name (e.g. Tari, Fola, Arlo)',
  },
  themeMode: {
    itemId: 'appearance.theme',
    type: 'enum-string',
    allowed: ['THEME_MODE_INHERIT', 'THEME_MODE_LIGHT', 'THEME_MODE_DARK'],
    risk: 'safe',
    description: 'Appearance theme mode (System, Light, Dark)',
  },
  fontSize: {
    itemId: 'appearance.font_size',
    type: 'enum-number',
    allowed: [12, 14, 16],
    risk: 'safe',
    description: 'Interface font size in pixels (12, 14, or 16)',
  },
  conversationWidth: {
    itemId: 'appearance.conversation_width',
    type: 'enum-string',
    allowed: ['CONVERSATION_WIDTH_STANDARD', 'CONVERSATION_WIDTH_FILL'],
    risk: 'safe',
    description: 'Conversation canvas width (Standard vs Fill)',
  },
  contextUsageIndicatorEnabled: {
    itemId: 'appearance.context_quota_indicator',
    type: 'boolean',
    risk: 'safe',
    description: 'Show context window & quota indicator in message box',
  },
  screenReaderMode: {
    itemId: 'appearance.screen_reader',
    type: 'boolean',
    risk: 'safe',
    description: 'Enable enhanced screen reader announcements',
  },
  useAiCredits: {
    itemId: 'models.credit_overages',
    type: 'boolean',
    risk: 'caution',
    description: 'Allow AI credit overages when plan quota is reached',
  },
  remoteControlEnabled: {
    itemId: 'application.enable_remote_control',
    type: 'boolean',
    risk: 'caution',
    description: 'Enable Remote Control access from antigravity.google.com',
  },
  remoteControlHostname: {
    itemId: 'application.device_name',
    type: 'hostname',
    minLen: 1,
    maxLen: 64,
    pattern: /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/,
    risk: 'safe',
    description: 'Device name shown in Remote Control switcher',
  },
  enableSoundsForSpecialEvents: {
    itemId: 'general.notifications',
    type: 'boolean',
    risk: 'safe',
    description: 'Play sound cues for special completion/attention events',
  },
  enableTerminalSandbox: {
    itemId: 'general.legacy_sandbox_mode',
    type: 'boolean',
    risk: 'high',
    description: 'Enable OS-level terminal sandbox isolation (Enterprise legacy)',
  },
  autoExecutionPolicy: {
    itemId: 'general.legacy_terminal_execution',
    type: 'enum-string',
    allowed: [
      'CASCADE_COMMANDS_AUTO_EXECUTION_OFF',
      'CASCADE_COMMANDS_AUTO_EXECUTION_SANDBOX',
      'CASCADE_COMMANDS_AUTO_EXECUTION_EAGER',
    ],
    risk: 'high',
    description: 'Terminal command auto-execution policy (Enterprise legacy)',
  },
  nonWorkspaceFileAccessPolicy: {
    itemId: 'general.legacy_non_workspace_access',
    type: 'enum-string',
    allowed: [
      'AGENT_SETTING_POLICY_DENY',
      'AGENT_SETTING_POLICY_ASK',
      'AGENT_SETTING_POLICY_ALLOW',
    ],
    risk: 'high',
    description: 'Non-workspace file access policy (Enterprise legacy)',
  },
};

export const READONLY_MAPPED_KEYS = [
  'contrast',
  'globalPermissionGrants',
];

export function validatePatchValue(key, value) {
  const spec = SAFE_KEY_SPECS[key];
  if (!spec) {
    return { ok: false, error: `Key "${key}" is not in the safe-apply allowlist.` };
  }
  if (spec.type === 'boolean') {
    if (typeof value !== 'boolean') {
      return { ok: false, error: `Key "${key}" expects a boolean (got ${typeof value}).` };
    }
    return { ok: true };
  }
  if (spec.type === 'enum-number') {
    if (typeof value !== 'number' || !spec.allowed.includes(value)) {
      return {
        ok: false,
        error: `Key "${key}" must be one of [${spec.allowed.join(', ')}] (got ${JSON.stringify(value)}).`,
      };
    }
    return { ok: true };
  }
  if (spec.type === 'enum-string') {
    if (typeof value !== 'string' || !spec.allowed.includes(value)) {
      return {
        ok: false,
        error: `Key "${key}" must be one of [${spec.allowed.join(', ')}] (got ${JSON.stringify(value)}).`,
      };
    }
    return { ok: true };
  }
  if (spec.type === 'hostname' || spec.type === 'voice-name') {
    if (typeof value !== 'string' || !spec.pattern.test(value)) {
      return {
        ok: false,
        error: `Key "${key}" has invalid format (${JSON.stringify(value)}).`,
      };
    }
    return { ok: true };
  }
  return { ok: false, error: `Unsupported spec type for "${key}".` };
}

/**
 * Produce a sanitized read-only inspection view from a parsed config.json object.
 * Never returns raw permission grant paths or arbitrary secret strings.
 */
export function inspectConfigObject(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    throw new Error('Config root must be a JSON object.');
  }
  const us = rawConfig.userSettings && typeof rawConfig.userSettings === 'object' ? rawConfig.userSettings : {};
  const inspectedValues = {};

  for (const key of [...Object.keys(SAFE_KEY_SPECS), ...READONLY_MAPPED_KEYS]) {
    if (!(key in us)) continue;
    const val = us[key];
    if (key === 'globalPermissionGrants' && val && typeof val === 'object') {
      const counts = {};
      for (const bucket of ['deny', 'ask', 'allow']) {
        if (Array.isArray(val[bucket])) counts[bucket] = val[bucket].length;
      }
      inspectedValues[key] = { redactedSummary: true, ruleCounts: counts };
    } else if (typeof val === 'string' && val.length > 80) {
      inspectedValues[key] = `<string len=${val.length}>`;
    } else if (typeof val === 'boolean' || typeof val === 'number' || typeof val === 'string') {
      inspectedValues[key] = val;
    }
  }

  return {
    totalUserSettingKeys: Object.keys(us).length,
    userSettingKeys: Object.keys(us).sort(),
    inspectedValues,
    safeEditableKeys: Object.keys(SAFE_KEY_SPECS),
  };
}

/**
 * Validate and plan a non-destructive merge patch against a parsed config object.
 */
export function planConfigPatch(currentConfig, requestedPatch) {
  if (!currentConfig || typeof currentConfig !== 'object' || Array.isArray(currentConfig)) {
    return { ok: false, errors: ['Target config.json root must be a JSON object.'], changes: [] };
  }
  if (!requestedPatch || typeof requestedPatch !== 'object' || Array.isArray(requestedPatch)) {
    return { ok: false, errors: ['Requested patch must be a plain JSON object of userSettings keys.'], changes: [] };
  }

  const patchEntries = Object.entries(requestedPatch);
  if (patchEntries.length === 0) {
    return { ok: false, errors: ['Requested patch is empty.'], changes: [] };
  }

  const errors = [];
  for (const [key, value] of patchEntries) {
    const check = validatePatchValue(key, value);
    if (!check.ok) errors.push(check.error);
  }
  if (errors.length > 0) {
    return { ok: false, errors, changes: [] };
  }

  const nextConfig = structuredClone(currentConfig);
  if (!nextConfig.userSettings || typeof nextConfig.userSettings !== 'object') {
    nextConfig.userSettings = {};
  }

  const changes = [];
  for (const [key, nextVal] of patchEntries) {
    const prevVal = nextConfig.userSettings[key];
    const changed = prevVal !== nextVal;
    nextConfig.userSettings[key] = nextVal;
    changes.push({
      key,
      itemId: SAFE_KEY_SPECS[key].itemId,
      risk: SAFE_KEY_SPECS[key].risk,
      before: prevVal === undefined ? null : prevVal,
      after: nextVal,
      changed,
    });
  }

  return {
    ok: true,
    errors: [],
    changedCount: changes.filter((c) => c.changed).length,
    changes,
    nextConfig,
  };
}

export async function inspectConfigFile(configPath = DEFAULT_CONFIG_PATH) {
  const raw = await fs.readFile(configPath, 'utf-8');
  const parsed = JSON.parse(raw);
  return {
    ok: true,
    configPath,
    ...inspectConfigObject(parsed),
  };
}

export async function applyConfigPatchFile(
  configPath,
  requestedPatch,
  { dryRun = true } = {}
) {
  const raw = await fs.readFile(configPath, 'utf-8');
  const parsed = JSON.parse(raw);
  const plan = planConfigPatch(parsed, requestedPatch);

  if (!plan.ok) {
    return {
      ok: false,
      applied: false,
      dryRun,
      configPath,
      errors: plan.errors,
      changes: [],
    };
  }

  if (dryRun || plan.changedCount === 0) {
    return {
      ok: true,
      applied: false,
      dryRun,
      configPath,
      changedCount: plan.changedCount,
      changes: plan.changes,
      backupPath: null,
      note: plan.changedCount === 0 ? 'All requested settings already match current config.' : 'Dry-run preview only (no files modified).',
    };
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${configPath}.bak.${stamp}`;
  const tempPath = `${configPath}.tmp.${process.pid}.${Date.now()}`;

  await fs.writeFile(backupPath, raw, { encoding: 'utf-8', mode: 0o600 });

  const serialized = JSON.stringify(plan.nextConfig, null, 2) + '\n';
  await fs.writeFile(tempPath, serialized, { encoding: 'utf-8', mode: 0o600 });
  await fs.rename(tempPath, configPath);
  await fs.chmod(configPath, 0o600).catch(() => {});

  return {
    ok: true,
    applied: true,
    dryRun: false,
    configPath,
    changedCount: plan.changedCount,
    changes: plan.changes,
    backupPath,
    note: 'Patch applied atomically with backup. Restart Antigravity App if a setting does not live-reload.',
  };
}

export async function restoreConfigBackup(configPath, backupPath) {
  const backupRaw = await fs.readFile(backupPath, 'utf-8');
  JSON.parse(backupRaw);
  const tempPath = `${configPath}.restore.${process.pid}.${Date.now()}`;
  await fs.writeFile(tempPath, backupRaw, { encoding: 'utf-8', mode: 0o600 });
  await fs.rename(tempPath, configPath);
  await fs.chmod(configPath, 0o600).catch(() => {});
  return { ok: true, restored: true, configPath, backupPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const args = process.argv.slice(2);
  const hasFlag = (f) => args.includes(f);
  const getArg = (f, fallback = null) => {
    const idx = args.indexOf(f);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  const configPath = getArg('--config', DEFAULT_CONFIG_PATH);

  (async () => {
    if (hasFlag('--inspect')) {
      const info = await inspectConfigFile(configPath);
      console.log(JSON.stringify(info, null, 2));
      return;
    }

    const restoreFrom = getArg('--restore');
    if (restoreFrom) {
      const res = await restoreConfigBackup(configPath, restoreFrom);
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    const patchStr = getArg('--patch');
    if (patchStr) {
      const patchObj = JSON.parse(patchStr);
      const apply = hasFlag('--apply');
      const res = await applyConfigPatchFile(configPath, patchObj, { dryRun: !apply });
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exitCode = 1;
      return;
    }

    console.log(`Usage:
  node tools/apply-config-patch.mjs --inspect [--config <path>]
  node tools/apply-config-patch.mjs --patch '{"fontSize":16}' [--config <path>]
  node tools/apply-config-patch.mjs --patch '{"fontSize":16}' --apply [--config <path>]
  node tools/apply-config-patch.mjs --restore <backup-path> [--config <path>]`);
  })().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
