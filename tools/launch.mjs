#!/usr/bin/env node
/**
 * Antigravity Settings Companion — Dedicated Local Launcher
 *
 * Reuses an already-running companion server on the target port, or spawns one
 * detached in the background if none is running, then opens the browser UI.
 *
 * Usage:
 *   agy-settings [--port 4173] [--read-only] [--app | --brave | --tab] [--no-open]
 *   agy-settings --status [--port 4173]
 *   agy-settings --stop   [--port 4173]
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_SCRIPT = path.join(ROOT_DIR, 'tools', 'sync-official-docs.mjs');

const BRAVE_BIN = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';

function getRuntimePaths(port) {
  let cacheDir;
  let logDir;
  if (process.platform === 'darwin') {
    cacheDir = path.join(os.homedir(), 'Library', 'Caches', 'antigravity-settings-companion');
    logDir = path.join(os.homedir(), 'Library', 'Logs');
  } else if (process.platform === 'win32') {
    const base = process.env.LOCALAPPDATA || os.tmpdir();
    cacheDir = path.join(base, 'antigravity-settings-companion', 'cache');
    logDir = path.join(base, 'antigravity-settings-companion', 'logs');
  } else {
    const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
    cacheDir = path.join(xdgCache, 'antigravity-settings-companion');
    logDir = cacheDir;
  }
  return {
    cacheDir,
    logDir,
    pidFile: path.join(cacheDir, `server-${port}.pid`),
    logFile: path.join(logDir, 'antigravity-settings-companion.log'),
  };
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function probeServer(host, port, timeoutMs = 1200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`http://${host}:${port}/api/status`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return { running: false, foreign: true, status: res.status };
    const json = await res.json();
    if (json && json.ok && json.mode === 'local-sync-server') {
      return {
        running: true,
        foreign: false,
        canWriteConfig: Boolean(json.canWriteConfig),
        detectedAppVersion: json.syncState?.detectedAppVersion || null,
      };
    }
    return { running: false, foreign: true };
  } catch {
    return { running: false, foreign: false };
  } finally {
    clearTimeout(timer);
  }
}

async function readPid(pidFile) {
  try {
    const raw = (await fs.readFile(pidFile, 'utf-8')).trim();
    const pid = Number(raw);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

function isProcessAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function stopServer({ host, port }) {
  const { pidFile } = getRuntimePaths(port);
  const pid = await readPid(pidFile);
  if (pid && isProcessAlive(pid)) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // ignore if already gone
    }
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 100));
      if (!isProcessAlive(pid)) break;
    }
    await fs.rm(pidFile, { force: true }).catch(() => {});
    return { stopped: true, pid };
  }
  await fs.rm(pidFile, { force: true }).catch(() => {});
  const probe = await probeServer(host, port);
  if (probe.running) {
    return {
      stopped: false,
      pid: null,
      note: `A companion server is responding on http://${host}:${port} without a managed PID file.`,
    };
  }
  return { stopped: false, pid: null, note: 'No running server found.' };
}

async function spawnDetachedServer({ host, port, enableWrite, configPath }) {
  const { cacheDir, logDir, pidFile, logFile } = getRuntimePaths(port);
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.mkdir(logDir, { recursive: true });

  const outHandle = await fs.open(logFile, 'a');
  const args = [SERVER_SCRIPT, '--serve', '--host', host, '--port', String(port)];
  if (enableWrite) args.push('--enable-write');
  if (configPath) args.push('--config', configPath);

  const child = spawn(process.execPath, args, {
    cwd: ROOT_DIR,
    detached: true,
    stdio: ['ignore', outHandle.fd, outHandle.fd],
  });
  child.unref();
  await outHandle.close();

  await fs.writeFile(pidFile, `${child.pid}\n`, 'utf-8');

  // Wait up to 5s for /api/status readiness
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 100));
    const check = await probeServer(host, port, 800);
    if (check.running) {
      return { pid: child.pid, logFile, check };
    }
  }
  throw new Error(`Server started (pid ${child.pid}) but did not become ready on http://${host}:${port}. See ${logFile}`);
}

async function openInBrowser(url, mode) {
  if (process.platform === 'darwin') {
    const hasBrave = await fileExists(BRAVE_BIN);
    if (mode === 'app' && hasBrave) {
      const child = spawn(BRAVE_BIN, [`--app=${url}`], { detached: true, stdio: 'ignore' });
      child.unref();
      return 'brave-app-window';
    }
    if (mode === 'brave' && hasBrave) {
      const child = spawn('open', ['-a', 'Brave Browser', url], { detached: true, stdio: 'ignore' });
      child.unref();
      return 'brave-tab';
    }
    const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
    return 'default-browser';
  }

  const opener = process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  const child = spawn(opener, args, { detached: true, stdio: 'ignore' });
  child.unref();
  return opener;
}

async function main() {
  const args = process.argv.slice(2);
  const hasFlag = (f) => args.includes(f);
  const getArg = (f, fallback = null) => {
    const idx = args.indexOf(f);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  if (hasFlag('--help') || hasFlag('-h')) {
    console.log(`Antigravity Settings Companion Launcher

Usage:
  agy-settings [options]

Options:
  --port <num>      Port to bind/reuse (default: 4173)
  --host <addr>     Bind host (default: 127.0.0.1)
  --read-only       Start in read-only mode (default: write-enabled with CSRF + backup guard)
  --write           Explicitly require write-enabled mode (default)
  --app             Open as standalone Brave app window (no tab bar)
  --brave           Open as a tab in Brave Browser
  --tab             Open in system default browser (default)
  --no-open         Ensure server is running without opening a browser window
  --status          Show server status and exit
  --stop            Stop the managed background server and exit
  --config <path>   Custom config.json target (for isolated testing)`);
    return;
  }

  const host = getArg('--host', '127.0.0.1');
  const port = Number(getArg('--port', '4173')) || 4173;
  const configPath = getArg('--config', null);
  const url = `http://${host}:${port}/`;
  const { pidFile, logFile } = getRuntimePaths(port);

  if (hasFlag('--stop')) {
    const res = await stopServer({ host, port });
    console.log(JSON.stringify({ action: 'stop', port, ...res }, null, 2));
    return;
  }

  const probe = await probeServer(host, port);
  const managedPid = await readPid(pidFile);

  if (hasFlag('--status')) {
    console.log(
      JSON.stringify(
        {
          url,
          running: probe.running,
          foreignPortInUse: probe.foreign,
          managedPid: isProcessAlive(managedPid) ? managedPid : null,
          canWriteConfig: probe.canWriteConfig ?? null,
          detectedAppVersion: probe.detectedAppVersion ?? null,
          logFile,
        },
        null,
        2
      )
    );
    return;
  }

  const wantWrite = hasFlag('--read-only') ? false : true;
  let serverAction = 'reused';
  let activePid = isProcessAlive(managedPid) ? managedPid : null;

  if (probe.foreign) {
    throw new Error(`Port ${port} is already occupied by a non-companion server. Pass --port <other> to use another port.`);
  }

  if (probe.running) {
    // Reuse if mode matches; restart only if managed PID exists and write mode explicitly differs
    if (probe.canWriteConfig !== wantWrite && activePid) {
      await stopServer({ host, port });
      const started = await spawnDetachedServer({ host, port, enableWrite: wantWrite, configPath });
      serverAction = 'restarted-mode-switch';
      activePid = started.pid;
    }
  } else {
    const started = await spawnDetachedServer({ host, port, enableWrite: wantWrite, configPath });
    serverAction = 'started';
    activePid = started.pid;
  }

  let openedWith = null;
  if (!hasFlag('--no-open')) {
    const browserMode = hasFlag('--app') ? 'app' : hasFlag('--brave') ? 'brave' : 'tab';
    openedWith = await openInBrowser(url, browserMode);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        url,
        serverAction,
        pid: activePid,
        writeEnabled: wantWrite,
        openedWith,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
