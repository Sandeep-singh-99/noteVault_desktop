import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import splashHtml from '../../resources/splash.html?asset'
import { registerVaultIpc } from './vault-storage'
import {
  extractSupportedFileFromArgv,
  isSupportedExternalFile,
  readExternalFilePayload,
  registerExternalFileIpc
} from './external-files'
import { registerWindowsFileAssociations } from './windows-associations'

const SPLASH_DURATION_MS = 3000
let pendingExternalFilePath: string | null = extractSupportedFileFromArgv(process.argv)
let mainWindowRef: BrowserWindow | null = null

function deliverExternalFileToWindow(filePath: string): void {
  const targetWindow = mainWindowRef && !mainWindowRef.isDestroyed() ? mainWindowRef : null
  if (!targetWindow) {
    pendingExternalFilePath = filePath
    return
  }
  if (targetWindow.isMinimized()) targetWindow.restore()
  targetWindow.focus()
  if (targetWindow.webContents.isLoading()) {
    pendingExternalFilePath = filePath
    return
  }
  void readExternalFilePayload(filePath).then((payload) => {
    if (!targetWindow.isDestroyed()) {
      targetWindow.webContents.send('external-file:opened', payload)
    }
  })
}

function createSplashWindow(): BrowserWindow {
  const splashWindow = new BrowserWindow({
    width: 340,
    height: 340,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false
  })

  splashWindow.once('ready-to-show', () => {
    splashWindow.show()
  })

  splashWindow.loadFile(splashHtml)
  return splashWindow
}

function createWindow(): void {
  const splashWindow = createSplashWindow()
  let isMainReady = false
  let isSplashDone = false

  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })
  mainWindowRef = mainWindow

  const showMainIfReady = (): void => {
    if (!isMainReady || !isSplashDone) return

    if (!splashWindow.isDestroyed()) {
      splashWindow.close()
    }
    if (!mainWindow.isDestroyed()) {
      mainWindow.show()
    }
  }

  const splashTimer = setTimeout(() => {
    isSplashDone = true
    showMainIfReady()
  }, SPLASH_DURATION_MS)

  mainWindow.once('ready-to-show', () => {
    isMainReady = true
    showMainIfReady()
  })

  mainWindow.on('closed', () => {
    if (mainWindowRef === mainWindow) mainWindowRef = null
    clearTimeout(splashTimer)
    if (!splashWindow.isDestroyed()) {
      splashWindow.close()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, commandLine) => {
    const filePath = extractSupportedFileFromArgv(commandLine)
    if (filePath) {
      deliverExternalFileToWindow(filePath)
      return
    }
    const win = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed())
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.on('open-file', (event, filePath) => {
    event.preventDefault()
    if (!isSupportedExternalFile(filePath)) return
    if (app.isReady()) {
      deliverExternalFileToWindow(filePath)
    } else {
      pendingExternalFilePath = filePath
    }
  })

  // This method will be called when Electron has finished
  // initialization and is ready to create browser windows.
  // Some APIs can only be used after this event occurs.
  app.whenReady().then(() => {
    // Set app user model id for windows
    electronApp.setAppUserModelId('com.electron')

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    // IPC test
    ipcMain.on('ping', () => console.log('pong'))
    const getActiveWindow = (): BrowserWindow | null =>
      BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
    registerVaultIpc(getActiveWindow)
    registerExternalFileIpc(getActiveWindow, () => {
      const next = pendingExternalFilePath
      pendingExternalFilePath = null
      return next
    })
    void registerWindowsFileAssociations().catch(() => undefined)

    createWindow()

    app.on('activate', function () {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
