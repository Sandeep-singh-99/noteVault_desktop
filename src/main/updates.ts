import { app, ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import electronUpdater from 'electron-updater'
import type { AppUpdateState } from '../preload/index.d'

export function registerUpdates(
  getWindow: () => BrowserWindow | null,
  finishSaving: () => Promise<void>
): () => Promise<AppUpdateState> {
  const supported =
    app.isPackaged &&
    (process.platform === 'win32' ||
      process.platform === 'darwin' ||
      (process.platform === 'linux' && Boolean(process.env.APPIMAGE)))
  const currentVersion = app.getVersion()
  const updater = supported ? electronUpdater.autoUpdater : undefined
  let state: AppUpdateState = { status: supported ? 'idle' : 'unavailable', currentVersion }

  function setState(next: Omit<AppUpdateState, 'currentVersion'>): void {
    state = { ...next, currentVersion }
    const win = getWindow()
    if (win && !win.isDestroyed()) win.webContents.send('updates:changed', state)
  }

  function reportError(error: unknown): void {
    console.warn('NoteVault update failed', error)
    setState(
      state.status === 'installing'
        ? {
            status: 'ready',
            version: state.version,
            error: 'Could not start the update. Try restarting again.'
          }
        : { status: 'error', error: 'Could not check for or download updates. Try again later.' }
    )
  }

  if (updater) {
    updater.autoDownload = true
    updater.autoInstallOnAppQuit = false
    updater.allowPrerelease = false
    updater.allowDowngrade = false
    updater.on('update-not-available', () => setState({ status: 'current' }))
    updater.on('update-available', ({ version }) => setState({ status: 'downloading', version }))
    updater.on('download-progress', ({ percent }) =>
      setState({
        status: 'downloading',
        version: state.version,
        progress: Math.round(percent)
      })
    )
    updater.on('update-downloaded', ({ version }) => setState({ status: 'ready', version }))
    updater.on('update-cancelled', () => setState({ status: 'idle' }))
    updater.on('error', reportError)
  }

  async function check(): Promise<AppUpdateState> {
    if (!updater || ['checking', 'downloading', 'ready', 'installing'].includes(state.status))
      return state
    setState({ status: 'checking' })
    try {
      const result = await updater.checkForUpdates()
      if (result?.downloadPromise) await result.downloadPromise
      if (state.status === 'checking') setState({ status: result ? 'current' : 'unavailable' })
    } catch (error) {
      if (state.status !== 'error') reportError(error)
    }
    return state
  }

  function requireAppWindow(event: IpcMainInvokeEvent): void {
    if (event.sender !== getWindow()?.webContents)
      throw new Error('Update request requires the NoteVault window.')
  }

  ipcMain.handle('updates:get-state', (event) => {
    requireAppWindow(event)
    return state
  })
  ipcMain.handle('updates:check', (event) => {
    requireAppWindow(event)
    return check()
  })
  ipcMain.handle('updates:restart', async (event) => {
    requireAppWindow(event)
    if (!updater || state.status !== 'ready')
      return { ok: false, error: 'No update is ready to install.' }
    const version = state.version
    setState({ status: 'installing', version })
    try {
      await finishSaving()
      updater.quitAndInstall()
      return { ok: true }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not finish saving before the update.'
      setState({ status: 'ready', version, error: message })
      return { ok: false, error: message }
    }
  })
  return check
}
