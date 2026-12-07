#!/usr/bin/env node
/**
 * Automated Tests for Config Inspector, Safe Selective Apply Engine, and Guarded Local API.
 * Operates strictly on isolated temporary files under os.tmpdir() — never touches live ~/.gemini/config/config.json.
 */

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LAUNCH_SCRIPT = path.join(__dirname, 'launch.mjs');

import {
  applyConfigPatchFile,
  inspectConfigFile,
  inspectConfigObject,
  planConfigPatch,
  restoreConfigBackup,
} from './apply-config-patch.mjs';
import { startServer } from './sync-official-docs.mjs';

function makeFixtureConfig() {
  return {
    plugins: { 'gemini-api': { enabled: true }, swarm: { enabled: true } },
    sidecars: { 'custom-sidecar': { active: true } },
    userSettings: {
      fontSize: 14,
      contextUsageIndicatorEnabled: false,
      screenReaderMode: false,
      useAiCredits: false,
      remoteControlEnabled: false,
      remoteControlHostname: 'old-mac',
      enableTerminalSandbox: true,
      permissionPreset: 'AGENT_PERMISSION_PRESET_DEFAULT',
      conversationWidth: 'CONVERSATION_WIDTH_FILL',
      globalPermissionGrants: { allow: ['command(echo hello)'], deny: ['command(rm -rf /)'] },
      unknownFutureKey: { nested: [1, 2, 3], keepMe: true },
    },
  };
}

async function createTempConfig() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'agy-companion-test-'));
  const file = path.join(dir, 'config.json');
  await fs.writeFile(file, JSON.stringify(makeFixtureConfig(), null, 2) + '\n', { mode: 0o600 });
  return { dir, file };
}

test('inspectConfigObject redacts raw globalPermissionGrants paths and lists keys', () => {
  const res = inspectConfigObject(makeFixtureConfig());
  assert.equal(res.inspectedValues.fontSize, 14);
  assert.equal(res.inspectedValues.permissionPreset, 'AGENT_PERMISSION_PRESET_DEFAULT');
  assert.deepEqual(res.inspectedValues.globalPermissionGrants, {
    redactedSummary: true,
    ruleCounts: { allow: 1, deny: 1 },
  });
  assert.ok(res.userSettingKeys.includes('unknownFutureKey'));
});

test('planConfigPatch rejects unallowlisted keys and invalid types, accepts newly allowlisted enum keys', () => {
  const base = makeFixtureConfig();
  const r1 = planConfigPatch(base, { unknownDangerousKey: 'boom' });
  assert.equal(r1.ok, false);
  assert.match(r1.errors[0], /not in the safe-apply allowlist/);

  const r2 = planConfigPatch(base, {
    fontSize: 99,
    remoteControlEnabled: 'yes',
    remoteControlHostname: 'bad host!',
    permissionPreset: 'INVALID_ENUM',
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.errors.length, 4);

  const r3 = planConfigPatch(base, {
    permissionPreset: 'AGENT_PERMISSION_PRESET_AUTO',
    queuedMessageDeliveryStrategy: 'MESSAGE_DELIVERY_STRATEGY_QUEUE',
    conversationWidth: 'CONVERSATION_WIDTH_STANDARD',
    themeMode: 'THEME_MODE_DARK',
    voiceName: 'Fola',
  });
  assert.equal(r3.ok, true);
  assert.equal(r3.changedCount, 5);
});

test('dry-run previews diff without modifying file; apply preserves unknown keys, creates backup, and restores cleanly', async () => {
  const { dir, file } = await createTempConfig();
  try {
    const beforeRaw = await fs.readFile(file, 'utf-8');

    // Dry run
    const dry = await applyConfigPatchFile(file, { fontSize: 16, contextUsageIndicatorEnabled: true }, { dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.applied, false);
    assert.equal(dry.changedCount, 2);
    assert.equal(await fs.readFile(file, 'utf-8'), beforeRaw);

    // Apply
    const applied = await applyConfigPatchFile(
      file,
      { fontSize: 16, contextUsageIndicatorEnabled: true, remoteControlHostname: 'studio-mac-01' },
      { dryRun: false }
    );
    assert.equal(applied.ok, true);
    assert.equal(applied.applied, true);
    assert.equal(applied.changedCount, 3);
    assert.ok(applied.backupPath);

    const after = JSON.parse(await fs.readFile(file, 'utf-8'));
    assert.equal(after.userSettings.fontSize, 16);
    assert.equal(after.userSettings.contextUsageIndicatorEnabled, true);
    assert.equal(after.userSettings.remoteControlHostname, 'studio-mac-01');
    // Verify verbatim preservation of unknown keys, plugins, sidecars, grants
    assert.deepEqual(after.userSettings.unknownFutureKey, { nested: [1, 2, 3], keepMe: true });
    assert.deepEqual(after.plugins, makeFixtureConfig().plugins);
    assert.deepEqual(after.sidecars, makeFixtureConfig().sidecars);
    assert.deepEqual(after.userSettings.globalPermissionGrants, makeFixtureConfig().userSettings.globalPermissionGrants);

    const stat = await fs.stat(file);
    assert.equal(stat.mode & 0o777, 0o600);

    // Restore from backup
    const restored = await restoreConfigBackup(file, applied.backupPath);
    assert.equal(restored.ok, true);
    assert.equal(await fs.readFile(file, 'utf-8'), beforeRaw);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('HTTP server blocks write by default, enforces CSRF + Origin when --enable-write is set, and applies cleanly on temp fixture', async () => {
  const { dir, file } = await createTempConfig();

  // 1. Default read-only server
  const roServer = startServer({ port: 0, host: '127.0.0.1', enableWrite: false, configPath: file, silent: true });
  await new Promise((r) => roServer.once('listening', r));
  const roPort = roServer.address().port;
  const roBase = `http://127.0.0.1:${roPort}`;

  try {
    const inspectRes = await fetch(`${roBase}/api/config/inspect`);
    assert.equal(inspectRes.status, 200);
    const inspectJson = await inspectRes.json();
    assert.equal(inspectJson.inspectedValues.fontSize, 14);

    const previewRes = await fetch(`${roBase}/api/config/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patch: { fontSize: 16 } }),
    });
    assert.equal(previewRes.status, 200);
    const previewJson = await previewRes.json();
    assert.equal(previewJson.applied, false);
    assert.equal(previewJson.changedCount, 1);

    const blockedApply = await fetch(`${roBase}/api/config/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patch: { fontSize: 16 } }),
    });
    assert.equal(blockedApply.status, 403);
  } finally {
    roServer.close();
  }

  // 2. Write-enabled server with CSRF + Origin enforcement
  const rwServer = startServer({ port: 0, host: '127.0.0.1', enableWrite: true, configPath: file, silent: true });
  await new Promise((r) => rwServer.once('listening', r));
  const rwPort = rwServer.address().port;
  const rwBase = `http://127.0.0.1:${rwPort}`;

  try {
    const statusJson = await (await fetch(`${rwBase}/api/status`)).json();
    assert.equal(statusJson.canWriteConfig, true);
    assert.ok(statusJson.csrfToken);

    // Missing CSRF token -> 403
    const noToken = await fetch(`${rwBase}/api/config/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patch: { fontSize: 16 } }),
    });
    assert.equal(noToken.status, 403);

    // Malicious cross-origin -> 403
    const badOrigin = await fetch(`${rwBase}/api/config/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
        'X-Companion-Token': statusJson.csrfToken,
      },
      body: JSON.stringify({ patch: { fontSize: 16 } }),
    });
    assert.equal(badOrigin.status, 403);

    // Valid token + local origin -> 200 & applied with backup
    const goodApply = await fetch(`${rwBase}/api/config/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: rwBase,
        'X-Companion-Token': statusJson.csrfToken,
      },
      body: JSON.stringify({ patch: { fontSize: 16, remoteControlEnabled: true } }),
    });
    assert.equal(goodApply.status, 200);
    const applyJson = await goodApply.json();
    assert.equal(applyJson.applied, true);
    assert.ok(applyJson.backupPath);

    const verified = await inspectConfigFile(file);
    assert.equal(verified.inspectedValues.fontSize, 16);
    assert.equal(verified.inspectedValues.remoteControlEnabled, true);
  } finally {
    rwServer.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

test('launcher starts server when absent, reuses same PID on second call, reports status, and stops cleanly', async () => {
  const { dir, file } = await createTempConfig();
  const port = await getFreePort();
  try {
    // 1. First launch -> starts detached server
    const r1 = await execFileAsync(process.execPath, [
      LAUNCH_SCRIPT,
      '--port',
      String(port),
      '--config',
      file,
      '--no-open',
    ]);
    const j1 = JSON.parse(r1.stdout);
    assert.equal(j1.ok, true);
    assert.equal(j1.serverAction, 'started');
    assert.equal(j1.writeEnabled, true);
    assert.ok(j1.pid > 0);

    // 2. Second launch -> reuses the exact same server PID
    const r2 = await execFileAsync(process.execPath, [
      LAUNCH_SCRIPT,
      '--port',
      String(port),
      '--config',
      file,
      '--no-open',
    ]);
    const j2 = JSON.parse(r2.stdout);
    assert.equal(j2.ok, true);
    assert.equal(j2.serverAction, 'reused');
    assert.equal(j2.pid, j1.pid);

    // 3. Status confirms running
    const st = await execFileAsync(process.execPath, [LAUNCH_SCRIPT, '--port', String(port), '--status']);
    const jst = JSON.parse(st.stdout);
    assert.equal(jst.running, true);
    assert.equal(jst.managedPid, j1.pid);
    assert.equal(jst.canWriteConfig, true);

    // 4. Stop terminates cleanly
    const sp = await execFileAsync(process.execPath, [LAUNCH_SCRIPT, '--port', String(port), '--stop']);
    const jsp = JSON.parse(sp.stdout);
    assert.equal(jsp.stopped, true);
    assert.equal(jsp.pid, j1.pid);

    // 5. Status after stop confirms not running
    const st2 = await execFileAsync(process.execPath, [LAUNCH_SCRIPT, '--port', String(port), '--status']);
    const jst2 = JSON.parse(st2.stdout);
    assert.equal(jst2.running, false);
  } finally {
    await execFileAsync(process.execPath, [LAUNCH_SCRIPT, '--port', String(port), '--stop']).catch(() => {});
    await fs.rm(dir, { recursive: true, force: true });
  }
});
