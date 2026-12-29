'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

function subscribe(channel, callback) {
  const handler = (_event, payload) => {
    try { callback(payload); } catch (err) { console.error(err); }
  };
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('notch', {
  hello: () => ipcRenderer.send('notch:hello'),
  setHitRect: (rect) => ipcRenderer.send('notch:set-hit-rect', rect),
  onCursorInside: (cb) => subscribe('cursor-inside', cb),
  onCursorPoint: (cb) => subscribe('cursor-point', cb),
  onHelperEvent: (cb) => subscribe('helper-event', cb),
  onDownloads: (cb) => subscribe('downloads:update', cb),
  onPinOpen: (cb) => subscribe('notch:pin-open', cb),
  onGestureFrame: (cb) => subscribe('gesture:frame', cb),
  onGestureStatus: (cb) => subscribe('gesture:status', cb),
  startGesture: () => ipcRenderer.invoke('gesture:start'),
  stopGesture: () => ipcRenderer.invoke('gesture:stop'),
  aiChat: (payload) => ipcRenderer.invoke('ai:chat', payload),
  fetchLyrics: (info) => ipcRenderer.invoke('lyrics:get', info),
  getWeather: (info) => ipcRenderer.invoke('weather:get', info),

  helperCommand: (cmd) => ipcRenderer.send('helper:command', cmd),

  getPathForFile: (file) => {
    try { return webUtils.getPathForFile(file) || ''; } catch { return ''; }
  },
  fetchCover: (info) => ipcRenderer.invoke('media:cover', info),
  shelfInspect: (paths) => ipcRenderer.invoke('shelf:inspect', paths),
  shelfStartDrag: (payload) => ipcRenderer.send('shelf:drag-out', payload),
  shelfAction: (action, path) => ipcRenderer.invoke('shelf:action', { action, path }),
  shelfZip: (paths) => ipcRenderer.invoke('shelf:zip', paths),

  clipboardRead: () => ipcRenderer.invoke('clipboard:read'),
  clipboardWrite: (item) => ipcRenderer.invoke('clipboard:write', item),

  getCaptureSource: () => ipcRenderer.invoke('recording:source'),
  saveRecording: (data) => ipcRenderer.invoke('recording:save', { data }),

  setGameHidden: (hidden) => ipcRenderer.send('game:set-hidden', !!hidden),

  getAutostart: () => ipcRenderer.invoke('app:get-autostart'),
  setAutostart: (enabled) => ipcRenderer.invoke('app:set-autostart', enabled),
  quit: () => ipcRenderer.send('app:quit')
});
