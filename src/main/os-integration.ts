import { app, ipcMain, nativeTheme, systemPreferences, type BrowserWindow, type JumpListCategory } from 'electron'
import {
  buildJumpListCategories,
  normalizeAccentColor,
  sanitizeRecentNotes,
  type LaunchAction,
  type RecentNoteSummary,
  type SystemAppearanceInfo
} from './os-integration-utils'

export function addRecentFile(filePath: string): void {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return
  try {
    app.addRecentDocument(filePath)
  } catch {
    // Ignore unsupported desktop environments
  }
}

export function applyJumpList(recentNotes: RecentNoteSummary[]): void {
  if (process.platform !== 'win32') return
  try {
    const categories = buildJumpListCategories(
      recentNotes,
      process.execPath,
      app.getAppPath(),
      app.isPackaged
    )
    app.setJumpList(categories as JumpListCategory[])
  } catch {
    // Ignore if Jump List is unavailable or disabled by OS policy
  }
}

export function getSystemAppearance(): SystemAppearanceInfo {
  let accentColor: string | null = null
  if (process.platform === 'win32' || process.platform === 'darwin') {
    try {
      accentColor = normalizeAccentColor(systemPreferences.getAccentColor())
    } catch {
      accentColor = null
    }
  }
  const highContrast = Boolean(nativeTheme.shouldUseHighContrastColors)
  return { accentColor, highContrast }
}

export function registerOsIntegrationIpc(
  getMainWindow: () => BrowserWindow | null,
  consumePendingLaunchAction: () => LaunchAction | null
): () => void {
  ipcMain.handle('os:get-system-appearance', () => getSystemAppearance())

  ipcMain.handle('os:consume-launch-action', (event) => {
    if (event.sender !== getMainWindow()?.webContents) return null
    return consumePendingLaunchAction()
  })

  ipcMain.handle('os:set-recent-notes', (event, notes: unknown) => {
    if (event.sender !== getMainWindow()?.webContents) return
    applyJumpList(sanitizeRecentNotes(notes))
  })

  const emitAppearance = (): void => {
    const win = getMainWindow()
    if (win && !win.isDestroyed()) {
      win.webContents.send('os:system-appearance-changed', getSystemAppearance())
    }
  }

  const onAccentChanged = (): void => emitAppearance()
  const onThemeUpdated = (): void => emitAppearance()

  if (process.platform === 'win32' || process.platform === 'darwin') {
    systemPreferences.on('accent-color-changed', onAccentChanged)
  }
  nativeTheme.on('updated', onThemeUpdated)

  return () => {
    if (process.platform === 'win32' || process.platform === 'darwin') {
      systemPreferences.removeListener('accent-color-changed', onAccentChanged)
    }
    nativeTheme.removeListener('updated', onThemeUpdated)
  }
}
