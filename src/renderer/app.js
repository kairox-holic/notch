(() => {
  'use strict';

  const api = window.notch;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rootStyle = document.documentElement.style;

  const WIN_W = 760;
  const DEFAULT_ACCENT = [122, 162, 255];
  const STORE_KEY = 'notch.state.v1';
  const VIZ_COUNT = 28;
  const CLIP_MAX = 12;
  const TAB_KEYS = ['media', 'shelf', 'tools', 'camera'];
  const CARD_KEYS = ['notes', 'clipboard', 'agenda', 'weather', 'system'];
  const PREF_RANGES = {
    radius: [10, 28], idleW: [180, 240], idleH: [30, 36], openW: [600, 704], openH: [380, 560]
  };
  const SURFACES = {
    midnight: { top: '#0c0d12', bottom: '#060709', pop: '#13151b', glassTop: 'rgba(40, 46, 70, 0.64)', glassBottom: 'rgba(13, 15, 24, 0.78)' },
    graphite: { top: '#17191f', bottom: '#0a0b0e', pop: '#1a1d23', glassTop: 'rgba(58, 62, 74, 0.62)', glassBottom: 'rgba(18, 20, 26, 0.78)' },
    ocean: { top: '#0a1b28', bottom: '#050c13', pop: '#0f202c', glassTop: 'rgba(24, 68, 96, 0.62)', glassBottom: 'rgba(7, 22, 34, 0.78)' },
    plum: { top: '#1b0f21', bottom: '#0b060e', pop: '#1d1322', glassTop: 'rgba(68, 32, 82, 0.62)', glassBottom: 'rgba(22, 10, 28, 0.78)' }
  };
  const AI_PRESETS = {
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
    groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
    gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash' },
    ollama: { baseUrl: 'http://localhost:11434/v1', model: 'llama3.2' },
    custom: { baseUrl: '', model: '' }
  };
  const DEFAULT_PREFS = {
    accentFromArt: true,
    accentColor: '#7aa2ff',
    surface: 'midnight',
    radius: 18,
    animations: true,
    idleW: 208,
    idleH: 32,
    openW: 664,
    openH: 452,
    tabs: { media: true, shelf: true, tools: true, camera: true },
    cards: { notes: true, clipboard: true, agenda: true, weather: true, system: true },
    showEyes: true,
    showClock: true,
    showCoverInIdle: true,
    showVisualizer: true,
    vizStyle: 'bars',
    onlineCovers: true,
    syncedLyrics: true,
    gameMode: true,
    theme: 'dark'
  };

  // ---------------------------------------------------------------- icons

  const ICONS = {
    media: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    shelf: '<rect x="3" y="4" width="18" height="4" rx="1.5"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    shelfBig: '<rect x="3" y="4" width="18" height="4" rx="1.5"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M12 11v5m0 0l-2.2-2.2M12 16l2.2-2.2"/>',
    tools: '<path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
    camera: '<rect x="2.5" y="6" width="13.5" height="12" rx="3"/><path d="M16 10.4l5.5-2.8v8.8L16 13.6z"/>',
    play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/>',
    prev: '<path d="M6 5v14" stroke-width="2.2"/><path d="M19 5.6v12.8L9 12z" fill="currentColor" stroke="none"/>',
    next: '<path d="M18 5v14" stroke-width="2.2"/><path d="M5 5.6v12.8L15 12z" fill="currentColor" stroke="none"/>',
    pin: '<path d="M8.5 3.5h7l-1 6 3.5 3.5v1.5H6V13l3.5-3.5-1-6z"/><path d="M12 14.5V21"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    record: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19.5h14"/>',
    battery: '<rect x="2.5" y="7.5" width="16.5" height="9" rx="2.5"/><path d="M22 10.5v3"/><rect x="5" y="10" width="7" height="4" rx="1" fill="currentColor" stroke="none"/>',
    bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z" fill="currentColor" stroke="none"/>',
    cpu: '<rect x="7" y="7" width="10" height="10" rx="2.2"/><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/><rect x="10.5" y="10.5" width="3" height="3" rx=".8" fill="currentColor" stroke="none"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7M10 11v5.5M14 11v5.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.2"/><circle cx="12" cy="16.2" r="1" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2"/><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><circle cx="8.5" cy="14.5" r="1" fill="currentColor" stroke="none"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="3"/><rect x="9" y="2.8" width="6" height="3.4" rx="1.5" fill="currentColor" stroke="none"/><path d="M9 11h6M9 15h4"/>',
    note: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8.8L14.3 20H6.5A2.5 2.5 0 0 1 4 17.5v-12z"/><path d="M20 14.3h-4.2a1.5 1.5 0 0 0-1.5 1.5V20"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4l2 2.5h7A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10z"/>',
    file: '<path d="M6.5 3.5h7l5 5V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 6.5 3.5z"/><path d="M13 3.5v5h5"/>',
    text: '<path d="M5 6h14M12 6v13M8.5 19h7"/>',
    archive: '<rect x="3" y="4" width="18" height="4.5" rx="1.5"/><path d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5"/><path d="M10 12h4M10 15.5h4"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M10 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V14"/>',
    flip: '<path d="M12 3v18M7 8L3.5 12 7 16M17 8l3.5 4-3.5 4"/>',
    shield: '<path d="M12 3l7.5 3v6c0 4.5-3.2 7.6-7.5 9-4.3-1.4-7.5-4.5-7.5-9V6L12 3z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
    power: '<path d="M12 3v9"/><path d="M7 6.2a8 8 0 1 0 10 0"/>',
    drag: '<path d="M9 11V6a1.5 1.5 0 0 1 3 0v4M12 10V5a1.5 1.5 0 0 1 3 0v5M15 10V7a1.5 1.5 0 0 1 3 0v6c0 3.6-2.4 6-6 6h-1c-2.2 0-3.5-.7-4.8-2.6L4 13.2a1.5 1.5 0 0 1 2.4-1.8L9 14"/>',
    sparkle: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    cloud: '<path d="M6.5 17.5h11a3.75 3.75 0 0 0 .5-7.47A5.25 5.25 0 0 0 7.6 8.3 4.6 4.6 0 0 0 6.5 17.5z"/>',
    cloudSun: '<circle cx="7.5" cy="7" r="2.6"/><path d="M7.5 2.2v1.4M2.7 7h1.4M4.1 3.6l1 1M10.9 3.6l-1 1"/><path d="M10.5 19h6a3.4 3.4 0 0 0 .4-6.78A4.8 4.8 0 0 0 8 12.2 3.8 3.8 0 0 0 10.5 19z"/>',
    rain: '<path d="M6.5 14.5h11a3.75 3.75 0 0 0 .5-7.47A5.25 5.25 0 0 0 7.6 5.3 4.6 4.6 0 0 0 6.5 14.5z"/><path d="M8.5 17.5l-.7 2M12 17.5l-.7 2M15.5 17.5l-.7 2"/>',
    snow: '<path d="M6.5 14.5h11a3.75 3.75 0 0 0 .5-7.47A5.25 5.25 0 0 0 7.6 5.3 4.6 4.6 0 0 0 6.5 14.5z"/><path d="M8.5 17.5v3M7.2 18.3l2.6 1.4M9.8 18.3l-2.6 1.4M15.5 17.5v3M14.2 18.3l2.6 1.4M16.8 18.3l-2.6 1.4"/>',
    storm: '<path d="M6.5 14.5h11a3.75 3.75 0 0 0 .5-7.47A5.25 5.25 0 0 0 7.6 5.3 4.6 4.6 0 0 0 6.5 14.5z"/><path d="M12.5 14l-2 3.5h2.6l-1.6 3.5"/>',
    fog: '<path d="M6.5 13.5h11a3.75 3.75 0 0 0 .5-7.47A5.25 5.25 0 0 0 7.6 4.3 4.6 4.6 0 0 0 6.5 13.5z"/><path d="M5 17h14M7 20h10"/>',
    hand: '<path d="M8.5 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-1V6a1.5 1.5 0 0 1 3 0v7.5c0 3.8-2.4 6.5-6 6.5-2.4 0-3.8-.8-5.2-2.8L4 13.7a1.5 1.5 0 0 1 2.4-1.8L8.5 14"/>',
    send: '<path d="M4.5 11.5L20 4l-7 16-2.2-6.4L4.5 11.5z"/>'
  };

  function iconSvg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function hydrateIcons(root = document) {
    $$('[data-icon]', root).forEach((span) => {
      const name = span.dataset.icon;
      if (span.dataset.iconName === name) return;
      span.innerHTML = iconSvg(name);
      span.dataset.iconName = name;
    });
  }

  function setIcon(span, name, pop = false) {
    if (!span || span.dataset.iconName === name) return;
    span.innerHTML = iconSvg(name);
    span.dataset.iconName = name;
    if (pop) {
      span.classList.remove('pop');
      void span.getBoundingClientRect();
      span.classList.add('pop');
    }
  }

  // ---------------------------------------------------------------- small utilities

  const pad2 = (n) => String(n).padStart(2, '0');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function parseHexColor(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function dateKey(d = new Date()) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function nowMinutes(d = new Date()) {
    return d.getHours() * 60 + d.getMinutes();
  }

  function fmtMs(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
  }

  function fmtCountdown(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
  }

  function fmtElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(s) : pad2(m) + ':' + pad2(s);
  }

  function fmtBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b <= 0) return '0 KB';
    if (b < 1024) return b + ' B';
    const kb = b / 1024;
    if (kb < 1024) return (kb < 10 ? kb.toFixed(1) : Math.round(kb)) + ' KB';
    const mb = kb / 1024;
    if (mb < 1024) return (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + ' MB';
    return (mb / 1024).toFixed(2) + ' GB';
  }

  function fmtClock(ms) {
    return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function relTime(ts, now = Date.now()) {
    const sec = Math.max(0, Math.floor((now - ts) / 1000));
    if (sec < 10) return 'just now';
    if (sec < 60) return sec + 's ago';
    const min = Math.floor(sec / 60);
    if (min < 60) return min + 'm ago';
    const hr = Math.floor(min / 60);
    if (hr < 24) return hr + 'h ago';
    return Math.floor(hr / 24) + 'd ago';
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    if (s === 0) {
      const v = Math.round(l * 255);
      return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [
      Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      Math.round(hue2rgb(p, q, h) * 255),
      Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
    ];
  }

  // ---------------------------------------------------------------- state

  function blankMedia() {
    return {
      hasSession: false, title: '', artist: '', album: '', app: 'Media', playing: false,
      positionMs: 0, durationMs: 0, canPlayPause: false, canNext: false, canPrev: false, canSeek: false
    };
  }

  function readSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch {
      return {};
    }
  }

  function normalizePrefs(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const p = {
      accentFromArt: src.accentFromArt !== false,
      accentColor: /^#[0-9a-f]{6}$/i.test(String(src.accentColor || '')) ? String(src.accentColor).toLowerCase() : DEFAULT_PREFS.accentColor,
      surface: SURFACES[src.surface] ? src.surface : DEFAULT_PREFS.surface,
      animations: src.animations !== false,
      showEyes: src.showEyes !== false,
      showClock: src.showClock !== false,
      showCoverInIdle: src.showCoverInIdle !== false,
      showVisualizer: src.showVisualizer !== false,
      vizStyle: src.vizStyle === 'dots' ? 'dots' : 'bars',
      onlineCovers: src.onlineCovers !== false,
      syncedLyrics: src.syncedLyrics !== false,
      gameMode: src.gameMode !== false,
      theme: ['dark', 'light', 'system'].includes(src.theme) ? src.theme : 'dark',
      tabs: {},
      cards: {}
    };
    for (const key of Object.keys(PREF_RANGES)) {
      const [lo, hi] = PREF_RANGES[key];
      const n = Number(src[key]);
      p[key] = Number.isFinite(n) ? clamp(Math.round(n), lo, hi) : DEFAULT_PREFS[key];
    }
    for (const key of TAB_KEYS) p.tabs[key] = !(src.tabs && src.tabs[key] === false);
    if (!TAB_KEYS.some((key) => p.tabs[key])) p.tabs.media = true;
    for (const key of CARD_KEYS) p.cards[key] = !(src.cards && src.cards[key] === false);
    return p;
  }

  function normalizeAi(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const provider = AI_PRESETS[src.provider] ? src.provider : 'openai';
    const preset = AI_PRESETS[provider];
    const text = (v, max) => String(v == null ? '' : v).slice(0, max);
    const messages = Array.isArray(src.messages) ? src.messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .slice(-40)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) })) : [];
    return {
      provider,
      baseUrl: text(src.baseUrl, 300) || preset.baseUrl,
      model: text(src.model, 120) || preset.model,
      apiKey: text(src.apiKey, 300),
      messages
    };
  }

  const saved = readSaved();
  const savedPrefs = normalizePrefs(saved.prefs);
  const savedAi = normalizeAi(saved.ai);
  const savedWeatherCity = typeof saved.weatherCity === 'string' ? saved.weatherCity.slice(0, 80) : '';
  const savedPreset = [25, 50, 5].includes(Number(saved.focusPreset)) ? Number(saved.focusPreset) : 25;

  const S = {
    expanded: false,
    activeTab: 'media',
    pinMode: 0,
    cursorInside: false,
    dragActive: false,
    dragDepth: 0,
    textDragGuard: false,
    leaveTimer: null,
    focusOpen: false,
    settingsOpen: false,
    aiOpen: false,
    handsOpen: false,
    prefs: savedPrefs,
    ai: { ...savedAi, pending: false },
    gesture: { active: false, starting: false, state: 'off', message: '', hand: false, pinching: false, landmarks: [] },

    helperOk: false,
    statsSeeded: false,
    stats: { cpu: 0, ram: 0, battery: -1, charging: false },
    cpuHistory: new Array(32).fill(0),
    highCpuSince: 0,

    media: blankMedia(),
    mediaAt: performance.now(),
    currentArtKey: null,
    artToken: 0,
    artDataUrl: null,
    artSource: null,
    coverReqSeq: 0,
    lyrics: { key: '', lines: [], plain: '', loading: false, idx: -2, shown: '' },
    seekDrag: false,
    seekMs: 0,

    audioLevels: new Array(8).fill(0),
    audioAt: 0,

    focus: {
      presetMin: savedPreset,
      remainingMs: savedPreset * 60000,
      endsAt: 0,
      running: false,
      done: false
    },

    shelf: [],
    zipBusy: false,

    clipboard: [],
    lastClipSig: '',
    clipBusy: false,

    notes: typeof saved.notes === 'string' ? saved.notes : '',
    notesTimer: null,

    agenda: [],
    agendaOpen: false,

    downloads: [],

    weather: { city: savedWeatherCity, data: null, error: '', loading: false, at: 0, seq: 0 },
    fullscreen: { active: false, app: '' },
    gameHidden: false,

    camera: { on: false, starting: false, mirror: true },

    recording: {
      active: false, starting: false, finalizing: false,
      startedAt: 0, stream: null, recorder: null, chunks: []
    }
  };

  // agenda: keep only valid events for today or later
  (function loadAgenda() {
    const today = dateKey();
    const arr = Array.isArray(saved.agenda) ? saved.agenda : [];
    S.agenda = arr.filter((e) => e && typeof e.title === 'string' && typeof e.date === 'string' &&
      e.date >= today && Number.isInteger(e.minutes) && e.minutes >= 0 && e.minutes <= 1439)
      .map((e) => ({
        id: String(e.id || uid()),
        title: String(e.title).slice(0, 60),
        date: e.date,
        minutes: e.minutes,
        createdAt: Number(e.createdAt) || Date.now()
      }));
  })();

  // ---------------------------------------------------------------- DOM references

  const el = {
    notch: $('#notch'),
    idleLeft: $('#idleLeft'),
    idleRight: $('#idleRight'),
    expandedView: $('#expandedView'),
    tabs: $$('.tab'),
    panels: $$('.panel'),
    sysPill: $('#sysPill'),
    focusPill: $('#focusPill'),
    focusPillText: $('#focusPillText'),
    recBtn: $('#recBtn'),
    recBtnText: $('#recBtnText'),
    recIcon: $('#recIcon'),
    pinBtn: $('#pinBtn'),
    settingsBtn: $('#settingsBtn'),

    artImg: $('#artImg'),
    artFallback: $('#artFallback'),
    sourceName: $('#sourceName'),
    playState: $('#playState'),
    trackTitle: $('#trackTitle'),
    trackArtist: $('#trackArtist'),
    trackAlbum: $('#trackAlbum'),
    lyricLine: $('#lyricLine'),
    progress: $('#progress'),
    progressTrack: $('#progressTrack'),
    progressFill: $('#progressFill'),
    progressThumb: $('#progressThumb'),
    timeCur: $('#timeCur'),
    timeDur: $('#timeDur'),
    prevBtn: $('#prevBtn'),
    nextBtn: $('#nextBtn'),
    playBtn: $('#playBtn'),
    playIcon: $('#playIcon'),
    viz: $('#viz'),

    shelfZone: $('#shelfZone'),
    shelfGrid: $('#shelfGrid'),
    shelfCount: $('#shelfCount'),
    shelfZipBtn: $('#shelfZipBtn'),
    shelfZipText: $('#shelfZipText'),
    shelfClearBtn: $('#shelfClearBtn'),

    notesInput: $('#notesInput'),
    notesState: $('#notesState'),
    clipList: $('#clipList'),
    clipClearBtn: $('#clipClearBtn'),
    agendaDateSmall: $('#agendaDateSmall'),
    agendaBody: $('#agendaBody'),
    agendaForm: $('#agendaForm'),
    agendaTitle: $('#agendaTitle'),
    agendaTime: $('#agendaTime'),
    agendaAddBtn: $('#agendaAddBtn'),
    agendaAddIcon: $('#agendaAddIcon'),
    sparkLine: $('#sparkLine'),
    sparkFill: $('#sparkFill'),
    cpuBar: $('#cpuBar'),
    ramBar: $('#ramBar'),
    cpuVal: $('#cpuVal'),
    ramVal: $('#ramVal'),
    battVal: $('#battVal'),
    battNote: $('#battNote'),
    sysLive: $('#sysLive'),

    cameraStage: $('#cameraStage'),
    cameraVideo: $('#cameraVideo'),
    cameraOff: $('#cameraOff'),
    cameraOffTitle: $('#cameraOffTitle'),
    cameraOffSub: $('#cameraOffSub'),
    camLive: $('#camLive'),
    camMirrorBtn: $('#camMirrorBtn'),
    camToggleBtn: $('#camToggleBtn'),

    focusPop: $('#focusPop'),
    focusTime: $('#focusTime'),
    focusSub: $('#focusSub'),
    focusToggle: $('#focusToggle'),
    focusReset: $('#focusReset'),
    focusClose: $('#focusClose'),
    focusPresets: $('#focusPresets'),
    settingsPop: $('#settingsPop'),
    settingsClose: $('#settingsClose'),
    autostartToggle: $('#autostartToggle'),
    quitBtn: $('#quitBtn'),
    prefsResetBtn: $('#prefsResetBtn'),
    prefAccentFromArt: $('#prefAccentFromArt'),
    prefAccentColor: $('#prefAccentColor'),
    prefSurface: $('#prefSurface'),
    prefRadius: $('#prefRadius'),
    prefAnimations: $('#prefAnimations'),
    radiusVal: $('#radiusVal'),
    prefIdleW: $('#prefIdleW'),
    prefIdleH: $('#prefIdleH'),
    prefOpenW: $('#prefOpenW'),
    prefOpenH: $('#prefOpenH'),
    idleWVal: $('#idleWVal'),
    idleHVal: $('#idleHVal'),
    openWVal: $('#openWVal'),
    openHVal: $('#openHVal'),
    prefTabs: $$('#prefTabs input'),
    prefCards: $$('#prefCards input'),
    prefTheme: $('#prefTheme'),
    prefGameMode: $('#prefGameMode'),
    prefShowEyes: $('#prefShowEyes'),
    prefShowViz: $('#prefShowViz'),
    prefVizStyle: $('#prefVizStyle'),
    prefOnlineCovers: $('#prefOnlineCovers'),
    prefSyncedLyrics: $('#prefSyncedLyrics'),
    aiBtn: $('#aiBtn'),
    handsBtn: $('#handsBtn'),
    aiPop: $('#aiPop'),
    aiMessages: $('#aiMessages'),
    aiForm: $('#aiForm'),
    aiInput: $('#aiInput'),
    aiSendBtn: $('#aiSendBtn'),
    aiClose: $('#aiClose'),
    aiClearBtn: $('#aiClearBtn'),
    aiSettingsBtn: $('#aiSettingsBtn'),
    aiModelChip: $('#aiModelChip'),
    aiProvider: $('#aiProvider'),
    aiBaseUrl: $('#aiBaseUrl'),
    aiModel: $('#aiModel'),
    aiKey: $('#aiKey'),
    aiTestBtn: $('#aiTestBtn'),
    aiTestResult: $('#aiTestResult'),
    aiSettingsSection: $('#aiSettingsSection'),
    handsPop: $('#handsPop'),
    handsClose: $('#handsClose'),
    handsCanvas: $('#handsCanvas'),
    handsDot: $('#handsDot'),
    handsStatus: $('#handsStatus'),
    handsPinch: $('#handsPinch'),
    handsToggleBtn: $('#handsToggleBtn'),
    accentPicker: $('#accentPicker'),
    swatches: $$('#accentPicker .swatch'),
    notesCard: $('.notes-card'),
    clipCard: $('.clip-card'),
    agendaCard: $('.agenda-card'),
    weatherCard: $('#weatherCard'),
    weatherIcon: $('#weatherIcon'),
    weatherTemp: $('#weatherTemp'),
    weatherCity: $('#weatherCity'),
    weatherDesc: $('#weatherDesc'),
    weatherHL: $('#weatherHL'),
    weatherCityInput: $('#weatherCityInput'),
    weatherStatus: $('#weatherStatus'),
    weatherRefreshBtn: $('#weatherRefreshBtn'),
    weatherSettingsSection: $('#weatherSettingsSection'),
    statsCard: $('.stats-card'),
    toolsRight: $('.tools-right'),
    toolsEmpty: $('#toolsEmpty'),

    toast: $('#toast'),
    toastIcon: $('#toastIcon'),
    toastText: $('#toastText'),
    toastAction: $('#toastAction'),
    dropOverlay: $('#dropOverlay')
  };

  const cache = {
    idleLeftKey: '', idleRightKey: '', idleRightMode: '',
    pinActive: null, pinTitle: '',
    sysKey: '', recOn: null, recText: '',
    focusLabel: '', focusCls: '', minuteKey: '',
    lastRatio: -1, lastCurSec: -1, lastDurSec: -1,
    toastTimer: null, toastActionFn: null
  };

  // ---------------------------------------------------------------- toast

  function hideToastNow() {
    clearTimeout(cache.toastTimer);
    cache.toastTimer = null;
    cache.toastActionFn = null;
    el.toast.hidden = true;
    el.toastAction.hidden = true;
  }

  function showToast(text, opts = {}) {
    const { icon = 'check', type = '', action = null, duration = 3200 } = opts;
    clearTimeout(cache.toastTimer);
    el.toastText.textContent = text;
    el.toastIcon.innerHTML = iconSvg(icon);
    el.toastIcon.dataset.iconName = icon;
    el.toast.className = 'toast' + (type ? ' ' + type : '');
    el.toastAction.hidden = !action;
    el.toastAction.textContent = action ? (action.label || 'Show') : '';
    cache.toastActionFn = action ? action.onClick : null;
    el.toast.hidden = false;
    el.toast.style.animation = 'none';
    void el.toast.offsetWidth;
    el.toast.style.animation = '';
    cache.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
      el.toastAction.hidden = true;
      cache.toastActionFn = null;
      cache.toastTimer = null;
    }, duration);
  }

  // ---------------------------------------------------------------- accent + artwork

  let accentCur = DEFAULT_ACCENT.slice();
  let accentTarget = DEFAULT_ACCENT.slice();
  let accentDirty = false;

  function userAccent() {
    return parseHexColor(S.prefs.accentColor) || DEFAULT_ACCENT;
  }

  function resetAccent() {
    setAccentTarget(S.prefs.accentFromArt ? DEFAULT_ACCENT : userAccent());
  }

  function applyAccent() {
    const r = Math.round(accentCur[0]);
    const g = Math.round(accentCur[1]);
    const b = Math.round(accentCur[2]);
    rootStyle.setProperty('--accent-rgb', r + ', ' + g + ', ' + b);
    rootStyle.setProperty('--accent', 'rgb(' + r + ', ' + g + ', ' + b + ')');
  }

  function setAccentTarget(rgb) {
    if (!Array.isArray(rgb) || rgb.length < 3) return;
    if (rgb[0] === accentTarget[0] && rgb[1] === accentTarget[1] && rgb[2] === accentTarget[2]) return;
    accentTarget = [rgb[0], rgb[1], rgb[2]];
    accentDirty = true;
    requestFrame();
  }

  function stepAccent() {
    if (!accentDirty) return;
    let done = true;
    for (let i = 0; i < 3; i++) {
      const d = accentTarget[i] - accentCur[i];
      if (Math.abs(d) > 0.6) {
        accentCur[i] += d * 0.085;
        done = false;
      } else {
        accentCur[i] = accentTarget[i];
      }
    }
    applyAccent();
    if (done) accentDirty = false;
  }

  function extractAccent(img) {
    if (!S.prefs.accentFromArt) return;
    try {
      const c = document.createElement('canvas');
      c.width = 24; c.height = 24;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, wsum = 0;
      for (let i = 0; i < d.length; i += 4) {
        const R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255;
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
        const sat = mx > 0 ? (mx - mn) / mx : 0;
        const wt = (0.2 + sat * 1.8) * (0.3 + mx * 0.7);
        r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; wsum += wt;
      }
      if (!wsum) { setAccentTarget(DEFAULT_ACCENT); return; }
      r /= wsum; g /= wsum; b /= wsum;
      const hsl = rgbToHsl(r, g, b);
      if (hsl[1] < 0.14) { setAccentTarget(DEFAULT_ACCENT); return; }
      setAccentTarget(hslToRgb(hsl[0], Math.max(hsl[1], 0.62), clamp(hsl[2], 0.58, 0.7)));
    } catch {
      setAccentTarget(DEFAULT_ACCENT);
    }
  }

  function setArt(dataUrl, source) {
    const token = ++S.artToken;
    el.artImg.hidden = true;
    el.artFallback.hidden = false;
    const probe = new Image();
    probe.onload = () => {
      if (token !== S.artToken) return;
      S.artDataUrl = dataUrl;
      S.artSource = source || null;
      el.artImg.src = dataUrl;
      el.artImg.hidden = false;
      el.artFallback.hidden = true;
      el.artImg.style.animation = 'none';
      void el.artImg.offsetWidth;
      el.artImg.style.animation = '';
      extractAccent(probe);
      syncIdleArt();
    };
    probe.onerror = () => {
      if (token !== S.artToken) return;
      S.artDataUrl = null;
      S.artSource = null;
      el.artImg.hidden = true;
      el.artFallback.hidden = false;
      resetAccent();
      syncIdleArt();
    };
    probe.src = dataUrl;
  }

  function clearArt() {
    S.artToken++;
    S.coverReqSeq++;
    S.artDataUrl = null;
    S.artSource = null;
    el.artImg.hidden = true;
    el.artImg.removeAttribute('src');
    el.artFallback.hidden = false;
    syncIdleArt();
  }

  function syncIdleArt() {
    if (S.artDataUrl && S.prefs.showCoverInIdle) {
      if (idleArtEl.getAttribute('src') !== S.artDataUrl) idleArtEl.src = S.artDataUrl;
      idleArtEl.hidden = false;
    } else {
      idleArtEl.hidden = true;
      idleArtEl.removeAttribute('src');
    }
  }

  function requestCoverArt(key) {
    if (!api.fetchCover || !S.media.title || !S.prefs.onlineCovers) return;
    const m = S.media;
    const seq = ++S.coverReqSeq;
    api.fetchCover({ title: m.title, artist: m.artist, album: m.album })
      .then((res) => {
        if (seq !== S.coverReqSeq || S.currentArtKey !== key) return;
        if (res && res.ok && res.dataUrl && S.artSource !== 'session') setArt(res.dataUrl, 'cover');
      })
      .catch(() => {});
  }

  // ---------------------------------------------------------------- game mode

  function applyGameMode() {
    const hide = !!(S.prefs.gameMode && S.fullscreen.active);
    if (hide === S.gameHidden) return;
    S.gameHidden = hide;
    if (hide) {
      closePopovers();
      if (S.expanded) collapseNow();
      clearTimeout(S.leaveTimer);
      S.leaveTimer = null;
      S.cursorInside = false;
      stopCamera();
      if (S.gesture.active || S.gesture.starting || S.gesture.state === 'loading') stopHands();
    }
    api.setGameHidden(hide);
  }

  function onFullscreen(msg) {
    if (!msg) return;
    S.fullscreen.active = !!msg.active;
    S.fullscreen.app = msg.app ? String(msg.app) : '';
    applyGameMode();
  }

  // ---------------------------------------------------------------- weather

  function weatherInfo(code) {
    const c = Number(code);
    if (c === 0) return { label: 'Clear sky', icon: 'sun', cls: 'sun' };
    if (c === 1) return { label: 'Mainly clear', icon: 'sun', cls: 'sun' };
    if (c === 2) return { label: 'Partly cloudy', icon: 'cloudSun', cls: 'cloudSun' };
    if (c === 3) return { label: 'Overcast', icon: 'cloud', cls: 'cloud' };
    if (c === 45 || c === 48) return { label: 'Fog', icon: 'fog', cls: 'fog' };
    if (c >= 51 && c <= 57) return { label: 'Drizzle', icon: 'rain', cls: 'rain' };
    if (c >= 61 && c <= 67) return { label: 'Rain', icon: 'rain', cls: 'rain' };
    if (c >= 71 && c <= 77) return { label: 'Snow', icon: 'snow', cls: 'snow' };
    if (c >= 80 && c <= 82) return { label: 'Rain showers', icon: 'rain', cls: 'rain' };
    if (c === 85 || c === 86) return { label: 'Snow showers', icon: 'snow', cls: 'snow' };
    if (c >= 95) return { label: 'Thunderstorm', icon: 'storm', cls: 'storm' };
    return { label: 'Weather', icon: 'cloudSun', cls: 'cloud' };
  }

  function renderWeather() {
    const w = S.weather;
    if (!el.weatherCard) return;
    el.weatherCard.classList.toggle('loading', !!w.loading);
    const info = w.data ? weatherInfo(w.data.code) : null;
    setIcon(el.weatherIcon, info ? info.icon : 'cloudSun');
    el.weatherIcon.className = 'weather-icon' + (info ? ' ' + info.cls : '');
    if (!w.city.trim()) {
      el.weatherTemp.textContent = '--°';
      el.weatherCity.textContent = 'Set your city';
      el.weatherDesc.textContent = 'Click to choose in Settings';
      el.weatherHL.textContent = '';
      return;
    }
    if (w.data) {
      const d = w.data;
      el.weatherTemp.textContent = d.temp + '°';
      el.weatherCity.textContent = d.city;
      const bits = [info.label];
      if (d.feels != null && d.feels !== d.temp) bits.push('Feels ' + d.feels + '°');
      el.weatherDesc.textContent = bits.join(' · ');
      const hl = [];
      if (d.hi != null) hl.push('H ' + d.hi + '°');
      if (d.lo != null) hl.push('L ' + d.lo + '°');
      el.weatherHL.innerHTML = hl.map(esc).join('<br>');
      return;
    }
    el.weatherTemp.textContent = '--°';
    el.weatherCity.textContent = w.loading ? 'Loading…' : w.city;
    el.weatherDesc.textContent = w.error ? w.error : (w.loading ? 'Fetching weather' : '');
    el.weatherHL.textContent = '';
  }

  function syncWeatherSettings() {
    if (!el.weatherCityInput) return;
    if (document.activeElement !== el.weatherCityInput) el.weatherCityInput.value = S.weather.city || '';
    const w = S.weather;
    el.weatherStatus.className = 'setting-ok' + (w.error ? ' error' : '');
    if (!w.city.trim()) el.weatherStatus.textContent = 'Set a city to show weather.';
    else if (w.loading) el.weatherStatus.textContent = 'Loading…';
    else if (w.error) el.weatherStatus.textContent = w.error;
    else if (w.data) el.weatherStatus.textContent = 'Updated ' + new Date(w.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    else el.weatherStatus.textContent = '';
    el.weatherRefreshBtn.disabled = !!w.loading || !w.city.trim();
  }

  function refreshWeather(force = false) {
    const w = S.weather;
    const city = w.city.trim();
    if (!city) {
      w.data = null;
      w.error = '';
      w.loading = false;
      renderWeather();
      syncWeatherSettings();
      return;
    }
    if (w.loading && !force) return;
    if (!force && w.data && Date.now() - w.at < 10 * 60 * 1000) {
      renderWeather();
      syncWeatherSettings();
      return;
    }
    const seq = ++w.seq;
    w.loading = true;
    w.error = '';
    renderWeather();
    syncWeatherSettings();
    api.getWeather({ city }).then((res) => {
      if (seq !== w.seq) return;
      w.loading = false;
      if (res && res.ok) {
        w.data = res;
        w.error = '';
        w.at = Date.now();
      } else {
        w.error = (res && res.error) || 'Could not load weather.';
      }
      renderWeather();
      syncWeatherSettings();
    }).catch((err) => {
      if (seq !== w.seq) return;
      w.loading = false;
      w.error = (err && err.message) || 'Could not load weather.';
      renderWeather();
      syncWeatherSettings();
    });
  }

  function setWeatherCity(value) {
    const city = String(value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (city === S.weather.city) return;
    S.weather.city = city;
    S.weather.data = null;
    S.weather.error = '';
    saveState();
    renderWeather();
    syncWeatherSettings();
    refreshWeather(true);
  }

  function openWeatherSettings() {
    toggleSettingsPopover(true);
    syncWeatherSettings();
    setTimeout(() => {
      try {
        el.weatherSettingsSection.scrollIntoView({ block: 'start' });
        el.weatherCityInput.focus();
      } catch { /* ignore */ }
    }, 70);
  }

  // ---------------------------------------------------------------- synced lyrics

  function parseLrc(text) {
    const lines = [];
    const stampRe = /\[(\d{1,3}):(\d{1,2}(?:\.\d{1,3})?)\]/g;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const stamps = [];
      let m;
      stampRe.lastIndex = 0;
      while ((m = stampRe.exec(raw))) stamps.push(Number(m[1]) * 60 + Number(m[2]));
      if (!stamps.length) continue;
      const textPart = raw.replace(stampRe, '').replace(/<[^>]+>/g, '').trim();
      for (const t of stamps) lines.push({ t, text: textPart });
    }
    lines.sort((a, b) => a.t - b.t);
    return lines;
  }

  function hideLyricLine() {
    if (!el.lyricLine) return;
    el.lyricLine.hidden = true;
    el.lyricLine.textContent = '';
  }

  function resetLyrics() {
    S.lyrics = { key: '', lines: [], plain: '', loading: false, idx: -2, shown: '' };
    hideLyricLine();
  }

  function handleLyricsForMedia() {
    const m = S.media;
    if (!m.hasSession || !m.title || !m.artist || !S.prefs.syncedLyrics) {
      resetLyrics();
      return;
    }
    const key = 'lyr|' + m.title + '|' + m.artist + '|' + m.album + '|' + Math.round(m.durationMs / 1000);
    if (S.lyrics.key === key) return;
    S.lyrics = { key, lines: [], plain: '', loading: true, idx: -2, shown: '' };
    hideLyricLine();
    if (!api.fetchLyrics) return;
    api.fetchLyrics({ title: m.title, artist: m.artist, album: m.album, duration: Math.round(m.durationMs / 1000) })
      .then((res) => {
        if (S.lyrics.key !== key) return;
        S.lyrics.loading = false;
        if (res && res.ok && res.syncedLyrics) {
          S.lyrics.lines = parseLrc(res.syncedLyrics);
          S.lyrics.plain = res.plainLyrics || '';
        }
        S.lyrics.idx = -2;
        updateLyricLine();
      })
      .catch(() => { if (S.lyrics.key === key) S.lyrics.loading = false; });
  }

  function updateLyricLine(ms) {
    if (!el.lyricLine) return;
    if (!S.prefs.syncedLyrics || !S.lyrics.lines.length || !S.media.hasSession) {
      if (!el.lyricLine.hidden) hideLyricLine();
      return;
    }
    const pos = (typeof ms === 'number' ? ms : currentPosMs()) / 1000 + 0.15;
    const lines = S.lyrics.lines;
    let lo = 0, hi = lines.length - 1, idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].t <= pos) { idx = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (idx < 0) {
      if (!el.lyricLine.hidden) hideLyricLine();
      return;
    }
    let text = lines[idx].text;
    if (!text) text = '\u266a';
    if (idx === S.lyrics.idx && text === S.lyrics.shown) return;
    S.lyrics.idx = idx;
    S.lyrics.shown = text;
    el.lyricLine.hidden = false;
    el.lyricLine.textContent = text;
    el.lyricLine.style.animation = 'none';
    void el.lyricLine.offsetWidth;
    el.lyricLine.style.animation = '';
  }

  // ---------------------------------------------------------------- media

  function currentPosMs(now = performance.now()) {
    const m = S.media;
    if (!m.hasSession || m.durationMs <= 0) return Math.max(0, m.positionMs);
    if (!m.playing) return clamp(m.positionMs, 0, m.durationMs);
    return clamp(m.positionMs + (now - S.mediaAt), 0, m.durationMs);
  }

  function updateProgress() {
    const m = S.media;
    const dur = m.hasSession ? m.durationMs : 0;
    let ms = currentPosMs();
    if (S.seekDrag) ms = S.seekMs;
    const ratio = dur > 0 ? clamp(ms / dur, 0, 1) : 0;
    if (ratio !== cache.lastRatio) {
      cache.lastRatio = ratio;
      const pct = (ratio * 100).toFixed(2) + '%';
      el.progressFill.style.width = pct;
      el.progressThumb.style.left = pct;
    }
    const curSec = Math.floor(ms / 1000);
    if (curSec !== cache.lastCurSec) {
      cache.lastCurSec = curSec;
      el.timeCur.textContent = m.hasSession ? fmtMs(ms) : '0:00';
    }
    const durSec = Math.floor(dur / 1000);
    if (durSec !== cache.lastDurSec) {
      cache.lastDurSec = durSec;
      el.timeDur.textContent = m.hasSession ? (dur > 0 ? fmtMs(dur) : 'Live') : '0:00';
    }
    updateLyricLine(ms);
  }

  function updateMediaUI() {
    const m = S.media;
    el.sourceName.textContent = m.hasSession ? (m.app || 'Media') : 'Windows media';
    el.playState.textContent = !m.hasSession ? 'Idle' : m.playing ? 'Playing' : 'Paused';
    el.playState.classList.toggle('playing', m.hasSession && m.playing);
    el.notch.classList.toggle('media-playing', m.hasSession && m.playing);
    el.trackTitle.textContent = m.hasSession ? (m.title || 'Unknown title') : 'Nothing playing';
    el.trackArtist.textContent = m.hasSession ? (m.artist || 'Unknown artist') : 'Play a song in any app to see it here.';
    el.trackAlbum.textContent = m.hasSession ? (m.album || '') : '';
    el.prevBtn.disabled = !(m.hasSession && m.canPrev);
    el.nextBtn.disabled = !(m.hasSession && m.canNext);
    el.playBtn.disabled = !(m.hasSession && m.canPlayPause);
    el.progress.classList.toggle('disabled', !(m.hasSession && m.durationMs > 0 && m.canSeek));
    setIcon(el.playIcon, m.hasSession && m.playing ? 'pause' : 'play');
    el.viz.classList.toggle('idle', !(m.hasSession && m.playing));
    if (!S.seekDrag) updateProgress();
  }

  function onMedia(msg) {
    const prev = S.media;
    if (!msg || !msg.hasSession) {
      if (prev.hasSession || S.currentArtKey) {
        S.media = blankMedia();
        S.mediaAt = performance.now();
        S.currentArtKey = null;
        clearArt();
        resetAccent();
        resetLyrics();
        cache.lastRatio = -1;
        cache.lastCurSec = -1;
        cache.lastDurSec = -1;
        updateMediaUI();
        updateChrome();
      }
      return;
    }

    const wasPlaying = prev.playing;
    S.media = {
      hasSession: true,
      title: String(msg.title || ''),
      artist: String(msg.artist || ''),
      album: String(msg.album || ''),
      app: String(msg.app || 'Media'),
      playing: !!msg.playing,
      positionMs: Math.max(0, Number(msg.positionMs) || 0),
      durationMs: Math.max(0, Number(msg.durationMs) || 0),
      canPlayPause: msg.canPlayPause !== false,
      canNext: !!msg.canNext,
      canPrev: !!msg.canPrev,
      canSeek: msg.canSeek !== false
    };
    S.mediaAt = performance.now();

    const metaKey = 'meta|' + S.media.title + '|' + S.media.artist + '|' + S.media.album;
    const key = msg.artKey == null ? metaKey : String(msg.artKey);
    if (key !== S.currentArtKey) {
      S.currentArtKey = key;
      if (msg.art) {
        setArt(msg.art, 'session');
      } else {
        clearArt();
        resetAccent();
        requestCoverArt(key);
      }
    } else if (msg.art && S.artSource !== 'session') {
      setArt(msg.art, 'session');
    }
    handleLyricsForMedia();

    updateMediaUI();
    if (S.media.playing !== wasPlaying) {
      updateChrome();
      requestFrame();
    }
  }

  function togglePlay() {
    const m = S.media;
    if (!m.hasSession || !m.canPlayPause) return;
    const now = performance.now();
    m.positionMs = currentPosMs(now);
    S.mediaAt = now;
    m.playing = !m.playing;
    updateMediaUI();
    updateChrome();
    requestFrame();
    api.helperCommand('playpause');
  }

  function seekRatioFromEvent(e) {
    const r = el.progressTrack.getBoundingClientRect();
    return r.width > 0 ? clamp((e.clientX - r.left) / r.width, 0, 1) : 0;
  }

  function onSeekDown(e) {
    const m = S.media;
    if (!m.hasSession || m.durationMs <= 0 || !m.canSeek) return;
    e.preventDefault();
    try { el.progress.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    S.seekDrag = true;
    S.seekMs = seekRatioFromEvent(e) * m.durationMs;
    el.progress.classList.add('dragging');
    updateProgress();
  }

  function onSeekMove(e) {
    if (!S.seekDrag) return;
    S.seekMs = seekRatioFromEvent(e) * S.media.durationMs;
    updateProgress();
  }

  function onSeekUp(e, commit) {
    if (!S.seekDrag) return;
    S.seekDrag = false;
    el.progress.classList.remove('dragging');
    try { el.progress.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (commit) {
      const ms = clamp(S.seekMs, 0, S.media.durationMs);
      S.media.positionMs = ms;
      S.mediaAt = performance.now();
      api.helperCommand('seek ' + Math.round(ms));
    }
    updateProgress();
  }

  // ---------------------------------------------------------------- focus timer

  function focusRemaining(now = Date.now()) {
    const f = S.focus;
    return f.running ? Math.max(0, f.endsAt - now) : Math.max(0, f.remainingMs);
  }

  function chime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      [880, 1108.73, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(gain);
        gain.connect(ctx.destination);
        const t = now + i * 0.15;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
        osc.start(t);
        osc.stop(t + 1.05);
      });
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {});
      setTimeout(() => { try { ctx.close(); } catch { /* ignore */ } }, 2200);
    } catch { /* audio unavailable */ }
  }

  function checkFocusDone(now) {
    const f = S.focus;
    if (!f.running || f.endsAt > now) return;
    f.running = false;
    f.endsAt = 0;
    f.remainingMs = 0;
    f.done = true;
    chime();
    const isBreak = f.presetMin === 5;
    showToast(isBreak ? 'Break is over. Ready to focus?' : 'Focus session complete. Take a short break.', {
      icon: 'clock', type: 'info', duration: 6500
    });
    updateChrome(now);
  }

  function toggleFocusTimer() {
    const f = S.focus;
    const now = Date.now();
    if (f.running) {
      f.remainingMs = Math.max(0, f.endsAt - now);
      f.endsAt = 0;
      f.running = false;
      if (f.remainingMs <= 0) { f.remainingMs = 0; f.done = true; }
    } else {
      if (f.done || f.remainingMs <= 0) { f.remainingMs = f.presetMin * 60000; f.done = false; }
      f.running = true;
      f.endsAt = now + f.remainingMs;
    }
    updateFocusUI(now);
    updateChrome(now);
  }

  function resetFocusTimer() {
    const f = S.focus;
    f.running = false;
    f.endsAt = 0;
    f.done = false;
    f.remainingMs = f.presetMin * 60000;
    updateFocusUI();
    updateChrome();
  }

  function setFocusPreset(min) {
    if (![5, 25, 50].includes(min)) return;
    const f = S.focus;
    f.presetMin = min;
    f.remainingMs = min * 60000;
    f.endsAt = 0;
    f.running = false;
    f.done = false;
    saveState();
    updateFocusUI();
    updateChrome();
  }

  function updateFocusUI(now = Date.now()) {
    const f = S.focus;
    const rem = focusRemaining(now);
    const label = f.running ? fmtCountdown(rem) : f.done ? 'Done' : 'Focus';
    const cls = 'pill focus-pill' + (f.running ? ' active' : '') + (f.done ? ' done' : '');
    if (cache.focusLabel !== label || cache.focusCls !== cls) {
      cache.focusLabel = label;
      cache.focusCls = cls;
      el.focusPill.className = cls;
      el.focusPillText.textContent = label;
    }
    const title = f.running ? 'Focus timer — ' + fmtCountdown(rem) + ' left' : f.done ? 'Focus timer finished' : 'Focus timer';
    if (el.focusPill.title !== title) el.focusPill.title = title;

    const timeText = fmtCountdown(rem);
    if (el.focusTime.textContent !== timeText) el.focusTime.textContent = timeText;
    el.focusTime.classList.toggle('done', f.done);

    const presetMs = f.presetMin * 60000;
    const isBreak = f.presetMin === 5;
    const paused = !f.running && !f.done && rem < presetMs - 400 && rem > 0;
    let sub, toggle;
    if (f.running) {
      sub = isBreak ? 'Short break. Notch will tell you when it ends.' : 'Deep work in progress. Stay with it.';
      toggle = 'Pause';
    } else if (f.done) {
      sub = isBreak ? 'Break is over. Ready to focus?' : 'Time is up. Take a short break.';
      toggle = 'Start again';
    } else if (paused) {
      sub = 'Paused. Resume when you are ready.';
      toggle = 'Resume';
    } else {
      sub = isBreak ? 'A short break. Stand up and look away for a bit.' : 'A focused sprint. Notch will tell you when time is up.';
      toggle = isBreak ? 'Start break' : 'Start focus';
    }
    if (el.focusSub.textContent !== sub) el.focusSub.textContent = sub;
    if (el.focusToggle.textContent !== toggle) el.focusToggle.textContent = toggle;
    for (const b of $$('.focus-presets button', el.focusPresets)) {
      const on = Number(b.dataset.min) === f.presetMin;
      if (b.classList.contains('active') !== on) b.classList.toggle('active', on);
    }
  }

  function toggleFocusPopover(force) {
    const open = typeof force === 'boolean' ? force : !S.focusOpen;
    S.focusOpen = open;
    el.focusPop.hidden = !open;
    if (open) {
      S.settingsOpen = false;
      el.settingsPop.hidden = true;
    }
    updateFocusUI();
  }

  // ---------------------------------------------------------------- idle pill + live activity pills

  function downloadTotal() {
    return S.downloads.reduce((sum, d) => sum + (Number(d.size) || 0), 0);
  }

  function computeSysAlert(now) {
    if (S.statsSeeded && S.stats.battery >= 0 && S.stats.battery <= 20 && !S.stats.charging) {
      return { kind: 'battery', cls: '', icon: 'battery', text: 'Battery ' + Math.round(S.stats.battery) + '%', title: 'Battery is low' };
    }
    if (S.highCpuSince && now - S.highCpuSince >= 3000) {
      return { kind: 'cpu', cls: 'hot', icon: 'cpu', text: 'CPU ' + Math.round(S.stats.cpu) + '%', title: 'CPU usage is high' };
    }
    return null;
  }

  function computeSysPill(now) {
    if (S.downloads.length) {
      return { cls: 'ok', icon: 'download', text: fmtBytes(downloadTotal()), title: 'Download in progress' };
    }
    const alert = computeSysAlert(now);
    if (alert) {
      return { cls: alert.kind === 'battery' ? 'warn' : 'hot', icon: alert.icon, text: alert.text, title: alert.title };
    }
    return null;
  }

  function computeIdleLeft() {
    // The idle notch shows only the eyes.
    return { key: 'eyes-only', html: '' };
  }

  function computeIdleRight() {
    // The idle notch shows only the eyes.
    return { key: 'eyes-only', mode: 'html', html: '' };
  }

  function updateChrome(now = Date.now()) {
    const rec = S.recording;
    if (cache.recOn !== rec.active) {
      cache.recOn = rec.active;
      cache.recText = '';
      el.recBtn.classList.toggle('recording', rec.active);
      el.recBtnText.hidden = !rec.active;
      el.notch.classList.toggle('rec-on', rec.active);
      setIcon(el.recIcon, rec.active ? 'stop' : 'record');
      el.recBtn.title = rec.active ? 'Stop recording' : 'Record screen';
    }
    if (rec.active) {
      const t = fmtElapsed(now - rec.startedAt);
      if (t !== cache.recText) {
        cache.recText = t;
        el.recBtnText.textContent = t;
      }
    }

    const pinActive = S.pinMode !== 0 || S.dragActive;
    const pinTitle = S.pinMode === 2 ? 'Keeps open while typing' : pinActive ? 'Unpin' : 'Keep open';
    if (cache.pinActive !== pinActive || cache.pinTitle !== pinTitle) {
      cache.pinActive = pinActive;
      cache.pinTitle = pinTitle;
      el.pinBtn.classList.toggle('active', pinActive);
      el.pinBtn.setAttribute('aria-pressed', pinActive ? 'true' : 'false');
      el.pinBtn.title = pinTitle;
    }

    const pill = computeSysPill(now);
    const pillKey = pill ? pill.cls + '|' + pill.icon + '|' + pill.text : '';
    if (cache.sysKey !== pillKey) {
      cache.sysKey = pillKey;
      if (!pill) {
        el.sysPill.hidden = true;
        el.sysPill.innerHTML = '';
      } else {
        el.sysPill.hidden = false;
        el.sysPill.className = 'pill sys-pill ' + pill.cls;
        el.sysPill.innerHTML = iconSvg(pill.icon) + '<span>' + esc(pill.text) + '</span>';
        el.sysPill.title = pill.title || '';
      }
    }

    const left = computeIdleLeft(now);
    if (cache.idleLeftKey !== left.key) {
      cache.idleLeftKey = left.key;
      el.idleLeft.innerHTML = left.html;
    }

    const right = computeIdleRight(now);
    if (cache.idleRightKey !== right.key) {
      cache.idleRightKey = right.key;
      cache.idleRightMode = right.mode;
      el.idleRight.innerHTML = '';
      if (right.mode === 'music') {
        el.idleRight.appendChild(idleMusicEl);
        syncIdleArt();
      } else {
        el.idleRight.innerHTML = right.html || '';
      }
    }
  }

  // ---------------------------------------------------------------- system stats

  function setBar(bar, value) {
    const v = clamp(value, 0, 100);
    bar.style.width = v.toFixed(0) + '%';
    bar.classList.toggle('warn', v >= 70 && v < 90);
    bar.classList.toggle('hot', v >= 90);
  }

  function renderSpark() {
    const h = S.cpuHistory;
    const W = 160, H = 44, pad = 4;
    const n = h.length;
    const parts = [];
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * W;
      const y = H - pad - (clamp(h[i], 0, 100) / 100) * (H - pad * 2);
      parts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    el.sparkLine.setAttribute('d', 'M' + parts.join(' L'));
    el.sparkFill.setAttribute('d', 'M0,' + H + ' L' + parts.join(' L') + ' L' + W + ',' + H + ' Z');
  }

  function updateStatsUI() {
    const st = S.stats;
    el.sysLive.classList.toggle('off', !S.helperOk);
    if (!S.statsSeeded) {
      el.cpuVal.textContent = '--';
      el.ramVal.textContent = '--';
      el.battVal.textContent = '--';
      el.battNote.textContent = '';
      el.cpuBar.style.width = '0%';
      el.ramBar.style.width = '0%';
      el.sparkLine.setAttribute('d', '');
      el.sparkFill.setAttribute('d', '');
      return;
    }
    el.cpuVal.textContent = Math.round(st.cpu) + '%';
    el.ramVal.textContent = Math.round(st.ram) + '%';
    setBar(el.cpuBar, st.cpu);
    setBar(el.ramBar, st.ram);
    if (st.battery >= 0) {
      const pct = Math.round(st.battery);
      el.battVal.innerHTML = pct + '%' + (st.charging ? iconSvg('bolt') : '');
      el.battNote.textContent = st.charging ? (pct >= 100 ? 'Plugged in' : 'Charging') : 'On battery';
    } else {
      el.battVal.textContent = '--';
      el.battNote.textContent = 'No battery';
    }
    renderSpark();
  }

  function onStats(msg) {
    if (!msg) return;
    const first = !S.statsSeeded;
    const cpu = clamp(Number(msg.cpu) || 0, 0, 100);
    const ram = clamp(Number(msg.ram) || 0, 0, 100);
    S.stats = {
      cpu,
      ram,
      battery: typeof msg.battery === 'number' ? msg.battery : -1,
      charging: !!msg.charging
    };
    S.statsSeeded = true;
    S.helperOk = true;
    if (first) {
      S.cpuHistory.fill(cpu);
    } else {
      S.cpuHistory.push(cpu);
      while (S.cpuHistory.length > 32) S.cpuHistory.shift();
    }
    const now = Date.now();
    if (cpu >= 90) {
      if (!S.highCpuSince) S.highCpuSince = now;
    } else {
      S.highCpuSince = 0;
    }
    updateStatsUI();
    updateChrome(now);
  }

  // ---------------------------------------------------------------- visualizer + render loop

  const miniVizEl = document.createElement('div');
  const idleArtEl = document.createElement('img');
  idleArtEl.className = 'idle-art';
  idleArtEl.alt = '';
  idleArtEl.draggable = false;
  idleArtEl.hidden = true;
  const idleMusicEl = document.createElement('span');
  idleMusicEl.className = 'idle-music';
  idleMusicEl.appendChild(idleArtEl);
  idleMusicEl.appendChild(miniVizEl);
  const vizBars = [];
  const vizVals = new Float32Array(VIZ_COUNT);
  const vizLast = new Array(VIZ_COUNT).fill('');
  const miniBars = [];
  const miniVals = new Float32Array(5);
  const miniLast = new Array(5).fill('');

  function buildViz() {
    el.viz.innerHTML = '';
    for (let i = 0; i < VIZ_COUNT; i++) {
      const b = document.createElement('span');
      b.className = 'viz-bar';
      b.style.transform = 'scaleY(0.06)';
      el.viz.appendChild(b);
      vizBars.push(b);
    }
    miniVizEl.className = 'mini-viz';
    for (let i = 0; i < 5; i++) {
      const b = document.createElement('i');
      miniVizEl.appendChild(b);
      miniBars.push(b);
    }
  }

  function updateViz(now) {
    const playing = S.media.hasSession && S.media.playing;
    const levels = new Array(8);
    if (playing) {
      const fresh = now - S.audioAt < 900;
      for (let b = 0; b < 8; b++) {
        if (fresh) {
          levels[b] = clamp(Number(S.audioLevels[b]) || 0, 0, 1);
        } else {
          const t = now * 0.001;
          levels[b] = clamp(0.3 + 0.22 * Math.sin(t * 2.2 * (1 + b * 0.31) + b * 1.6) + 0.1 * Math.sin(t * 6.3 * (b * 0.5 + 1)), 0.05, 0.75);
        }
      }
    } else {
      for (let b = 0; b < 8; b++) levels[b] = 0;
    }

    for (let i = 0; i < VIZ_COUNT; i++) {
      const f = (i / (VIZ_COUNT - 1)) * 7;
      const lo = Math.floor(f);
      const hi = Math.min(7, lo + 1);
      const fr = f - lo;
      const bell = 0.62 + 0.38 * Math.sin(((i + 0.5) / VIZ_COUNT) * Math.PI);
      let target = (levels[lo] * (1 - fr) + levels[hi] * fr) * bell;
      if (playing) target = Math.max(target, 0.045);
      const prev = vizVals[i];
      const k = target > prev ? 0.44 : 0.13;
      let v = prev + (target - prev) * k;
      if (v < 0.008) v = 0;
      vizVals[i] = v;
      const s = clamp(v, 0.055, 1).toFixed(3);
      if (vizLast[i] !== s) {
        vizLast[i] = s;
        vizBars[i].style.transform = 'scaleY(' + s + ')';
      }
    }

    const map = [1, 3, 6, 4, 2];
    for (let i = 0; i < 5; i++) {
      let target = levels[map[i]];
      if (playing) {
        const t = now * 0.001;
        target = Math.max(0.18, target * (0.9 + 0.25 * Math.sin(t * 7 + i * 1.7)));
      }
      const prev = miniVals[i];
      const v = prev + (target - prev) * (target > prev ? 0.45 : 0.14);
      miniVals[i] = v;
      const s = clamp(v, 0.16, 1).toFixed(3);
      if (miniLast[i] !== s) {
        miniLast[i] = s;
        miniBars[i].style.transform = 'scaleY(' + s + ')';
      }
    }
    let busy = !!playing;
    if (!busy) {
      for (let i = 0; i < VIZ_COUNT; i++) if (vizVals[i] > 0.008) { busy = true; break; }
      if (!busy) {
        for (let i = 0; i < 5; i++) if (miniVals[i] > 0.008) { busy = true; break; }
      }
    }
    return busy;
  }

  const eye = { x: 0, y: 0, tx: 0, ty: 0 };

  function onCursorPoint(pt) {
    if (!pt || typeof pt.dx !== 'number' || typeof pt.dy !== 'number') return;
    const dist = Math.hypot(pt.dx, pt.dy);
    if (dist < 0.5) { eye.tx = 0; eye.ty = 0; requestFrame(); return; }
    const mag = Math.min(1, dist / 240);
    eye.tx = (pt.dx / dist) * mag * 3.0;
    eye.ty = (pt.dy / dist) * mag * 2.0;
    requestFrame();
  }

  let framePending = false;

  function requestFrame() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(frame);
  }

  function frame(now) {
    framePending = false;
    stepAccent();
    const vizBusy = updateViz(now);
    updateProgress();
    const ex = eye.tx - eye.x;
    const ey = eye.ty - eye.y;
    if (Math.abs(ex) > 0.02 || Math.abs(ey) > 0.02) {
      eye.x += ex * 0.22;
      eye.y += ey * 0.22;
      el.notch.style.setProperty('--eye-x', eye.x.toFixed(2) + 'px');
      el.notch.style.setProperty('--eye-y', eye.y.toFixed(2) + 'px');
    }
    const eyeBusy = Math.abs(eye.tx - eye.x) > 0.02 || Math.abs(eye.ty - eye.y) > 0.02;
    const playing = S.media.hasSession && S.media.playing;
    if (playing || S.seekDrag || accentDirty || eyeBusy || vizBusy) requestFrame();
  }

  // ---------------------------------------------------------------- persistence

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        notes: S.notes,
        agenda: S.agenda,
        shelf: S.shelf.map((i) => i.kind === 'file'
          ? { kind: 'file', path: i.path, addedAt: i.addedAt }
          : { kind: 'text', id: i.id, text: i.text, addedAt: i.addedAt }),
        focusPreset: S.focus.presetMin,
        weatherCity: S.weather.city,
        prefs: S.prefs,
        ai: {
          provider: S.ai.provider,
          baseUrl: S.ai.baseUrl,
          model: S.ai.model,
          apiKey: S.ai.apiKey,
          messages: S.ai.messages
        }
      }));
      return true;
    } catch (err) {
      console.warn('Could not save state', err);
      return false;
    }
  }

  // ---------------------------------------------------------------- shelf

  function extVisual(ext) {
    const e = String(ext || '').toLowerCase();
    if (e === 'folder') return 'ext-folder';
    if (e === 'pdf') return 'ext-pdf';
    if (['zip', 'rar', '7z', 'tar', 'gz', 'iso'].includes(e)) return 'ext-zip';
    if (['doc', 'docx', 'txt', 'rtf', 'odt', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'md', 'log'].includes(e)) return 'ext-doc';
    if (['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'mp4', 'mkv', 'mov', 'avi', 'webm'].includes(e)) return 'ext-av';
    if (['js', 'ts', 'tsx', 'jsx', 'py', 'cs', 'cpp', 'c', 'h', 'json', 'html', 'css', 'sh', 'ps1', 'bat', 'java', 'go', 'rs', 'xml', 'yml', 'yaml'].includes(e)) return 'ext-code';
    return 'ext-default';
  }

  function shelfCardHtml(item, index) {
    const delay = index >= 0 ? ' style="animation-delay:' + Math.min(index, 9) * 28 + 'ms"' : ' style="animation:none"';
    if (item.kind === 'text') {
      const firstLine = (item.text.split(/\r?\n/).map((s) => s.trim()).find(Boolean) || 'Text snippet').slice(0, 60);
      return '<article class="shelf-card text-card" data-id="' + esc(item.id) + '" tabindex="0"' + delay + '>' +
        '<div class="card-thumb"><div class="text-snippet">' + esc(item.text) + '</div></div>' +
        '<div class="card-body"><div class="card-name">' + esc(firstLine) + '</div><div class="card-meta"><span>' + item.text.length + ' chars</span><span>Text</span></div></div>' +
        '<div class="card-actions">' +
          '<button class="card-act" data-act="copy" title="Copy snippet">' + iconSvg('copy') + '</button>' +
          '<button class="card-act danger" data-act="remove" title="Remove">' + iconSvg('x') + '</button>' +
        '</div></article>';
    }

    const ext = String(item.ext || 'file').toLowerCase();
    const extLabel = item.isDir ? iconSvg('folder') : (item.isImage && !item.thumb ? 'IMG' : ext.toUpperCase().slice(0, 5));
    const thumbInner = item.thumb && item.isImage
      ? '<img src="' + esc(item.thumb) + '" alt="" draggable="false">'
      : '<span class="ext-badge">' + extLabel + '</span>';
    const right = item.isDir ? 'DIR' : item.isImage ? 'IMG' : ext.toUpperCase().slice(0, 4);
    const left = item.isDir ? 'Folder' : fmtBytes(item.size);

    return '<article class="shelf-card file-card" draggable="true" data-id="' + esc(item.id) + '" tabindex="0"' + delay + '>' +
      '<div class="card-thumb ' + extVisual(ext) + '">' + thumbInner + '</div>' +
      '<div class="card-body"><div class="card-name" title="' + esc(item.name) + '">' + esc(item.name) + '</div><div class="card-meta"><span>' + esc(left) + '</span><span>' + esc(right) + '</span></div></div>' +
      '<div class="card-actions">' +
        '<button class="card-act" data-act="open" title="Open">' + iconSvg(item.isDir ? 'folder' : 'external') + '</button>' +
        '<button class="card-act" data-act="copy" title="' + (item.isImage ? 'Copy image' : 'Copy path') + '">' + iconSvg('copy') + '</button>' +
        '<button class="card-act" data-act="zip" title="Compress to ZIP">' + iconSvg('archive') + '</button>' +
        '<button class="card-act danger" data-act="remove" title="Remove">' + iconSvg('x') + '</button>' +
      '</div></article>';
  }

  function renderShelf(animate = false) {
    const n = S.shelf.length;
    el.shelfZone.classList.toggle('has-items', n > 0);
    if (!n) el.shelfGrid.innerHTML = '';
    else el.shelfGrid.innerHTML = S.shelf.map((item, i) => shelfCardHtml(item, animate ? i : -1)).join('');
    el.shelfCount.textContent = n + (n === 1 ? ' item' : ' items');
    const files = S.shelf.filter((i) => i.kind === 'file');
    el.shelfZipBtn.disabled = S.zipBusy || files.length === 0;
    el.shelfZipText.textContent = S.zipBusy ? 'Compressing…' : 'Compress all';
    el.shelfClearBtn.disabled = n === 0;
  }

  async function initShelf() {
    const refs = Array.isArray(saved.shelf) ? saved.shelf : [];
    const fileRefs = refs.filter((r) => r && r.kind === 'file' && typeof r.path === 'string' && r.path.trim());
    let inspected = new Map();
    if (fileRefs.length) {
      try {
        const items = await api.shelfInspect(fileRefs.map((r) => r.path));
        for (const it of items) inspected.set(String(it.path).toLowerCase(), it);
      } catch (err) {
        console.warn('Shelf restore failed', err);
      }
    }
    const out = [];
    const seenPaths = new Set();
    for (const r of refs) {
      if (!r) continue;
      if (r.kind === 'file') {
        const it = inspected.get(String(r.path).toLowerCase());
        if (!it || seenPaths.has(it.path.toLowerCase())) continue;
        seenPaths.add(it.path.toLowerCase());
        out.push({ ...it, kind: 'file', id: 'f-' + uid(), addedAt: Number(r.addedAt) || Date.now() });
      } else if (r.kind === 'text' && typeof r.text === 'string' && r.text.trim()) {
        out.push({ kind: 'text', id: r.id ? String(r.id) : 't-' + uid(), text: r.text.slice(0, 2000), addedAt: Number(r.addedAt) || Date.now() });
      }
    }
    S.shelf = out;
    renderShelf(false);
    if (out.length !== refs.length) saveState();
  }

  async function addPaths(paths) {
    const clean = [];
    const seen = new Set();
    for (const p of paths || []) {
      if (typeof p !== 'string' || !p.trim()) continue;
      const key = p.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      clean.push(p);
    }
    if (!clean.length) return;

    const have = new Set(S.shelf.filter((i) => i.kind === 'file').map((i) => i.path.toLowerCase()));
    const fresh = clean.filter((p) => !have.has(p.toLowerCase()));
    if (!fresh.length) {
      showToast('Already on the shelf', { icon: 'info', type: 'info', duration: 2200 });
      return;
    }

    let items = [];
    try { items = await api.shelfInspect(fresh); } catch (err) { console.warn(err); }
    if (!items || !items.length) {
      showToast('Could not add those items', { icon: 'alert', type: 'error', duration: 2600 });
      return;
    }

    const have2 = new Set(S.shelf.filter((i) => i.kind === 'file').map((i) => i.path.toLowerCase()));
    const added = [];
    for (const meta of items) {
      const key = String(meta.path).toLowerCase();
      if (have2.has(key)) continue;
      have2.add(key);
      added.push({ ...meta, kind: 'file', id: 'f-' + uid(), addedAt: Date.now() });
    }
    if (!added.length) {
      showToast('Already on the shelf', { icon: 'info', type: 'info', duration: 2200 });
      return;
    }
    S.shelf.push(...added);
    renderShelf(true);
    saveState();
    showToast(added.length === 1 ? 'Added ' + added[0].name : 'Added ' + added.length + ' items', { icon: 'check', duration: 2000 });
  }

  function addText(text) {
    const clean = String(text == null ? '' : text).replace(/\s+$/, '');
    if (!clean.trim()) return;
    const item = { kind: 'text', id: 't-' + uid(), text: clean.slice(0, 2000), addedAt: Date.now() };
    S.shelf.unshift(item);
    renderShelf(true);
    saveState();
    showToast('Text saved as a snippet', { icon: 'note', duration: 2000 });
  }

  async function compressPaths(paths) {
    if (S.zipBusy || !paths || !paths.length) return;
    S.zipBusy = true;
    renderShelf(false);
    try {
      const res = await api.shelfZip(paths);
      if (res && res.ok) {
        showToast('ZIP saved: ' + res.name, {
          icon: 'archive', duration: 6500,
          action: { label: 'Show', onClick: () => api.shelfAction('show-folder', res.path) }
        });
      } else {
        showToast('Could not compress: ' + ((res && res.error) || 'unknown error'), { icon: 'alert', type: 'error', duration: 4000 });
      }
    } catch (err) {
      showToast('Could not compress files', { icon: 'alert', type: 'error', duration: 3500 });
    } finally {
      S.zipBusy = false;
      renderShelf(false);
    }
  }

  async function runShelfAction(act, item) {
    if (!item) return;
    if (act === 'remove') {
      S.shelf = S.shelf.filter((i) => i.id !== item.id);
      renderShelf(false);
      saveState();
      return;
    }
    if (act === 'copy') {
      if (item.kind === 'text') {
        const ok = await api.clipboardWrite({ type: 'text', text: item.text });
        showToast(ok ? 'Snippet copied' : 'Could not copy snippet', { icon: ok ? 'copy' : 'alert', type: ok ? '' : 'error', duration: 1800 });
      } else {
        const res = await api.shelfAction(item.isImage ? 'copy-image' : 'copy-path', item.path);
        if (res && res.ok) showToast(item.isImage ? 'Image copied' : 'Path copied', { icon: 'copy', duration: 1800 });
        else showToast('Could not copy item', { icon: 'alert', type: 'error', duration: 2500 });
      }
      return;
    }
    if (item.kind !== 'file') return;
    if (act === 'open') {
      const res = await api.shelfAction('open', item.path);
      if (!res || !res.ok) showToast('Could not open item', { icon: 'alert', type: 'error', duration: 2600 });
      return;
    }
    if (act === 'zip') await compressPaths([item.path]);
  }

  function shelfPrimary(item) {
    return item && item.kind === 'text' ? 'copy' : 'open';
  }

  // ---------------------------------------------------------------- clipboard history

  function clipMetaFor(item, now = Date.now()) {
    const rel = relTime(item.createdAt, now);
    if (item.type === 'image') {
      return (item.width && item.height ? item.width + '×' + item.height + ' · ' : 'Image · ') + rel;
    }
    return item.text.length + ' chars · ' + rel;
  }

  function renderClipboard(freshId = null) {
    if (!S.clipboard.length) {
      el.clipList.innerHTML = '<div class="clip-empty">' + iconSvg('clipboard') + '<span>Copy text or an image and it will show up here.</span></div>';
      return;
    }
    el.clipList.innerHTML = S.clipboard.map((item) => {
      const iconHtml = item.type === 'image' && item.dataUrl
        ? '<img src="' + esc(item.dataUrl) + '" alt="">'
        : iconSvg('text');
      const preview = item.type === 'image' ? 'Image' : item.text;
      return '<div class="clip-item' + (item.id === freshId ? ' fresh' : '') + '" data-id="' + esc(item.id) + '">' +
        '<button class="clip-main" data-copy="' + esc(item.id) + '" title="Copy again">' +
          '<span class="clip-icon">' + iconHtml + '</span>' +
          '<span class="clip-body"><span class="clip-text">' + esc(preview) + '</span><span class="clip-meta">' + esc(clipMetaFor(item)) + '</span></span>' +
        '</button>' +
        '<button class="clip-del" data-del="' + esc(item.id) + '" title="Remove">' + iconSvg('x') + '</button>' +
      '</div>';
    }).join('');
  }

  function onClipboardContent(kind, data) {
    if (!data) return;
    let sig, entry;
    if (kind === 'text') {
      const text = String(data.text || '');
      if (!text.trim()) return;
      const stored = text.length > 20000 ? text.slice(0, 20000) : text;
      sig = 't:' + stored;
      entry = { type: 'text', text: stored, sig };
    } else if (kind === 'image' && data.dataUrl) {
      sig = 'i:' + data.dataUrl.length + ':' + data.dataUrl.slice(0, 64) + ':' + data.dataUrl.slice(-64);
      entry = { type: 'image', dataUrl: data.dataUrl, width: data.width, height: data.height, sig };
    } else {
      return;
    }
    if (sig === S.lastClipSig) return;
    S.lastClipSig = sig;
    const existing = S.clipboard.findIndex((c) => c.sig === sig);
    if (existing >= 0) S.clipboard.splice(existing, 1);
    const fresh = { ...entry, id: 'c-' + uid(), createdAt: Date.now() };
    S.clipboard.unshift(fresh);
    if (S.clipboard.length > CLIP_MAX) S.clipboard.length = CLIP_MAX;
    renderClipboard(fresh.id);
  }

  async function pollClipboard() {
    if (S.clipBusy) return;
    S.clipBusy = true;
    try {
      const item = await api.clipboardRead();
      if (item) onClipboardContent(item.type, item);
    } catch (err) {
      // clipboard may be locked by another app; try again next tick
    } finally {
      S.clipBusy = false;
    }
  }

  async function copyClipItem(id) {
    const idx = S.clipboard.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const item = S.clipboard[idx];
    const payload = item.type === 'text' ? { type: 'text', text: item.text } : { type: 'image', dataUrl: item.dataUrl };
    const ok = await api.clipboardWrite(payload);
    if (!ok) {
      showToast('Could not copy item', { icon: 'alert', type: 'error', duration: 2200 });
      return;
    }
    S.lastClipSig = item.sig;
    if (idx > 0) {
      S.clipboard.splice(idx, 1);
      S.clipboard.unshift({ ...item, createdAt: Date.now() });
      renderClipboard();
    }
    showToast('Copied to clipboard', { icon: 'copy', duration: 1600 });
  }

  function removeClipItem(id) {
    S.clipboard = S.clipboard.filter((c) => c.id !== id);
    renderClipboard();
  }

  function clearClipboard() {
    S.clipboard = [];
    renderClipboard();
    showToast('Clipboard history cleared', { icon: 'trash', duration: 1800 });
  }

  // ---------------------------------------------------------------- agenda

  function parseTimeToMinutes(value) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
    if (!m) return null;
    const h = Number(m[1]), mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  function formatMinutes(mins) {
    const d = new Date();
    d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function upcomingAgenda(now = new Date()) {
    const key = dateKey(now);
    const cur = nowMinutes(now);
    return S.agenda
      .filter((e) => e.date === key && e.minutes >= cur)
      .sort((a, b) => a.minutes - b.minutes || a.createdAt - b.createdAt);
  }

  function renderAgenda() {
    const now = new Date();
    const today = dateKey(now);
    const curMin = nowMinutes(now);
    const before = S.agenda.length;
    S.agenda = S.agenda.filter((e) => e.date >= today);
    if (S.agenda.length !== before) saveState();

    el.agendaDateSmall.textContent = now.toLocaleDateString([], { weekday: 'short', day: 'numeric' });
    const list = upcomingAgenda(now);

    if (!list.length) {
      el.agendaBody.innerHTML = '<div class="agenda-empty">' + iconSvg('calendar') + '<strong>No more events today</strong><span>Add a meeting to see it here.</span></div>';
      return;
    }

    const next = list[0];
    const diff = next.minutes - curMin;
    const leftText = diff <= 0 ? 'now' : diff < 60 ? 'in ' + diff + ' min' : 'in ' + Math.floor(diff / 60) + 'h ' + (diff % 60) + 'm';
    let html = '<div class="agenda-next">' +
      '<div class="agenda-next-top">' +
        '<span class="agenda-next-time">' + esc(formatMinutes(next.minutes)) + '</span>' +
        '<span class="agenda-next-left">' + esc(leftText) + '</span>' +
        '<button class="agenda-row-del" data-del="' + esc(next.id) + '" title="Remove">' + iconSvg('x') + '</button>' +
      '</div>' +
      '<div class="agenda-next-title">' + esc(next.title) + '</div>' +
    '</div>';

    for (const ev of list.slice(1, 3)) {
      html += '<div class="agenda-row">' +
        '<span class="agenda-row-time">' + esc(formatMinutes(ev.minutes)) + '</span>' +
        '<span class="agenda-row-title">' + esc(ev.title) + '</span>' +
        '<button class="agenda-row-del" data-del="' + esc(ev.id) + '" title="Remove">' + iconSvg('x') + '</button>' +
      '</div>';
    }
    el.agendaBody.innerHTML = html;
  }

  function openAgendaForm() {
    if (S.agendaOpen) return;
    S.agendaOpen = true;
    el.agendaBody.hidden = true;
    el.agendaForm.hidden = false;
    setIcon(el.agendaAddIcon, 'x');
    el.agendaAddBtn.title = 'Cancel';
    const now = new Date();
    let mins = Math.min(23 * 60 + 55, Math.ceil((nowMinutes(now) + 5) / 5) * 5);
    el.agendaTime.value = pad2(Math.floor(mins / 60)) + ':' + pad2(mins % 60);
    el.agendaTitle.value = '';
    requestAnimationFrame(() => { try { el.agendaTitle.focus(); } catch { /* ignore */ } });
  }

  function closeAgendaForm() {
    if (!S.agendaOpen) return;
    S.agendaOpen = false;
    el.agendaForm.hidden = true;
    el.agendaBody.hidden = false;
    setIcon(el.agendaAddIcon, 'plus');
    el.agendaAddBtn.title = 'Add event';
    renderAgenda();
  }

  function submitAgendaForm(e) {
    if (e) e.preventDefault();
    const title = el.agendaTitle.value.trim();
    if (!title) {
      showToast('Add a title for the event', { icon: 'info', type: 'info', duration: 2200 });
      try { el.agendaTitle.focus(); } catch { /* ignore */ }
      return;
    }
    const mins = parseTimeToMinutes(el.agendaTime.value);
    if (mins == null) {
      showToast('Pick a valid time', { icon: 'info', type: 'info', duration: 2200 });
      return;
    }
    if (mins < nowMinutes(new Date())) {
      showToast('That time has passed today', { icon: 'info', type: 'info', duration: 2500 });
      return;
    }
    S.agenda.push({ id: 'a-' + uid(), title: title.slice(0, 60), date: dateKey(), minutes: mins, createdAt: Date.now() });
    saveState();
    closeAgendaForm();
    renderAgenda();
    showToast('Event added', { icon: 'check', duration: 1800 });
  }

  function deleteAgendaEvent(id) {
    S.agenda = S.agenda.filter((e) => e.id !== id);
    saveState();
    renderAgenda();
    showToast('Event removed', { icon: 'trash', duration: 1600 });
  }

  // ---------------------------------------------------------------- customization

  function currentHitRect() {
    const p = S.prefs;
    const w = S.expanded ? p.openW : p.idleW;
    const h = S.expanded ? p.openH : p.idleH;
    return { x: Math.round((WIN_W - w) / 2), y: 0, w, h };
  }

  function pushHitRect() {
    api.setHitRect(currentHitRect());
  }

  function applyPrefs(initial = false) {
    const p = S.prefs;
    rootStyle.setProperty('--w-idle', p.idleW + 'px');
    rootStyle.setProperty('--h-idle', p.idleH + 'px');
    rootStyle.setProperty('--w-open', p.openW + 'px');
    rootStyle.setProperty('--h-open', p.openH + 'px');
    rootStyle.setProperty('--r-idle', Math.min(p.radius, p.idleH / 2 + 4) + 'px');
    rootStyle.setProperty('--r-open', Math.min(p.radius + 12, 40) + 'px');
    const lightMedia = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = p.theme === 'system' ? (lightMedia ? 'light' : 'dark') : p.theme;
    document.documentElement.dataset.theme = theme;
    const surface = SURFACES[p.surface] || SURFACES.midnight;
    rootStyle.setProperty('--surface-top', surface.top);
    rootStyle.setProperty('--surface-bottom', surface.bottom);
    rootStyle.setProperty('--surface-pop', surface.pop);
    if (theme === 'light') {
      rootStyle.setProperty('--glass-top', 'rgba(255, 255, 255, 0.82)');
      rootStyle.setProperty('--glass-bottom', 'rgba(242, 242, 247, 0.90)');
    } else {
      rootStyle.setProperty('--glass-top', surface.glassTop);
      rootStyle.setProperty('--glass-bottom', surface.glassBottom);
    }
    document.documentElement.classList.toggle('no-motion', !p.animations);
    el.notch.classList.toggle('has-eyes', p.showEyes);
    applyGameMode();
    el.notch.classList.toggle('no-lyrics', !p.syncedLyrics);
    if (!p.syncedLyrics) hideLyricLine();
    else if (S.media.hasSession) { handleLyricsForMedia(); S.lyrics.idx = -2; updateLyricLine(); }
    el.notch.classList.toggle('no-viz', !p.showVisualizer);
    el.notch.classList.toggle('viz-dots', p.vizStyle === 'dots');

    if (!p.accentFromArt) {
      const rgb = userAccent();
      accentCur = rgb.slice();
      accentTarget = rgb.slice();
      accentDirty = false;
      applyAccent();
    } else if (initial) {
      accentCur = DEFAULT_ACCENT.slice();
      accentTarget = DEFAULT_ACCENT.slice();
      accentDirty = false;
      applyAccent();
    } else if (!el.artImg.hidden && el.artImg.naturalWidth) {
      extractAccent(el.artImg);
    } else {
      resetAccent();
    }

    for (const tab of el.tabs) tab.hidden = !p.tabs[tab.dataset.tab];
    el.notesCard.hidden = !p.cards.notes;
    el.clipCard.hidden = !p.cards.clipboard;
    el.agendaCard.hidden = !p.cards.agenda;
    el.weatherCard.hidden = !p.cards.weather;
    el.statsCard.hidden = !p.cards.system;
    el.toolsRight.hidden = !p.cards.agenda && !p.cards.system && !p.cards.weather;
    el.toolsEmpty.hidden = CARD_KEYS.some((key) => p.cards[key]);
    if (!p.cards.agenda) closeAgendaForm();
    if (!p.tabs[S.activeTab]) switchTab(firstVisibleTab(), { keepPopovers: true });
    syncIdleArt();
    cache.idleLeftKey = '';
    cache.idleRightKey = '';
    pushHitRect();
    updateChrome();
  }

  function syncPrefsUI() {
    const p = S.prefs;
    el.prefAccentFromArt.checked = p.accentFromArt;
    el.prefAccentColor.value = p.accentColor;
    el.prefSurface.value = p.surface;
    el.prefRadius.value = p.radius;
    el.radiusVal.textContent = p.radius;
    el.prefAnimations.checked = p.animations;
    el.prefIdleW.value = p.idleW;
    el.idleWVal.textContent = p.idleW;
    el.prefIdleH.value = p.idleH;
    el.idleHVal.textContent = p.idleH;
    el.prefOpenW.value = p.openW;
    el.openWVal.textContent = p.openW;
    el.prefOpenH.value = p.openH;
    el.openHVal.textContent = p.openH;
    for (const cb of el.prefTabs) cb.checked = !!p.tabs[cb.dataset.prefTab];
    for (const cb of el.prefCards) cb.checked = !!p.cards[cb.dataset.prefCard];
    el.prefTheme.value = p.theme;
    el.prefGameMode.checked = p.gameMode;
    el.prefShowEyes.checked = p.showEyes;
    el.prefShowViz.checked = p.showVisualizer;
    el.prefVizStyle.value = p.vizStyle;
    el.prefOnlineCovers.checked = p.onlineCovers;
    el.prefSyncedLyrics.checked = p.syncedLyrics;
    el.accentPicker.classList.toggle('auto', p.accentFromArt);
    for (const sw of el.swatches) {
      sw.classList.toggle('active', !p.accentFromArt && sw.dataset.color.toLowerCase() === p.accentColor);
    }
  }

  function setAccentColor(hex) {
    const color = String(hex || '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(color)) return;
    S.prefs.accentColor = color;
    S.prefs.accentFromArt = false;
    applyPrefs();
    syncPrefsUI();
    saveState();
  }

  function setOnlineCovers(on) {
    S.prefs.onlineCovers = !!on;
    if (!on) {
      if (S.artSource === 'cover') {
        clearArt();
        resetAccent();
      }
    } else if (S.media.hasSession && S.media.title && S.artSource !== 'session' && !S.artDataUrl) {
      requestCoverArt(S.currentArtKey || ('meta|' + S.media.title + '|' + S.media.artist + '|' + S.media.album));
    }
    saveState();
  }

  // ---------------------------------------------------------------- popovers + expand / collapse / pin

  function closeOtherPopovers(keep) {
    if (keep !== 'focus' && S.focusOpen) { S.focusOpen = false; el.focusPop.hidden = true; updateFocusUI(); }
    if (keep !== 'ai' && S.aiOpen) { S.aiOpen = false; el.aiPop.hidden = true; el.aiBtn.classList.remove('active'); el.aiBtn.setAttribute('aria-pressed', 'false'); }
    if (keep !== 'hands' && S.handsOpen) { S.handsOpen = false; el.handsPop.hidden = true; el.handsBtn.classList.remove('active'); el.handsBtn.setAttribute('aria-pressed', 'false'); }
    if (keep !== 'settings' && S.settingsOpen) { S.settingsOpen = false; el.settingsPop.hidden = true; }
  }

  function toggleSettingsPopover(force) {
    const open = typeof force === 'boolean' ? force : !S.settingsOpen;
    if (open) closeOtherPopovers('settings');
    S.settingsOpen = open;
    el.settingsPop.hidden = !open;
    if (open) {
      syncPrefsUI();
      syncAiUI();
      api.getAutostart().then((v) => { if (S.settingsOpen) el.autostartToggle.checked = !!v; }).catch(() => {});
      syncWeatherSettings();
    } else {
      maybeCollapse();
    }
  }

  function closePopovers() {
    const hadSettings = S.settingsOpen;
    const hadFocus = S.focusOpen;
    closeOtherPopovers('');
    if (hadFocus) updateFocusUI();
    if (hadSettings && S.expanded) maybeCollapse();
  }

  // ---------------------------------------------------------------- AI chat

  function syncAiUI() {
    const a = S.ai;
    el.aiProvider.value = a.provider;
    el.aiBaseUrl.value = a.baseUrl;
    el.aiModel.value = a.model;
    el.aiKey.value = a.apiKey;
    el.aiModelChip.textContent = a.model || 'Not set';
  }

  function renderAiMessages() {
    if (!S.ai.messages.length && !S.ai.pending) {
      el.aiMessages.innerHTML = '<div class="ai-empty">' + iconSvg('sparkle') +
        '<strong>Connect any AI</strong>' +
        '<span>Add your API key in Customize > AI, then ask anything here.</span>' +
        '<button type="button" class="soft-btn" id="aiEmptySetupBtn">Open AI settings</button>' +
        '</div>';
      const b = $('#aiEmptySetupBtn', el.aiMessages);
      if (b) b.addEventListener('click', openAiSettings);
      return;
    }
    let html = S.ai.messages.map((m) =>
      '<div class="ai-msg ' + m.role + '"><div class="ai-bubble">' + esc(m.content) + '</div></div>'
    ).join('');
    if (S.ai.pending) {
      html += '<div class="ai-msg assistant"><div class="ai-bubble ai-thinking"><i></i><i></i><i></i></div></div>';
    }
    el.aiMessages.innerHTML = html;
    el.aiMessages.scrollTop = el.aiMessages.scrollHeight;
  }

  function toggleAiPopover(force) {
    const open = typeof force === 'boolean' ? force : !S.aiOpen;
    if (open) closeOtherPopovers('ai');
    S.aiOpen = open;
    el.aiPop.hidden = !open;
    el.aiBtn.classList.toggle('active', open);
    el.aiBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
    if (open) {
      syncAiUI();
      renderAiMessages();
      setTimeout(() => { try { el.aiInput.focus(); } catch { /* ignore */ } }, 40);
    } else {
      maybeCollapse();
    }
  }

  function openAiSettings() {
    toggleAiPopover(false);
    toggleSettingsPopover(true);
    setTimeout(() => {
      try {
        el.aiSettingsSection.scrollIntoView({ block: 'start' });
        el.aiProvider.focus();
      } catch { /* ignore */ }
    }, 60);
  }

  function readAiInputs() {
    const preset = AI_PRESETS[S.ai.provider] || AI_PRESETS.custom;
    S.ai.baseUrl = String(el.aiBaseUrl.value || '').trim().slice(0, 300) || (S.ai.provider === 'custom' ? '' : preset.baseUrl);
    S.ai.model = String(el.aiModel.value || '').trim().slice(0, 120) || (S.ai.provider === 'custom' ? '' : preset.model);
    S.ai.apiKey = String(el.aiKey.value || '').trim().slice(0, 300);
  }

  function applyAiProvider(provider) {
    if (!AI_PRESETS[provider]) return;
    S.ai.provider = provider;
    if (provider !== 'custom') {
      S.ai.baseUrl = AI_PRESETS[provider].baseUrl;
      S.ai.model = AI_PRESETS[provider].model;
    }
    syncAiUI();
    saveState();
  }

  async function sendAiMessage(rawText) {
    const content = String(rawText || '').trim().slice(0, 4000);
    if (!content || S.ai.pending) return;
    readAiInputs();
    S.ai.messages.push({ role: 'user', content });
    S.ai.pending = true;
    renderAiMessages();
    saveState();
    let res;
    try {
      res = await api.aiChat({
        baseUrl: S.ai.baseUrl,
        apiKey: S.ai.apiKey,
        model: S.ai.model,
        messages: S.ai.messages.slice()
      });
    } catch (err) {
      res = { ok: false, error: err && err.message ? err.message : 'Request failed' };
    }
    S.ai.pending = false;
    if (!res || !res.ok) {
      const msg = (res && res.error) || 'Could not reach the AI.';
      S.ai.messages.push({ role: 'assistant', content: 'Error: ' + msg });
      showToast(msg, { icon: 'alert', type: 'error', duration: 3200 });
    } else {
      S.ai.messages.push({ role: 'assistant', content: res.text });
    }
    if (S.ai.messages.length > 40) S.ai.messages = S.ai.messages.slice(-40);
    renderAiMessages();
    saveState();
  }

  async function testAiConnection() {
    readAiInputs();
    saveState();
    el.aiTestBtn.disabled = true;
    el.aiTestResult.className = 'setting-ok';
    el.aiTestResult.textContent = 'Testing…';
    let res;
    try {
      res = await api.aiChat({
        baseUrl: S.ai.baseUrl,
        apiKey: S.ai.apiKey,
        model: S.ai.model,
        messages: [{ role: 'user', content: 'Reply with the single word: OK' }]
      });
    } catch (err) {
      res = { ok: false, error: err && err.message ? err.message : 'Request failed' };
    }
    el.aiTestBtn.disabled = false;
    if (res && res.ok) {
      el.aiTestResult.className = 'setting-ok';
      el.aiTestResult.textContent = 'Connected';
    } else {
      el.aiTestResult.className = 'setting-ok error';
      el.aiTestResult.textContent = 'Failed';
      showToast((res && res.error) || 'Connection failed', { icon: 'alert', type: 'error', duration: 3600 });
    }
  }

  // ---------------------------------------------------------------- hand control

  const HAND_LINES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

  function updateHandsUI() {
    const g = S.gesture;
    const on = g.active && g.state !== 'stopped';
    el.handsBtn.classList.toggle('active', on || S.handsOpen);
    el.handsBtn.setAttribute('aria-pressed', (on || S.handsOpen) ? 'true' : 'false');
    el.handsDot.className = 'hands-dot' + (g.state === 'ready' ? ' ready' : (g.state === 'error' ? ' error' : (on ? ' loading' : '')));
    if (g.state === 'loading') el.handsStatus.textContent = 'Loading hand tracker…';
    else if (g.state === 'ready') el.handsStatus.textContent = g.hand ? (g.pinching ? 'Pinching' : 'Tracking hand') : (g.message || 'Show your hand');
    else if (g.state === 'error') el.handsStatus.textContent = g.message || 'Camera unavailable';
    else if (g.state === 'stopped' || !on) el.handsStatus.textContent = 'Off';
    el.handsPinch.hidden = !(g.state === 'ready' && g.hand && g.pinching);
    el.handsToggleBtn.textContent = g.starting ? 'Starting…' : (on ? 'Stop hand control' : 'Start hand control');
    el.handsToggleBtn.classList.toggle('primary-soft', !on);
    el.handsToggleBtn.disabled = g.starting;
    if (!el.handsPop.hidden) drawHands();
  }

  function drawHands() {
    const canvas = el.handsCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const g = S.gesture;
    const accent = rootStyle.getPropertyValue('--accent-rgb').trim() || '122, 162, 255';

    // soft frame
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    const lm = g.landmarks;
    if (!lm || lm.length < 21) {
      ctx.fillStyle = 'rgba(235, 235, 245, 0.4)';
      ctx.font = '600 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.state === 'ready' ? 'Show your hand to the camera' : 'Hand control is off', W / 2, H / 2);
      return;
    }
    const pad = 34;
    const px = (p) => pad + p[0] * (W - pad * 2);
    const py = (p) => pad + p[1] * (H - pad * 2);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = g.pinching ? 'rgba(255, 196, 84, 0.95)' : 'rgba(' + accent + ', 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (const [a, b] of HAND_LINES) {
      ctx.moveTo(px(lm[a]), py(lm[a]));
      ctx.lineTo(px(lm[b]), py(lm[b]));
    }
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(px(p), py(p), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tips = [4, 8];
    ctx.fillStyle = g.pinching ? 'rgba(255, 196, 84, 0.95)' : 'rgb(' + accent + ')';
    for (const i of tips) {
      ctx.beginPath();
      ctx.arc(px(lm[i]), py(lm[i]), 8, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = (px(lm[4]) + px(lm[8])) / 2;
    const my = (py(lm[4]) + py(lm[8])) / 2;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mx, my, g.pinching ? 20 : 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  function toggleHandsPopover(force) {
    const open = typeof force === 'boolean' ? force : !S.handsOpen;
    if (open) closeOtherPopovers('hands');
    S.handsOpen = open;
    el.handsPop.hidden = !open;
    el.handsBtn.classList.toggle('active', open || (S.gesture.active && S.gesture.state !== 'stopped'));
    el.handsBtn.setAttribute('aria-pressed', (open || S.gesture.active) ? 'true' : 'false');
    if (open) {
      updateHandsUI();
      drawHands();
    } else {
      maybeCollapse();
    }
  }

  async function startHands() {
    const g = S.gesture;
    if (g.active || g.starting) return;
    g.starting = true;
    g.state = 'loading';
    g.message = 'Loading hand tracker…';
    updateHandsUI();
    let res;
    try { res = await api.startGesture(); } catch (err) { res = { ok: false, error: err && err.message }; }
    g.starting = false;
    if (!res || !res.ok) {
      g.active = false;
      g.state = 'error';
      g.message = (res && res.error) || 'Could not start hand tracking.';
      updateHandsUI();
      showToast(g.message, { icon: 'alert', type: 'error', duration: 3200 });
    }
  }

  async function stopHands() {
    S.gesture.active = false;
    S.gesture.starting = false;
    S.gesture.state = 'stopped';
    S.gesture.message = '';
    S.gesture.hand = false;
    S.gesture.pinching = false;
    S.gesture.landmarks = [];
    updateHandsUI();
    try { await api.stopGesture(); } catch { /* ignore */ }
  }

  function onGestureStatus(data) {
    const g = S.gesture;
    const state = data && data.state ? data.state : 'stopped';
    g.state = state;
    g.message = data && data.message ? String(data.message) : '';
    if (state === 'loading' || state === 'ready') g.active = true;
    else if (state === 'stopped') { g.active = false; g.starting = false; g.hand = false; g.pinching = false; g.landmarks = []; }
    else if (state === 'error') { g.starting = false; if (g.message) showToast(g.message, { icon: 'alert', type: 'error', duration: 3600 }); }
    updateHandsUI();
  }

  function onGestureFrame(data) {
    const g = S.gesture;
    g.hand = !!(data && data.hand);
    g.pinching = !!(data && data.pinch);
    g.landmarks = data && Array.isArray(data.landmarks) ? data.landmarks : [];
    if (S.handsOpen) updateHandsUI();
  }

  function firstVisibleTab() {
    return TAB_KEYS.find((key) => S.prefs.tabs[key]) || 'media';
  }

  function switchTab(tab, opts = {}) {
    if (!TAB_KEYS.includes(tab) || !S.prefs.tabs[tab]) return;
    const prev = S.activeTab;
    if (prev === tab) {
      if (tab === 'camera' && S.expanded) ensureCamera(true);
      return;
    }
    S.activeTab = tab;
    for (const b of el.tabs) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    }
    for (const p of el.panels) p.classList.toggle('active', p.dataset.panel === tab);
    if (!opts.keepPopovers) closePopovers();
    if (tab !== 'tools') closeAgendaForm();
    if (tab === 'camera') {
      if (S.expanded) ensureCamera();
    } else {
      stopCamera();
    }
  }

  function togglePin() {
    S.pinMode = S.pinMode === 1 ? 0 : 1;
    updateChrome();
    maybeCollapse();
  }

  function expandNotch() {
    if (S.expanded) return;
    clearTimeout(S.leaveTimer);
    S.leaveTimer = null;
    S.expanded = true;
    el.notch.classList.add('expanded');
    el.expandedView.setAttribute('aria-hidden', 'false');
    closePopovers();
    closeAgendaForm();
    pushHitRect();
    if (S.activeTab === 'camera') ensureCamera();
    updateChrome();
  }

  function collapseNow() {
    clearTimeout(S.leaveTimer);
    S.leaveTimer = null;
    S.pinMode = 0;
    S.dragActive = false;
    S.dragDepth = 0;
    el.notch.classList.remove('drag-active');
    if (!S.expanded) {
      pushHitRect();
      updateChrome();
      return;
    }
    S.expanded = false;
    el.notch.classList.remove('expanded');
    el.expandedView.setAttribute('aria-hidden', 'true');
    closePopovers();
    closeAgendaForm();
    hideToastNow();
    stopCamera();
    const active = document.activeElement;
    if (active && el.notch.contains(active) && active.blur) {
      try { active.blur(); } catch { /* ignore */ }
    }
    pushHitRect();
    updateChrome();
  }

  function maybeCollapse() {
    if (!S.expanded) return;
    if (S.pinMode !== 0 || S.dragActive || S.cursorInside || S.settingsOpen) return;
    clearTimeout(S.leaveTimer);
    S.leaveTimer = setTimeout(() => {
      S.leaveTimer = null;
      if (!S.expanded) return;
      if (S.pinMode !== 0 || S.dragActive || S.cursorInside || S.settingsOpen) return;
      collapseNow();
    }, 300);
  }

  function onCursorInside(inside) {
    S.cursorInside = !!inside;
    if (S.cursorInside) {
      clearTimeout(S.leaveTimer);
      S.leaveTimer = null;
      if (!S.expanded) expandNotch();
    } else {
      if (S.dragActive) {
        S.dragDepth = 0;
        setDragActive(false);
      }
      maybeCollapse();
    }
  }

  function isEditableTarget(t) {
    return !!(t && t.matches && t.matches('textarea, input[type="text"], input[type="time"], input:not([type])'));
  }

  // ---------------------------------------------------------------- camera mirror

  function cameraErrorMessage(err) {
    const name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'Camera access is blocked. Allow it in Windows Settings > Privacy & security > Camera, then try again.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this PC.';
    if (name === 'NotReadableError' || name === 'AbortError') return 'The camera is busy in another app. Close that app and try again.';
    return 'Could not start the camera. Check Windows camera privacy settings and try again.';
  }

  function updateCameraUI() {
    const on = S.camera.on;
    el.cameraStage.classList.toggle('on', on);
    el.cameraStage.classList.toggle('mirror-off', !S.camera.mirror);
    el.camLive.hidden = !on;
    el.notch.classList.toggle('cam-on', on);
    el.camMirrorBtn.classList.toggle('active', S.camera.mirror);
    el.camToggleBtn.disabled = S.camera.starting;
    el.camToggleBtn.textContent = on ? 'Stop camera' : (S.camera.starting ? 'Starting…' : 'Start camera');
    if (!on && !S.camera.error) {
      el.cameraOff.classList.remove('error');
      el.cameraOffTitle.textContent = S.camera.starting ? 'Starting camera…' : 'Camera is off';
      el.cameraOffSub.textContent = 'Click the button below to check your look. Nothing is recorded.';
    }
  }

  async function ensureCamera() {
    if (S.camera.on || S.camera.starting) return;
    if (S.gesture.active || S.gesture.starting) await stopHands();
    S.camera.starting = true;
    S.camera.error = '';
    updateCameraUI();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Camera is not available');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false
      });
      if (!S.expanded || S.activeTab !== 'camera') {
        try { stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
        S.camera.starting = false;
        updateCameraUI();
        return;
      }
      S.camera.stream = stream;
      el.cameraVideo.srcObject = stream;
      try { await el.cameraVideo.play(); } catch { /* autoplay is allowed, but ignore */ }
      S.camera.on = true;
      S.camera.starting = false;
      S.camera.error = '';
      updateCameraUI();
    } catch (err) {
      S.camera.starting = false;
      S.camera.on = false;
      S.camera.error = cameraErrorMessage(err);
      el.cameraStage.classList.remove('on');
      el.camLive.hidden = true;
      el.notch.classList.remove('cam-on');
      el.cameraOff.classList.add('error');
      el.cameraOffTitle.textContent = 'Camera unavailable';
      el.cameraOffSub.textContent = S.camera.error;
      el.camToggleBtn.disabled = false;
      el.camToggleBtn.textContent = 'Try again';
    }
  }

  function stopCamera() {
    S.camera.starting = false;
    if (S.camera.stream) {
      try { S.camera.stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
      S.camera.stream = null;
    }
    try { el.cameraVideo.pause(); } catch { /* ignore */ }
    try { el.cameraVideo.srcObject = null; } catch { /* ignore */ }
    S.camera.on = false;
    S.camera.error = '';
    updateCameraUI();
  }

  // ---------------------------------------------------------------- screen recording

  async function startRecording() {
    if (S.recording.active || S.recording.starting) return;
    S.recording.starting = true;
    let stream = null;
    try {
      let got = false;
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        try {
          stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false });
          got = true;
        } catch (err) {
          console.warn('getDisplayMedia failed, trying desktop source', err);
        }
      }
      if (!got) {
        const sourceId = await api.getCaptureSource();
        if (!sourceId) throw new Error('No screen source found');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: sourceId, maxWidth: 1920, maxHeight: 1200, maxFrameRate: 30 } }
        });
      }
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : undefined);
      S.recording.chunks = [];
      S.recording.stream = stream;
      S.recording.recorder = recorder;
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) S.recording.chunks.push(ev.data); };
      recorder.onstop = () => { finalizeRecording(); };
      const track = stream.getVideoTracks()[0];
      if (track) track.addEventListener('ended', () => { if (S.recording.active) stopRecording(); });
      recorder.start(1000);
      S.recording.active = true;
      S.recording.startedAt = Date.now();
      updateChrome();
      showToast('Screen recording started', { icon: 'record', type: 'info', duration: 2400 });
    } catch (err) {
      console.warn('Recording start failed', err);
      try { if (stream) stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
      S.recording.active = false;
      S.recording.stream = null;
      S.recording.recorder = null;
      S.recording.startedAt = 0;
      updateChrome();
      showToast('Could not start screen recording', { icon: 'alert', type: 'error', duration: 3000 });
    } finally {
      S.recording.starting = false;
    }
  }

  function stopRecording() {
    const r = S.recording;
    if (!r.active && !r.recorder) return;
    r.active = false;
    updateChrome();
    const rec = r.recorder;
    if (rec && rec.state !== 'inactive') {
      try { rec.stop(); } catch { finalizeRecording(); }
    } else {
      finalizeRecording();
    }
  }

  async function finalizeRecording() {
    const r = S.recording;
    if (r.finalizing) return;
    r.finalizing = true;
    r.active = false;
    try { if (r.stream) r.stream.getTracks().forEach((t) => { try { t.stop(); } catch { /* ignore */ } }); } catch { /* ignore */ }
    const recorder = r.recorder;
    const chunks = r.chunks.slice();
    r.stream = null;
    r.recorder = null;
    r.chunks = [];
    r.startedAt = 0;
    updateChrome();
    try {
      if (!chunks.length) {
        showToast('Recording was empty', { icon: 'info', type: 'info', duration: 2400 });
        return;
      }
      const blob = new Blob(chunks, { type: (recorder && recorder.mimeType) || 'video/webm' });
      const buf = await blob.arrayBuffer();
      const res = await api.saveRecording(new Uint8Array(buf));
      if (res && res.ok) {
        showToast('Saved ' + res.name + ' to Videos', {
          icon: 'check', duration: 7000,
          action: { label: 'Show', onClick: () => api.shelfAction('show-folder', res.path) }
        });
      } else {
        showToast('Could not save recording' + (res && res.error ? ': ' + res.error : ''), { icon: 'alert', type: 'error', duration: 5000 });
      }
    } catch (err) {
      console.warn('Save recording failed', err);
      showToast('Could not save recording', { icon: 'alert', type: 'error', duration: 3500 });
    } finally {
      r.finalizing = false;
    }
  }

  function toggleRecording() {
    if (S.recording.starting) return;
    if (S.recording.active) stopRecording();
    else startRecording();
  }

  // ---------------------------------------------------------------- downloads

  function onDownloads(payload) {
    if (!payload) return;
    S.downloads = Array.isArray(payload.active) ? payload.active : [];
    const completed = Array.isArray(payload.completed) ? payload.completed : [];
    for (const d of completed) {
      if (d && d.completed) showToast('Download complete: ' + d.name, { icon: 'download', type: 'info', duration: 5000 });
    }
    updateChrome();
  }

  // ---------------------------------------------------------------- notes

  function onNotesInput() {
    S.notes = el.notesInput.value;
    el.notesState.textContent = 'Saving…';
    el.notesState.classList.add('saving');
    clearTimeout(S.notesTimer);
    S.notesTimer = setTimeout(flushNotes, 350);
  }

  function flushNotes() {
    clearTimeout(S.notesTimer);
    S.notesTimer = null;
    S.notes = el.notesInput.value;
    const ok = saveState();
    el.notesState.textContent = ok ? 'Saved' : 'Not saved';
    el.notesState.classList.toggle('saving', !ok);
  }

  // ---------------------------------------------------------------- drag and drop shelf

  function hasPayload(dt) {
    if (!dt) return false;
    let types = [];
    try { types = Array.from(dt.types || []); } catch { types = []; }
    return types.includes('Files') || types.includes('text/plain');
  }

  function shelfTabOn() {
    return !!S.prefs.tabs.shelf;
  }

  function setDragActive(active) {
    if (active) {
      if (!shelfTabOn()) return;
      if (!S.dragActive) {
        S.dragActive = true;
        el.notch.classList.add('drag-active');
        updateChrome();
      }
      if (!S.expanded) expandNotch();
      if (S.activeTab !== 'shelf') switchTab('shelf', { keepPopovers: true });
    } else if (S.dragActive) {
      S.dragActive = false;
      el.notch.classList.remove('drag-active');
      updateChrome();
      maybeCollapse();
    }
  }

  // ---------------------------------------------------------------- event bindings

  function bindEvents() {
    for (const b of el.tabs) b.addEventListener('click', () => switchTab(b.dataset.tab));

    el.pinBtn.addEventListener('click', togglePin);
    el.focusPill.addEventListener('click', () => toggleFocusPopover());
    el.settingsBtn.addEventListener('click', () => toggleSettingsPopover());
    el.aiBtn.addEventListener('click', () => toggleAiPopover());
    el.handsBtn.addEventListener('click', () => toggleHandsPopover());
    el.recBtn.addEventListener('click', toggleRecording);

    el.playBtn.addEventListener('click', togglePlay);
    el.prevBtn.addEventListener('click', () => { if (S.media.hasSession && S.media.canPrev) api.helperCommand('prev'); });
    el.nextBtn.addEventListener('click', () => { if (S.media.hasSession && S.media.canNext) api.helperCommand('next'); });
    el.progress.addEventListener('pointerdown', onSeekDown);
    el.progress.addEventListener('pointermove', onSeekMove);
    el.progress.addEventListener('pointerup', (e) => onSeekUp(e, true));
    el.progress.addEventListener('pointercancel', (e) => onSeekUp(e, false));

    // shelf
    el.shelfGrid.addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('.card-act') : null;
      if (!btn) return;
      e.stopPropagation();
      const card = btn.closest('.shelf-card');
      if (!card) return;
      const item = S.shelf.find((i) => i.id === card.dataset.id);
      runShelfAction(btn.dataset.act, item);
    });
    el.shelfGrid.addEventListener('dblclick', (e) => {
      if (e.target.closest && e.target.closest('.card-act')) return;
      const card = e.target.closest ? e.target.closest('.shelf-card') : null;
      if (!card) return;
      const item = S.shelf.find((i) => i.id === card.dataset.id);
      if (item) runShelfAction(shelfPrimary(item), item);
    });
    el.shelfGrid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest && e.target.closest('.card-act')) return;
      const card = e.target.closest ? e.target.closest('.shelf-card') : null;
      if (!card) return;
      e.preventDefault();
      e.stopPropagation();
      const item = S.shelf.find((i) => i.id === card.dataset.id);
      if (item) runShelfAction(shelfPrimary(item), item);
    });
    el.shelfGrid.addEventListener('dragstart', (e) => {
      const card = e.target.closest ? e.target.closest('.file-card') : null;
      if (!card) return;
      const item = S.shelf.find((i) => i.id === card.dataset.id);
      e.preventDefault();
      if (!item || item.kind !== 'file') return;
      api.shelfStartDrag({ path: item.path, icon: item.thumb || null });
    });
    el.shelfZipBtn.addEventListener('click', () => {
      compressPaths(S.shelf.filter((i) => i.kind === 'file').map((i) => i.path));
    });
    el.shelfClearBtn.addEventListener('click', () => {
      if (!S.shelf.length) return;
      S.shelf = [];
      renderShelf(false);
      saveState();
      showToast('Shelf cleared', { icon: 'trash', duration: 1800 });
    });

    // clipboard
    el.clipList.addEventListener('click', (e) => {
      const del = e.target.closest ? e.target.closest('.clip-del') : null;
      if (del) { removeClipItem(del.dataset.del); return; }
      const copy = e.target.closest ? e.target.closest('.clip-main') : null;
      if (copy) copyClipItem(copy.dataset.copy);
    });
    el.clipClearBtn.addEventListener('click', clearClipboard);

    // weather
    el.weatherCard.addEventListener('click', openWeatherSettings);
    el.weatherCityInput.addEventListener('change', () => setWeatherCity(el.weatherCityInput.value));
    el.weatherCityInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); el.weatherCityInput.blur(); }
    });
    el.weatherRefreshBtn.addEventListener('click', () => { refreshWeather(true); });

    // notes + agenda
    el.notesInput.addEventListener('input', onNotesInput);
    el.notesInput.addEventListener('blur', flushNotes);
    el.agendaAddBtn.addEventListener('click', () => { if (S.agendaOpen) closeAgendaForm(); else openAgendaForm(); });
    el.agendaForm.addEventListener('submit', submitAgendaForm);
    el.agendaBody.addEventListener('click', (e) => {
      const del = e.target.closest ? e.target.closest('.agenda-row-del') : null;
      if (del) deleteAgendaEvent(del.dataset.del);
    });

    // camera
    el.camToggleBtn.addEventListener('click', () => { if (S.camera.on) stopCamera(); else ensureCamera(/* force */ true); });
    el.camMirrorBtn.addEventListener('click', () => { S.camera.mirror = !S.camera.mirror; updateCameraUI(); });

    // focus popover
    el.focusToggle.addEventListener('click', toggleFocusTimer);
    el.focusReset.addEventListener('click', resetFocusTimer);
    el.focusClose.addEventListener('click', () => toggleFocusPopover(false));
    el.focusPresets.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('button[data-min]') : null;
      if (b) setFocusPreset(Number(b.dataset.min));
    });

    // settings popover
    el.settingsClose.addEventListener('click', () => toggleSettingsPopover(false));

    // AI chat
    el.aiClose.addEventListener('click', () => toggleAiPopover(false));
    el.aiSettingsBtn.addEventListener('click', openAiSettings);
    el.aiClearBtn.addEventListener('click', () => {
      if (!S.ai.messages.length) return;
      S.ai.messages = [];
      renderAiMessages();
      saveState();
      showToast('Chat cleared', { icon: 'trash', duration: 1600 });
    });
    el.aiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = el.aiInput.value;
      if (!text.trim() || S.ai.pending) return;
      el.aiInput.value = '';
      sendAiMessage(text);
    });
    el.aiInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (el.aiForm.requestSubmit) el.aiForm.requestSubmit();
        else el.aiForm.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
    el.aiProvider.addEventListener('change', () => { applyAiProvider(el.aiProvider.value); });
    const onAiInput = () => { readAiInputs(); syncAiUI(); saveState(); };
    el.aiBaseUrl.addEventListener('change', onAiInput);
    el.aiModel.addEventListener('change', onAiInput);
    el.aiKey.addEventListener('change', onAiInput);
    el.aiTestBtn.addEventListener('click', () => { testAiConnection(); });

    // hand control popover
    el.handsClose.addEventListener('click', () => toggleHandsPopover(false));
    el.handsToggleBtn.addEventListener('click', () => {
      if (S.gesture.active || S.gesture.state === 'loading') stopHands();
      else startHands();
    });

    const onPref = (input, fn) => {
      input.addEventListener('change', () => { fn(); saveState(); });
    };
    const bindRange = (input, key, label) => {
      input.addEventListener('input', () => {
        const [lo, hi] = PREF_RANGES[key];
        const value = clamp(Math.round(Number(input.value) || 0), lo, hi);
        S.prefs[key] = value;
        label.textContent = String(value);
        applyPrefs();
      });
      input.addEventListener('change', saveState);
    };

    bindRange(el.prefRadius, 'radius', el.radiusVal);
    bindRange(el.prefIdleW, 'idleW', el.idleWVal);
    bindRange(el.prefIdleH, 'idleH', el.idleHVal);
    bindRange(el.prefOpenW, 'openW', el.openWVal);
    bindRange(el.prefOpenH, 'openH', el.openHVal);

    onPref(el.prefAccentFromArt, () => {
      S.prefs.accentFromArt = el.prefAccentFromArt.checked;
      applyPrefs();
      syncPrefsUI();
    });
    el.prefAccentColor.addEventListener('input', () => {
      const color = String(el.prefAccentColor.value || '').toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(color)) return;
      S.prefs.accentColor = color;
      S.prefs.accentFromArt = false;
      applyPrefs();
      syncPrefsUI();
    });
    el.prefAccentColor.addEventListener('change', saveState);
    for (const sw of el.swatches) sw.addEventListener('click', () => setAccentColor(sw.dataset.color));
    onPref(el.prefSurface, () => { S.prefs.surface = el.prefSurface.value; applyPrefs(); });
    onPref(el.prefAnimations, () => { S.prefs.animations = el.prefAnimations.checked; applyPrefs(); });
    onPref(el.prefTheme, () => { S.prefs.theme = ['dark', 'light', 'system'].includes(el.prefTheme.value) ? el.prefTheme.value : 'dark'; applyPrefs(); });
    onPref(el.prefGameMode, () => { S.prefs.gameMode = el.prefGameMode.checked; applyPrefs(); });
    onPref(el.prefShowEyes, () => { S.prefs.showEyes = el.prefShowEyes.checked; applyPrefs(); });
    onPref(el.prefShowViz, () => { S.prefs.showVisualizer = el.prefShowViz.checked; applyPrefs(); });
    onPref(el.prefVizStyle, () => { S.prefs.vizStyle = el.prefVizStyle.value === 'dots' ? 'dots' : 'bars'; applyPrefs(); });
    onPref(el.prefOnlineCovers, () => setOnlineCovers(el.prefOnlineCovers.checked));
    onPref(el.prefSyncedLyrics, () => { S.prefs.syncedLyrics = el.prefSyncedLyrics.checked; applyPrefs(); });

    for (const cb of el.prefTabs) {
      cb.addEventListener('change', () => {
        const key = cb.dataset.prefTab;
        if (!cb.checked && !TAB_KEYS.some((other) => other !== key && S.prefs.tabs[other])) {
          cb.checked = true;
          showToast('Keep at least one tab on', { icon: 'info', type: 'info', duration: 1800 });
          return;
        }
        S.prefs.tabs[key] = cb.checked;
        applyPrefs();
        saveState();
      });
    }
    for (const cb of el.prefCards) {
      cb.addEventListener('change', () => {
        S.prefs.cards[cb.dataset.prefCard] = cb.checked;
        applyPrefs();
        saveState();
      });
    }
    el.prefsResetBtn.addEventListener('click', () => {
      S.prefs = normalizePrefs({});
      applyPrefs(true);
      if (S.prefs.accentFromArt && !el.artImg.hidden && el.artImg.naturalWidth) extractAccent(el.artImg);
      syncPrefsUI();
      saveState();
      showToast('Customization reset', { icon: 'check', duration: 1800 });
    });

    el.autostartToggle.addEventListener('change', async () => {
      const want = el.autostartToggle.checked;
      try {
        const ok = await api.setAutostart(want);
        if (!ok) {
          el.autostartToggle.checked = !want;
          showToast('Could not change startup setting', { icon: 'alert', type: 'error', duration: 2600 });
        } else {
          showToast(want ? 'Notch will start with Windows' : 'Notch will not start with Windows', { icon: 'check', duration: 2400 });
        }
      } catch {
        el.autostartToggle.checked = !want;
      }
    });
    el.quitBtn.addEventListener('click', () => api.quit());

    // toast action
    el.toastAction.addEventListener('click', () => {
      const fn = cache.toastActionFn;
      hideToastNow();
      if (fn) { try { fn(); } catch { /* ignore */ } }
    });

    // typing keeps the notch open; leaving an input releases the automatic pin
    el.notch.addEventListener('focusin', (e) => {
      if (!isEditableTarget(e.target)) return;
      if (S.pinMode === 0) { S.pinMode = 2; updateChrome(); }
    });
    el.notch.addEventListener('focusout', () => {
      setTimeout(() => {
        if (S.pinMode !== 2) return;
        const active = document.activeElement;
        if (active && el.notch.contains(active) && isEditableTarget(active)) return;
        S.pinMode = 0;
        updateChrome();
        maybeCollapse();
      }, 120);
    });

    // close popovers on an outside press
    document.addEventListener('pointerdown', (e) => {
      const t = e.target;
      if (S.focusOpen && !(t.closest && t.closest('#focusPop, #focusPill'))) {
        S.focusOpen = false;
        el.focusPop.hidden = true;
        updateFocusUI();
      }
      if (S.settingsOpen && !(t.closest && t.closest('#settingsPop, #settingsBtn'))) {
        S.settingsOpen = false;
        el.settingsPop.hidden = true;
      }
      if (S.aiOpen && !(t.closest && t.closest('#aiPop, #aiBtn'))) {
        S.aiOpen = false;
        el.aiPop.hidden = true;
        el.aiBtn.classList.remove('active');
        el.aiBtn.setAttribute('aria-pressed', 'false');
      }
      if (S.handsOpen && !(t.closest && t.closest('#handsPop, #handsBtn'))) {
        S.handsOpen = false;
        el.handsPop.hidden = true;
        const on = S.gesture.active && S.gesture.state !== 'stopped';
        el.handsBtn.classList.toggle('active', on);
        el.handsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }, true);

    // keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (S.focusOpen || S.settingsOpen || S.aiOpen || S.handsOpen) { closePopovers(); e.preventDefault(); return; }
        if (S.agendaOpen) { closeAgendaForm(); e.preventDefault(); return; }
        const active = document.activeElement;
        if (active && el.notch.contains(active) && active.matches && active.matches('textarea, input')) {
          active.blur();
          e.preventDefault();
          return;
        }
        if (S.expanded) { collapseNow(); e.preventDefault(); }
        return;
      }
      if (e.code === 'Space') {
        const t = e.target;
        if (t && t.closest && t.closest('input, textarea, button, [contenteditable]')) return;
        if (S.expanded && S.activeTab === 'media' && S.media.hasSession && S.media.canPlayPause) {
          e.preventDefault();
          togglePlay();
        }
      }
    });

    // external drag and drop onto the shelf
    window.addEventListener('pointerdown', (e) => {
      S.textDragGuard = !!(e.target && e.target.closest && e.target.closest('textarea, input'));
    }, true);
    window.addEventListener('pointerup', () => { S.textDragGuard = false; }, true);
    window.addEventListener('dragend', () => {
      S.textDragGuard = false;
      if (S.dragActive) { S.dragDepth = 0; setDragActive(false); }
    }, true);

    window.addEventListener('dragenter', (e) => {
      if (S.textDragGuard || !shelfTabOn() || !hasPayload(e.dataTransfer)) return;
      e.preventDefault();
      S.dragDepth++;
      setDragActive(true);
    });
    window.addEventListener('dragover', (e) => {
      if (S.textDragGuard || !shelfTabOn() || !hasPayload(e.dataTransfer)) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch { /* ignore */ }
      if (!S.dragActive) setDragActive(true);
    });
    window.addEventListener('dragleave', () => {
      if (S.textDragGuard || !S.dragActive) return;
      S.dragDepth = Math.max(0, S.dragDepth - 1);
      if (S.dragDepth === 0) setDragActive(false);
    });
    window.addEventListener('drop', async (e) => {
      const dt = e.dataTransfer;
      if (!shelfTabOn()) { e.preventDefault(); return; }
      if (!dt || S.textDragGuard || !hasPayload(dt)) return;
      e.preventDefault();
      S.dragDepth = 0;
      setDragActive(false);

      const files = [];
      try { for (const f of Array.from(dt.files || [])) files.push(f); } catch { /* ignore */ }
      const paths = [];
      for (const f of files) {
        const p = api.getPathForFile(f);
        if (p) paths.push(p);
      }
      if (paths.length) { await addPaths(paths); return; }

      let text = '';
      try { text = dt.getData('text/plain') || ''; } catch { /* ignore */ }
      if (text && text.trim()) {
        addText(text);
      } else if (files.length) {
        showToast('Could not read the dropped item', { icon: 'alert', type: 'error', duration: 2500 });
      }
    });
  }

  // ---------------------------------------------------------------- helper events + clock tick

  function onHelperEvent(msg) {
    if (msg.type === 'gesture') return;
    if (msg.type === 'fullscreen') { onFullscreen(msg); return; }
    if (!msg || !msg.type) return;
    if (msg.type === 'ready' || msg.type === 'audio-ready') {
      if (!S.helperOk) { S.helperOk = true; updateStatsUI(); }
      return;
    }
    if (msg.type === 'clipboard') {
      onClipboardContent(msg.kind, { text: msg.text, dataUrl: msg.dataUrl, width: msg.width, height: msg.height });
      return;
    }
    if (msg.type === 'media') { S.helperOk = true; onMedia(msg); return; }
    if (msg.type === 'audio') {
      if (Array.isArray(msg.levels)) {
        S.audioLevels = msg.levels.slice(0, 8).map((v) => clamp(Number(v) || 0, 0, 1));
        S.audioAt = performance.now();
      }
      return;
    }
    if (msg.type === 'stats') { onStats(msg); return; }
    if (msg.type === 'helper-down') {
      S.helperOk = false;
      S.highCpuSince = 0;
      updateStatsUI();
      updateChrome();
      return;
    }
    if (msg.type === 'helper-error' || msg.type === 'audio-error') {
      console.warn('[helper]', msg.message || msg.type);
    }
  }

  function tick() {
    const now = Date.now();
    checkFocusDone(now);
    updateFocusUI(now);
    updateChrome(now);
    const d = new Date(now);
    const minuteKey = dateKey(d) + '|' + d.getHours() + '|' + d.getMinutes();
    if (cache.minuteKey !== minuteKey) {
      cache.minuteKey = minuteKey;
      if (!S.agendaOpen) renderAgenda();
    }
  }

  // ---------------------------------------------------------------- startup

  function init() {
    hydrateIcons();
    buildViz();
    applyPrefs(true);
    syncPrefsUI();
    syncAiUI();
    renderAiMessages();
    updateHandsUI();

    el.notesInput.value = S.notes;
    el.notesState.textContent = 'Saved';

    bindEvents();
    initShelf();
    renderClipboard();
    renderAgenda();
    renderWeather();
    updateMediaUI();
    updateStatsUI();
    updateFocusUI();

    if (window.matchMedia) {
      const mqLight = window.matchMedia('(prefers-color-scheme: light)');
      const onScheme = () => { if (S.prefs.theme === 'system') applyPrefs(); };
      if (mqLight.addEventListener) mqLight.addEventListener('change', onScheme);
      else if (mqLight.addListener) mqLight.addListener(onScheme);
    }

    api.onCursorInside(onCursorInside);
    api.onCursorPoint(onCursorPoint);
    api.onGestureFrame(onGestureFrame);
    api.onGestureStatus(onGestureStatus);
    api.onHelperEvent(onHelperEvent);
    api.onDownloads(onDownloads);
    api.onPinOpen(() => {
      S.pinMode = 1;
      if (!S.expanded) expandNotch();
      updateChrome();
    });
    if (api.hello) api.hello();
    pushHitRect();

    tick();
    setInterval(tick, 200);
    setInterval(() => { if (S.weather.city.trim()) refreshWeather(true); }, 15 * 60 * 1000);
    if (S.weather.city.trim()) refreshWeather(true);
    requestFrame();

    setTimeout(pollClipboard, 350);
    setInterval(pollClipboard, 900);
    setInterval(() => {
      if (!S.clipboard.length) return;
      for (const row of $$('.clip-item', el.clipList)) {
        const it = S.clipboard.find((c) => c.id === row.dataset.id);
        const meta = row.querySelector('.clip-meta');
        if (it && meta) meta.textContent = clipMetaFor(it);
      }
    }, 20000);

    window.addEventListener('beforeunload', () => {
      clearTimeout(S.notesTimer);
      S.notes = el.notesInput.value;
      saveState();
      stopCamera();
    });

    // Small test surface, only available with ?debug=1
    if (new URLSearchParams(location.search).has('debug')) {
      window.__notchDebug = {
        open(tab) {
          S.pinMode = 1;
          if (!S.expanded) expandNotch();
          if (tab) switchTab(tab);
          updateChrome();
          return true;
        },
        close() { collapseNow(); return true; },
        state() {
          return {
            expanded: S.expanded, tab: S.activeTab, pinMode: S.pinMode,
            shelf: S.shelf.length, clipboard: S.clipboard.length,
            media: S.media, stats: S.stats, focus: { ...S.focus },
            downloads: S.downloads, cameraOn: S.camera.on,
            recording: S.recording.active, cursorInside: S.cursorInside,
            helperOk: S.helperOk, artShown: !el.artImg.hidden, artSource: S.artSource,
            prefs: JSON.parse(JSON.stringify(S.prefs)), rect: currentHitRect()
          };
        },
        media(msg) { onMedia(msg); },
        stats(msg) { onStats(msg); },
        audio(levels) { S.audioLevels = levels.map((v) => clamp(Number(v) || 0, 0, 1)); S.audioAt = performance.now(); },
        cursor(inside) { onCursorInside(inside); },
        addPaths(paths) { return addPaths(paths); },
        addText(text) { addText(text); },
        focusStart(min) { if (min) setFocusPreset(min); if (!S.focus.running) toggleFocusTimer(); return true; },
        focusFinish() { S.focus.running = true; S.focus.endsAt = Date.now() - 5; checkFocusDone(Date.now()); return true; },
        showToast(text, opts) { showToast(text, opts); },
        downloads(active) { onDownloads({ active: active || [], completed: [] }); },
        setNotes(text) { el.notesInput.value = text; S.notes = text; el.notesInput.dispatchEvent(new Event('input')); },
        cursorPoint(dx, dy) { onCursorPoint({ dx, dy }); return { x: eye.tx, y: eye.ty }; },
        ai() { return { ...S.ai, messages: S.ai.messages.slice() }; },
        openAi() { return toggleAiPopover(true); },
        openHands() { return toggleHandsPopover(true); },
        gestureState() { return { ...S.gesture, landmarks: S.gesture.landmarks.length }; },
        gestureStatus(data) { onGestureStatus(data); },
        gestureFrame(data) { onGestureFrame(data); },
        lyricsSet(lrc) { S.lyrics.key = 'debug'; S.lyrics.lines = parseLrc(lrc); S.lyrics.idx = -2; updateLyricLine(); return S.lyrics.lines.length; },
        lyricState() { return { hidden: el.lyricLine.hidden, text: el.lyricLine.textContent, lines: S.lyrics.lines.length, idx: S.lyrics.idx }; },
        fetchLyrics(info) { return api.fetchLyrics(info); },
        weather() { return JSON.parse(JSON.stringify(S.weather)); },
        setWeatherCity(city) { setWeatherCity(city); return true; },
        refreshWeather() { refreshWeather(true); return true; },
        openWeatherSettings() { openWeatherSettings(); return true; },
        game() { return { gameMode: S.prefs.gameMode, active: S.fullscreen.active, app: S.fullscreen.app, hidden: S.gameHidden }; },
        fullscreen(active, app) { onFullscreen({ active, app: app || '' }); return this.game(); }
      };
    }
  }

  init();
})();
