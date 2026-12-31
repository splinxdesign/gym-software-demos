const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gymApi', {
  launch: id => ipcRenderer.invoke('gym:launch', id),
  setConfig: c => ipcRenderer.invoke('gym:set-config', c),
  joinInfo: () => ipcRenderer.invoke('gym:join-info'),
  takeQueued: () => ipcRenderer.invoke('gym:take-queued'),
  onNewMember: cb => ipcRenderer.on('gym:new-member', (e, m) => cb(m)),
  wa: {
    connect: () => ipcRenderer.invoke('wa:connect'),
    status: () => ipcRenderer.invoke('wa:status'),
    logout: () => ipcRenderer.invoke('wa:logout'),
    send: (number, text) => ipcRenderer.invoke('wa:send', number, text),
    onQR: cb => ipcRenderer.on('wa:qr', (e, d) => cb(d)),
    onStatus: cb => ipcRenderer.on('wa:status', (e, s) => cb(s))
  }
});
