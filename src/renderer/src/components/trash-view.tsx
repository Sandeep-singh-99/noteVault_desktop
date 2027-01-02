import { lazy, Suspense, useMemo, useState, type JSX } from 'react'
import { Clock, Eye, FileCode, FileText, Folder, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle
} from '@/components/ui/dialog'
import {
  folderColors,
  folders,
  matchesTrashSearch,
  trashDaysLeft,
  type Folder as NoteFolder,
  type Note
} from '@/pages/dashboard/notes'
import { Skeleton } from '@/components/ui/skeleton'

const MdxPreviewContent = lazy(() =>
  import('./mdx-editor/mdx-preview-content').then((m) => ({ default: m.MdxPreviewContent }))
)

type TrashFilter = 'all' | 'folders' | 'notes'
const batchSize = 50

type ConfirmAction =
  { kind: 'empty' } | { kind: 'note'; note: Note } | { kind: 'folder'; folder: NoteFolder }

interface TrashViewProps {
  trashedFolders: NoteFolder[]
  allNotes: Note[]
  allFolders: NoteFolder[]
  searchTerm: string
  onRestoreNote: (note: Note) => void
  onDeleteNoteForever: (noteId: string) => void
  onRestoreFolder: (folder: NoteFolder) => void
  onDeleteFolderForever: (folder: NoteFolder) => void
  onEmptyTrash: () => void
}

const deletedDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

function formatNoteTitle(note: Note): string {
  return note.fileName ?? (note.title.trim() || 'Untitled note')
}

export function TrashView({
  trashedFolders,
  allNotes,
  allFolders,
  searchTerm,
  onRestoreNote,
  onDeleteNoteForever,
  onRestoreFolder,
  onDeleteFolderForever,
  onEmptyTrash
}: TrashViewProps): JSX.Element {
  const [filter, setFilter] = useState<TrashFilter>('all')
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [previewNote, setPreviewNote] = useState<Note | null>(null)
  const [feedback, setFeedback] = useState('')
  const [limit, setLimit] = useState(batchSize)

  const folderNames = useMemo(
    () => new Map([...folders, ...allFolders].map((folder) => [folder.id, folder.title])),
    [allFolders]
  )
  const { trashedNotes, folderCounts } = useMemo(() => {
    const folderCounts = new Map<string, number>()
    const trashedNotes: Note[] = []
    for (const note of allNotes) {
      if (note.trashed) trashedNotes.push(note)
      if (note.folder) folderCounts.set(note.folder, (folderCounts.get(note.folder) ?? 0) + 1)
    }
    return { trashedNotes, folderCounts }
  }, [allNotes])
  const { visibleFolders, visibleNotes } = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    const folderRows = filter === 'notes' ? [] : trashedFolders
    const noteRows = filter === 'folders' ? [] : trashedNotes
    return {
      visibleFolders: term
        ? folderRows.filter((folder) => folder.title.toLowerCase().includes(term))
        : folderRows,
      visibleNotes: term ? noteRows.filter((note) => matchesTrashSearch(note, term)) : noteRows
    }
  }, [filter, searchTerm, trashedFolders, trashedNotes])

  const totalCount = trashedFolders.length + trashedNotes.length
  const visibleCount = visibleFolders.length + visibleNotes.length

  function announce(message: string): void {
    setFeedback(message)
  }

  function handleConfirmDelete(): void {
    if (!confirmAction) return
    if (confirmAction.kind === 'empty') {
      onEmptyTrash()
      announce('Trash emptied.')
    } else if (confirmAction.kind === 'note') {
      const title = formatNoteTitle(confirmAction.note)
      onDeleteNoteForever(confirmAction.note.id)
      if (previewNote?.id === confirmAction.note.id) setPreviewNote(null)
      announce(`“${title}” permanently deleted.`)
    } else if (confirmAction.kind === 'folder') {
      const title = confirmAction.folder.title
      onDeleteFolderForever(confirmAction.folder)
      announce(`Folder “${title}” permanently deleted.`)
    }
    setConfirmAction(null)
  }

  return (
    <section className="vault-trash" aria-label="Trash">
      <div className="vault-trash-inner">
        <header className="vault-trash-header">
          <div className="vault-trash-title-group">
            <span className="vault-trash-icon" aria-hidden="true">
              <Trash2 size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2.5">
                <h1>Trash</h1>
                <span className="vault-trash-count">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <p>Deleted folders and notes are kept for 10 days before permanent removal.</p>
            </div>
          </div>

          {totalCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="vault-trash-empty-btn"
              onClick={() => setConfirmAction({ kind: 'empty' })}
            >
              <Trash2 size={14} aria-hidden="true" />
              Empty Trash
            </Button>
          )}
        </header>

        <div className="vault-trash-banner" role="note">
          <Clock size={15} aria-hidden="true" />
          <span>
            Recover any item within 10 days to restore it to its original location. After 10 days,
            items are permanently deleted automatically.
          </span>
        </div>

        {feedback && (
          <div className="vault-trash-feedback" role="status" aria-live="polite">
            {feedback}
          </div>
        )}

        {totalCount > 0 && (
          <div className="vault-trash-filters" role="tablist" aria-label="Filter trash items">
            {(
              [
                { id: 'all', label: `All (${totalCount})` },
                { id: 'folders', label: `Folders (${trashedFolders.length})` },
                { id: 'notes', label: `Notes (${trashedNotes.length})` }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className="vault-trash-filter-pill"
                onClick={() => {
                  setFilter(tab.id)
                  setLimit(batchSize)
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {visibleCount === 0 ? (
          <div className="vault-trash-empty-state">
            <span className="vault-trash-empty-badge" aria-hidden="true">
              <Trash2 size={26} />
            </span>
            <h2>{totalCount === 0 ? 'Trash is empty' : 'No matching items in Trash'}</h2>
            <p>
              {totalCount === 0
                ? 'When you delete a note or folder, it will stay here for 10 days so you can restore it anytime.'
                : 'Try adjusting your search or filter to find deleted items.'}
            </p>
          </div>
        ) : (
          <div className="vault-trash-sections">
            {visibleFolders.length > 0 && (
              <div className="vault-trash-section">
                <h2 className="vault-trash-section-label">Folders</h2>
                <ul className="vault-trash-list">
                  {visibleFolders.slice(0, limit).map((folder) => {
                    const days = trashDaysLeft(folder.trashedAt)
                    const noteCount = folderCounts.get(folder.id) ?? 0
                    const urgent = days <= 2
                    return (
                      <li key={folder.id} className="vault-trash-card">
                        <div className="vault-trash-card-main">
                          <span className="vault-trash-item-icon">
                            <Folder
                              size={17}
                              color={folderColors[folder.color]}
                              aria-hidden="true"
                            />
                          </span>
                          <div className="vault-trash-item-meta">
                            <div className="vault-trash-item-title-row">
                              <strong className="vault-trash-item-title">{folder.title}</strong>
                              <span
                                className="vault-trash-days-badge"
                                data-urgent={urgent || undefined}
                              >
                                {days} {days === 1 ? 'day' : 'days'} left
                              </span>
                            </div>
                            <p className="vault-trash-item-sub">
                              Folder · {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                              {folder.trashedAt &&
                                ` · Deleted ${deletedDateFormatter.format(folder.trashedAt)}`}
                            </p>
                          </div>
                        </div>
                        <div className="vault-trash-card-actions">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="vault-trash-restore-btn"
                            onClick={() => {
                              onRestoreFolder(folder)
                              announce(`Restored folder “${folder.title}”.`)
                            }}
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                            Restore
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="vault-trash-delete-btn"
                            onClick={() => setConfirmAction({ kind: 'folder', folder })}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Delete forever
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {visibleNotes.length > 0 && visibleFolders.length < limit && (
              <div className="vault-trash-section">
                <h2 className="vault-trash-section-label">Notes &amp; Files</h2>
                <ul className="vault-trash-list">
                  {visibleNotes.slice(0, limit - visibleFolders.length).map((note) => {
                    const title = formatNoteTitle(note)
                    const days = trashDaysLeft(note.trashedAt)
                    const urgent = days <= 2
                    const folderLabel = note.folder && folderNames.get(note.folder)
                    return (
                      <li key={note.id} className="vault-trash-card">
                        <div className="vault-trash-card-main">
                          <span className="vault-trash-item-icon">
                            {note.fileName ? (
                              <FileCode size={17} aria-hidden="true" />
                            ) : (
                              <FileText size={17} aria-hidden="true" />
                            )}
                          </span>
                          <div className="vault-trash-item-meta">
                            <div className="vault-trash-item-title-row">
                              <strong className="vault-trash-item-title">{title}</strong>
                              <span
                                className="vault-trash-days-badge"
                                data-urgent={urgent || undefined}
                              >
                                {days} {days === 1 ? 'day' : 'days'} left
                              </span>
                            </div>
                            <p className="vault-trash-item-sub">
                              {folderLabel ? `${folderLabel} · ` : ''}
                              {note.trashedAt
                                ? `Deleted ${deletedDateFormatter.format(note.trashedAt)}`
                                : 'In Trash'}
                            </p>
                          </div>
                        </div>
                        <div className="vault-trash-card-actions">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="vault-trash-preview-btn"
                            onClick={() => setPreviewNote(note)}
                          >
                            <Eye size={14} aria-hidden="true" />
                            Preview
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="vault-trash-restore-btn"
                            onClick={() => {
                              onRestoreNote(note)
                              announce(`Restored “${title}”.`)
                            }}
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                            Restore
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="vault-trash-delete-btn"
                            onClick={() => setConfirmAction({ kind: 'note', note })}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Delete forever
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {visibleCount > limit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLimit((n) => n + batchSize)}
              >
                Show more ({visibleCount - limit} remaining)
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Confirmation dialog for permanent deletion */}
      <Dialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null)
        }}
      >
        <DialogContent>
          <DialogTitle>
            {confirmAction?.kind === 'empty'
              ? 'Empty Trash?'
              : confirmAction?.kind === 'folder'
                ? 'Permanently delete folder?'
                : 'Permanently delete note?'}
          </DialogTitle>
          <DialogDescription>
            {confirmAction?.kind === 'empty'
              ? `All ${totalCount} ${totalCount === 1 ? 'item' : 'items'} in Trash will be permanently deleted. This action cannot be undone.`
              : confirmAction?.kind === 'folder'
                ? `“${confirmAction.folder.title}” and its trashed notes will be permanently deleted. This action cannot be undone.`
                : confirmAction?.kind === 'note'
                  ? `“${formatNoteTitle(confirmAction.note)}” will be permanently deleted. This action cannot be undone.`
                  : ''}
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" autoFocus />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              {confirmAction?.kind === 'empty' ? 'Empty Trash' : 'Delete forever'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Read-only preview dialog for trashed items */}
      <Dialog
        open={previewNote !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewNote(null)
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogTitle>{previewNote ? formatNoteTitle(previewNote) : 'Preview'}</DialogTitle>
          <DialogDescription>
            Read-only preview. Restore this item to edit it again.
          </DialogDescription>
          <div className="max-h-[55dvh] overflow-y-auto rounded-lg border border-border bg-background p-4">
            {previewNote &&
              (previewNote.fileName ? (
                <div className="vault-mdx-preview">
                  <Suspense
                    fallback={
                      <div className="space-y-2 py-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                    }
                  >
                    <MdxPreviewContent value={previewNote.body} />
                  </Suspense>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {previewNote.body.trim() || 'Empty note'}
                </p>
              ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
            {previewNote && (
              <Button
                className="vault-create"
                onClick={() => {
                  const target = previewNote
                  setPreviewNote(null)
                  onRestoreNote(target)
                  announce(`Restored “${formatNoteTitle(target)}”.`)
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Restore
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
