import { useEffect, useEffectEvent, useState, type JSX } from 'react'
import { RefreshCw, Trash2 } from 'lucide-react'
import type { StorageReport } from '../../../preload/index.d'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

const categories = [
  ['documents', 'Documents', 'var(--accent-ink)'],
  ['images', 'Images', 'var(--gold-ink)'],
  ['video', 'Video', 'var(--muted-ink)'],
  ['audio', 'Audio', 'var(--body-ink)'],
  ['other', 'Vault data & other', 'var(--selection-line)']
] as const

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  const unit = Math.min(4, Math.floor(Math.log(bytes) / Math.log(1024)))
  return (
    (bytes / 1024 ** unit).toLocaleString(undefined, { maximumFractionDigits: 1 }) +
    ' ' +
    ['B', 'KB', 'MB', 'GB', 'TB'][unit]
  )
}

export function StorageManagement({
  path,
  flush
}: {
  path: string
  flush: () => Promise<void>
}): JSX.Element {
  const [report, setReport] = useState<StorageReport>()
  const [busy, setBusy] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  async function scan(clean = false, signal?: AbortSignal): Promise<void> {
    setBusy(true)
    setConfirming(false)
    setError('')
    try {
      await flush()
      if (signal?.aborted) return
      const result = await window.api.vault.storage(path, clean)
      if (!signal?.aborted) setReport(result)
    } catch (e) {
      if (!signal?.aborted)
        setError(
          e instanceof Error ? e.message : 'Cannot read vault storage. Refresh to try again.'
        )
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
  }
  const initialScan = useEffectEvent((signal: AbortSignal) => void scan(false, signal))
  useEffect(() => {
    const controller = new AbortController()
    const start = window.setTimeout(() => initialScan(controller.signal), 0)
    return () => {
      window.clearTimeout(start)
      controller.abort()
    }
  }, [path])

  return (
    <div className="space-y-2 text-xs" aria-busy={busy}>
      <div className="flex items-center justify-between gap-2 pr-5">
        <h3 className="font-semibold">Storage Management</h3>
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void scan()}>
          <RefreshCw className={busy ? 'animate-spin' : ''} /> Refresh
        </Button>
      </div>
      {error && (
        <p role="alert" className="break-words text-destructive">
          {error}
        </p>
      )}
      {busy && !report && (
        <div role="status" className="space-y-3">
          <span className="sr-only">Checking storage…</span>
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      )}
      {report && (
        <>
          <div>
            <div className="flex items-baseline gap-2">
              <strong className="text-xl tabular-nums">{formatSize(report.total)}</strong>
              <span className="text-muted-foreground">used in this vault</span>
            </div>
            <div aria-hidden="true" className="mt-2 flex h-2 overflow-hidden rounded-full bg-muted">
              {categories.map(([key, , color]) => (
                <div
                  key={key}
                  style={{
                    background: color,
                    width: (report.sizes[key] / (report.total || 1)) * 100 + '%'
                  }}
                />
              ))}
            </div>
          </div>
          <dl className="space-y-1.5">
            {categories.map(([key, label, color]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ background: color }}
                  />
                  {label}
                </dt>
                <dd className="tabular-nums">{formatSize(report.sizes[key])}</dd>
              </div>
            ))}
          </dl>
          <details className="text-muted-foreground">
            <summary className="cursor-pointer">
              Embedded media included in documents and vault data
            </summary>
            <p className="mt-1 leading-relaxed">
              Decoded images {formatSize(report.embedded.images)} · Video{' '}
              {formatSize(report.embedded.video)} · Audio {formatSize(report.embedded.audio)}. These
              estimates are counted separately from standalone files.
            </p>
          </details>
          <div className="space-y-2 border-t pt-2">
            <div className="flex justify-between gap-2">
              <span>Duplicate media copies</span>
              <span>
                {report.duplicates.count} · {formatSize(report.duplicates.bytes)}
              </span>
            </div>
            <div className="flex justify-between gap-2 font-semibold">
              <span>Unused media</span>
              <span>
                {report.unused.count} · {formatSize(report.unused.bytes)}
              </span>
            </div>
            <p className="leading-relaxed text-muted-foreground">
              Permanent deletion clears unused media. References in active files, Trash and saved
              versions protect shared copies.
            </p>
            {confirming ? (
              <div className="space-y-2" ref={(node) => node?.scrollIntoView({ block: 'nearest' })}>
                <p role="alert">
                  Permanently remove up to {report.unused.count} unused media{' '}
                  {report.unused.count === 1 ? 'file' : 'files'} ({formatSize(report.unused.bytes)}
                  )? This cannot be undone.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => void scan(true)}
                  >
                    Delete permanently
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirming(false)}
                  >
                    Keep files
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || !!error || !report.unused.count}
                onClick={() => setConfirming(true)}
              >
                <Trash2 />
                Clean unused media
              </Button>
            )}
            {!busy && !error && report.removed.count > 0 && (
              <p role="status" ref={(node) => node?.scrollIntoView({ block: 'nearest' })}>
                Removed {report.removed.count} {report.removed.count === 1 ? 'file' : 'files'} and
                freed {formatSize(report.removed.bytes)}.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
