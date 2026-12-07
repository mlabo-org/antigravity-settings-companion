#!/usr/bin/env node
/**
 * Antigravity Settings Companion — Official Documentation Sync CLI & Local Live Server
 * Zero external dependencies (Node.js built-ins only).
 *
 * Usage:
 *   node tools/sync-official-docs.mjs --check          # Check official docs for updates
 *   node tools/sync-official-docs.mjs --write          # Fetch & write data/sync-state.json
 *   node tools/sync-official-docs.mjs --serve [--port 4173]  # Serve app + /api/status + /api/sync
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CONFIG_PATH,
  SAFE_KEY_SPECS,
  applyConfigPatchFile,
  inspectConfigFile,
} from './apply-config-patch.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SOURCES_PATH = path.join(ROOT_DIR, 'data', 'sources.json');
const SYNC_STATE_PATH = path.join(ROOT_DIR, 'data', 'sync-state.json');
const SURFACE_PATH = path.join(ROOT_DIR, 'data', 'surfaces', 'antigravity-app.json');

const ALLOWED_PROXY_PREFIX = 'https://antigravity.google/docs/';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

async function readJsonSafe(filePath, fallback = null) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
}

/**
 * Parse changelog.md for the latest Antigravity App version and recent Settings mentions.
 */
function parseChangelog(markdown, knownLabelsLower = new Set()) {
  const cliIdx = markdown.search(/^##\s+Antigravity CLI\b/m);
  const appSection = cliIdx === -1 ? markdown.slice(0, 80000) : markdown.slice(0, cliIdx);

  const versionMatches = [...appSection.matchAll(/^###\s+\[?(v\d+\.\d+\.\d+)\]?/gm)];
  const latestVersion = versionMatches.length > 0 ? versionMatches[0][1] : null;
  const recentVersions = [...new Set(versionMatches.map((m) => m[1]))].slice(0, 8);

  // Split by release headings to associate setting changes with their release version
  const lines = appSection.split(/\r?\n/);
  let currentVersion = latestVersion || 'unknown';
  const recentSettingChanges = [];
  const seenBullets = new Set();

  for (const rawLine of lines) {
    const verMatch = rawLine.match(/^###\s+\[?(v\d+\.\d+\.\d+)\]?/);
    if (verMatch) {
      currentVersion = verMatch[1];
      if (recentVersions.length > 0 && !recentVersions.includes(currentVersion)) {
        break;
      }
      continue;
    }

    const bullet = rawLine.trim();
    if (!bullet.startsWith('*') && !bullet.startsWith('-')) continue;
    if (!/\bSettings\b/i.test(bullet)) continue;

    const clean = bullet
      .replace(/^[-*]\s+/, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .trim();

    if (seenBullets.has(clean)) continue;
    seenBullets.add(clean);

    // Extract Settings > ... path if present
    const pathMatch = clean.match(/Settings\s*(?:>|under)\s*[^.,;()]{2,80}/i);
    const extractedPath = pathMatch ? pathMatch[0].trim() : 'Settings';

    // Check if any known catalog label appears in this bullet
    const cleanLower = clean.toLowerCase();
    let matchedCatalog = false;
    for (const label of knownLabelsLower) {
      if (label.length >= 6 && cleanLower.includes(label)) {
        matchedCatalog = true;
        break;
      }
    }

    recentSettingChanges.push({
      version: currentVersion,
      pathHint: extractedPath,
      summary: clean,
      matchedCatalog,
    });

    if (recentSettingChanges.length >= 25) break;
  }

  return {
    latestVersion,
    recentVersions,
    recentSettingChanges,
  };
}

/**
 * Extract App-relevant headings from a standard docs page for drift inspection.
 */
function extractAppHeadings(markdown) {
  const cliIdx = markdown.search(/^##\s+Antigravity CLI\b/m);
  const appPart = cliIdx === -1 ? markdown : markdown.slice(0, cliIdx);
  return appPart
    .split(/\r?\n/)
    .filter((line) => /^#{2,4}\s+/.test(line))
    .map((line) => line.replace(/^#+\s+/, '').trim())
    .slice(0, 30);
}

async function collectKnownLabels() {
  const surface = await readJsonSafe(SURFACE_PATH, null);
  const labels = new Set();
  if (!surface || !Array.isArray(surface.scopes)) return labels;
  for (const scope of surface.scopes) {
    for (const tab of scope.tabs || []) {
      if (tab.englishLabel) labels.add(tab.englishLabel.toLowerCase());
      for (const section of tab.sections || []) {
        if (section.englishLabel) labels.add(section.englishLabel.toLowerCase());
        for (const item of section.items || []) {
          if (item.englishLabel) labels.add(item.englishLabel.toLowerCase());
          for (const kw of item.matchKeywords || []) {
            labels.add(String(kw).toLowerCase());
          }
        }
      }
    }
  }
  return labels;
}

export async function runSync({ write = false } = {}) {
  const sourcesDoc = await readJsonSafe(SOURCES_PATH);
  if (!sourcesDoc || !Array.isArray(sourcesDoc.sources)) {
    throw new Error(`Invalid or missing ${SOURCES_PATH}`);
  }

  const prevState = await readJsonSafe(SYNC_STATE_PATH, { sources: {} });
  const knownLabels = await collectKnownLabels();
  const fetchedAt = new Date().toISOString();

  const results = {};
  const changedSources = [];
  const errors = [];
  let changelogInfo = {
    latestVersion: prevState?.detectedAppVersion || null,
    recentVersions: prevState?.recentAppVersions || [],
    recentSettingChanges: prevState?.recentSettingChanges || [],
  };

  await Promise.all(
    sourcesDoc.sources.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: {
            'User-Agent': 'antigravity-settings-companion/1.0 (+sync-cli)',
            Accept: 'text/markdown, text/plain, */*',
          },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} ${res.statusText}`);
        }
        const text = await res.text();
        const hash = sha256(text);
        const etag = res.headers.get('etag');
        const lastModified = res.headers.get('last-modified');
        const prev = prevState?.sources?.[src.id];
        const changed = !prev || prev.sha256 !== hash;

        if (changed) {
          changedSources.push({
            id: src.id,
            title: src.title,
            previousHash: prev?.sha256?.slice(0, 12) || null,
            currentHash: hash.slice(0, 12),
            lastModified,
          });
        }

        if (src.id === 'changelog') {
          changelogInfo = parseChangelog(text, knownLabels);
        }

        results[src.id] = {
          id: src.id,
          title: src.title,
          url: src.url,
          htmlUrl: src.htmlUrl,
          role: src.role,
          bytes: Buffer.byteLength(text, 'utf-8'),
          sha256: hash,
          etag,
          lastModified,
          fetchedAt,
          changedFromPrevious: changed,
          appHeadings: src.id === 'changelog' ? changelogInfo.recentVersions : extractAppHeadings(text),
        };
      } catch (err) {
        errors.push({ id: src.id, url: src.url, message: err.message });
        if (prevState?.sources?.[src.id]) {
          results[src.id] = { ...prevState.sources[src.id], lastError: err.message };
        }
      }
    })
  );

  // Preserve deterministic order
  const orderedSources = {};
  for (const src of sourcesDoc.sources) {
    if (results[src.id]) orderedSources[src.id] = results[src.id];
  }

  const nextState = {
    schemaVersion: 1,
    lastSyncedAt: fetchedAt,
    detectedAppVersion: changelogInfo.latestVersion,
    recentAppVersions: changelogInfo.recentVersions,
    totalSources: sourcesDoc.sources.length,
    succeededSources: sourcesDoc.sources.length - errors.length,
    changedCount: changedSources.length,
    changedSources,
    unmatchedChangelogCandidates: changelogInfo.recentSettingChanges.filter((c) => !c.matchedCatalog),
    recentSettingChanges: changelogInfo.recentSettingChanges,
    errors,
    sources: orderedSources,
  };

  if (write && errors.length === 0) {
    await fs.writeFile(SYNC_STATE_PATH, JSON.stringify(nextState, null, 2) + '\n', 'utf-8');
  } else if (write && errors.length < sourcesDoc.sources.length) {
    // Partial success: still persist fetched sources while recording errors
    await fs.writeFile(SYNC_STATE_PATH, JSON.stringify(nextState, null, 2) + '\n', 'utf-8');
  }

  return nextState;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readRequestJson(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf-8').trim();
  return text ? JSON.parse(text) : {};
}

function isLocalOriginAllowed(req, port) {
  const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const host = req.headers.host || '';
  if (!allowedHosts.has(host)) return false;
  const origin = req.headers.origin;
  if (origin) {
    const allowedOrigins = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
    if (!allowedOrigins.has(origin)) return false;
  }
  return true;
}

export function startServer({
  port = 4173,
  host = '127.0.0.1',
  enableWrite = false,
  configPath = DEFAULT_CONFIG_PATH,
  silent = false,
} = {}) {
  const sessionToken = crypto.randomBytes(24).toString('hex');

  const server = http.createServer(async (req, res) => {
    try {
      const actualPort = server.address()?.port || port;
      const urlObj = new URL(req.url || '/', `http://${host}:${actualPort}`);
      const pathname = decodeURIComponent(urlObj.pathname);

      if (req.method === 'GET' && pathname === '/api/status') {
        const state = await readJsonSafe(SYNC_STATE_PATH, null);
        const sameLocal = isLocalOriginAllowed(req, actualPort);
        return sendJson(res, 200, {
          ok: true,
          mode: 'local-sync-server',
          canSyncDirect: true,
          canInspectConfig: true,
          canWriteConfig: enableWrite,
          safeKeySpecs: SAFE_KEY_SPECS,
          csrfToken: sameLocal ? sessionToken : null,
          syncState: state,
        });
      }

      if (req.method === 'POST' && pathname === '/api/sync') {
        if (!isLocalOriginAllowed(req, actualPort)) {
          return sendJson(res, 403, { ok: false, error: 'Cross-origin request rejected.' });
        }
        const nextState = await runSync({ write: true });
        return sendJson(res, 200, {
          ok: nextState.errors.length === 0,
          mode: 'local-sync-server',
          syncState: nextState,
        });
      }

      if (req.method === 'GET' && pathname === '/api/config/inspect') {
        if (!isLocalOriginAllowed(req, actualPort)) {
          return sendJson(res, 403, { ok: false, error: 'Cross-origin request rejected.' });
        }
        try {
          const inspected = await inspectConfigFile(configPath);
          return sendJson(res, 200, inspected);
        } catch (err) {
          return sendJson(res, 404, { ok: false, error: `Could not read config.json: ${err.message}` });
        }
      }

      if (req.method === 'POST' && pathname === '/api/config/preview') {
        if (!isLocalOriginAllowed(req, actualPort)) {
          return sendJson(res, 403, { ok: false, error: 'Cross-origin request rejected.' });
        }
        const body = await readRequestJson(req);
        const result = await applyConfigPatchFile(configPath, body?.patch, { dryRun: true });
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === 'POST' && pathname === '/api/config/apply') {
        if (!enableWrite) {
          return sendJson(res, 403, {
            ok: false,
            error: 'Write mode is disabled. Restart local server with --enable-write to allow guarded config apply.',
          });
        }
        if (!isLocalOriginAllowed(req, actualPort)) {
          return sendJson(res, 403, { ok: false, error: 'Cross-origin write request rejected.' });
        }
        const token = req.headers['x-companion-token'];
        if (!token || token !== sessionToken) {
          return sendJson(res, 403, { ok: false, error: 'Missing or invalid X-Companion-Token.' });
        }
        const body = await readRequestJson(req);
        const result = await applyConfigPatchFile(configPath, body?.patch, { dryRun: false });
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === 'GET' && pathname === '/api/proxy') {
        const target = urlObj.searchParams.get('url') || '';
        if (!target.startsWith(ALLOWED_PROXY_PREFIX) || !target.endsWith('.md')) {
          return sendJson(res, 400, {
            ok: false,
            error: `Proxy only allows official Markdown docs under ${ALLOWED_PROXY_PREFIX}*.md`,
          });
        }
        const upstream = await fetch(target, {
          headers: { 'User-Agent': 'antigravity-settings-companion/1.0 (+local-proxy)' },
        });
        const text = await upstream.text();
        res.writeHead(upstream.status, {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Official-ETag': upstream.headers.get('etag') || '',
          'X-Official-Last-Modified': upstream.headers.get('last-modified') || '',
        });
        return res.end(text);
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Method Not Allowed');
      }

      // Static file serving from ROOT_DIR with strict path traversal guard
      let relPath = pathname === '/' ? '/index.html' : pathname;
      if (relPath.endsWith('/')) relPath += 'index.html';
      const resolved = path.resolve(ROOT_DIR, '.' + relPath);
      if (!resolved.startsWith(ROOT_DIR + path.sep) && resolved !== ROOT_DIR) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Forbidden');
      }

      const stat = await fs.stat(resolved).catch(() => null);
      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not Found');
      }

      const ext = path.extname(resolved).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = await fs.readFile(resolved);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': ext === '.json' ? 'no-cache' : 'public, max-age=60',
      });
      if (req.method === 'HEAD') return res.end();
      return res.end(data);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  });

  server.listen(port, host, () => {
    if (!silent) {
      const actualPort = server.address()?.port || port;
      console.log(`Antigravity Settings Companion running at http://${host}:${actualPort}`);
      console.log(`Live official sync API ready: POST http://${host}:${actualPort}/api/sync`);
      console.log(`Config inspect API ready: GET http://${host}:${actualPort}/api/config/inspect (write=${enableWrite ? 'ENABLED' : 'disabled'})`);
    }
  });

  return server;
}

// CLI entrypoint
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const args = process.argv.slice(2);
  const hasFlag = (f) => args.includes(f);
  const getArg = (f, fallback) => {
    const idx = args.indexOf(f);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  if (hasFlag('--serve')) {
    const port = Number(getArg('--port', '4173')) || 4173;
    const host = getArg('--host', '127.0.0.1');
    const enableWrite = hasFlag('--enable-write');
    const configPath = getArg('--config', DEFAULT_CONFIG_PATH);
    startServer({ port, host, enableWrite, configPath });
  } else if (hasFlag('--write') || hasFlag('--check')) {
    const write = hasFlag('--write');
    runSync({ write })
      .then((state) => {
        console.log(
          JSON.stringify(
            {
              mode: write ? 'write' : 'check',
              lastSyncedAt: state.lastSyncedAt,
              detectedAppVersion: state.detectedAppVersion,
              succeededSources: `${state.succeededSources}/${state.totalSources}`,
              changedCount: state.changedCount,
              changedSources: state.changedSources.map((s) => s.id),
              recentSettingChangesCount: state.recentSettingChanges.length,
              unmatchedChangelogCandidatesCount: state.unmatchedChangelogCandidates.length,
              errors: state.errors,
            },
            null,
            2
          )
        );
        if (state.errors.length > 0) process.exitCode = 1;
      })
      .catch((err) => {
        console.error(err);
        process.exitCode = 1;
      });
  } else {
    console.log(`Usage:
  node tools/sync-official-docs.mjs --check
  node tools/sync-official-docs.mjs --write
  node tools/sync-official-docs.mjs --serve [--port 4173] [--enable-write] [--config <path>]`);
  }
}
