import { useEffect, useEffectEvent, useMemo, useState, type JSX } from 'react'
import {
  Archive,
  ChevronRight,
  FileText,
  FolderIcon,
  FolderOpen,
  FolderUp,
  RefreshCw,
  Trash2
} from 'lucide-react'
import type { StorageReport, VaultBackupPreview } from '../../../preload/index.d'
import type { Folder, Note } from '@/pages/dashboard/notes'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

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
  flush,
  notes = [],
  folders = [],
  onVaultChanged
}: {
  path: string
  flush: () => Promise<void>
  notes?: Note[]
  folders?: Folder[]
  tags?: string[]
  onVaultChanged?: (next: {
    vaultName: string
    vaultPath: string
    notes: Note[]
    folders: Folder[]
    tags: string[]
  }) => void
}): JSX.Element {
  const [report, setReport] = useState<StorageReport>()
  const [busy, setBusy] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [backupMode, setBackupMode] = useState<'full' | 'selected'>('full')
  const [includeTrash, setIncludeTrash] = useState(false)
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<string>>(() => new Set())
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(() => new Set())
  const [expandedBackupFolders, setExpandedBackupFolders] = useState<Set<string>>(() => new Set())
  const [backupBusy, setBackupBusy] = useState(false)
  const [backupError, setBackupError] = useState('')
  const [backupStatus, setBackupStatus] = useState('')
  const [restorePreview, setRestorePreview] = useState<VaultBackupPreview | null>(null)

  const activeFolders = useMemo(() => folders.filter((f) => !f.trashed), [folders])
  const activeNotes = useMemo(() => notes.filter((n) => !n.trashed), [notes])
  const hasTrash = useMemo(
    () => folders.some((f) => f.trashed) || notes.some((n) => n.trashed),
    [folders, notes]
  )

  const notesByFolder = useMemo(() => {
    const map = new Map<string, Note[]>()
    for (const note of activeNotes) {
      const key = note.folder ?? '__root__'
      const list = map.get(key)
      if (list) list.push(note)
      else map.set(key, [note])
    }
    return map
  }, [activeNotes])

  const childFoldersByParent = useMemo(() => {
    const map = new Map<string, Folder[]>()
    for (const folder of activeFolders) {
      const key = folder.parentId ?? '__root__'
      const list = map.get(key)
      if (list) list.push(folder)
      else map.set(key, [folder])
    }
    return map
  }, [activeFolders])

  function collectFolderSubtreeIds(rootId: string): { fIds: string[]; nIds: string[] } {
    const fIds: string[] = [rootId]
    const fSet = new Set<string>([rootId])
    for (let i = 0; i < fIds.length; i++) {
      const kids = childFoldersByParent.get(fIds[i]) ?? []
      for (const kid of kids) {
        if (!fSet.has(kid.id)) {
          fSet.add(kid.id)
          fIds.push(kid.id)
        }
      }
    }
    const nIds: string[] = []
    for (const fId of fIds) {
      for (const note of notesByFolder.get(fId) ?? []) {
        nIds.push(note.id)
      }
    }
    return { fIds, nIds }
  }

  function toggleFolderChoice(folderId: string, checked: boolean): void {
    const { fIds, nIds } = collectFolderSubtreeIds(folderId)
    setSelectedFolderIds((prev) => {
      const next = new Set(prev)
      for (const id of fIds) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
    setSelectedNoteIds((prev) => {
      const next = new Set(prev)
      for (const id of nIds) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  function toggleNoteChoice(noteId: string, checked: boolean): void {
    setSelectedNoteIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(noteId)
      else next.delete(noteId)
      return next
    })
  }

  function selectAllBackupItems(): void {
    setSelectedFolderIds(new Set(activeFolders.map((f) => f.id)))
    setSelectedNoteIds(new Set(activeNotes.map((n) => n.id)))
  }

  function clearBackupItems(): void {
    setSelectedFolderIds(new Set())
    setSelectedNoteIds(new Set())
  }

  const selectedCount = selectedFolderIds.size + selectedNoteIds.size
  const fullCount = includeTrash ? folders.length + notes.length : activeFolders.length + activeNotes.length
  const canExport =
    !backupBusy &&
    !!window.api?.vault?.exportBackup &&
    (backupMode === 'full' ? fullCount > 0 : selectedCount > 0)

  async function exportBackup(): Promise<void> {
    if (!window.api?.vault?.exportBackup) return
    setBackupBusy(true)
    setBackupError('')
    setBackupStatus('')
    try {
      await flush()
      const result = await window.api.vault.exportBackup({
        vaultPath: path,
        mode: backupMode,
        includeTrash: backupMode === 'full' ? includeTrash : false,
        folderIds: backupMode === 'selected' ? [...selectedFolderIds] : undefined,
        noteIds: backupMode === 'selected' ? [...selectedNoteIds] : undefined
      })
      if (result.canceled) return
      if (!result.ok) {
        setBackupError(result.error || 'Could not create backup ZIP.')
        return
      }
      const message = `Saved backup (${result.noteCount ?? 0} files, ${result.folderCount ?? 0} folders${
        result.mediaCount ? `, ${result.mediaCount} media` : ''
      }${result.sizeBytes ? ` · ${formatSize(result.sizeBytes)}` : ''}).`
      setBackupStatus(message)
      toast.success('Vault backup created', { description: result.filePath })
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : 'Could not create backup ZIP.')
    } finally {
      setBackupBusy(false)
    }
  }

  async function pickBackupToRestore(): Promise<void> {
    if (!window.api?.vault?.inspectBackup) return
    setBackupBusy(true)
    setBackupError('')
    setBackupStatus('')
    try {
      const result = await window.api.vault.inspectBackup()
      if (result.canceled) return
      if (!result.ok || !result.preview) {
        setBackupError(result.error || 'Could not read backup ZIP.')
        return
      }
      setRestorePreview(result.preview)
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : 'Could not read backup ZIP.')
    } finally {
      setBackupBusy(false)
    }
  }

  async function confirmRestore(): Promise<void> {
    if (!restorePreview || !window.api?.vault?.restoreBackup) return
    setBackupBusy(true)
    setBackupError('')
    setBackupStatus('')
    try {
      await flush()
      const result = await window.api.vault.restoreBackup({
        vaultPath: path,
        filePath: restorePreview.filePath
      })
      if (!result.ok) {
        setBackupError(result.error || 'Could not restore backup ZIP.')
        return
      }
      onVaultChanged?.({
        vaultName: result.vaultName ?? restorePreview.vaultName,
        vaultPath: result.vaultPath ?? path,
        notes: (result.notes ?? []) as Note[],
        folders: (result.folders ?? []) as Folder[],
        tags: result.tags ?? []
      })
      const message = `Restored ${result.restoredNotes ?? 0} files, ${
        result.restoredFolders ?? 0
      } folders${result.restoredMedia ? `, and ${result.restoredMedia} media files` : ''}.`
      setBackupStatus(message)
      setRestorePreview(null)
      toast.success('Backup restored', { description: message })
      void scan()
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : 'Could not restore backup ZIP.')
    } finally {
      setBackupBusy(false)
    }
  }

  function toggleBackupFolderExpand(folderId: string): void {
    setExpandedBackupFolders((prev) => {
      const next = new Set(prev)
      if (next.has(folderId)) next.delete(folderId)
      else next.add(folderId)
      return next
    })
  }

  function renderChecklistFolders(parentKey: string, depth: number): JSX.Element[] {
    const list = childFoldersByParent.get(parentKey) ?? []
    return list.map((folder) => {
      const isChecked = selectedFolderIds.has(folder.id)
      const isExpanded = expandedBackupFolders.has(folder.id)
      const folderNotes = notesByFolder.get(folder.id) ?? []
      const childFolders = childFoldersByParent.get(folder.id) ?? []
      const hasChildren = childFolders.length > 0 || folderNotes.length > 0
      const indent = 6 + depth * 16
      return (
        <div key={folder.id} className="min-w-0">
          <div
            className={`flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-muted/70 ${
              isChecked ? 'bg-muted/50' : ''
            }`}
            style={{ paddingInlineStart: `${indent}px` }}
          >
            <button
              type="button"
              aria-label={isExpanded ? `Collapse ${folder.title}` : `Expand ${folder.title}`}
              disabled={!hasChildren}
              onClick={() => toggleBackupFolderExpand(folder.id)}
              className={`flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground ${
                hasChildren ? 'cursor-pointer' : 'pointer-events-none opacity-25'
              }`}
            >
              <ChevronRight
                size={12}
                className={`transition-transform duration-150 ${isExpanded ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </button>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden">
              <Checkbox
                className="shrink-0 after:hidden"
                checked={isChecked}
                onCheckedChange={(checked) => toggleFolderChoice(folder.id, checked === true)}
              />
              {isExpanded ? (
                <FolderOpen
                  size={14}
                  className="shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              ) : (
                <FolderIcon
                  size={14}
                  className="shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 flex-1 truncate font-medium text-foreground" title={folder.title}>
                {folder.title}
              </span>
            </label>
          </div>
          {isExpanded && hasChildren && (
            <div className="min-w-0 space-y-0.5">
              {renderChecklistFolders(folder.id, depth + 1)}
              {folderNotes.map((note) => {
                const noteLabel = note.fileName ?? (note.title.trim() || 'Untitled note')
                const noteChecked = selectedNoteIds.has(note.id)
                return (
                  <label
                    key={note.id}
                    className={`flex min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-md px-1.5 py-1 transition-colors hover:bg-muted/70 ${
                      noteChecked ? 'bg-muted/50' : ''
                    }`}
                    style={{ paddingInlineStart: `${indent + 36}px` }}
                  >
                    <Checkbox
                      className="shrink-0 after:hidden"
                      checked={noteChecked}
                      onCheckedChange={(checked) => toggleNoteChoice(note.id, checked === true)}
                    />
                    <FileText
                      size={13}
                      className="shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-foreground" title={noteLabel}>
                      {noteLabel}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      )
    })
  }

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
    <div className="min-w-0 max-w-full space-y-2 text-xs" aria-busy={busy}>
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

      <div className="min-w-0 space-y-2.5 border-t pt-3">
        <div>
          <h4 className="font-semibold">Backup &amp; Restore (ZIP)</h4>
          <p className="mt-0.5 leading-relaxed text-muted-foreground">
            Save your entire vault or chosen folders and files into one ZIP archive to store
            elsewhere and restore later.
          </p>
        </div>

        <div className="nv-choice-row" role="group" aria-label="Backup scope">
          <button
            type="button"
            aria-pressed={backupMode === 'full'}
            disabled={backupBusy}
            onClick={() => setBackupMode('full')}
          >
            Entire vault
          </button>
          <button
            type="button"
            aria-pressed={backupMode === 'selected'}
            disabled={backupBusy}
            onClick={() => setBackupMode('selected')}
          >
            Choose folders &amp; files
          </button>
        </div>

        {backupMode === 'full' ? (
          <div className="space-y-1.5 text-muted-foreground">
            <p>
              Includes {activeFolders.length} {activeFolders.length === 1 ? 'folder' : 'folders'}{' '}
              and {activeNotes.length} {activeNotes.length === 1 ? 'file' : 'files'}
              {includeTrash ? ' (including Trash)' : ''}.
            </p>
            {hasTrash && (
              <label className="flex cursor-pointer items-center gap-2 text-foreground">
                <Checkbox
                  className="shrink-0 after:hidden"
                  checked={includeTrash}
                  onCheckedChange={(checked) => setIncludeTrash(checked === true)}
                />
                <span>Include items in Trash</span>
              </label>
            )}
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-hidden rounded-lg border border-border bg-background">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-2.5 py-1.5 text-muted-foreground">
              <span className="min-w-0 tabular-nums">
                {selectedFolderIds.size} {selectedFolderIds.size === 1 ? 'folder' : 'folders'},{' '}
                {selectedNoteIds.size} {selectedNoteIds.size === 1 ? 'file' : 'files'} selected
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs"
                  onClick={selectAllBackupItems}
                >
                  Select all
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs"
                  onClick={clearBackupItems}
                >
                  Clear
                </Button>
              </div>
            </div>
            <div className="max-h-52 w-full min-w-0 space-y-0.5 overflow-x-hidden overflow-y-auto p-1.5">
              {activeFolders.length === 0 && activeNotes.length === 0 ? (
                <p className="px-2 py-4 text-center text-muted-foreground">No files to select.</p>
              ) : (
                <>
                  {renderChecklistFolders('__root__', 0)}
                  {(notesByFolder.get('__root__') ?? []).map((note) => {
                    const noteLabel = note.fileName ?? (note.title.trim() || 'Untitled note')
                    const noteChecked = selectedNoteIds.has(note.id)
                    return (
                      <label
                        key={note.id}
                        className={`flex min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-md px-1.5 py-1 transition-colors hover:bg-muted/70 ${
                          noteChecked ? 'bg-muted/50' : ''
                        }`}
                        style={{ paddingInlineStart: '26px' }}
                      >
                        <Checkbox
                          className="shrink-0 after:hidden"
                          checked={noteChecked}
                          onCheckedChange={(checked) => toggleNoteChoice(note.id, checked === true)}
                        />
                        <FileText
                          size={13}
                          className="shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate text-foreground" title={noteLabel}>
                          {noteLabel}
                        </span>
                      </label>
                    )
                  })}
                </>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={!canExport} onClick={() => void exportBackup()}>
            <Archive />
            {backupBusy && !restorePreview ? 'Working…' : 'Export Backup (.zip)'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={backupBusy || !window.api?.vault?.inspectBackup}
            onClick={() => void pickBackupToRestore()}
          >
            <FolderUp />
            Restore from ZIP
          </Button>
        </div>

        {restorePreview && (
          <div className="min-w-0 space-y-2 rounded-md border border-border bg-muted/30 p-2.5">
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium text-foreground wrap-anywhere">
                Ready to restore &ldquo;{restorePreview.vaultName}&rdquo;
              </p>
              <p className="text-muted-foreground wrap-anywhere">
                {new Date(restorePreview.createdAt).toLocaleString()} · {restorePreview.noteCount}{' '}
                files, {restorePreview.folderCount} folders
                {restorePreview.mediaCount ? `, ${restorePreview.mediaCount} media` : ''}. Existing
                files will not be overwritten.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                disabled={backupBusy}
                onClick={() => void confirmRestore()}
              >
                {backupBusy ? 'Restoring…' : 'Restore into vault'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={backupBusy}
                onClick={() => setRestorePreview(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {backupError && (
          <p role="alert" className="break-words text-destructive">
            {backupError}
          </p>
        )}
        {backupStatus && (
          <p role="status" className="text-muted-foreground">
            {backupStatus}
          </p>
        )}
      </div>
    </div>
  )
}
