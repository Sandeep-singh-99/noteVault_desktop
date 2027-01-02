import { useCallback, useEffect, useState, type JSX } from 'react'
import { Check, Copy, FolderOpen, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { DiagnosticsInfo } from '../../../preload/index.d'

interface DiagnosticsPanelProps {
  vaultPath: string
  noteCount: number
  folderCount: number
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let idx = 0
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024
    idx++
  }
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`
}

function Row({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-mono text-[11.5px] font-medium text-foreground" title={value}>
        {value}
      </span>
    </div>
  )
}

export function DiagnosticsPanel({
  vaultPath,
  noteCount,
  folderCount
}: DiagnosticsPanelProps): JSX.Element {
  const [info, setInfo] = useState<DiagnosticsInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const api = window.api?.diagnostics
    if (!api) {
      setLoading(false)
      setError('Diagnostics are only available in the desktop app.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await api.getInfo(vaultPath || undefined)
      setInfo(result)
    } catch {
      setError('Could not collect diagnostics information.')
    } finally {
      setLoading(false)
    }
  }, [vaultPath])

  useEffect(() => {
    void load()
  }, [load])

  async function openLogsFolder(): Promise<void> {
    const api = window.api?.diagnostics
    if (!api) return
    const err = await api.openLogsFolder()
    if (err) toast.error('Could not open logs folder', { description: err })
  }

  async function copySummary(): Promise<void> {
    if (!info) return
    const lines = [
      `NoteVault Desktop v${info.appVersion}`,
      `Electron: ${info.electronVersion}`,
      `Chromium: ${info.chromeVersion}`,
      `Node.js: ${info.nodeVersion}`,
      `OS: ${info.platform} ${info.osRelease} (${info.arch})`,
      `GPU: ${info.gpu.name} (${info.gpu.hardwareAcceleration})`,
      `Memory (RSS): ${formatBytes(info.memoryBytes.rss)}`,
      `Vault Notes/Folders: ${noteCount} notes, ${folderCount} folders`,
      info.vault
        ? `Vault Disk Usage: ${formatBytes(info.vault.totalBytes)} (${info.vault.fileCount} files)`
        : 'Vault Disk Usage: Unavailable',
      `Logs Path: ${info.logsPath}`
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      toast.success('Diagnostics copied to clipboard')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Could not copy diagnostics')
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Diagnostics</h3>
          <p className="text-xs text-muted-foreground">
            Vault usage, runtime versions, and GPU status for troubleshooting.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="cursor-pointer gap-1.5"
          disabled={loading}
          onClick={() => void load()}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : undefined} />
          Refresh
        </Button>
      </div>

      {loading && !info ? (
        <div className="space-y-2 rounded-md border border-border p-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : error ? (
        <p role="alert" className="rounded-md border border-border p-3 text-xs text-muted-foreground">
          {error}
        </p>
      ) : info ? (
        <>
          <div className="divide-y divide-border rounded-md border border-border text-xs">
            <Row
              label="Vault Size"
              value={info.vault ? formatBytes(info.vault.totalBytes) : '—'}
            />
            <Row
              label="File Count"
              value={
                info.vault
                  ? `${info.vault.fileCount} files (${noteCount} notes)`
                  : `${noteCount} notes, ${folderCount} folders`
              }
            />
            <Row label="Electron" value={`v${info.electronVersion}`} />
            <Row label="Node.js" value={`v${info.nodeVersion}`} />
            <Row label="Chromium" value={`v${info.chromeVersion}`} />
            <Row label="Platform" value={`${info.platform} ${info.osRelease} (${info.arch})`} />
            <Row label="GPU" value={info.gpu.name} />
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-muted-foreground">GPU Acceleration</span>
              <span
                className={
                  info.gpu.hardwareAcceleration === 'Enabled'
                    ? 'rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400'
                    : 'rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground'
                }
              >
                {info.gpu.hardwareAcceleration}
              </span>
            </div>
            <Row label="App Memory (RSS)" value={formatBytes(info.memoryBytes.rss)} />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={() => void openLogsFolder()}
            >
              <FolderOpen size={13} />
              Open Logs Folder
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={() => void copySummary()}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy Diagnostics'}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
