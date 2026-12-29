'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gestureBridge', {
  frame: (data) => ipcRenderer.send('gesture:frame', data),
  status: (data) => ipcRenderer.send('gesture:status', data)
});
