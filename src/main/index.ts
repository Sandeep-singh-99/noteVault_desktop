import {
  app,
  shell,
  BrowserWindow,
  ipcMain,
  screen,
  protocol,
  nativeImage,
  session
} from 'electron'
import { release } from 'node:os'
import { existsSync } from 'node:fs'
import { join } from 'path'
import { optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import winIcon from '../../resources/icon.ico?asset'
import { mediaResponse } from './pptx-media'
import { registerVaultIpc, waitForVaultWrites, getVaultConfig } from './vault-storage'
import {
  extractSupportedFileFromArgv,
  finishExternalWrites,
  isSupportedExternalFile,
  pendingExternalWrites,
  readExternalFilePayload,
  registerExternalFileIpc
} from './external-files'
import { registerWindowsFileAssociations } from './windows-associations'
import { applyJumpList, registerOsIntegrationIpc } from './os-integration'
import { extractLaunchActionFromArgv, type LaunchAction } from './os-integration-utils'
import { registerUpdates } from './updates'
import { registerArchFlowIpc } from './archflow-service'

protocol.registerSchemesAsPrivileged([
  { scheme: 'nv-media', privileges: { standard: true, secure: true, stream: true } }
])

// Keep the installed shortcut ID. The toolkit helper substitutes electron.exe in development.
const appId = app.isPackaged ? 'com.electron.app' : 'com.notevault.desktop.dev'
if (process.platform === 'win32') app.setAppUserModelId(appId)

let pendingExternalFilePath: string | null = extractSupportedFileFromArgv(process.argv)
let pendingLaunchAction: LaunchAction | null = extractLaunchActionFromArgv(process.argv)
let mainWindowRef: BrowserWindow | null = null

function deliverLaunchActionToWindow(action: LaunchAction): void {
  const targetWindow = mainWindowRef && !mainWindowRef.isDestroyed() ? mainWindowRef : null
  if (!targetWindow) {
    pendingLaunchAction = action
    return
  }
  if (targetWindow.isMinimized()) targetWindow.restore()
  targetWindow.focus()
  if (targetWindow.webContents.isLoading()) {
    pendingLaunchAction = action
    return
  }
  targetWindow.webContents.send('os:launch-action', action)
}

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

function resolveWindowIconPath(): string {
  if (process.platform !== 'win32') return icon
  const unpacked = join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'icon.ico')
  return app.isPackaged && existsSync(unpacked) ? unpacked : winIcon
}

type WindowMaterial = 'none' | 'mica' | 'acrylic'
let workspaceMaterial: WindowMaterial = 'none'

function applyWindowMaterial(win: BrowserWindow): boolean {
  if (process.platform !== 'win32' || Number(release().split('.')[2]) < 22621) return false
  try {
    win.setBackgroundMaterial(workspaceMaterial)
    win.setBackgroundColor(workspaceMaterial === 'none' ? '#ffffff' : '#00000000')
    return workspaceMaterial !== 'none'
  } catch {
    return false
  }
}

function createWindow(): void {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const windowIconPath = resolveWindowIconPath()
  const windowIcon = nativeImage.createFromPath(windowIconPath)
  const mainWindow = new BrowserWindow({
    width: Math.min(1280, width),
    height: Math.min(820, height),
    minWidth: 860,
    minHeight: 560,
    center: true,
    show: false,
    frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    autoHideMenuBar: true,
    icon: windowIcon.isEmpty() ? windowIconPath : windowIcon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true
    }
  })
  if (process.platform === 'win32') {
    if (!windowIcon.isEmpty()) mainWindow.setIcon(windowIcon)
    mainWindow.setAppDetails({
      appId,
      appIconPath: windowIconPath,
      appIconIndex: 0,
      relaunchCommand: app.isPackaged
        ? `"${process.execPath}"`
        : `"${process.execPath}" "${app.getAppPath()}"`,
      relaunchDisplayName: 'NoteVault'
    })
  }
  mainWindowRef = mainWindow

  const emitMaximized = (): void => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:maximized-changed', mainWindow.isMaximized())
    }
  }
  mainWindow.on('maximize', emitMaximized)
  mainWindow.on('unmaximize', emitMaximized)

  let waitingForCloseFlush = false
  let closeFlushDone = false
  mainWindow.on('close', (event) => {
    if (closeFlushDone) return
    event.preventDefault()
    if (waitingForCloseFlush) return
    waitingForCloseFlush = true
    // Let renderer beforeunload queue any final save before draining both queues.
    void Promise.resolve().then(() =>
      Promise.all([
        waitForVaultWrites().then(() => ({ ok: true as const })),
        ...pendingExternalWrites()
      ])
    ).then((results) => {
      waitingForCloseFlush = false
      if (results.every(({ ok }) => ok) && !mainWindow.isDestroyed()) {
        closeFlushDone = true
        mainWindow.close()
      }
    })
  })

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.show()
    }
  })

  mainWindow.on('closed', () => {
    if (mainWindowRef === mainWindow) mainWindowRef = null
  })

  mainWindow.webContents.on('did-create-window', (child) => {
    if (workspaceMaterial !== 'none') applyWindowMaterial(child)
    child.webContents.on('will-navigate', (event) => event.preventDefault())
    child.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url).catch(() => undefined)
      return { action: 'deny' }
    })
  })
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url === 'about:blank' && details.frameName.startsWith('notevault-document-')) {
      const point = screen.getCursorScreenPoint()
      const area = screen.getDisplayNearestPoint(point).workArea
      const width = Math.min(1000, area.width)
      const height = Math.min(760, area.height)
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width, height, frame: true, autoHideMenuBar: true, icon: windowIcon,
          x: Math.max(area.x, Math.min(point.x - Math.floor(width / 2), area.x + area.width - width)),
          y: Math.max(area.y, Math.min(point.y - 20, area.y + area.height - height))
        }
      }
    }
    if (/^https?:\/\//i.test(details.url))
      void shell.openExternal(details.url).catch(() => undefined)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())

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
    const action = extractLaunchActionFromArgv(commandLine)
    if (action) {
      deliverLaunchActionToWindow(action)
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
    if (process.platform === 'darwin' && is.dev) app.dock?.setIcon(icon)

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    const getActiveWindow = (): BrowserWindow | null =>
      BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
    ipcMain.handle('window:material', (event, material: unknown) => {
      if (event.sender !== mainWindowRef?.webContents) return false
      if (material !== 'none' && material !== 'mica' && material !== 'acrylic') return false
      workspaceMaterial = material
      const enabled = applyWindowMaterial(mainWindowRef)
      for (const child of BrowserWindow.getAllWindows()) {
        if (child.webContents.opener === event.sender.mainFrame) applyWindowMaterial(child)
      }
      return enabled
    })
    ipcMain.handle('window:minimize', () => {
      getActiveWindow()?.minimize()
    })
    ipcMain.handle('window:maximize-toggle', () => {
      const win = getActiveWindow()
      if (!win) return false
      if (win.isMaximized()) win.unmaximize()
      else win.maximize()
      return win.isMaximized()
    })
    ipcMain.handle('window:close', () => {
      getActiveWindow()?.close()
    })
    ipcMain.handle('window:is-maximized', () => getActiveWindow()?.isMaximized() ?? false)
    protocol.handle('nv-media', async (request) =>
      mediaResponse((await getVaultConfig()).vaultPath, request)
    )
    // YouTube's embed player rejects requests missing a Referer header with Error 153
    // (which happens with <meta name="referrer" content="no-referrer"> and file:// origins).
    session.defaultSession.webRequest.onBeforeSendHeaders(
      { urls: ['https://www.youtube.com/*', 'https://www.youtube-nocookie.com/*'] },
      (details, callback) => {
        if (!details.requestHeaders.Referer && !details.requestHeaders.referer) {
          details.requestHeaders.Referer = 'https://www.youtube-nocookie.com/'
        }
        callback({ requestHeaders: details.requestHeaders })
      }
    )
    const getMainWindowRef = (): BrowserWindow | null =>
      mainWindowRef && !mainWindowRef.isDestroyed() ? mainWindowRef : null
    registerVaultIpc(getMainWindowRef)
    registerArchFlowIpc(getActiveWindow)
    registerExternalFileIpc(getMainWindowRef, () => {
      const next = pendingExternalFilePath
      pendingExternalFilePath = null
      return next
    })
    registerOsIntegrationIpc(getMainWindowRef, () => {
      const next = pendingLaunchAction
      pendingLaunchAction = null
      return next
    })
    applyJumpList([])
    void registerWindowsFileAssociations().catch(() => undefined)

    const checkForUpdates = registerUpdates(
      () => mainWindowRef,
      async () => {
        await waitForVaultWrites()
        await finishExternalWrites()
      }
    )
    createWindow()
    void checkForUpdates()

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
