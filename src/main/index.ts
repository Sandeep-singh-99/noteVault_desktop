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
import { installMainCrashGuards, safeExecuteIpc } from './crash-guard'
import {
  clampWindowBounds,
  isWindowOffScreen,
  loadWindowState,
  parseWindowState,
  saveWindowState,
  type DetachedWindowState,
  type DisplayInfo,
  type PersistedWindowState,
  type WindowBoundsState
} from './window-state'

protocol.registerSchemesAsPrivileged([
  { scheme: 'nv-media', privileges: { standard: true, secure: true, stream: true } }
])

// Keep the installed shortcut ID. The toolkit helper substitutes electron.exe in development.
const appId = app.isPackaged ? 'com.electron.app' : 'com.notevault.desktop.dev'
if (process.platform === 'win32') app.setAppUserModelId(appId)

let pendingExternalFilePath: string | null = extractSupportedFileFromArgv(process.argv)
let pendingLaunchAction: LaunchAction | null = extractLaunchActionFromArgv(process.argv)
let mainWindowRef: BrowserWindow | null = null
const DOCUMENT_WINDOW_PREFIX = 'notevault-document-'
const MAIN_MIN_SIZE = { width: 860, height: 560 }
const DETACHED_MIN_SIZE = { width: 520, height: 380 }
let windowStatePath = ''
let windowState: PersistedWindowState = parseWindowState(null)
let restorableDetachedNoteIds: string[] = []
let saveTimer: NodeJS.Timeout | null = null
let activeSavePromise: Promise<void> = Promise.resolve()
let isAppClosing = false
const detachedWindows = new Map<string, BrowserWindow>()

function getDisplays(): { displays: DisplayInfo[]; primary: DisplayInfo } {
  const all = screen.getAllDisplays().map((d) => ({ id: d.id, workArea: d.workArea }))
  const rawPrimary = screen.getPrimaryDisplay()
  const primary: DisplayInfo = { id: rawPrimary.id, workArea: rawPrimary.workArea }
  return { displays: all.length > 0 ? all : [primary], primary }
}

function captureWindowBounds(win: BrowserWindow): WindowBoundsState {
  const isMaximized = win.isMaximized()
  const bounds = isMaximized || win.isMinimized() ? win.getNormalBounds() : win.getBounds()
  const display = screen.getDisplayMatching(bounds)
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    isMaximized,
    displayId: display.id
  }
}

function parseDetachedNoteId(frameName: string): string | null {
  if (!frameName.startsWith(DOCUMENT_WINDOW_PREFIX)) return null
  const rawId = frameName.slice(DOCUMENT_WINDOW_PREFIX.length)
  if (!rawId) return null
  try {
    return decodeURIComponent(rawId)
  } catch {
    return rawId
  }
}

function upsertDetachedState(noteId: string, bounds: WindowBoundsState): void {
  const entry: DetachedWindowState = { noteId, ...bounds }
  const idx = windowState.detached.findIndex((item) => item.noteId === noteId)
  if (idx >= 0) windowState.detached[idx] = entry
  else windowState.detached.push(entry)
}

function snapshotOpenWindows(): void {
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    windowState.main = captureWindowBounds(mainWindowRef)
  }
  const openDetached: DetachedWindowState[] = []
  for (const [noteId, child] of detachedWindows.entries()) {
    if (!child.isDestroyed()) {
      openDetached.push({ noteId, ...captureWindowBounds(child) })
    }
  }
  if (openDetached.length > 0 || isAppClosing) {
    windowState.detached = openDetached
  }
}

function flushWindowStateSave(): Promise<void> {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (!windowStatePath) return Promise.resolve()
  const snapshot: PersistedWindowState = {
    main: { ...windowState.main },
    detached: windowState.detached.map((entry) => ({ ...entry }))
  }
  activeSavePromise = activeSavePromise
    .catch(() => undefined)
    .then(() => saveWindowState(windowStatePath, snapshot))
  return activeSavePromise
}

function scheduleWindowStateSave(): void {
  if (!windowStatePath) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    void flushWindowStateSave().catch(() => undefined)
  }, 250)
}

function ensureWindowVisible(
  win: BrowserWindow,
  minSize: { width: number; height: number }
): void {
  if (win.isDestroyed() || win.isMaximized() || win.isMinimized()) return
  const { displays, primary } = getDisplays()
  const current = win.getBounds()
  if (!isWindowOffScreen(current, displays)) return
  const clamped = clampWindowBounds(current, displays, primary, minSize, {
    width: current.width,
    height: current.height
  })
  win.setBounds({
    x: clamped.x,
    y: clamped.y,
    width: clamped.width,
    height: clamped.height
  })
  scheduleWindowStateSave()
}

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
  const { displays, primary } = getDisplays()
  const restored = clampWindowBounds(
    windowState.main,
    displays,
    primary,
    MAIN_MIN_SIZE,
    { width: 1280, height: 820 }
  )
  const windowIconPath = resolveWindowIconPath()
  const windowIcon = nativeImage.createFromPath(windowIconPath)
  const mainWindow = new BrowserWindow({
    x: restored.x,
    y: restored.y,
    width: restored.width,
    height: restored.height,
    minWidth: MAIN_MIN_SIZE.width,
    minHeight: MAIN_MIN_SIZE.height,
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

  const persistMainBounds = (): void => {
    if (mainWindow.isDestroyed()) return
    windowState.main = captureWindowBounds(mainWindow)
    scheduleWindowStateSave()
  }
  const emitMaximized = (): void => {
    persistMainBounds()
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:maximized-changed', mainWindow.isMaximized())
    }
  }
  mainWindow.on('maximize', emitMaximized)
  mainWindow.on('unmaximize', emitMaximized)
  mainWindow.on('resize', persistMainBounds)
  mainWindow.on('move', persistMainBounds)

  let waitingForCloseFlush = false
  let closeFlushDone = false
  mainWindow.on('close', (event) => {
    if (closeFlushDone) return
    event.preventDefault()
    if (waitingForCloseFlush) return
    waitingForCloseFlush = true
    isAppClosing = true
    snapshotOpenWindows()
    // Let renderer beforeunload queue any final save before draining all queues.
    void Promise.resolve().then(() =>
      Promise.all([
        waitForVaultWrites().then(() => ({ ok: true as const })),
        flushWindowStateSave()
          .then(() => ({ ok: true as const }))
          .catch(() => ({ ok: true as const })),
        ...pendingExternalWrites()
      ])
    ).then((results) => {
      waitingForCloseFlush = false
      if (results.every(({ ok }) => ok) && !mainWindow.isDestroyed()) {
        closeFlushDone = true
        mainWindow.close()
      } else {
        isAppClosing = false
      }
    })
  })

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow.isDestroyed()) {
      if (restored.isMaximized) mainWindow.maximize()
      mainWindow.show()
    }
  })

  mainWindow.on('closed', () => {
    if (mainWindowRef === mainWindow) mainWindowRef = null
  })

  mainWindow.webContents.on('did-create-window', (child, details) => {
    if (workspaceMaterial !== 'none') applyWindowMaterial(child)
    child.webContents.on('will-navigate', (event) => event.preventDefault())
    child.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url).catch(() => undefined)
      return { action: 'deny' }
    })

    const noteId = parseDetachedNoteId(details.frameName)
    if (!noteId) return
    detachedWindows.set(noteId, child)
    const saved = windowState.detached.find((item) => item.noteId === noteId)
    if (saved?.isMaximized && !child.isDestroyed()) {
      child.maximize()
    }
    const persistChildBounds = (): void => {
      if (child.isDestroyed() || isAppClosing) return
      upsertDetachedState(noteId, captureWindowBounds(child))
      scheduleWindowStateSave()
    }
    child.on('resize', persistChildBounds)
    child.on('move', persistChildBounds)
    child.on('maximize', persistChildBounds)
    child.on('unmaximize', persistChildBounds)
    child.on('close', () => {
      if (isAppClosing) {
        if (!child.isDestroyed()) {
          upsertDetachedState(noteId, captureWindowBounds(child))
        }
        return
      }
      detachedWindows.delete(noteId)
      windowState.detached = windowState.detached.filter((item) => item.noteId !== noteId)
      scheduleWindowStateSave()
    })
    child.on('closed', () => {
      detachedWindows.delete(noteId)
    })
  })
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url === 'about:blank' && details.frameName.startsWith(DOCUMENT_WINDOW_PREFIX)) {
      const noteId = parseDetachedNoteId(details.frameName)
      const saved = noteId
        ? windowState.detached.find((item) => item.noteId === noteId)
        : undefined
      const { displays: currentDisplays, primary: currentPrimary } = getDisplays()
      if (saved) {
        const clamped = clampWindowBounds(
          saved,
          currentDisplays,
          currentPrimary,
          DETACHED_MIN_SIZE,
          { width: 1000, height: 760 }
        )
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: clamped.width,
            height: clamped.height,
            x: clamped.x,
            y: clamped.y,
            minWidth: DETACHED_MIN_SIZE.width,
            minHeight: DETACHED_MIN_SIZE.height,
            frame: true,
            autoHideMenuBar: true,
            icon: windowIcon
          }
        }
      }
      const point = screen.getCursorScreenPoint()
      const area = screen.getDisplayNearestPoint(point).workArea
      const width = Math.min(1000, area.width)
      const height = Math.min(760, area.height)
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width,
          height,
          minWidth: Math.min(DETACHED_MIN_SIZE.width, area.width),
          minHeight: Math.min(DETACHED_MIN_SIZE.height, area.height),
          frame: true,
          autoHideMenuBar: true,
          icon: windowIcon,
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

installMainCrashGuards(app, () => (mainWindowRef && !mainWindowRef.isDestroyed() ? mainWindowRef : null))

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
  app.whenReady().then(async () => {
    if (process.platform === 'darwin' && is.dev) app.dock?.setIcon(icon)

    windowStatePath = join(app.getPath('userData'), 'window-state.json')
    windowState = await loadWindowState(windowStatePath)
    restorableDetachedNoteIds = windowState.detached.map((entry) => entry.noteId)

    const reclampAllWindows = (): void => {
      if (mainWindowRef) ensureWindowVisible(mainWindowRef, MAIN_MIN_SIZE)
      for (const child of detachedWindows.values()) {
        ensureWindowVisible(child, DETACHED_MIN_SIZE)
      }
    }
    screen.on('display-removed', reclampAllWindows)
    screen.on('display-metrics-changed', reclampAllWindows)

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    const safeHandle = <T>(channel: string, handler: (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => Promise<T> | T): void => {
      ipcMain.handle(channel, (event, ...args) =>
        safeExecuteIpc(channel, app.getPath('logs'), () => handler(event, ...args))
      )
    }
    const getActiveWindow = (): BrowserWindow | null =>
      BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
    safeHandle('window:material', (event, material: unknown) => {
      if (event.sender !== mainWindowRef?.webContents) return false
      if (material !== 'none' && material !== 'mica' && material !== 'acrylic') return false
      workspaceMaterial = material
      const enabled = applyWindowMaterial(mainWindowRef)
      for (const child of BrowserWindow.getAllWindows()) {
        if (child.webContents.opener === event.sender.mainFrame) applyWindowMaterial(child)
      }
      return enabled
    })
    safeHandle('window:minimize', () => {
      getActiveWindow()?.minimize()
    })
    safeHandle('window:maximize-toggle', () => {
      const win = getActiveWindow()
      if (!win) return false
      if (win.isMaximized()) win.unmaximize()
      else win.maximize()
      return win.isMaximized()
    })
    safeHandle('window:close', () => {
      getActiveWindow()?.close()
    })
    safeHandle('window:is-maximized', () => getActiveWindow()?.isMaximized() ?? false)
    safeHandle('window:get-detached-windows', () => {
      const ids = restorableDetachedNoteIds
      restorableDetachedNoteIds = []
      return ids
    })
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
