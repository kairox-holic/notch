'use strict';

const {
  app, BrowserWindow, ipcMain, screen, shell, clipboard, nativeImage,
  desktopCapturer, session, globalShortcut, Tray, Menu
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const https = require('node:https');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const AdmZip = require('adm-zip');

const WIN_W = 760;
const WIN_H = 700;
const IDLE_RECT = { x: Math.round((WIN_W - 208) / 2), y: 0, w: 208, h: 32 };
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp']);

let win = null;
let tray = null;
let helper = null;
let mediaBridge = null;
let clipboardBridge = null;
let quitting = false;
let hitRect = { ...IDLE_RECT };
let cursorInside = false;
let cursorTimer = null;
let downloadTimer = null;
let downloadsDir = '';
const activeDownloads = new Map();

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'win32') app.setAppUserModelId('com.notch.windows');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => openPinned());
  app.whenReady().then(onReady);
}

function onReady() {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'media' || permission === 'display-capture' ||
      permission === 'clipboard-read' || permission === 'clipboard-sanitized-write');
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'media' || permission === 'display-capture';
  });
  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } })
      .then((sources) => {
        const primary = screen.getPrimaryDisplay();
        const match = sources.find((s) => String(s.display_id) === String(primary.id)) || sources[0];
        if (match) callback({ video: match, audio: 'loopback' });
        else callback({});
      })
      .catch(() => callback({}));
  });

  registerIpc();
  createWindow();
  createTray();
  startHelper();
  startDownloadWatcher();

  if (!globalShortcut.register('CommandOrControl+Alt+N', openPinned)) {
    console.warn('Could not register Ctrl+Alt+N');
  }

  cursorTimer = setInterval(checkCursor, 40);
}

app.on('before-quit', () => {
  quitting = true;
  if (cursorTimer) clearInterval(cursorTimer);
  if (downloadTimer) clearInterval(downloadTimer);
  globalShortcut.unregisterAll();
  if (helper) {
    try { helper.stdin.end(); helper.kill(); } catch { /* ignore */ }
    helper = null;
  }
  if (mediaBridge) {
    try { mediaBridge.stdin.end(); mediaBridge.kill(); } catch { /* ignore */ }
    mediaBridge = null;
  }
  if (clipboardBridge) {
    try { clipboardBridge.stdin.end(); clipboardBridge.kill(); } catch { /* ignore */ }
    clipboardBridge = null;
  }
  if (tray) {
    try { tray.destroy(); } catch { /* ignore */ }
    tray = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ------------------------------------------------------------------ window

function createWindow() {
  const display = screen.getPrimaryDisplay();
  const b = display.bounds;

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: b.x + Math.round((b.width - WIN_W) / 2),
    y: b.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    title: 'Notch',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  win.setMenu(null);
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true);
  const loadOptions = process.env.NOTCH_DEBUG === '1' ? { query: { debug: '1' } } : undefined;
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), loadOptions);

  win.once('ready-to-show', () => {
    if (!win) return;
    win.showInactive();
    win.setAlwaysOnTop(true, 'screen-saver');
    sendToRenderer('helper-event', { type: 'window-ready' });
  });

  win.on('closed', () => {
    win = null;
  });
}

function sendToRenderer(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function openPinned() {
  if (!win) return;
  win.showInactive();
  win.setAlwaysOnTop(true, 'screen-saver');
  sendToRenderer('notch:pin-open');
}

function setIgnore(ignore) {
  if (!win) return;
  try { win.setIgnoreMouseEvents(ignore); } catch { /* ignore */ }
}

function checkCursor() {
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  let pt;
  try { pt = screen.getCursorScreenPoint(); } catch { return; }
  const [wx, wy] = win.getPosition();
  const inside =
    pt.x >= wx + hitRect.x && pt.x <= wx + hitRect.x + hitRect.w &&
    pt.y >= wy + hitRect.y && pt.y <= wy + hitRect.y + hitRect.h;

  if (inside !== cursorInside) {
    cursorInside = inside;
    setIgnore(!inside);
    sendToRenderer('cursor-inside', inside);
  }
}

// ------------------------------------------------------------------ tray

function createTray() {
  try {
    const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
    const image = nativeImage.createFromPath(iconPath);
    if (image.isEmpty()) return;
    tray = new Tray(image.resize({ width: 16, height: 16 }));
    tray.setToolTip('Notch — Ctrl+Alt+N');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open Notch', click: () => openPinned() },
      { type: 'separator' },
      { label: 'Quit Notch', click: () => { quitting = true; app.quit(); } }
    ]));
    tray.on('click', () => openPinned());
  } catch (err) {
    console.error('Tray failed:', err.message);
  }
}

// ------------------------------------------------------------------ media / stats helper

function helperPath() {
  return path.join(__dirname, '..', 'helper', 'publish', 'NotchHelper.exe');
}

function wireHelperProcess(proc, label, onExit) {
  proc.stdin.on('error', () => { /* helper went away */ });
  proc.stderr.on('data', (d) => {
    const s = String(d).trim();
    if (s) console.error('[' + label + ']', s.slice(0, 500));
  });
  const rl = readline.createInterface({ input: proc.stdout });
  rl.on('line', (line) => {
    try {
      const msg = JSON.parse(line);
      sendToRenderer('helper-event', msg);
    } catch {
      // ignore non-JSON output
    }
  });
  proc.on('exit', () => {
    if (quitting) return;
    onExit();
  });
}

function startHelper() {
  startCoreHelper();
  startMediaBridge();
  startClipboardBridge();
}

// C# helper: audio levels + CPU / RAM / battery
function startCoreHelper() {
  if (helper || quitting) return;
  const exe = helperPath();
  if (!fs.existsSync(exe)) {
    console.warn('Notch core helper is not built:', exe);
    return;
  }

  let proc;
  try {
    proc = spawn(exe, [], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (err) {
    console.error('Core helper spawn failed:', err.message);
    setTimeout(startCoreHelper, 3000);
    return;
  }
  helper = proc;
  wireHelperProcess(proc, 'helper', () => {
    if (helper === proc) helper = null;
    sendToRenderer('helper-event', { type: 'helper-down' });
    setTimeout(startCoreHelper, 2500);
  });
}

// PowerShell bridge: Windows media sessions (SMTC)
function startMediaBridge() {
  if (mediaBridge || quitting) return;
  const script = path.join(__dirname, '..', 'helper', 'media-bridge.ps1');
  if (!fs.existsSync(script)) {
    console.warn('Media bridge script is missing:', script);
    return;
  }
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

  let proc;
  try {
    proc = spawn(ps, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
  } catch (err) {
    console.error('Media bridge spawn failed:', err.message);
    setTimeout(startMediaBridge, 3000);
    return;
  }
  mediaBridge = proc;
  wireHelperProcess(proc, 'media', () => {
    if (mediaBridge === proc) mediaBridge = null;
    sendToRenderer('helper-event', { type: 'helper-down' });
    setTimeout(startMediaBridge, 2500);
  });
}

// PowerShell bridge: clipboard history watcher
function startClipboardBridge() {
  if (clipboardBridge || quitting) return;
  const script = path.join(__dirname, '..', 'helper', 'clipboard-bridge.ps1');
  if (!fs.existsSync(script)) {
    console.warn('Clipboard bridge script is missing:', script);
    return;
  }
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

  let proc;
  try {
    proc = spawn(ps, ['-STA', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
  } catch (err) {
    console.error('Clipboard bridge spawn failed:', err.message);
    setTimeout(startClipboardBridge, 3000);
    return;
  }
  clipboardBridge = proc;
  wireHelperProcess(proc, 'clipboard', () => {
    if (clipboardBridge === proc) clipboardBridge = null;
    setTimeout(startClipboardBridge, 2500);
  });
}

// ------------------------------------------------------------------ cover art fallback

const coverCache = new Map();
let coverCacheBytes = 0;
const COVER_CACHE_MAX = 24;
const COVER_CACHE_BYTES = 16 * 1024 * 1024;
const COVER_OK_TTL = 12 * 60 * 60 * 1000;

function coverText(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function coverName(value) {
  return coverText(value, 160).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function coverShortName(value) {
  return coverName(coverText(value, 160).replace(/\s*[\(\[].*?[\)\]]\s*/g, ' '));
}

function rememberCover(key, dataUrl) {
  const prev = coverCache.get(key);
  if (prev) {
    coverCache.delete(key);
    coverCacheBytes -= prev.dataUrl.length;
  }
  coverCache.set(key, { at: Date.now(), dataUrl });
  coverCacheBytes += dataUrl.length;
  while (coverCache.size > COVER_CACHE_MAX || coverCacheBytes > COVER_CACHE_BYTES) {
    const oldest = coverCache.keys().next().value;
    if (oldest === key) break;
    coverCacheBytes -= coverCache.get(oldest).dataUrl.length;
    coverCache.delete(oldest);
  }
}

function fetchCoverBuffer(url, timeoutMs, maxBytes, redirects = 0) {
  return new Promise((resolve, reject) => {
    let parsed;
    try { parsed = new URL(url); } catch { reject(new Error('Bad URL')); return; }
    if (parsed.protocol !== 'https:') { reject(new Error('HTTPS required')); return; }
    const req = https.get(parsed, { headers: { 'User-Agent': 'Notch/1.0 (Windows)', Accept: '*/*' } }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 3) { reject(new Error('Too many redirects')); return; }
        let next;
        try { next = new URL(res.headers.location, parsed).toString(); } catch { reject(new Error('Bad redirect')); return; }
        fetchCoverBuffer(next, timeoutMs, maxBytes, redirects + 1).then(resolve, reject);
        return;
      }
      if (status !== 200) { res.resume(); reject(new Error('HTTP ' + status)); return; }
      const chunks = [];
      let total = 0;
      res.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) { req.destroy(new Error('Too large')); return; }
        chunks.push(chunk);
      });
      res.on('end', () => {
        const body = Buffer.concat(chunks);
        if (!body.length) { reject(new Error('Empty response')); return; }
        resolve({ type: String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase(), body });
      });
      res.on('error', reject);
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Timed out')));
    req.on('error', reject);
  });
}

function pickCoverTrack(list, title, artist, album) {
  const wantTitle = coverName(title);
  const wantShort = coverShortName(title);
  const wantArtist = coverName(artist);
  const wantAlbum = coverName(album);
  const same = (a, b) => !!(a && b && (a === b || a.includes(b) || b.includes(a)));
  let best = null;
  let bestScore = 0;
  for (const r of list) {
    if (!r || !r.artworkUrl100) continue;
    const rt = coverName(r.trackName);
    const rtShort = coverShortName(r.trackName);
    let score = 0;
    if (rt === wantTitle || (wantShort && rtShort === wantShort)) score = 5;
    else if (same(rt, wantTitle) || same(rtShort, wantShort)) score = 3;
    else continue; // never use a cover for a different song
    if (same(coverName(r.artistName), wantArtist)) score += 2;
    if (same(coverName(r.collectionName), wantAlbum)) score += 2;
    if (score > bestScore) {
      best = r;
      bestScore = score;
    }
  }
  return best;
}

async function fetchSongCover(info) {
  const title = coverText(info && info.title, 120);
  if (!title) return { ok: false };
  const artist = coverText(info && info.artist, 120);
  const album = coverText(info && info.album, 120);
  const artistUse = artist && !/^unknown artist$/i.test(artist) ? artist : '';
  const term = (artistUse ? artistUse + ' ' : '') + title;
  const key = term.toLowerCase();
  const cached = coverCache.get(key);
  if (cached) {
    if (Date.now() - cached.at < COVER_OK_TTL) return { ok: true, dataUrl: cached.dataUrl };
    coverCache.delete(key);
    coverCacheBytes -= cached.dataUrl.length;
  }

  try {
    const searchUrl = 'https://itunes.apple.com/search?term=' + encodeURIComponent(term.slice(0, 160)) +
      '&entity=song&limit=6&media=music';
    const search = await fetchCoverBuffer(searchUrl, 9000, 512 * 1024);
    let data = null;
    try { data = JSON.parse(search.body.toString('utf8')); } catch { data = null; }
    const results = data && Array.isArray(data.results) ? data.results : [];
    const pick = pickCoverTrack(results, title, artistUse, album);
    if (pick) {
      const artUrl = String(pick.artworkUrl100).replace(/\/\d+x\d+bb\.(jpg|jpeg|png|webp)(\?.*)?$/i, '/600x600bb.jpg');
      const img = await fetchCoverBuffer(artUrl, 12000, 4 * 1024 * 1024);
      if (/^image\/(jpeg|jpg|png|webp|gif)$/.test(img.type)) {
        const mime = img.type === 'image/jpg' ? 'image/jpeg' : img.type;
        const dataUrl = 'data:' + mime + ';base64,' + img.body.toString('base64');
        rememberCover(key, dataUrl);
        return { ok: true, dataUrl };
      }
    }
  } catch { /* network or bad response */ }
  return { ok: false };
}

// ------------------------------------------------------------------ cursor / hit area IPC

function registerIpc() {
  ipcMain.on('notch:set-hit-rect', (_e, rect) => {
    if (!rect || typeof rect.x !== 'number' || typeof rect.y !== 'number' ||
        typeof rect.w !== 'number' || typeof rect.h !== 'number') return;
    hitRect = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    checkCursor();
  });

  ipcMain.on('notch:hello', () => {
    checkCursor();
    sendToRenderer('cursor-inside', cursorInside);
  });

  ipcMain.on('helper:command', (_e, cmd) => {
    if (typeof cmd !== 'string' || !cmd.trim()) return;
    if (mediaBridge && mediaBridge.stdin.writable) {
      try { mediaBridge.stdin.write(cmd.trim() + '\n'); } catch { /* ignore */ }
    }
  });

  ipcMain.handle('shelf:inspect', (_e, paths) => inspectPaths(paths));

  ipcMain.on('shelf:drag-out', (event, payload) => {
    try {
      const p = payload && payload.path;
      if (!p || !fs.existsSync(p)) return;
      let img = payload.icon ? nativeImage.createFromDataURL(payload.icon) : nativeImage.createEmpty();
      if (img.isEmpty()) {
        img = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon@2x.png'));
      }
      if (img.isEmpty()) {
        img = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png'));
      }
      if (img.isEmpty()) return;
      event.sender.startDrag({ file: p, icon: img });
    } catch (err) {
      console.error('Drag out failed:', err.message);
    }
  });

  ipcMain.handle('shelf:action', async (_e, payload) => {
    const action = payload && payload.action;
    const p = payload && payload.path;
    try {
      if (action === 'show-folder') {
        if (!p) return { ok: false };
        let dir = p;
        try { if (fs.statSync(p).isFile()) dir = path.dirname(p); } catch { dir = path.dirname(p); }
        await shell.openPath(dir);
        return { ok: true };
      }
      if (!p) return { ok: false, error: 'Missing path' };

      if (action === 'open') {
        const err = await shell.openPath(p);
        return err ? { ok: false, error: err } : { ok: true };
      }
      if (action === 'reveal') {
        shell.showItemInFolder(p);
        return { ok: true };
      }
      if (action === 'copy-path') {
        clipboard.writeText(p);
        return { ok: true };
      }
      if (action === 'copy-image') {
        const img = nativeImage.createFromPath(p);
        if (!img.isEmpty()) {
          clipboard.writeImage(img);
          return { ok: true };
        }
        clipboard.writeText(p);
        return { ok: true, fallback: 'path' };
      }
      return { ok: false, error: 'Unknown action' };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('shelf:zip', async (_e, paths) => zipPaths(paths));

  ipcMain.handle('media:cover', (_e, info) => fetchSongCover(info || {}));

  ipcMain.handle('clipboard:read', () => {
    try {
      const text = clipboard.readText();
      if (text && text.trim()) return { type: 'text', text };
      const img = clipboard.readImage();
      if (!img.isEmpty()) {
        const size = img.getSize();
        const dataUrl = img.toDataURL();
        if (dataUrl.length <= 7000000) {
          return { type: 'image', dataUrl, width: size.width, height: size.height };
        }
      }
    } catch { /* clipboard busy */ }
    return null;
  });

  ipcMain.handle('clipboard:write', (_e, item) => {
    try {
      if (!item) return false;
      if (item.type === 'text') {
        clipboard.writeText(String(item.text ?? ''));
        return true;
      }
      if (item.type === 'image' && item.dataUrl) {
        const img = nativeImage.createFromDataURL(item.dataUrl);
        if (!img.isEmpty()) {
          clipboard.writeImage(img);
          return true;
        }
      }
    } catch { /* ignore */ }
    return false;
  });

  ipcMain.handle('recording:source', async () => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 0, height: 0 }
      });
      const primary = screen.getPrimaryDisplay();
      const match = sources.find((s) => String(s.display_id) === String(primary.id)) || sources[0];
      return match ? match.id : null;
    } catch {
      return null;
    }
  });

  ipcMain.handle('recording:save', async (_e, payload) => {
    try {
      const data = Buffer.from(payload && payload.data ? payload.data : []);
      if (!data.length) return { ok: false, error: 'Recording was empty' };
      const dir = path.join(app.getPath('videos'), 'Notch Recordings');
      fs.mkdirSync(dir, { recursive: true });
      const stamp = timestamp();
      let out = path.join(dir, 'Notch-' + stamp + '.webm');
      let n = 2;
      while (fs.existsSync(out)) out = path.join(dir, 'Notch-' + stamp + '-' + n++ + '.webm');
      fs.writeFileSync(out, data);
      return { ok: true, path: out, name: path.basename(out) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('app:get-autostart', () => {
    if (process.platform !== 'win32') return false;
    try {
      const s = app.getLoginItemSettings({ path: process.execPath, args: loginArgs() });
      return !!(s.openAtLogin || s.executableWillLaunchAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle('app:set-autostart', (_e, enabled) => {
    if (process.platform !== 'win32') return false;
    try {
      app.setLoginItemSettings({
        openAtLogin: !!enabled,
        path: process.execPath,
        args: loginArgs()
      });
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.on('app:quit', () => {
    quitting = true;
    app.quit();
  });
}

function loginArgs() {
  return app.isPackaged ? [] : [app.getAppPath()];
}

// ------------------------------------------------------------------ shelf helpers

function inspectPaths(paths) {
  if (!Array.isArray(paths)) return [];
  const out = [];
  for (const raw of paths.slice(0, 60)) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const item = inspectPath(raw);
    if (item) out.push(item);
  }
  return out;
}

function inspectPath(raw) {
  try {
    const full = path.resolve(raw);
    const st = fs.statSync(full);
    const isDir = st.isDirectory();
    if (!isDir && !st.isFile()) return null;

    const name = path.basename(full);
    const rawExt = isDir ? '' : path.extname(full).replace('.', '').toLowerCase();
    let ext = isDir ? 'folder' : (rawExt || 'file');
    let isImage = false;
    let thumb = null;

    if (!isDir && IMAGE_EXT.has('.' + rawExt)) {
      try {
        const img = nativeImage.createFromPath(full);
        if (!img.isEmpty()) {
          const size = img.getSize();
          const resized = (size.width > 260 || size.height > 260)
            ? img.resize(size.width >= size.height ? { width: 260, quality: 'good' } : { height: 260, quality: 'good' })
            : img;
          const url = resized.toDataURL();
          if (url && url.length > 30) {
            thumb = url;
            isImage = true;
          }
        }
      } catch { /* not a decodable image */ }
    }

    return {
      path: full,
      name,
      ext,
      isDir,
      isImage,
      size: isDir ? 0 : st.size,
      thumb
    };
  } catch {
    return null;
  }
}

function zipPaths(paths) {
  try {
    const valid = [];
    const seen = new Set();
    for (const raw of Array.isArray(paths) ? paths : []) {
      if (typeof raw !== 'string') continue;
      try {
        const full = path.resolve(raw);
        if (seen.has(full.toLowerCase())) continue;
        if (!fs.existsSync(full)) continue;
        seen.add(full.toLowerCase());
        valid.push(full);
      } catch { /* skip */ }
    }
    if (!valid.length) return { ok: false, error: 'No files to compress' };

    const zip = new AdmZip();
    const usedNames = new Map();
    for (const full of valid) {
      const base = path.basename(full);
      const unique = uniqueEntryName(base, usedNames);
      let st;
      try { st = fs.statSync(full); } catch { continue; }
      if (st.isDirectory()) {
        zip.addLocalFolder(full, unique);
      } else {
        zip.addLocalFile(full, '', unique);
      }
    }

    const dir = path.join(app.getPath('downloads'), 'Notch Shelf');
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, 'Notch-Shelf-' + timestamp() + '.zip');
    zip.writeZip(out);
    return { ok: true, path: out, name: path.basename(out), size: fs.statSync(out).size };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function uniqueEntryName(name, used) {
  const lower = name.toLowerCase();
  const count = used.get(lower) || 0;
  used.set(lower, count + 1);
  if (count === 0) return name;
  const ext = path.extname(name);
  const stem = ext ? name.slice(0, -ext.length) : name;
  return stem + ' (' + (count + 1) + ')' + ext;
}

function timestamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

// ------------------------------------------------------------------ downloads watcher

function startDownloadWatcher() {
  try { downloadsDir = app.getPath('downloads'); } catch { downloadsDir = ''; }
  if (!downloadsDir) return;
  if (downloadTimer) clearInterval(downloadTimer);
  downloadTimer = setInterval(scanDownloads, 700);
  scanDownloads();
}

function cleanDownloadName(name) {
  return name.replace(/\.(crdownload|part|opdownload)$/i, '');
}

function scanDownloads() {
  if (!downloadsDir || !win) return;
  let names;
  try { names = fs.readdirSync(downloadsDir); } catch { return; }

  const now = Date.now();
  const seen = new Set();
  const completed = [];
  let changed = false;

  for (const name of names) {
    if (!/\.(crdownload|part|opdownload)$/i.test(name)) continue;
    const full = path.join(downloadsDir, name);
    let st;
    try { st = fs.statSync(full); } catch { continue; }
    if (!st.isFile()) continue;
    seen.add(full);
    const existing = activeDownloads.get(full);
    if (!existing) {
      activeDownloads.set(full, {
        key: full,
        id: full,
        name: cleanDownloadName(name),
        size: st.size,
        startedAt: now
      });
      changed = true;
    } else if (existing.size !== st.size) {
      existing.size = st.size;
      changed = true;
    }
  }

  for (const [full, item] of [...activeDownloads]) {
    if (seen.has(full)) continue;
    activeDownloads.delete(full);
    let finalExists = false;
    try { finalExists = fs.existsSync(path.join(downloadsDir, item.name)); } catch { /* ignore */ }
    completed.push({
      name: item.name,
      size: item.size,
      startedAt: item.startedAt,
      completed: finalExists
    });
    changed = true;
  }

  if (changed) {
    sendToRenderer('downloads:update', {
      active: [...activeDownloads.values()].map((i) => ({
        key: i.key, name: i.name, size: i.size, startedAt: i.startedAt
      })),
      completed
    });
  }
}
