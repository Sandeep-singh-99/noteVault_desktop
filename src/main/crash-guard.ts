import { appendFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

export interface SafeIpcError {
  ok: false
  error: string
}

export function formatCrashLogEntry(kind: string, error: unknown, timestamp = new Date()): string {
  const detail =
    error instanceof Error
      ? error.stack || error.message
      : typeof error === 'string'
        ? error
        : (() => {
            try {
              return JSON.stringify(error)
            } catch {
              return String(error)
            }
          })()
  return `[${timestamp.toISOString()}] [${kind}] ${detail}\n`
}

export async function appendCrashLog(
  logsDir: string,
  kind: string,
  error: unknown
): Promise<void> {
  try {
    await mkdir(logsDir, { recursive: true })
    await appendFile(join(logsDir, 'crash.log'), formatCrashLogEntry(kind, error), 'utf8')
  } catch {
    // Logging must never throw inside a crash handler.
  }
}

export async function safeExecuteIpc<T>(
  channel: string,
  logsDir: string,
  fn: () => Promise<T> | T
): Promise<T | SafeIpcError> {
  try {
    return await fn()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? 'Unknown error')
    console.error(`[ipc:${channel}]`, error)
    await appendCrashLog(logsDir, `ipc:${channel}`, error)
    return { ok: false, error: message }
  }
}

export function installMainCrashGuards(
  app: Electron.App,
  getMainWindow: () => Electron.BrowserWindow | null
): void {
  const logsDir = (): string => {
    try {
      return app.getPath('logs')
    } catch {
      return ''
    }
  }

  process.on('uncaughtException', (error) => {
    console.error('[main:uncaughtException]', error)
    const dir = logsDir()
    if (dir) void appendCrashLog(dir, 'main:uncaughtException', error)
  })

  process.on('unhandledRejection', (reason) => {
    console.error('[main:unhandledRejection]', reason)
    const dir = logsDir()
    if (dir) void appendCrashLog(dir, 'main:unhandledRejection', reason)
  })

  app.on('render-process-gone', (_event, webContents, details) => {
    if (details.reason === 'clean-exit') return
    const dir = logsDir()
    if (dir) {
      void appendCrashLog(dir, 'render-process-gone', {
        reason: details.reason,
        exitCode: details.exitCode,
        url: webContents.getURL()
      })
    }
    const main = getMainWindow()
    // If a detached child window crashes, reload only that window and leave main untouched.
    if (main && !main.isDestroyed() && webContents !== main.webContents) {
      try {
        if (!webContents.isDestroyed()) webContents.reload()
      } catch {
        // Ignore reload errors for destroyed windows.
      }
    }
  })

  app.on('child-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit') return
    console.error('[main:child-process-gone]', details)
    const dir = logsDir()
    if (dir) {
      void appendCrashLog(dir, 'child-process-gone', {
        type: details.type,
        name: details.name,
        reason: details.reason,
        exitCode: details.exitCode
      })
    }
  })
}
