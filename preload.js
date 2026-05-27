const { contextBridge, ipcRenderer } = require('electron');


contextBridge.exposeInMainWorld('electron', {

  isElectron: true,
  isDev: process.env.NODE_ENV === 'development'
});
