const { contextBridge, ipcRenderer } = require('electron')
const api = {}
for (const fn of ['run', 'debug', 'stop', 'accounts', 'connect', 'post'])
  api[fn] = (...args) => ipcRenderer.invoke(fn, ...args)
api.onLog = (callback) => {
  const listener = (_, v) => callback(v)
  ipcRenderer.on('log', listener)
  return () => ipcRenderer.removeListener('log', listener)
}
if (process.isMainFrame) contextBridge.exposeInMainWorld('creator', api)
