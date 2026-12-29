// Isolated bridge: the page never sees Node, only the few desktop calls Folio needs.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('folioDesktop', {
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('folio:app-version'),
  setTitleBarTheme: (theme) => ipcRenderer.invoke('folio:titlebar-theme', theme),
  google: {
    status: () => ipcRenderer.invoke('folio:google-status'),
    connect: () => ipcRenderer.invoke('folio:google-connect'),
    disconnect: () => ipcRenderer.invoke('folio:google-disconnect'),
    accessToken: (opts) => ipcRenderer.invoke('folio:google-token', opts || {}),
    setCustomCredentials: (creds) => ipcRenderer.invoke('folio:google-custom', creds || {}),
    customCredentials: () => ipcRenderer.invoke('folio:google-custom-get'),
  },
});
