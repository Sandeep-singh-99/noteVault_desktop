import { useDeferredValue, useEffect, useMemo, useState, type JSX } from 'react'
import { ArrowUpRight, Check, PenTool, RefreshCw, Search, X } from 'lucide-react'
import type { Note } from '@/pages/dashboard/notes'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  drawingElementCount,
  MAX_VISIBLE_DRAWINGS,
  selectVisibleDrawings
} from './mdx-excalidraw-data'

const SVG_CACHE_LIMIT = 40
const svgCache = new Map<string, string>()

function getCachedSvg(body: string): string | undefined {
  const hit = svgCache.get(body)
  if (hit !== undefined) {
    // Refresh insertion order for basic LRU behavior.
    svgCache.delete(body)
    svgCache.set(body, hit)
  }
  return hit
}

function setCachedSvg(body: string, svg: string): void {
  svgCache.set(body, svg)
  if (svgCache.size > SVG_CACHE_LIMIT) {
    const oldest = svgCache.keys().next().value
    if (oldest !== undefined) svgCache.delete(oldest)
  }
}

function formatUpdated(timestamp?: number): string {
  if (!timestamp) return ''
  try {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  } catch {
    return ''
  }
}

export function DrawingPreview({
  body,
  compact = false
}: {
  body: string
  compact?: boolean
}): JSX.Element {
  const [src, setSrc] = useState<string | undefined>(() =>
    body ? getCachedSvg(body) : ''
  )

  useEffect(() => {
    const cached = body ? getCachedSvg(body) : ''
    if (cached !== undefined) {
      setSrc(cached)
      return
    }
    let active = true
    setSrc(undefined)
    async function render(): Promise<void> {
      const scene = JSON.parse(body || '{}')
      if (!scene.elements?.some((el: { isDeleted?: boolean } | null) => el && !el.isDeleted)) {
        setCachedSvg(body, '')
        if (active) setSrc('')
        return
      }
      const { exportToSvg, restore } = await import('@excalidraw/excalidraw')
      const data = restore(scene, null, null)
      const svg = await exportToSvg({
        elements: data.elements,
        files: data.files,
        appState: { ...data.appState, exportBackground: true }
      })
      const encoded =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(svg))
      setCachedSvg(body, encoded)
      if (active) setSrc(encoded)
    }
    render().catch(() => {
      if (active) setSrc('')
    })
    return () => {
      active = false
    }
  }, [body])

  if (src === undefined) {
    return (
      <div
        className="nv-excalidraw-loading"
        data-compact={compact ? 'true' : undefined}
        aria-label="Loading drawing preview"
      >
        <Skeleton className="h-full w-full rounded-md" />
      </div>
    )
  }

  if (!src) {
    return (
      <div className="nv-excalidraw-empty" data-compact={compact ? 'true' : undefined}>
        <PenTool size={compact ? 18 : 24} aria-hidden="true" />
        <span>{compact ? 'Empty canvas' : 'Empty or unavailable drawing'}</span>
      </div>
    )
  }

  return <img alt="Drawing preview" src={src} draggable={false} />
}

export function ExcalidrawEmbed({
  note,
  onOpen,
  onEdit
}: {
  note?: Note
  onOpen: (note: Note) => void
  onEdit?: () => void
}): JSX.Element {
  if (!note || !note.fileName?.toLowerCase().endsWith('.excalidraw')) {
    return (
      <section className="nv-excalidraw-card nv-excalidraw-missing" aria-label="Excalidraw embed">
        <div className="nv-excalidraw-missing-body">
          <div className="nv-excalidraw-icon" aria-hidden="true">
            <PenTool size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="nv-excalidraw-title">Drawing unavailable</p>
            <p className="nv-excalidraw-meta">
              This drawing may have been moved to Trash or removed from the vault.
            </p>
          </div>
          {onEdit && (
            <Button type="button" size="sm" variant="outline" onClick={onEdit}>
              <RefreshCw size={14} aria-hidden="true" />
              Choose drawing
            </Button>
          )}
        </div>
      </section>
    )
  }

  const title = note.title || note.fileName || 'Untitled drawing'
  const count = drawingElementCount(note.body)
  const updated = formatUpdated(note.updatedAt)
  const subtitle = [
    count === 0 ? 'Empty canvas' : `${count} ${count === 1 ? 'element' : 'elements'}`,
    updated ? `Updated ${updated}` : ''
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section className="nv-excalidraw-card" aria-label={`Excalidraw drawing: ${title}`}>
      <header className="nv-excalidraw-bar">
        <div className="nv-excalidraw-heading">
          <span className="nv-excalidraw-icon" aria-hidden="true">
            <PenTool size={14} />
          </span>
          <div className="min-w-0">
            <p className="nv-excalidraw-title">{title}</p>
            <p className="nv-excalidraw-meta">{subtitle}</p>
          </div>
        </div>
        <div className="nv-excalidraw-actions">
          {onEdit && (
            <Button type="button" size="sm" variant="ghost" onClick={onEdit}>
              <RefreshCw size={13} aria-hidden="true" />
              Change
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => onOpen(note)}>
            Open
            <ArrowUpRight size={13} aria-hidden="true" />
          </Button>
        </div>
      </header>
      <button
        type="button"
        className="nv-excalidraw-canvas"
        aria-label={`Open ${title} in Excalidraw`}
        onClick={() => onOpen(note)}
      >
        <DrawingPreview body={note.body} />
        <span className="nv-excalidraw-canvas-hint" aria-hidden="true">
          Open board
          <ArrowUpRight size={13} />
        </span>
      </button>
    </section>
  )
}

export function ExcalidrawPicker({
  notes,
  selectedId,
  finish
}: {
  notes: Note[]
  selectedId?: string
  finish: (id: string) => void
}): JSX.Element {
  const [query, setQuery] = useState('')
  const drawings = useMemo(
    () =>
      notes
        .filter((note) => !note.trashed && note.fileName?.toLowerCase().endsWith('.excalidraw'))
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)),
    [notes]
  )

  const deferredQuery = useDeferredValue(query)
  const term = deferredQuery.trim()
  const { visible, totalMatches } = useMemo(
    () => selectVisibleDrawings(drawings, deferredQuery, MAX_VISIBLE_DRAWINGS),
    [drawings, deferredQuery]
  )
  const footerText =
    totalMatches > visible.length
      ? term
        ? `Showing ${visible.length} of ${totalMatches} matches — refine your search`
        : `Showing ${visible.length} latest of ${drawings.length} — search to find more`
      : `${totalMatches} ${totalMatches === 1 ? 'drawing' : 'drawings'}${term ? ' matching' : ''}`

  return (
    <div className="grid gap-3">
      <div className="relative">
        <Search
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          autoFocus
          aria-label="Search drawings"
          placeholder="Search drawings by name…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9 pr-8"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div
          className="grid max-h-[22rem] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2"
          role="listbox"
          aria-label="Available Excalidraw drawings"
        >
          {visible.map((note) => {
            const title = note.title || note.fileName || 'Untitled drawing'
            const count = drawingElementCount(note.body)
            const updated = formatUpdated(note.updatedAt)
            const selected = selectedId === note.id
            return (
              <button
                key={note.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => finish(note.id)}
                className="nv-excalidraw-option group"
                data-selected={selected ? 'true' : undefined}
              >
                <div className="nv-excalidraw-option-thumb">
                  <DrawingPreview body={note.body} compact />
                  {selected && (
                    <span className="nv-excalidraw-option-check" aria-hidden="true">
                      <Check size={12} />
                    </span>
                  )}
                </div>
                <div className="nv-excalidraw-option-info">
                  <span className="nv-excalidraw-option-title">{title}</span>
                  <span className="nv-excalidraw-option-meta">
                    {count === 0
                      ? 'Empty'
                      : `${count} ${count === 1 ? 'element' : 'elements'}`}
                    {updated ? ` · ${updated}` : ''}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="nv-excalidraw-picker-empty">
          <div className="nv-excalidraw-icon" aria-hidden="true">
            <PenTool size={18} />
          </div>
          <p className="text-sm font-medium text-foreground">
            {drawings.length === 0 ? 'No drawings in this vault yet' : 'No matching drawings'}
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            {drawings.length === 0
              ? 'Create an Excalidraw board from the dashboard to embed it inside this note.'
              : `No drawing names matched “${query.trim()}”.`}
          </p>
          {query && (
            <Button type="button" size="sm" variant="outline" onClick={() => setQuery('')}>
              Clear search
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">{footerText}</span>
        <DialogClose render={<Button type="button" variant="ghost" size="sm" />}>
          Cancel
        </DialogClose>
      </div>
    </div>
  )
}
