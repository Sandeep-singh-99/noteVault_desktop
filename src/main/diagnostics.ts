import { mkdir, readdir, stat } from 'node:fs/promises'
import { freemem, release, totalmem } from 'node:os'
import { join } from 'node:path'

export interface GpuSummary {
  name: string
  active: boolean
  hardwareAcceleration: string
}

export interface VaultStats {
  path: string
  fileCount: number
  totalBytes: number
}

export interface DiagnosticsInfo {
  appVersion: string
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
  platform: string
  arch: string
  osRelease: string
  logsPath: string
  userDataPath: string
  gpu: GpuSummary
  memoryBytes: {
    rss: number
    heapUsed: number
    totalSystem: number
    freeSystem: number
  }
  uptimeSeconds: number
  vault?: VaultStats
}

interface RawGpuDevice {
  active?: boolean
  deviceString?: string
  description?: string
  vendorId?: number
  deviceId?: number
}

interface RawGpuInfo {
  gpuDevice?: RawGpuDevice[]
  auxAttributes?: {
    glRenderer?: string
  }
}

export function summarizeGpuInfo(
  raw: unknown,
  featureStatus?: { gpu_compositing?: string }
): GpuSummary {
  const info = (raw && typeof raw === 'object' ? raw : {}) as RawGpuInfo
  const devices = Array.isArray(info.gpuDevice) ? info.gpuDevice : []
  const activeDevice = devices.find((d) => d?.active) ?? devices[0]
  const rawName =
    activeDevice?.description?.trim() ||
    activeDevice?.deviceString?.trim() ||
    info.auxAttributes?.glRenderer?.trim() ||
    ''

  const compositing = (featureStatus?.gpu_compositing ?? '').toLowerCase()
  let hardwareAcceleration = 'Unknown'
  let active = Boolean(activeDevice?.active)

  if (compositing.startsWith('enabled')) {
    hardwareAcceleration = 'Enabled'
    active = true
  } else if (compositing.includes('software')) {
    hardwareAcceleration = 'Software only'
    active = false
  } else if (compositing.startsWith('disabled') || compositing.startsWith('unavailable')) {
    hardwareAcceleration = 'Disabled'
    active = false
  }

  return {
    name: rawName || (hardwareAcceleration === 'Software only' ? 'Software renderer' : 'Unavailable'),
    active,
    hardwareAcceleration
  }
}

export async function computeVaultStats(
  vaultPath: string,
  maxEntries = 50_000
): Promise<VaultStats> {
  let fileCount = 0
  let totalBytes = 0
  let visited = 0
  const stack: string[] = [vaultPath]

  while (stack.length > 0 && visited < maxEntries) {
    const dir = stack.pop()!
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (visited >= maxEntries) break
      visited++
      const full = join(dir, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        stack.push(full)
      } else if (entry.isFile()) {
        fileCount++
        try {
          const info = await stat(full)
          totalBytes += info.size
        } catch {
          // Skip unreadable files.
        }
      }
    }
  }

  return { path: vaultPath, fileCount, totalBytes }
}

export function registerDiagnosticsIpc(): void {
  // Imported lazily so pure helpers stay testable under plain Node.
  void import('electron').then(({ app, ipcMain, shell }) => {
    ipcMain.handle('diagnostics:get-info', async (_event, vaultPath?: unknown) => {
      const logsPath = app.getPath('logs')
      const userDataPath = app.getPath('userData')
      let gpu: GpuSummary = { name: 'Unavailable', active: false, hardwareAcceleration: 'Unknown' }
      try {
        const [rawGpu, features] = await Promise.all([
          app.getGPUInfo('basic'),
          Promise.resolve(app.getGPUFeatureStatus())
        ])
        gpu = summarizeGpuInfo(rawGpu, features)
      } catch {
        // Keep safe fallback when GPU info cannot be queried.
      }

      const mem = process.memoryUsage()
      const vault =
        typeof vaultPath === 'string' && vaultPath.trim()
          ? await computeVaultStats(vaultPath.trim())
          : undefined

      const info: DiagnosticsInfo = {
        appVersion: app.getVersion(),
        electronVersion: process.versions.electron ?? 'unknown',
        chromeVersion: process.versions.chrome ?? 'unknown',
        nodeVersion: process.versions.node ?? 'unknown',
        platform: process.platform,
        arch: process.arch,
        osRelease: release(),
        logsPath,
        userDataPath,
        gpu,
        memoryBytes: {
          rss: mem.rss,
          heapUsed: mem.heapUsed,
          totalSystem: totalmem(),
          freeSystem: freemem()
        },
        uptimeSeconds: Math.round(process.uptime()),
        vault
      }
      return info
    })

    ipcMain.handle('diagnostics:open-logs-folder', async () => {
      const logsPath = app.getPath('logs')
      await mkdir(logsPath, { recursive: true }).catch(() => undefined)
      return shell.openPath(logsPath)
    })
  })
}
