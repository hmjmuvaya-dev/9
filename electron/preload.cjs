'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  isDesktop: true,
  platform: process.platform,
  print: () => ipcRenderer.invoke('desktop:print'),
  getInfo: () => ipcRenderer.invoke('desktop:get-info'),
});
