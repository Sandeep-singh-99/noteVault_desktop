import { useDeferredValue, useMemo, useState, type JSX } from 'react'
import {
  ArrowUpRight,
  Check,
  FileCode2,
  FileSpreadsheet,
  FileText,
  PenTool,
  Presentation,
  RefreshCw,
  Search,
  Workflow,
  X
} from 'lucide-react'
import type { Note } from '@/pages/dashboard/notes'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  MAX_VISIBLE_NOTES,
  noteFileExt,
  noteKindLabel,
  selectVisibleNotes
} from './mdx-note-link-data'

function NoteIcon({ fileName, size = 15 }: { fileName?: string; size?: number }): JSX.Element {
  const ext = noteFileExt(fileName)
  switch (ext) {
    case 'excalidraw':
      return <PenTool size={size} aria-hidden="true" />
    case 'archflow':
      return <Workflow size={size} aria-hidden="true" />
    case 'xlsx':
    case 'csv':
      return <FileSpreadsheet size={size} aria-hidden="true" />
    case 'pptx':
      return <Presentation size={size} aria-hidden="true" />
    case 'json':
    case 'yaml':
    case 'yml':
    case 'sql':
    case 'env':
      return <FileCode2 size={size} aria-hidden="true" />
    default:
      return <FileText size={size} aria-hidden="true" />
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

export function NoteLinkEmbed({
  note,
  onOpen,
  onEdit
}: {
  note?: Note
  onOpen: (note: Note) => void
  onEdit?: () => void
}): JSX.Element {
  if (!note) {
    return (
      <section className="nv-note-card nv-note-missing" aria-label="Linked note unavailable">
        <div className="nv-note-main">
          <span className="nv-note-icon" aria-hidden="true">
            <FileText size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="nv-note-title">Note unavailable</p>
            <p className="nv-note-meta">
              This note may have been moved to Trash or removed from the vault.
            </p>
          </div>
        </div>
        {onEdit && (
          <Button type="button" size="sm" variant="outline" onClick={onEdit}>
            <RefreshCw size={13} aria-hidden="true" />
            Choose note
          </Button>
        )}
      </section>
    )
  }

  const title = note.title || note.fileName || 'Untitled note'
  const kind = noteKindLabel(note.fileName)
  const updated = formatUpdated(note.updatedAt)
  const meta = [kind, updated ? `Updated ${updated}` : ''].filter(Boolean).join(' · ')

  return (
    <section className="nv-note-card" aria-label={`Linked note: ${title}`}>
      <button
        type="button"
        className="nv-note-trigger"
        aria-label={`Open ${title}`}
        onClick={() => onOpen(note)}
      >
        <span className="nv-note-icon" aria-hidden="true">
          <NoteIcon fileName={note.fileName} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="nv-note-title block">{title}</span>
          <span className="nv-note-meta block">{meta}</span>
        </span>
      </button>
      <div className="nv-note-actions">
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
    </section>
  )
}

export function NoteLinkPicker({
  notes,
  selectedId,
  finish
}: {
  notes: Note[]
  selectedId?: string
  finish: (id: string) => void
}): JSX.Element {
  const [query, setQuery] = useState('')
  const activeNotes = useMemo(
    () =>
      notes
        .filter((note) => !note.trashed)
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)),
    [notes]
  )
  const deferredQuery = useDeferredValue(query)
  const term = deferredQuery.trim()
  const { visible, totalMatches } = useMemo(
    () => selectVisibleNotes(activeNotes, deferredQuery, MAX_VISIBLE_NOTES),
    [activeNotes, deferredQuery]
  )

  const footerText =
    totalMatches > visible.length
      ? term
        ? `Showing ${visible.length} of ${totalMatches} matches — refine your search`
        : `Showing ${visible.length} latest of ${activeNotes.length} — search to find more`
      : `${totalMatches} ${totalMatches === 1 ? 'note' : 'notes'}${term ? ' matching' : ''}`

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
          aria-label="Search vault notes"
          placeholder="Search notes by title, file name, or tag…"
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
          className="grid max-h-[22rem] gap-1.5 overflow-y-auto pr-1"
          role="listbox"
          aria-label="Available vault notes"
        >
          {visible.map((note) => {
            const title = note.title || note.fileName || 'Untitled note'
            const kind = noteKindLabel(note.fileName)
            const updated = formatUpdated(note.updatedAt)
            const selected = selectedId === note.id
            const meta = [kind, updated, note.tags.length ? note.tags.slice(0, 2).join(', ') : '']
              .filter(Boolean)
              .join(' · ')
            return (
              <button
                key={note.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => finish(note.id)}
                className="nv-note-option"
                data-selected={selected ? 'true' : undefined}
              >
                <span className="nv-note-icon" aria-hidden="true">
                  <NoteIcon fileName={note.fileName} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="nv-note-title block">{title}</span>
                  <span className="nv-note-meta block">{meta}</span>
                </span>
                {selected ? (
                  <span className="nv-note-option-check" aria-hidden="true">
                    <Check size={12} />
                  </span>
                ) : (
                  <ArrowUpRight
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground opacity-0 transition-opacity nv-note-option-arrow"
                  />
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="nv-note-picker-empty">
          <div className="nv-note-icon" aria-hidden="true">
            <FileText size={16} />
          </div>
          <p className="text-sm font-medium text-foreground">
            {activeNotes.length === 0 ? 'No notes in this vault yet' : 'No matching notes'}
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            {activeNotes.length === 0
              ? 'Create a note or document in your vault to link it here.'
              : `No notes matched “${query.trim()}”.`}
          </p>
          {query && (
            <Button type="button" size="sm" variant="outline" onClick={() => setQuery('')}>
              Clear search
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">{footerText}</span>
        <DialogClose render={<Button type="button" variant="ghost" size="sm" />}>
          Cancel
        </DialogClose>
      </div>
    </div>
  )
}
