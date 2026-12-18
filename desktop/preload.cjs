const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('wildmark', {
  info: () => ipcRenderer.invoke('wildmark:info'),
  toggleFullscreen: () => ipcRenderer.send('wildmark:fullscreen'),
  quit: () => ipcRenderer.send('wildmark:quit'),
});
