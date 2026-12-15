import { memo, useMemo, type JSX } from 'react'
import { Check, CircleAlert, Minus, Plus } from 'lucide-react'
import type { Note } from '@/pages/dashboard/notes'

function countWords(text: string): number {
  let count = 0
  let inWord = false
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    const space = ch === 32 || ch === 9 || ch === 10 || ch === 13
    if (!space && !inWord) {
      count++
      inWord = true
    } else if (space) {
      inWord = false
    }
  }
  return count
}

interface StatusBarProps {
  activeNote?: Note
  saveError: boolean
  externalStatus?: 'pending' | 'saved' | 'failed'
  vaultPath: string
  zoom: number
  onZoomChange: (next: number) => void
}

export const StatusBar = memo(function StatusBar({
  activeNote,
  saveError,
  externalStatus,
  vaultPath,
  zoom,
  onZoomChange
}: StatusBarProps): JSX.Element {
  const isError = saveError || externalStatus === 'failed'
  const showStats = Boolean(activeNote && (!activeNote.fileName || /\.mdx?$/i.test(activeNote.fileName)))
  const body = activeNote?.body ?? ''
  const words = useMemo(() => (showStats ? countWords(body) : 0), [showStats, body])
  const chars = activeNote ? body.length : 0
  const readMins = Math.max(1, Math.ceil(words / 200))
  const ext = activeNote?.fileName?.includes('.')
    ? `.${activeNote.fileName.split('.').pop()?.toLowerCase()}`
    : activeNote
      ? '.md'
      : null

  const statusLabel = saveError
    ? 'Changes could not be saved'
    : externalStatus === 'failed'
      ? 'Could not sync original file'
      : externalStatus === 'pending'
        ? 'Syncing original file…'
        : externalStatus === 'saved'
          ? 'Synced to original file'
          : activeNote?.externalPath && ext === '.docx'
            ? 'Editing vault copy'
            : vaultPath
              ? 'Saved to drive'
              : 'Saved locally'

  return (
    <footer className="wps-statusbar" role="status">
      <div className="wps-statusbar-left">
        <span
          className="wps-status-pill"
          data-error={isError || undefined}
          title={activeNote?.externalPath || vaultPath || undefined}
        >
          {isError ? (
            <CircleAlert size={12} aria-hidden="true" />
          ) : (
            <Check size={12} aria-hidden="true" />
          )}
          <span>{statusLabel}</span>
        </span>
        {ext && <span className="wps-status-meta font-mono">{ext}</span>}
        {showStats && (
          <span className="wps-status-meta tabular-nums">
            {words.toLocaleString()} {words === 1 ? 'word' : 'words'} · {chars.toLocaleString()}{' '}
            {chars === 1 ? 'char' : 'chars'} · {readMins} min read
          </span>
        )}
      </div>

      {activeNote && (
        <div className="wps-statusbar-right">
          <div className="wps-zoom-controls" role="group" aria-label="Zoom controls">
            <button
              type="button"
              className="wps-zoom-btn"
              aria-label="Zoom out"
              disabled={zoom <= 50}
              onClick={() => onZoomChange(Math.max(50, zoom - 10))}
            >
              <Minus size={11} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wps-zoom-readout"
              title="Reset zoom to 100%"
              onClick={() => onZoomChange(100)}
            >
              {zoom}%
            </button>
            <button
              type="button"
              className="wps-zoom-btn"
              aria-label="Zoom in"
              disabled={zoom >= 200}
              onClick={() => onZoomChange(Math.min(200, zoom + 10))}
            >
              <Plus size={11} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </footer>
  )
})
