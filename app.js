/**
 * Antigravity Settings Companion — Pixel-Faithful Native Settings Mirror
 * Zero external dependencies. Matches the native Antigravity Desktop Settings UI
 * with live ~/.gemini/config/config.json values, inline official guides, and 5 locales.
 */

const STORAGE_KEYS = {
  lang: 'agy_companion_lang',
  theme: 'agy_companion_theme',
  modes: 'agy_companion_modes',
  recipeChecks: 'agy_companion_recipe_checks',
  proxyUrl: 'agy_companion_proxy_url',
};

const SAFE_PATCH_SPECS = [
  {
    key: 'permissionPreset',
    itemId: 'general.permission_preset',
    type: 'enum-string',
    uiKind: 'select',
    options: [
      { value: 'AGENT_PERMISSION_PRESET_REQUEST_REVIEW', label: 'Request Review' },
      { value: 'AGENT_PERMISSION_PRESET_DEFAULT', label: 'Default' },
      { value: 'AGENT_PERMISSION_PRESET_AUTO', label: 'Auto' },
      { value: 'AGENT_PERMISSION_PRESET_TURBO', label: 'Turbo' },
    ],
    risk: 'high',
  },
  {
    key: 'queuedMessageDeliveryStrategy',
    itemId: 'general.queued_messages',
    type: 'enum-string',
    uiKind: 'segmented',
    options: [
      { value: 'MESSAGE_DELIVERY_STRATEGY_QUEUE', label: 'Queue' },
      { value: 'MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION', label: 'Send Immediately' },
    ],
    risk: 'safe',
  },
  {
    key: 'voiceName',
    itemId: 'general.voice_speaker',
    type: 'voice-name',
    presets: ['Tari', 'Fola', 'Arlo'],
    risk: 'safe',
  },
  {
    key: 'themeMode',
    itemId: 'appearance.theme',
    type: 'enum-string',
    uiKind: 'segmented',
    options: [
      { value: 'THEME_MODE_INHERIT', label: 'System' },
      { value: 'THEME_MODE_LIGHT', label: 'Light' },
      { value: 'THEME_MODE_DARK', label: 'Dark' },
    ],
    risk: 'safe',
  },
  {
    key: 'fontSize',
    itemId: 'appearance.font_size',
    type: 'enum-number',
    options: [12, 14, 16],
    risk: 'safe',
  },
  {
    key: 'conversationWidth',
    itemId: 'appearance.conversation_width',
    type: 'enum-string',
    uiKind: 'segmented',
    options: [
      { value: 'CONVERSATION_WIDTH_STANDARD', label: 'Standard' },
      { value: 'CONVERSATION_WIDTH_FILL', label: 'Fill' },
    ],
    risk: 'safe',
  },
  { key: 'contextUsageIndicatorEnabled', itemId: 'appearance.context_quota_indicator', type: 'boolean', risk: 'safe' },
  { key: 'screenReaderMode', itemId: 'appearance.screen_reader', type: 'boolean', risk: 'safe' },
  { key: 'useAiCredits', itemId: 'models.credit_overages', type: 'boolean', risk: 'caution' },
  { key: 'remoteControlEnabled', itemId: 'application.enable_remote_control', type: 'boolean', risk: 'caution' },
  { key: 'remoteControlHostname', itemId: 'application.device_name', type: 'hostname', risk: 'safe' },
  { key: 'enableSoundsForSpecialEvents', itemId: 'general.notifications', type: 'boolean', risk: 'safe' },
  { key: 'enableTerminalSandbox', itemId: 'general.legacy_sandbox_mode', type: 'boolean', risk: 'high' },
  {
    key: 'autoExecutionPolicy',
    itemId: 'general.legacy_terminal_execution',
    type: 'enum-string',
    uiKind: 'select',
    options: [
      { value: 'CASCADE_COMMANDS_AUTO_EXECUTION_OFF', label: 'Require Review' },
      { value: 'CASCADE_COMMANDS_AUTO_EXECUTION_SANDBOX', label: 'Proceed in Sandbox' },
      { value: 'CASCADE_COMMANDS_AUTO_EXECUTION_EAGER', label: 'Always Proceed' },
    ],
    risk: 'high',
  },
  {
    key: 'nonWorkspaceFileAccessPolicy',
    itemId: 'general.legacy_non_workspace_access',
    type: 'enum-string',
    uiKind: 'select',
    options: [
      { value: 'AGENT_SETTING_POLICY_DENY', label: 'Always Deny' },
      { value: 'AGENT_SETTING_POLICY_ASK', label: 'Always Ask' },
      { value: 'AGENT_SETTING_POLICY_ALLOW', label: 'Always Allow' },
    ],
    risk: 'high',
  },
];
const SAFE_PATCH_BY_KEY = new Map(SAFE_PATCH_SPECS.map((s) => [s.key, s]));

const READABLE_ENUMS = {
  AGENT_PERMISSION_PRESET_REQUEST_REVIEW: 'Request Review',
  AGENT_PERMISSION_PRESET_DEFAULT: 'Default',
  AGENT_PERMISSION_PRESET_AUTO: 'Auto',
  AGENT_PERMISSION_PRESET_TURBO: 'Turbo',
  MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION: 'Send Immediately',
  MESSAGE_DELIVERY_STRATEGY_QUEUE: 'Queue',
  CONVERSATION_WIDTH_FILL: 'Fill',
  CONVERSATION_WIDTH_STANDARD: 'Standard',
  THEME_MODE_INHERIT: 'System',
  THEME_MODE_LIGHT: 'Light',
  THEME_MODE_DARK: 'Dark',
};

const LAYOUT_CARD_COPY = {
  en: {
    kwTitle: 'Knowledge Work',
    kwDesc: 'Simplified interface for research, writing, and everyday tasks.',
    seTitle: 'Software Engineering',
    seDesc: 'Full interface for coding, developer tools, and managing agents.',
    permDesc: 'Configure what the agent can do in local and remote conversations.',
  },
  ja: {
    kwTitle: 'Knowledge Work',
    kwDesc: '調査・執筆・日常タスク向けのシンプルな画面。',
    seTitle: 'Software Engineering',
    seDesc: 'コーディング・開発ツール・エージェント管理向けのフル画面。',
    permDesc: 'ローカルおよびリモート会話でエージェントができる操作を設定します。',
  },
  'zh-CN': {
    kwTitle: 'Knowledge Work',
    kwDesc: '面向调研、写作和日常任务的精简界面。',
    seTitle: 'Software Engineering',
    seDesc: '面向编程、开发工具与代理管理的完整界面。',
    permDesc: '配置代理在本地和远程对话中可执行的操作。',
  },
  ko: {
    kwTitle: 'Knowledge Work',
    kwDesc: '리서치·글쓰기·일상 작업용 간결한 인터페이스.',
    seTitle: 'Software Engineering',
    seDesc: '코딩·개발자 도구·에이전트 관리를 위한 전체 인터페이스.',
    permDesc: '로컬 및 원격 대화에서 에이전트가 수행할 수 있는 작업을 설정합니다.',
  },
  es: {
    kwTitle: 'Knowledge Work',
    kwDesc: 'Interfaz simplificada para investigación, redacción y tareas diarias.',
    seTitle: 'Software Engineering',
    seDesc: 'Interfaz completa para programación, herramientas y gestión de agentes.',
    permDesc: 'Configura qué puede hacer el agente en conversaciones locales y remotas.',
  },
};

const state = {
  surfaceIndex: null,
  localeIndex: null,
  surface: null,
  recipes: null,
  syncState: null,
  baseLocale: null,
  activeLocaleData: null,
  localeCache: new Map(),

  langPref: localStorage.getItem(STORAGE_KEYS.lang) || 'system',
  resolvedLang: 'en',
  themePref: localStorage.getItem(STORAGE_KEYS.theme) || 'system',

  view: 'settings', // 'settings' | 'recipes' | 'config' | 'updates'
  activeTabId: 'general',
  expandedItemIds: new Set(),
  expandedAdvancedSections: new Set(),
  searchQuery: '',

  modes: {
    layout: 'software-engineering',
    account: 'personal',
    remoteAgents: 'disabled',
  },
  recipeChecks: {},
  proxyUrl: localStorage.getItem(STORAGE_KEYS.proxyUrl) || '',
  localSyncAvailable: false,
  canInspectConfig: false,
  canWriteConfig: false,
  csrfToken: null,
  inspectedConfig: null,
  selectedPatchKeys: {},
  patchValues: {
    permissionPreset: 'AGENT_PERMISSION_PRESET_DEFAULT',
    queuedMessageDeliveryStrategy: 'MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION',
    voiceName: 'Fola',
    themeMode: 'THEME_MODE_INHERIT',
    fontSize: 16,
    conversationWidth: 'CONVERSATION_WIDTH_FILL',
    contextUsageIndicatorEnabled: true,
    screenReaderMode: false,
    useAiCredits: false,
    remoteControlEnabled: true,
    remoteControlHostname: 'my-antigravity-mac',
    enableTerminalSandbox: true,
    enableSoundsForSpecialEvents: true,
    autoExecutionPolicy: 'CASCADE_COMMANDS_AUTO_EXECUTION_SANDBOX',
    nonWorkspaceFileAccessPolicy: 'AGENT_SETTING_POLICY_ASK',
  },
  lastApplyResult: null,
  isSyncing: false,
};

const els = {
  sidebar: document.getElementById('sidebar'),
  sidebarNav: document.getElementById('sidebarNav'),
  sidebarFooterNav: document.getElementById('sidebarFooterNav'),
  sidebarBackdrop: document.getElementById('sidebarBackdrop'),
  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  topCloseBtn: document.getElementById('topCloseBtn'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  langSelect: document.getElementById('langSelect'),
  themeCycleBtn: document.getElementById('themeCycleBtn'),
  openRecipesBtn: document.getElementById('openRecipesBtn'),
  openConfigBtn: document.getElementById('openConfigBtn'),
  openSyncBtn: document.getElementById('openSyncBtn'),
  syncDot: document.getElementById('syncDot'),
  versionMini: document.getElementById('versionMini'),
  viewHost: document.getElementById('viewHost'),
  draftTray: document.getElementById('draftTray'),
  toast: document.getElementById('toast'),
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return res.json();
}

function loadSavedJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2400);
}

/* ---------- Theme & Locale ---------- */
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  const effective = state.themePref === 'system' ? (darkMedia.matches ? 'dark' : 'light') : state.themePref;
  document.documentElement.dataset.theme = effective;
  const icon = state.themePref === 'dark' ? '🌙' : state.themePref === 'light' ? '☀' : '◐';
  els.themeCycleBtn.textContent = icon;
}

darkMedia.addEventListener('change', () => {
  if (state.themePref === 'system') applyTheme();
});

function resolveSystemLanguage(codes) {
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const l of langs) {
    const lower = l.toLowerCase();
    if (codes.includes(l)) return l;
    if (lower.startsWith('ja')) return 'ja';
    if (lower.startsWith('zh')) return 'zh-CN';
    if (lower.startsWith('ko')) return 'ko';
    if (lower.startsWith('es')) return 'es';
    if (lower.startsWith('en')) return 'en';
  }
  return 'en';
}

async function loadLocale(code) {
  if (state.localeCache.has(code)) return state.localeCache.get(code);
  const entry = state.localeIndex.locales.find((l) => l.code === code);
  if (!entry) return state.baseLocale;
  const data = await fetchJson(`./${entry.file}`);
  state.localeCache.set(code, data);
  return data;
}

function tUi(key, fallback = '') {
  return state.activeLocaleData?.ui?.[key] || state.baseLocale?.ui?.[key] || fallback || key;
}

function tScope(id, en) {
  return state.activeLocaleData?.scopes?.[id] || state.baseLocale?.scopes?.[id] || en;
}

function tTab(id, en) {
  return state.activeLocaleData?.tabs?.[id] || state.baseLocale?.tabs?.[id] || en;
}

function tSection(id, en) {
  return state.activeLocaleData?.sections?.[id] || state.baseLocale?.sections?.[id] || en;
}

function resolveItemCopy(item) {
  const localized = state.activeLocaleData?.items?.[item.id];
  if (localized?.title && localized?.summary) return { ...localized, untranslated: false };
  const base = state.baseLocale?.items?.[item.id];
  if (base) return { ...base, untranslated: state.resolvedLang !== 'en' };
  return { title: item.englishLabel, summary: item.englishPath, detail: '', guidance: '', keywords: [], untranslated: true };
}

/* ---------- Real Data Helpers ---------- */
function formatInspectedValue(val) {
  if (val === undefined || val === null) return null;
  if (typeof val === 'boolean') return val ? 'ON' : 'OFF';
  if (typeof val === 'number') return `${val}px`;
  if (typeof val === 'object' && val.redactedSummary) {
    const counts = Object.entries(val.ruleCounts || {})
      .map(([k, n]) => `${k}:${n}`)
      .join(', ');
    return counts ? `Rules (${counts})` : 'Rules (0)';
  }
  if (typeof val === 'string' && READABLE_ENUMS[val]) return READABLE_ENUMS[val];
  return String(val);
}

function getRealInfo(item) {
  const safeSpec = item.configKey ? SAFE_PATCH_BY_KEY.get(item.configKey) : null;
  const hasReal = Boolean(item.configKey && state.inspectedConfig?.inspectedValues && item.configKey in state.inspectedConfig.inspectedValues);
  const raw = hasReal ? state.inspectedConfig.inspectedValues[item.configKey] : undefined;
  const formatted = hasReal ? formatInspectedValue(raw) : null;
  const isDraft = Boolean(safeSpec && state.selectedPatchKeys[safeSpec.key] && (!hasReal || state.patchValues[safeSpec.key] !== raw));
  return { safeSpec, hasReal, raw, formatted, isDraft };
}

function normalizeMatch(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/\(default\)/g, '')
    .replace(/px$/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

function optionMatchesValue(optLabel, raw, formatted) {
  if (raw === undefined || raw === null) return false;
  const o = normalizeMatch(optLabel);
  if (!o) return false;
  if (typeof raw === 'boolean') return (raw && o === 'on') || (!raw && o === 'off');
  const f = normalizeMatch(formatted);
  const r = normalizeMatch(raw);
  return o === f || o === r || (f.length >= 3 && o.includes(f));
}

function getPendingChangedKeys() {
  const keys = [];
  for (const spec of SAFE_PATCH_SPECS) {
    if (!state.selectedPatchKeys[spec.key]) continue;
    const current = state.inspectedConfig?.inspectedValues?.[spec.key];
    if (current === undefined || current !== state.patchValues[spec.key]) keys.push(spec.key);
  }
  return keys;
}

function matchesVisibility(vis) {
  if (!vis) return true;
  if (vis.account && !vis.account.includes(state.modes.account)) return false;
  if (vis.layout && !vis.layout.includes(state.modes.layout)) return false;
  if (vis.remoteAgents && !vis.remoteAgents.includes(state.modes.remoteAgents)) return false;
  return true;
}

function getAllItemsFlat() {
  const list = [];
  for (const scope of state.surface.scopes) {
    for (const tab of scope.tabs) {
      for (const section of tab.sections) {
        for (const item of [...(section.items || []), ...(section.advancedItems || [])]) {
          list.push({ scope, tab, section, item });
        }
      }
    }
  }
  return list;
}

function getEffectivePath(item) {
  return state.modes.remoteAgents === 'enabled' && item.englishPathWhenRemote
    ? item.englishPathWhenRemote
    : item.englishPath;
}

/* ---------- Native Right-Side Control (Real Values First!) ---------- */
function isItemEditable(item) {
  return Boolean(item.configKey && SAFE_PATCH_BY_KEY.has(item.configKey));
}

function sectionHasEditableItem(sec) {
  const all = [...(sec.items || []), ...(sec.advancedItems || [])].filter((it) => matchesVisibility(it.visibility));
  return all.some((it) => isItemEditable(it));
}

function tabHasEditableItem(tab) {
  return (tab.sections || []).some((sec) => matchesVisibility(sec.visibility) && sectionHasEditableItem(sec));
}

function renderNativeControl(item) {
  const { safeSpec, hasReal, raw, formatted, isDraft } = getRealInfo(item);

  // 1. Live editable controls for all 15 config.json keys
  if (safeSpec) {
    const val = state.patchValues[safeSpec.key];
    if (safeSpec.type === 'boolean') {
      const on = Boolean(val);
      return `<button type="button" class="native-toggle" aria-pressed="${on}" data-mirror-toggle="${escapeHtml(safeSpec.key)}" data-stop-expand="true" aria-label="${escapeHtml(item.englishLabel)}"></button>`;
    }
    if (safeSpec.type === 'enum-number') {
      const curNum = Number(val);
      return `
        <div class="pill-seg" data-stop-expand="true">
          ${safeSpec.options
            .map((n) => {
              const isDraftOpt = isDraft && curNum === n;
              const isActive = !isDraft && curNum === n;
              const cls = isDraftOpt ? 'draft' : isActive ? 'active' : '';
              return `<button type="button" class="pill-seg-opt ${cls}" data-mirror-seg-key="${escapeHtml(safeSpec.key)}" data-mirror-seg-val="${n}" data-mirror-seg-type="number">${n}px</button>`;
            })
            .join('')}
        </div>
      `;
    }
    if (safeSpec.type === 'enum-string') {
      if (safeSpec.uiKind === 'segmented') {
        return `
          <div class="pill-seg" data-stop-expand="true">
            ${safeSpec.options
              .map((opt) => {
                const isDraftOpt = isDraft && val === opt.value;
                const isActive = !isDraft && val === opt.value;
                const cls = isDraftOpt ? 'draft' : isActive ? 'active' : '';
                return `<button type="button" class="pill-seg-opt ${cls}" data-mirror-seg-key="${escapeHtml(safeSpec.key)}" data-mirror-seg-val="${escapeHtml(opt.value)}" data-mirror-seg-type="string">${escapeHtml(opt.label)}</button>`;
              })
              .join('')}
          </div>
        `;
      }
      return `
        <select class="pill-select-native ${isDraft ? 'is-draft' : ''}" data-mirror-val="${escapeHtml(safeSpec.key)}" data-mirror-type="string" data-stop-expand="true" aria-label="${escapeHtml(item.englishLabel)}">
          ${safeSpec.options
            .map((opt) => `<option value="${escapeHtml(opt.value)}" ${val === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`)
            .join('')}
        </select>
      `;
    }
    if (safeSpec.type === 'voice-name') {
      const listId = `voice-list-${safeSpec.key}`;
      return `
        <input class="pill-text-input" style="width:130px;" type="text" list="${listId}" maxlength="32" value="${escapeHtml(val ?? '')}" data-mirror-val="${escapeHtml(safeSpec.key)}" data-mirror-type="string" data-stop-expand="true" aria-label="${escapeHtml(item.englishLabel)}" />
        <datalist id="${listId}">
          ${(safeSpec.presets || []).map((p) => `<option value="${escapeHtml(p)}"></option>`).join('')}
        </datalist>
      `;
    }
    if (safeSpec.type === 'hostname') {
      return `<input class="pill-text-input" type="text" maxlength="64" value="${escapeHtml(val ?? '')}" data-mirror-val="${escapeHtml(safeSpec.key)}" data-mirror-type="string" data-stop-expand="true" aria-label="${escapeHtml(item.englishLabel)}" />`;
    }
  }

  // 2. ReadOnly items: show real value if present, otherwise factual default (never fake interactive widgets)
  if (hasReal && formatted !== null) {
    return `<span class="pill-default-hint" style="color:var(--text-primary);border-color:var(--border-strong);">${escapeHtml(formatted)}</span>`;
  }
  const fallbackVal = (item.defaultEnglish || '—').split('(')[0].trim();
  return `<span class="pill-default-hint">${escapeHtml(tUi('labelDefault'))}: ${escapeHtml(fallbackVal.slice(0, 22))} ›</span>`;
}

function formatBilingualHtml(englishText, localizedText) {
  const en = String(englishText ?? '').trim();
  const loc = String(localizedText ?? '').trim();
  if (!loc || state.resolvedLang === 'en' || en.toLowerCase() === loc.toLowerCase()) {
    return `<span class="bi-en">${escapeHtml(en)}</span>`;
  }
  const open = state.resolvedLang === 'ja' || state.resolvedLang === 'zh-CN' ? '（' : ' (';
  const close = state.resolvedLang === 'ja' || state.resolvedLang === 'zh-CN' ? '）' : ')';
  return `<span class="bi-en">${escapeHtml(en)}</span><span class="bi-loc">${open}${escapeHtml(loc)}${close}</span>`;
}

function renderNativeRow(item, { showItemReadOnly = false } = {}) {
  const copy = resolveItemCopy(item);
  const pathStr = getEffectivePath(item);
  const { hasReal, raw, formatted, isDraft } = getRealInfo(item);
  const isExpanded = state.expandedItemIds.has(item.id);
  const editable = isItemEditable(item);

  const riskHtml =
    item.risk === 'high'
      ? `<span class="row-risk-dot high">● ${escapeHtml(tUi('riskHigh'))}</span>`
      : item.risk === 'caution'
        ? `<span class="row-risk-dot caution">● ${escapeHtml(tUi('riskCaution'))}</span>`
        : '';
  const roBadge = !editable && showItemReadOnly ? `<span class="readonly-pill">ReadOnly</span>` : '';

  const guidePanelHtml = isExpanded
    ? `
      <div class="row-guide-panel">
        ${
          (item.englishOptions || []).length > 0
            ? `<div class="guide-options-row">${item.englishOptions
                .map((opt) => {
                  const isLive = hasReal && optionMatchesValue(opt, raw, formatted);
                  return `<span class="guide-opt-chip ${isLive ? 'is-live' : ''}">${isLive ? '● ' : ''}${escapeHtml(opt)}</span>`;
                })
                .join('')}</div>`
            : ''
        }
        ${copy.detail ? `<p class="guide-detail">${escapeHtml(copy.detail)}</p>` : ''}
        ${copy.guidance ? `<div class="guide-rec"><strong>${escapeHtml(tUi('labelGuidance'))}:</strong> ${escapeHtml(copy.guidance)}</div>` : ''}
        <div class="guide-meta-foot">
          <div>
            <code class="path-code">${escapeHtml(pathStr)}</code>
            <span style="margin-left:8px;">${escapeHtml(tUi('labelDefault'))}: <code>${escapeHtml(item.defaultEnglish || '—')}</code></span>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <button type="button" class="btn-secondary" style="padding:3px 10px;font-size:11px;" data-copy-path="${escapeHtml(pathStr)}" data-stop-expand="true">${escapeHtml(tUi('labelCopyPath'))}</button>
            <a href="${escapeHtml(item.docUrl)}" target="_blank" rel="noopener noreferrer" data-stop-expand="true">${escapeHtml(tUi('labelOfficialDoc'))} ↗</a>
          </div>
        </div>
      </div>
    `
    : '';

  return `
    <div class="native-row-wrap" data-item-id="${escapeHtml(item.id)}">
      <div class="native-row ${isDraft ? 'has-draft' : ''}" data-toggle-guide="${escapeHtml(item.id)}">
        <div class="row-text">
          <div class="row-name-line">
            <span class="row-name">${formatBilingualHtml(item.englishLabel, copy.title)}</span>
            ${roBadge}
            ${riskHtml}
          </div>
          <div class="row-desc">${escapeHtml(copy.summary)}</div>
        </div>
        <div class="row-control">
          ${renderNativeControl(item)}
        </div>
      </div>
      ${guidePanelHtml}
    </div>
  `;
}

/* ---------- Interface Layout 2-Card Section (Exact Screenshot Match) ---------- */
function renderLayoutCardsSection(sec) {
  const loc = LAYOUT_CARD_COPY[state.resolvedLang] || LAYOUT_CARD_COPY.en;
  const isKW = state.modes.layout === 'knowledge-work';
  const item = sec.items[0];
  const copy = resolveItemCopy(item);
  const isExpanded = state.expandedItemIds.has(item.id);

  return `
    <section class="native-section">
      <h2 class="section-title">
        ${formatBilingualHtml(sec.englishLabel, tSection(sec.id, sec.englishLabel))}
        <span class="readonly-pill">ReadOnly</span>
      </h2>
      <div class="layout-cards-grid">
        <button type="button" class="layout-card ${isKW ? 'selected' : ''}" data-set-layout="knowledge-work">
          <svg class="layout-card-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="3" y="7" width="18" height="13" rx="2"/>
            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          <div class="layout-card-title">${escapeHtml(loc.kwTitle)}</div>
          <div class="layout-card-desc">${escapeHtml(loc.kwDesc)}</div>
        </button>

        <button type="button" class="layout-card ${!isKW ? 'selected' : ''}" data-set-layout="software-engineering">
          <svg class="layout-card-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
          </svg>
          <div class="layout-card-title">${escapeHtml(loc.seTitle)}</div>
          <div class="layout-card-desc">${escapeHtml(loc.seDesc)}</div>
        </button>
      </div>
      ${
        isExpanded
          ? `<div class="row-guide-panel" style="margin-top:8px;border-radius:10px;border:1px solid var(--border);"><p class="guide-detail">${escapeHtml(copy.detail)}</p><div class="guide-rec">${escapeHtml(copy.guidance)}</div></div>`
          : ''
      }
    </section>
  `;
}

/* ---------- Sidebar & Chrome ---------- */
function renderSidebar() {
  els.searchInput.placeholder = tUi('labelSearchShort', 'Search settings');
  els.clearSearchBtn.hidden = !state.searchQuery;
  els.versionMini.textContent = state.syncState?.detectedAppVersion || state.surface.baselineVersion;
  els.syncDot.classList.toggle('static-mode', !state.localSyncAvailable);
  els.openRecipesBtn.textContent = tUi('navRecipes');
  els.openConfigBtn.textContent = tUi('navConfig');

  els.openRecipesBtn.classList.toggle('active', state.view === 'recipes');
  els.openConfigBtn.classList.toggle('active', state.view === 'config');
  els.openSyncBtn.classList.toggle('active', state.view === 'updates');

  els.langSelect.innerHTML = [
    `<option value="system" ${state.langPref === 'system' ? 'selected' : ''}>🌐 Auto (${escapeHtml(state.resolvedLang)})</option>`,
    ...state.localeIndex.locales.map(
      (loc) => `<option value="${escapeHtml(loc.code)}" ${state.langPref === loc.code ? 'selected' : ''}>${escapeHtml(loc.nativeName)}</option>`
    ),
  ].join('');

  const mainScopes = state.surface.scopes.filter((s) => s.id !== 'footer');
  const footerScope = state.surface.scopes.find((s) => s.id === 'footer');

  els.sidebarNav.innerHTML = mainScopes
    .map((scope) => {
      const itemsHtml = scope.tabs
        .map((tab) => {
          const active = state.view === 'settings' && !state.searchQuery && state.activeTabId === tab.id;
          const locName = tTab(tab.id, tab.englishLabel);
          return `
            <button type="button" class="nav-item-btn ${active ? 'active' : ''}" data-tab-id="${escapeHtml(tab.id)}" title="${escapeHtml(tab.englishLabel)}">
              <span>${formatBilingualHtml(tab.englishLabel, locName)}</span>
            </button>
          `;
        })
        .join('');
      return `
        <div>
          <div class="nav-section-label">${formatBilingualHtml(scope.englishLabel, tScope(scope.id, scope.englishLabel))}</div>
          ${itemsHtml}
        </div>
      `;
    })
    .join('');

  if (footerScope) {
    els.sidebarFooterNav.innerHTML = footerScope.tabs
      .map((tab) => {
        const active = state.view === 'settings' && !state.searchQuery && state.activeTabId === tab.id;
        const locName = tTab(tab.id, tab.englishLabel);
        const isAcc = tab.id === 'account';
        return `
          <button type="button" class="nav-item-btn ${active ? 'active' : ''}" data-tab-id="${escapeHtml(tab.id)}">
            <span class="${isAcc ? 'nav-account-row' : ''}">
              ${
                isAcc
                  ? `<span class="account-avatar"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20c1.5-3 4.5-4.5 7-4.5s5.5 1.5 7 4.5"/></svg></span>`
                  : ''
              }
              <span>${formatBilingualHtml(tab.englishLabel, locName)}</span>
            </span>
          </button>
        `;
      })
      .join('');
  }
}

/* ---------- Main Views ---------- */
function renderSettingsView() {
  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    const hits = getAllItemsFlat().filter(({ tab, section, item }) => {
      if (!matchesVisibility(section.visibility) || !matchesVisibility(item.visibility)) return false;
      const copy = resolveItemCopy(item);
      const real = getRealInfo(item);
      const hay = [
        item.englishLabel,
        item.configKey || '',
        getEffectivePath(item),
        ...(item.englishOptions || []),
        ...(item.matchKeywords || []),
        real.formatted || '',
        tab.englishLabel,
        copy.title,
        copy.summary,
        copy.detail,
        copy.guidance,
        ...(copy.keywords || []),
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    els.viewHost.innerHTML = `
      <header class="page-header">
        <h1>${escapeHtml(tUi('labelSearchShort'))}</h1>
        <p class="page-subtitle">${hits.length} ${escapeHtml(tUi('labelItemsCount'))}</p>
      </header>
      ${
        hits.length === 0
          ? `<div class="secondary-card"><p class="page-subtitle">${escapeHtml(tUi('labelNoResults'))}</p></div>`
          : `<div class="native-group">${hits.map(({ item }) => renderNativeRow(item)).join('')}</div>`
      }
    `;
    return;
  }

  let currentTab = null;
  for (const s of state.surface.scopes) {
    const found = s.tabs.find((t) => t.id === state.activeTabId);
    if (found) {
      currentTab = found;
      break;
    }
  }
  if (!currentTab) return;

  const locCopy = LAYOUT_CARD_COPY[state.resolvedLang] || LAYOUT_CARD_COPY.en;
  const tabTitle = tTab(currentTab.id, currentTab.englishLabel);
  const tabIsEditable = tabHasEditableItem(currentTab);
  const tabSubtitle =
    currentTab.id === 'general' ? tUi('labelGeneralSubtitle') : tUi('labelClickForGuide');

  const sectionsHtml = currentTab.sections
    .filter((sec) => matchesVisibility(sec.visibility))
    .map((sec) => {
      if (sec.renderStyle === 'layout-cards') {
        return renderLayoutCardsSection(sec);
      }

      const visibleItems = (sec.items || []).filter((it) => matchesVisibility(it.visibility));
      const advItems = (sec.advancedItems || []).filter((it) => matchesVisibility(it.visibility));
      if (visibleItems.length === 0 && advItems.length === 0) return '';

      const secEditable = sectionHasEditableItem(sec);
      const advOpen = state.expandedAdvancedSections.has(sec.id);
      const secDesc = sec.id === 'global-permissions-sec' ? locCopy.permDesc : '';
      const learnMore = sec.docUrl
        ? ` <a href="${escapeHtml(sec.docUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tUi('labelLearnMore', 'Learn more.'))}</a>`
        : '';

      return `
        <section class="native-section">
          <h2 class="section-title">
            ${formatBilingualHtml(sec.englishLabel, tSection(sec.id, sec.englishLabel))}
            ${tabIsEditable && !secEditable ? `<span class="readonly-pill">ReadOnly</span>` : ''}
          </h2>
          ${secDesc || sec.docUrl ? `<p class="section-desc">${escapeHtml(secDesc)}${learnMore}</p>` : ''}
          <div class="native-group">
            ${visibleItems.map((it) => renderNativeRow(it, { showItemReadOnly: secEditable })).join('')}
            ${
              advItems.length > 0
                ? `
                <div class="native-row-wrap">
                  <button type="button" class="advanced-row-btn" data-toggle-adv="${escapeHtml(sec.id)}">
                    <span>${formatBilingualHtml('Advanced', tUi('labelAdvancedRow', 'Advanced'))}</span>
                    <span>${advOpen ? '⌄' : '›'}</span>
                  </button>
                  ${advOpen ? advItems.map((it) => renderNativeRow(it, { showItemReadOnly: secEditable })).join('') : ''}
                </div>
              `
                : ''
            }
          </div>
        </section>
      `;
    })
    .join('');

  els.viewHost.innerHTML = `
    ${renderWebDemoNotice()}
    <header class="page-header">
      <div class="page-title-row">
        <h1>${formatBilingualHtml(currentTab.englishLabel, tabTitle)}</h1>
        ${!tabIsEditable ? `<span class="readonly-pill">ReadOnly</span>` : ''}
      </div>
      <p class="page-subtitle">${escapeHtml(tabSubtitle)}</p>
    </header>
    ${sectionsHtml}
  `;
}

function renderWebDemoNotice() {
  if (state.localSyncAvailable) return '';
  return `
    <div class="web-demo-banner" role="note">
      <span class="web-demo-pill">${escapeHtml(tUi('labelWebDemoBadge', 'Web Demo (Read-Only)'))}</span>
      <span>${escapeHtml(tUi('labelWebDemoBanner'))}</span>
      <a href="https://github.com/mlabo-org/antigravity-settings-companion#quick-start" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    </div>
  `;
}

function renderRecipesView() {
  const flatItems = new Map(getAllItemsFlat().map((e) => [e.item.id, e]));
  const cards = state.recipes.recipes
    .map((rec) => {
      const locRec = state.activeLocaleData?.recipes?.[rec.id] || state.baseLocale?.recipes?.[rec.id];
      const steps = rec.steps
        .map((step, idx) => {
          const key = `${rec.id}:${idx}`;
          const checked = Boolean(state.recipeChecks[key]);
          const found = flatItems.get(step.itemId);
          const real = found ? getRealInfo(found.item) : null;
          return `
            <div class="recipe-step-row ${checked ? 'checked' : ''}">
              <input type="checkbox" data-recipe-check="${escapeHtml(key)}" ${checked ? 'checked' : ''} />
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:13px;">${escapeHtml(found ? found.item.englishLabel : step.itemId)} ${real?.hasReal ? `<span class="row-en">(${escapeHtml(real.formatted)})</span>` : ''}</strong>
                  ${found ? `<button type="button" class="btn-secondary" style="padding:2px 9px;font-size:11px;" data-jump-item="${escapeHtml(step.itemId)}" data-jump-tab="${escapeHtml(found.tab.id)}">${escapeHtml(tUi('labelJumpToSetting'))}</button>` : ''}
                </div>
                <div class="path-code">${escapeHtml(found ? getEffectivePath(found.item) : '')} → ${escapeHtml(step.recommendedEnglish)}</div>
                <div style="font-size:12.5px;color:var(--text-secondary);margin-top:3px;">${escapeHtml(locRec?.steps?.[idx] || '')}</div>
              </div>
            </div>
          `;
        })
        .join('');
      return `
        <article class="secondary-card">
          <h3>${escapeHtml(locRec?.title || rec.id)}</h3>
          <p class="page-subtitle" style="margin-bottom:10px;">${escapeHtml(locRec?.summary || '')}</p>
          ${steps}
        </article>
      `;
    })
    .join('');

  els.viewHost.innerHTML = `
    <header class="page-header">
      <h1>${escapeHtml(tUi('navRecipes'))}</h1>
      <p class="page-subtitle">${escapeHtml(tUi('unofficialNotice'))}</p>
    </header>
    ${cards}
  `;
}

function buildSelectedPatchObject() {
  const patch = {};
  for (const spec of SAFE_PATCH_SPECS) {
    if (!state.selectedPatchKeys[spec.key]) continue;
    patch[spec.key] = state.patchValues[spec.key];
  }
  return patch;
}

function renderConfigView() {
  const flatById = new Map(getAllItemsFlat().map((x) => [x.item.id, x]));
  const inspected = state.inspectedConfig;
  const patch = buildSelectedPatchObject();
  const keys = Object.keys(patch);
  const cliCmd = keys.length > 0 ? `node tools/apply-config-patch.mjs --patch '${JSON.stringify(patch).replace(/'/g, "'\\''")}' --apply` : '';

  const diffRows = keys
    .map((k) => {
      const before = inspected?.inspectedValues?.[k];
      return `<div class="path-code" style="padding:4px 0;">userSettings.${escapeHtml(k)}: ${escapeHtml(JSON.stringify(before ?? null))} → <strong style="color:var(--text-primary);">${escapeHtml(JSON.stringify(patch[k]))}</strong></div>`;
    })
    .join('');

  els.viewHost.innerHTML = `
    ${renderWebDemoNotice()}
    <header class="page-header">
      <h1>${escapeHtml(tUi('labelConfigTitle'))}</h1>
      <p class="page-subtitle">${escapeHtml(tUi('labelConfigSubtitle'))}</p>
    </header>

    <section class="secondary-card">
      <div class="actions-row" style="margin-top:0;">
        ${state.canInspectConfig ? `<button type="button" class="btn-primary" id="loadLocalConfigBtn">${escapeHtml(tUi('labelLoadLocalConfig'))}</button>` : ''}
        <label class="btn-secondary" style="display:inline-flex;align-items:center;cursor:pointer;">
          <span>${escapeHtml(tUi('labelUploadConfigFile'))}</span>
          <input type="file" id="uploadConfigFileInput" accept=".json,application/json" hidden />
        </label>
      </div>
      ${
        inspected
          ? `<div class="stats-row"><div class="stat-tile"><div class="stat-tile-label">${escapeHtml(tUi('labelConfigLoaded'))}</div><div class="stat-tile-val" style="font-size:11.5px;">${escapeHtml(inspected.sourceLabel)}</div></div><div class="stat-tile"><div class="stat-tile-label">${escapeHtml(tUi('labelDetectedKeysCount'))}</div><div class="stat-tile-val">${inspected.totalUserSettingKeys}</div></div></div>`
          : `<p class="page-subtitle" style="margin-top:10px;">${escapeHtml(tUi('labelConfigNotLoaded'))}</p>`
      }
    </section>

    <section class="secondary-card">
      <h3>${escapeHtml(tUi('labelSafeApplyTitle'))}</h3>
      <p class="page-subtitle">${escapeHtml(tUi('labelSafeApplyNote'))}</p>
      <p class="path-code" style="margin:6px 0 12px;">${escapeHtml(state.canWriteConfig ? tUi('labelWriteEnabledNote') : tUi('labelWriteLockedNote'))}</p>

      ${
        keys.length > 0
          ? `
          <div style="margin:0 0 14px;padding:12px 14px;border-radius:10px;border:1px solid var(--accent);background:var(--bg-detail);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
              <div class="row-name">${escapeHtml(tUi('labelDiffPreview'))}</div>
              <div class="actions-row" style="margin-top:0;">
                <button type="button" class="btn-secondary" id="copyCliCmdBtn" data-cli-cmd="${escapeHtml(cliCmd)}">${escapeHtml(tUi('labelCopyCliCmd'))}</button>
                ${state.canWriteConfig ? `<button type="button" class="btn-primary" id="applySelectedPatchBtn">${escapeHtml(tUi('labelApplyNow'))}</button>` : ''}
              </div>
            </div>
            ${diffRows}
            <pre class="cli-pre">${escapeHtml(cliCmd)}</pre>
            <p class="path-code" style="margin:8px 0 0;">${escapeHtml(tUi('labelRestartHint'))}</p>
          </div>
        `
          : ''
      }
      ${state.lastApplyResult ? `<div class="guide-rec" style="margin:0 0 12px;">${escapeHtml(state.lastApplyResult.message)}</div>` : ''}

      <div class="native-group">
        ${SAFE_PATCH_SPECS.map((spec) => {
          const found = flatById.get(spec.itemId);
          const copy = found ? resolveItemCopy(found.item) : { title: spec.key };
          const checked = Boolean(state.selectedPatchKeys[spec.key]);
          const val = state.patchValues[spec.key];
          let ctrl = '';
          if (spec.type === 'boolean') {
            ctrl = `<button type="button" class="native-toggle" aria-pressed="${Boolean(val)}" data-mirror-toggle="${escapeHtml(spec.key)}"></button>`;
          } else if (spec.type === 'enum-number') {
            ctrl = `<div class="pill-seg">${spec.options.map((n) => `<button type="button" class="pill-seg-opt ${Number(val) === n ? 'active' : ''}" data-mirror-seg-key="${escapeHtml(spec.key)}" data-mirror-seg-val="${n}" data-mirror-seg-type="number">${n}px</button>`).join('')}</div>`;
          } else if (spec.type === 'enum-string') {
            ctrl = `<select class="pill-select-native" data-mirror-val="${escapeHtml(spec.key)}" data-mirror-type="string">${spec.options.map((o) => `<option value="${escapeHtml(o.value)}" ${val === o.value ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}</select>`;
          } else {
            ctrl = `<input class="pill-text-input" type="text" value="${escapeHtml(val ?? '')}" data-mirror-val="${escapeHtml(spec.key)}" data-mirror-type="string" />`;
          }
          return `
            <div class="native-row-wrap">
              <div class="native-row ${checked ? 'has-draft' : ''}" style="cursor:default;">
                <label style="display:flex;align-items:center;gap:10px;cursor:pointer;">
                  <input type="checkbox" data-patch-check="${escapeHtml(spec.key)}" ${checked ? 'checked' : ''} />
                  <div>
                    <div class="row-name">${found ? formatBilingualHtml(found.item.englishLabel, copy.title) : escapeHtml(spec.key)}</div>
                    <div class="path-code">${escapeHtml(spec.key)}</div>
                  </div>
                </label>
                <div class="row-control">${ctrl}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderUpdatesView() {
  const sync = state.syncState || {};
  const sources = Object.values(sync.sources || {});
  const changes = sync.recentSettingChanges || [];
  const lastSyncedStr = sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleString(state.resolvedLang) : '—';

  els.viewHost.innerHTML = `
    <header class="page-header">
      <h1>${escapeHtml(tUi('labelSyncModalTitle'))}</h1>
      <p class="page-subtitle">${escapeHtml(state.localSyncAvailable ? tUi('labelSyncLocalReady') : tUi('labelSyncStaticNote'))}</p>
    </header>

    <section class="secondary-card">
      <div class="stats-row" style="margin-top:0;">
        <div class="stat-tile"><div class="stat-tile-label">${escapeHtml(tUi('labelDetectedVersion'))}</div><div class="stat-tile-val">${escapeHtml(sync.detectedAppVersion || state.surface.baselineVersion)}</div></div>
        <div class="stat-tile"><div class="stat-tile-label">${escapeHtml(tUi('labelLastSynced'))}</div><div class="stat-tile-val" style="font-size:11.5px;">${escapeHtml(lastSyncedStr)}</div></div>
        <div class="stat-tile"><div class="stat-tile-label">${escapeHtml(tUi('labelSourcesTracked'))}</div><div class="stat-tile-val">${sync.succeededSources ?? sources.length} / ${sync.totalSources ?? sources.length}</div></div>
      </div>
      <div class="actions-row">
        ${state.localSyncAvailable ? `<button type="button" class="btn-primary" id="runLocalSyncBtn" ${state.isSyncing ? 'disabled' : ''}>${escapeHtml(state.isSyncing ? tUi('labelSyncing') : tUi('labelSyncNow'))}</button>` : ''}
        <button type="button" class="btn-secondary" id="reloadSnapshotBtn">${escapeHtml(tUi('labelReloadBundle'))}</button>
      </div>
      <div class="actions-row">
        <input class="proxy-input" id="proxyUrlInput" type="url" value="${escapeHtml(state.proxyUrl)}" placeholder="${escapeHtml(tUi('labelProxyUrl'))}" />
        <button type="button" class="btn-secondary" id="saveProxyBtn">${escapeHtml(tUi('labelSaveProxy'))}</button>
        <button type="button" class="btn-secondary" id="fetchViaProxyBtn" ${state.isSyncing ? 'disabled' : ''}>${escapeHtml(tUi('labelTestProxy'))}</button>
      </div>
    </section>

    <section class="native-section">
      <h2 class="section-title">${escapeHtml(tUi('labelChangelogFeed'))} (${changes.length})</h2>
      <div class="native-group">
        ${changes
          .map(
            (c) => `
          <div class="native-row-wrap">
            <div class="native-row" style="cursor:default;">
              <div class="row-text">
                <div class="row-name-line">
                  <span class="row-name">${escapeHtml(c.version)}</span>
                  <span class="row-en">${escapeHtml(c.pathHint)}</span>
                </div>
                <div class="row-desc">${escapeHtml(c.summary)}</div>
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderDraftTray() {
  const pending = getPendingChangedKeys();
  if (pending.length === 0 || state.view === 'config') {
    els.draftTray.hidden = true;
    return;
  }
  els.draftTray.innerHTML = `
    <span style="font-size:12.5px;font-weight:600;">${pending.length} ${escapeHtml(tUi('labelItemsCount'))}</span>
    <span class="path-code">${escapeHtml(pending.map((k) => `${k}=${JSON.stringify(state.patchValues[k])}`).join(', '))}</span>
    <button type="button" class="btn-secondary" id="trayResetBtn">${escapeHtml(tUi('clearSearch'))}</button>
    <button type="button" class="btn-primary" id="trayReviewBtn">${escapeHtml(tUi('labelPreviewDiff'))} →</button>
  `;
  els.draftTray.hidden = false;
}

function renderAll() {
  document.documentElement.lang = state.resolvedLang;
  document.title = tUi('appTitle');
  renderSidebar();
  if (state.view === 'settings') renderSettingsView();
  else if (state.view === 'recipes') renderRecipesView();
  else if (state.view === 'config') renderConfigView();
  else renderUpdatesView();
  renderDraftTray();
}

/* ---------- Server & File Actions ---------- */
function hydratePatchDefaultsFromInspected(vals) {
  for (const spec of SAFE_PATCH_SPECS) {
    if (vals && spec.key in vals) state.patchValues[spec.key] = vals[spec.key];
  }
}

async function probeLocalSyncServer() {
  try {
    const res = await fetch('./api/status', { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    if (json?.canSyncDirect) {
      state.localSyncAvailable = true;
      state.canInspectConfig = Boolean(json.canInspectConfig);
      state.canWriteConfig = Boolean(json.canWriteConfig);
      state.csrfToken = json.csrfToken || null;
      if (json.syncState) state.syncState = json.syncState;
    }
  } catch {
    state.localSyncAvailable = false;
  }
}

async function loadLocalConfigFromServer(silent = false) {
  try {
    const res = await fetch('./api/config/inspect', { cache: 'no-store' });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
    state.inspectedConfig = {
      sourceLabel: json.configPath || '~/.gemini/config/config.json',
      totalUserSettingKeys: json.totalUserSettingKeys,
      userSettingKeys: json.userSettingKeys,
      inspectedValues: json.inspectedValues,
    };
    hydratePatchDefaultsFromInspected(json.inspectedValues);
    if (!silent) {
      showToast(`${tUi('labelConfigLoaded')} (${json.totalUserSettingKeys})`);
      renderAll();
    }
  } catch (err) {
    if (!silent) showToast(`Inspect failed: ${err.message}`);
  }
}

function parseUploadedConfigFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}'));
      const us = parsed.userSettings && typeof parsed.userSettings === 'object' ? parsed.userSettings : {};
      const inspectedValues = {};
      for (const [k, v] of Object.entries(us)) {
        if (k === 'globalPermissionGrants' && v && typeof v === 'object') {
          const ruleCounts = {};
          for (const b of ['deny', 'ask', 'allow']) {
            if (Array.isArray(v[b])) ruleCounts[b] = v[b].length;
          }
          inspectedValues[k] = { redactedSummary: true, ruleCounts };
        } else if (typeof v === 'boolean' || typeof v === 'number' || (typeof v === 'string' && v.length <= 80)) {
          inspectedValues[k] = v;
        }
      }
      state.inspectedConfig = {
        sourceLabel: file.name,
        totalUserSettingKeys: Object.keys(us).length,
        userSettingKeys: Object.keys(us).sort(),
        inspectedValues,
      };
      hydratePatchDefaultsFromInspected(inspectedValues);
      showToast(`${tUi('labelConfigLoaded')}: ${file.name}`);
      renderAll();
    } catch (err) {
      showToast(`Invalid JSON: ${err.message}`);
    }
  };
  reader.readAsText(file);
}

async function triggerLocalSync() {
  state.isSyncing = true;
  renderAll();
  try {
    const res = await fetch('./api/sync', { method: 'POST' });
    const json = await res.json();
    if (!res.ok || !json.syncState) throw new Error(json.error || `HTTP ${res.status}`);
    state.syncState = json.syncState;
    showToast(`${json.syncState.detectedAppVersion || ''} (${json.syncState.succeededSources}/${json.syncState.totalSources})`);
  } catch (err) {
    showToast(`Sync failed: ${err.message}`);
  } finally {
    state.isSyncing = false;
    renderAll();
  }
}

async function triggerProxyFetch() {
  const prefix = state.proxyUrl.trim();
  if (!prefix) return showToast('Set a CORS proxy prefix first.');
  state.isSyncing = true;
  renderAll();
  try {
    const res = await fetch(prefix + encodeURIComponent('https://antigravity.google/docs/changelog.md'), { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const md = await res.text();
    const m = md.match(/^###\s+\[?(v\d+\.\d+\.\d+)\]?/m);
    state.syncState = { ...(state.syncState || {}), detectedAppVersion: m ? m[1] : state.syncState?.detectedAppVersion, lastSyncedAt: new Date().toISOString() };
    showToast(`Proxy OK: ${state.syncState.detectedAppVersion || 'synced'}`);
  } catch (err) {
    showToast(`Proxy failed: ${err.message}`);
  } finally {
    state.isSyncing = false;
    renderAll();
  }
}

async function applySelectedPatchToLocalServer() {
  const patch = buildSelectedPatchObject();
  if (Object.keys(patch).length === 0) return;
  try {
    const res = await fetch('./api/config/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Companion-Token': state.csrfToken || '' },
      body: JSON.stringify({ patch }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error((json.errors && json.errors.join('; ')) || json.error || `HTTP ${res.status}`);
    state.lastApplyResult = { ok: true, message: json.backupPath ? `${json.note} Backup: ${json.backupPath}` : json.note || 'Applied.' };
    state.selectedPatchKeys = {};
    await loadLocalConfigFromServer(false);
  } catch (err) {
    state.lastApplyResult = { ok: false, message: err.message };
    showToast(`Apply failed: ${err.message}`);
    renderAll();
  }
}

/* ---------- Events ---------- */
function closeSidebar() {
  els.sidebar.classList.remove('open');
  els.sidebarBackdrop.classList.remove('open');
}

function bindEvents() {
  els.mobileMenuBtn.addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    els.sidebarBackdrop.classList.toggle('open');
  });
  els.sidebarBackdrop.addEventListener('click', closeSidebar);

  els.topCloseBtn.addEventListener('click', () => {
    if (state.view !== 'settings' || state.searchQuery) {
      state.view = 'settings';
      state.searchQuery = '';
      els.searchInput.value = '';
      renderAll();
    } else {
      state.expandedItemIds.clear();
      renderAll();
    }
  });

  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    state.view = 'settings';
    renderAll();
  });

  els.clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    els.searchInput.value = '';
    renderAll();
  });

  els.langSelect.addEventListener('change', async () => {
    state.langPref = els.langSelect.value;
    localStorage.setItem(STORAGE_KEYS.lang, state.langPref);
    const codes = state.localeIndex.locales.map((l) => l.code);
    state.resolvedLang = state.langPref === 'system' ? resolveSystemLanguage(codes) : state.langPref;
    state.activeLocaleData = await loadLocale(state.resolvedLang);
    renderAll();
  });

  els.themeCycleBtn.addEventListener('click', () => {
    const order = ['system', 'dark', 'light'];
    state.themePref = order[(order.indexOf(state.themePref) + 1) % order.length];
    localStorage.setItem(STORAGE_KEYS.theme, state.themePref);
    applyTheme();
  });

  for (const btn of [els.openRecipesBtn, els.openConfigBtn, els.openSyncBtn]) {
    btn.addEventListener('click', () => {
      state.view = state.view === btn.dataset.view ? 'settings' : btn.dataset.view;
      closeSidebar();
      renderAll();
    });
  }

  const handleNavClick = (e) => {
    const btn = e.target.closest('button[data-tab-id]');
    if (!btn) return;
    state.view = 'settings';
    state.activeTabId = btn.dataset.tabId;
    state.searchQuery = '';
    els.searchInput.value = '';
    closeSidebar();
    renderAll();
  };
  els.sidebarNav.addEventListener('click', handleNavClick);
  els.sidebarFooterNav.addEventListener('click', handleNavClick);

  els.viewHost.addEventListener('click', async (e) => {
    const layoutBtn = e.target.closest('button[data-set-layout]');
    if (layoutBtn) {
      state.modes.layout = layoutBtn.dataset.setLayout;
      localStorage.setItem(STORAGE_KEYS.modes, JSON.stringify(state.modes));
      renderAll();
      return;
    }

    const toggleBtn = e.target.closest('button[data-mirror-toggle]');
    if (toggleBtn) {
      const key = toggleBtn.dataset.mirrorToggle;
      state.patchValues[key] = !Boolean(state.patchValues[key]);
      state.selectedPatchKeys[key] = true;
      renderAll();
      return;
    }

    const segBtn = e.target.closest('button[data-mirror-seg-key]');
    if (segBtn) {
      const key = segBtn.dataset.mirrorSegKey;
      const segType = segBtn.dataset.mirrorSegType || 'number';
      state.patchValues[key] = segType === 'number' ? Number(segBtn.dataset.mirrorSegVal) : segBtn.dataset.mirrorSegVal;
      state.selectedPatchKeys[key] = true;
      renderAll();
      return;
    }

    const advBtn = e.target.closest('button[data-toggle-adv]');
    if (advBtn) {
      const id = advBtn.dataset.toggleAdv;
      if (state.expandedAdvancedSections.has(id)) state.expandedAdvancedSections.delete(id);
      else state.expandedAdvancedSections.add(id);
      renderSettingsView();
      return;
    }

    const copyBtn = e.target.closest('button[data-copy-path]');
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyPath);
        showToast(`${tUi('labelCopied')}: ${copyBtn.dataset.copyPath}`);
      } catch {
        showToast(copyBtn.dataset.copyPath);
      }
      return;
    }

    const jumpBtn = e.target.closest('button[data-jump-item]');
    if (jumpBtn) {
      state.view = 'settings';
      state.activeTabId = jumpBtn.dataset.jumpTab;
      state.searchQuery = '';
      els.searchInput.value = '';
      state.expandedItemIds.add(jumpBtn.dataset.jumpItem);
      renderAll();
      return;
    }

    if (e.target.closest('#runLocalSyncBtn')) return triggerLocalSync();
    if (e.target.closest('#reloadSnapshotBtn')) {
      state.syncState = await fetchJson('./data/sync-state.json');
      renderAll();
      showToast(`${tUi('labelLastSynced')}: ${state.syncState.detectedAppVersion || ''}`);
      return;
    }
    if (e.target.closest('#saveProxyBtn')) {
      const inp = document.getElementById('proxyUrlInput');
      state.proxyUrl = inp ? inp.value.trim() : '';
      localStorage.setItem(STORAGE_KEYS.proxyUrl, state.proxyUrl);
      showToast(tUi('labelSaveProxy'));
      return;
    }
    if (e.target.closest('#fetchViaProxyBtn')) {
      const inp = document.getElementById('proxyUrlInput');
      if (inp) {
        state.proxyUrl = inp.value.trim();
        localStorage.setItem(STORAGE_KEYS.proxyUrl, state.proxyUrl);
      }
      return triggerProxyFetch();
    }
    if (e.target.closest('#loadLocalConfigBtn')) return loadLocalConfigFromServer(false);
    const copyCli = e.target.closest('#copyCliCmdBtn');
    if (copyCli) {
      try {
        await navigator.clipboard.writeText(copyCli.dataset.cliCmd || '');
        showToast(tUi('labelCopied'));
      } catch {
        showToast(copyCli.dataset.cliCmd || '');
      }
      return;
    }
    if (e.target.closest('#applySelectedPatchBtn')) return applySelectedPatchToLocalServer();

    if (!e.target.closest('[data-stop-expand="true"]')) {
      const row = e.target.closest('[data-toggle-guide]');
      if (row) {
        const id = row.dataset.toggleGuide;
        if (state.expandedItemIds.has(id)) state.expandedItemIds.delete(id);
        else state.expandedItemIds.add(id);
        renderSettingsView();
      }
    }
  });

  els.viewHost.addEventListener('change', (e) => {
    const mirrorVal = e.target.closest('[data-mirror-val]');
    if (mirrorVal) {
      const key = mirrorVal.dataset.mirrorVal;
      state.patchValues[key] = mirrorVal.dataset.mirrorType === 'number' ? Number(mirrorVal.value) : mirrorVal.value.trim();
      state.selectedPatchKeys[key] = true;
      renderAll();
      return;
    }
    const cb = e.target.closest('input[data-recipe-check]');
    if (cb) {
      state.recipeChecks[cb.dataset.recipeCheck] = cb.checked;
      localStorage.setItem(STORAGE_KEYS.recipeChecks, JSON.stringify(state.recipeChecks));
      cb.closest('.recipe-step-row')?.classList.toggle('checked', cb.checked);
      return;
    }
    const fileInput = e.target.closest('#uploadConfigFileInput');
    if (fileInput?.files?.[0]) return parseUploadedConfigFile(fileInput.files[0]);

    const patchCheck = e.target.closest('input[data-patch-check]');
    if (patchCheck) {
      state.selectedPatchKeys[patchCheck.dataset.patchCheck] = patchCheck.checked;
      renderConfigView();
    }
  });

  els.draftTray.addEventListener('click', (e) => {
    if (e.target.closest('#trayReviewBtn')) {
      state.view = 'config';
      renderAll();
      document.getElementById('mainPane')?.scrollTo(0, 0);
      return;
    }
    if (e.target.closest('#trayResetBtn')) {
      state.selectedPatchKeys = {};
      if (state.inspectedConfig?.inspectedValues) hydratePatchDefaultsFromInspected(state.inspectedConfig.inspectedValues);
      renderAll();
    }
  });
}

async function init() {
  state.modes = loadSavedJson(STORAGE_KEYS.modes, state.modes);
  state.recipeChecks = loadSavedJson(STORAGE_KEYS.recipeChecks, {});
  applyTheme();

  const [surfaceIndex, localeIndex, syncState] = await Promise.all([
    fetchJson('./data/surfaces/index.json'),
    fetchJson('./data/locales/index.json'),
    fetchJson('./data/sync-state.json'),
  ]);
  state.surfaceIndex = surfaceIndex;
  state.localeIndex = localeIndex;
  state.syncState = syncState;

  const defaultSurfaceMeta = surfaceIndex.surfaces.find((s) => s.id === surfaceIndex.defaultSurfaceId) || surfaceIndex.surfaces[0];
  const [surface, recipes, baseLocale] = await Promise.all([
    fetchJson(`./${defaultSurfaceMeta.file}`),
    fetchJson(`./${defaultSurfaceMeta.recipesFile}`),
    fetchJson('./data/locales/en.json'),
  ]);

  state.surface = surface;
  state.recipes = recipes;
  state.baseLocale = baseLocale;
  state.localeCache.set('en', baseLocale);

  const codes = localeIndex.locales.map((l) => l.code);
  state.resolvedLang = state.langPref === 'system' ? resolveSystemLanguage(codes) : state.langPref;
  state.activeLocaleData = await loadLocale(state.resolvedLang);

  await probeLocalSyncServer();
  if (state.canInspectConfig) await loadLocalConfigFromServer(true);
  bindEvents();
  renderAll();

  if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init().catch((err) => {
  els.viewHost.innerHTML = `<div class="secondary-card"><h3>Error</h3><pre>${escapeHtml(err.message)}</pre></div>`;
});
