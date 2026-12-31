const { app, BrowserWindow, ipcMain, dialog, session } = require('electron')
const path = require('node:path'),
  { pathToFileURL } = require('node:url')
const runtime = require('./runtime.cjs')
const url = pathToFileURL(path.join(__dirname, '../dist/index.html')).href
app.setName('CreatorOS')
app.whenReady().then(() => {
  const home = app.getPath('userData')
  const social = require('./social.cjs')(home)
  const win = new BrowserWindow({
    width: 1470,
    height: 965,
    minWidth: 930,
    minHeight: 670,
    autoHideMenuBar: true,
    backgroundColor: '#0d0e12',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      webviewTag: false,
    },
  })
  const w = win.webContents
  w.setWindowOpenHandler(() => ({ action: 'deny' }))
  w.on('will-navigate', (e) => e.preventDefault())
  session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(false))
  function handle(k, fn) {
    ipcMain.handle(k, (ev, ...args) => {
      if (
        ev.sender !== w ||
        ev.senderFrame !== w.mainFrame ||
        ev.senderFrame.url !== url
      )
        throw Error('Only the local app may use this action.')
      return fn(...args)
    })
  }
  handle('debug', () => w.openDevTools({ mode: 'detach' }))
  handle('stop', runtime.stop)
  handle('run', async (data) => {
    const choice = await dialog.showMessageBox(win, {
      type: 'warning',
      buttons: ['Cancel', 'Run locally'],
      defaultId: 0,
      cancelId: 0,
      message: 'Run this trusted project on your computer?',
      detail:
        (data.command || data.current) +
        '\n\nLocal commands and programs have your user permissions. Only run code you trust. The project source folder will be synced from the editor.',
    })
    if (choice.response !== 1) return 'Cancelled'
    return runtime.run(path.join(home, 'workspaces'), data, (s) => {
      if (!w.isDestroyed()) w.send('log', s)
    })
  })
  for (const k of ['accounts', 'connect', 'post']) handle(k, social[k])
  win.loadURL(url)
})
app.on('window-all-closed', () => {
  runtime.stop()
  app.quit()
})
