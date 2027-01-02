import { usePreferences } from '../desktop-preferences'
import { useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import {
  CornerDownLeft,
  FilePlus,
  FolderOpen,
  FolderPlus,
  Home,
  Moon,
  Search,
  SearchX,
  Settings,
  Star,
  Sun,
  Trash2,
  X
} from 'lucide-react'
import { Command as CommandPrimitive } from 'cmdk'
import { renderFileTypeIcon } from '@/components/all-files-view'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { VaultSearchIndex, type SearchHit } from '@/pages/dashboard/search-index'
import { noteExtension, type Note, type View } from '@/pages/dashboard/notes'
import type { ThemeMode } from '@/lib/theme'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: Note[]
  folderTitles?: ReadonlyMap<string, string>
  theme: ThemeMode
  onOpenNote: (note: Note) => void
  onNavigate: (view: View) => void
  onNewNote: () => void
  onNewFile: () => void
  onNewFolder: () => void
  onOpenExternal?: () => void
  onOpenFolder?: () => void
  onToggleTheme: () => void
  onOpenSettings: () => void
}

type PaletteScope = 'all' | 'files' | 'actions'

interface PaletteAction {
  id: string
  label: string
  description?: string
  icon: JSX.Element
  shortcut?: string
  run: () => void
}

const MAX_RECENT_FILES = 30
const MAX_SEARCH_FILES = 40

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric'
})

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000)
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return shortDateFormatter.format(timestamp)
}

function highlightMatch(text: string, query: string): ReactNode {
  const q = query.trim()
  if (!q) return text
  const lower = text.toLowerCase()
  const idx = lower.indexOf(q.toLowerCase())
  if (idx < 0) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[3px] bg-[var(--selection)] px-0.5 text-[var(--accent-ink)] font-semibold">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  )
}

function ShortcutKbd({ shortcut }: { shortcut: string }): JSX.Element {
  return (
    <kbd className="ml-auto inline-flex h-5 shrink-0 items-center rounded border border-[var(--rule)] bg-[var(--desk)] px-1.5 font-mono text-[10px] font-medium tracking-wide text-[var(--muted-ink)]">
      {shortcut}
    </kbd>
  )
}

export function CommandPalette({
  open,
  onOpenChange,
  notes,
  folderTitles,
  theme,
  onOpenNote,
  onNavigate,
  onNewNote,
  onNewFile,
  onNewFolder,
  onOpenExternal,
  onOpenFolder,
  onToggleTheme,
  onOpenSettings
}: CommandPaletteProps): JSX.Element {
  const { keys } = usePreferences()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<PaletteScope>('all')
  const indexRef = useRef<VaultSearchIndex | null>(null)
  if (!indexRef.current) indexRef.current = new VaultSearchIndex()

  useEffect(() => {
    if (!open) {
      setQuery('')
      setScope('all')
      return
    }
    indexRef.current?.sync(notes, folderTitles)
  }, [open, notes, folderTitles])

  function handleOpenChange(next: boolean): void {
    if (!next) {
      setQuery('')
      setScope('all')
    }
    onOpenChange(next)
  }

  function run(fn: () => void): void {
    handleOpenChange(false)
    fn()
  }

  const normalizedQuery = query.trim().toLowerCase()

  const quickActions = useMemo<PaletteAction[]>(() => {
    if (scope === 'files') return []
    const items: PaletteAction[] = [
      {
        id: 'new-note',
        label: 'New Note',
        description: 'Create a blank markdown note',
        icon: <FilePlus size={15} />,
        shortcut: keys['New note'],
        run: onNewNote
      },
      {
        id: 'new-file',
        label: 'New Document / File…',
        description: 'Word, spreadsheet, slides, whiteboard, or data',
        icon: <FilePlus size={15} />,
        run: onNewFile
      },
      {
        id: 'new-folder',
        label: 'New Folder',
        description: 'Organize files in your vault',
        icon: <FolderPlus size={15} />,
        run: onNewFolder
      }
    ]
    if (onOpenExternal) {
      items.push({
        id: 'open-external',
        label: 'Open Local File…',
        description: 'Open a file from your computer',
        icon: <FolderOpen size={15} />,
        shortcut: keys['Open file'],
        run: onOpenExternal
      })
    }
    if (onOpenFolder) {
      items.push({
        id: 'open-folder',
        label: 'Open Folder…',
        description: 'Browse an external folder in the sidebar',
        icon: <FolderOpen size={15} />,
        shortcut: keys['Open folder'],
        run: onOpenFolder
      })
    }
    items.push(
      {
        id: 'toggle-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        description: 'Toggle workspace appearance',
        icon: theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />,
        run: onToggleTheme
      },
      {
        id: 'open-settings',
        label: 'Open Settings',
        description: 'Vault, appearance, shortcuts, and updates',
        icon: <Settings size={15} />,
        shortcut: keys.Settings,
        run: onOpenSettings
      }
    )
    if (!normalizedQuery) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        (item.description?.toLowerCase().includes(normalizedQuery) ?? false)
    )
  }, [
    scope,
    keys,
    theme,
    normalizedQuery,
    onNewNote,
    onNewFile,
    onNewFolder,
    onOpenExternal,
    onOpenFolder,
    onToggleTheme,
    onOpenSettings
  ])

  const navActions = useMemo<PaletteAction[]>(() => {
    if (scope === 'files') return []
    const items: PaletteAction[] = [
      { id: 'nav-all', label: 'Home / All Files', icon: <Home size={15} />, run: () => onNavigate('all') },
      { id: 'nav-favorites', label: 'Favorites', icon: <Star size={15} />, run: () => onNavigate('favorites') },
      { id: 'nav-trash', label: 'Trash', icon: <Trash2 size={15} />, run: () => onNavigate('trash') }
    ]
    if (!normalizedQuery) return items
    return items.filter((item) => item.label.toLowerCase().includes(normalizedQuery))
  }, [scope, normalizedQuery, onNavigate])

  const fileHits = useMemo<SearchHit[]>(() => {
    if (!open || scope === 'actions') return []
    const index = indexRef.current
    if (!index) return []
    index.sync(notes, folderTitles)
    if (!normalizedQuery) {
      return notes
        .filter((n) => !n.trashed)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, MAX_RECENT_FILES)
        .map((note) => ({ note, score: 0 }))
    }
    return index.search(normalizedQuery, MAX_SEARCH_FILES)
  }, [open, scope, notes, folderTitles, normalizedQuery])

  const totalMatches = quickActions.length + navActions.length + fileHits.length
  const scopes: Array<{ id: PaletteScope; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'files', label: 'Files' },
    { id: 'actions', label: 'Actions' }
  ]

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[14vh] w-[calc(100vw-2rem)] translate-y-0 gap-0 overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-0 shadow-[0_24px_70px_-16px_rgb(0_0_0/0.35)] sm:max-w-[600px]"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search & Commands</DialogTitle>
          <DialogDescription>
            Jump to a file, search note content, create a document, or run a workspace command.
          </DialogDescription>
        </DialogHeader>

        <CommandPrimitive
          label="Search & Commands"
          shouldFilter={false}
          data-slot="command"
          className="flex w-full flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]"
        >
          {/* Search Header */}
          <div className="flex items-center gap-2.5 border-b border-[var(--rule)] px-4 py-3">
            <Search size={17} className="shrink-0 text-[var(--muted-ink)]" aria-hidden="true" />
            <CommandPrimitive.Input
              data-slot="command-input"
              placeholder="Search files, content, or type a command…"
              value={query}
              onValueChange={setQuery}
              className="w-full min-w-0 bg-transparent text-[15px] text-[var(--ink)] placeholder:text-[var(--muted-ink)] outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--muted-ink)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-md border border-[var(--rule)] bg-[var(--desk)] px-1.5 font-mono text-[10px] font-medium text-[var(--muted-ink)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
              aria-label="Close search"
            >
              ESC
            </button>
          </div>

          {/* Scope Tabs */}
          <div
            className="flex items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--desk)]/60 px-3 py-1.5"
            role="tablist"
            aria-label="Search scope"
          >
            <div className="flex items-center gap-1">
              {scopes.map((item) => {
                const active = scope === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScope(item.id)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--selection)] text-[var(--accent-ink)] shadow-[inset_0_0_0_1px_var(--selection-line)]'
                        : 'text-[var(--muted-ink)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <span className="pr-1 text-[11px] tabular-nums text-[var(--muted-ink)]">
              {totalMatches} {totalMatches === 1 ? 'result' : 'results'}
            </span>
          </div>

          {/* Results List */}
          <CommandPrimitive.List
            data-slot="command-list"
            className="no-scrollbar max-h-[380px] scroll-py-2 overflow-y-auto overflow-x-hidden p-2 outline-none"
          >
            {totalMatches === 0 && (
              <div
                cmdk-empty=""
                data-slot="command-empty"
                className="flex flex-col items-center justify-center gap-2 py-12 text-center"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--rule)] bg-[var(--desk)] text-[var(--muted-ink)]">
                  <SearchX size={18} aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-[var(--ink)]">No matching files or commands.</p>
                <p className="text-xs text-[var(--muted-ink)]">
                  Try another keyword or switch the filter to All.
                </p>
              </div>
            )}

            {quickActions.length > 0 && (
              <CommandPrimitive.Group
                heading="Quick Actions"
                className="mb-1 **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:pt-1.5 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-[var(--muted-ink)]"
              >
                {quickActions.map((action) => (
                  <CommandPrimitive.Item
                    key={action.id}
                    value={action.label}
                    onSelect={() => run(action.run)}
                    className="group/item flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-[var(--ink)] outline-none transition-colors select-none data-[selected=true]:bg-[var(--selection)] data-[selected=true]:text-[var(--ink)] data-[selected=true]:shadow-[inset_0_0_0_1px_var(--selection-line)]"
                  >
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--rule)] bg-[var(--desk)] text-[var(--muted-ink)] transition-colors group-data-[selected=true]/item:border-[var(--selection-line)] group-data-[selected=true]/item:bg-[var(--paper)] group-data-[selected=true]/item:text-[var(--accent-ink)]">
                      {action.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium leading-tight">
                        {highlightMatch(action.label, query)}
                      </div>
                      {action.description && (
                        <div className="truncate text-[11px] text-[var(--muted-ink)]">
                          {action.description}
                        </div>
                      )}
                    </div>
                    {action.shortcut ? (
                      <ShortcutKbd shortcut={action.shortcut} />
                    ) : (
                      <CornerDownLeft
                        size={13}
                        className="ml-auto shrink-0 text-[var(--accent-ink)] opacity-0 transition-opacity group-data-[selected=true]/item:opacity-80"
                        aria-hidden="true"
                      />
                    )}
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}

            {navActions.length > 0 && (
              <CommandPrimitive.Group
                heading="Navigation"
                className="mb-1 **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-[var(--muted-ink)]"
              >
                {navActions.map((action) => (
                  <CommandPrimitive.Item
                    key={action.id}
                    value={action.label}
                    onSelect={() => run(action.run)}
                    className="group/item flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm text-[var(--ink)] outline-none transition-colors select-none data-[selected=true]:bg-[var(--selection)] data-[selected=true]:shadow-[inset_0_0_0_1px_var(--selection-line)]"
                  >
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--rule)] bg-[var(--desk)] text-[var(--muted-ink)] transition-colors group-data-[selected=true]/item:border-[var(--selection-line)] group-data-[selected=true]/item:bg-[var(--paper)] group-data-[selected=true]/item:text-[var(--accent-ink)]">
                      {action.icon}
                    </span>
                    <span className="truncate font-medium">{highlightMatch(action.label, query)}</span>
                    <CornerDownLeft
                      size={13}
                      className="ml-auto shrink-0 text-[var(--accent-ink)] opacity-0 transition-opacity group-data-[selected=true]/item:opacity-80"
                      aria-hidden="true"
                    />
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}

            {fileHits.length > 0 && (
              <CommandPrimitive.Group
                heading={normalizedQuery ? `Files (${fileHits.length})` : 'Recent Files'}
                className="**:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-[var(--muted-ink)]"
              >
                {fileHits.map(({ note, snippet }) => {
                  const label = note.fileName ?? (note.title.trim() || 'Untitled note')
                  const folderName = note.folder ? folderTitles?.get(note.folder) : undefined
                  const ext = note.fileName ? noteExtension(note.fileName) : 'md'
                  return (
                    <CommandPrimitive.Item
                      key={note.id}
                      value={`${note.id}:${label}`}
                      onSelect={() => run(() => onOpenNote(note))}
                      className="group/item flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-[var(--ink)] outline-none transition-colors select-none data-[selected=true]:bg-[var(--selection)] data-[selected=true]:shadow-[inset_0_0_0_1px_var(--selection-line)]"
                    >
                      <span
                        className="vault-note-icon inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--rule)] bg-[var(--desk)] group-data-[selected=true]/item:border-[var(--selection-line)] group-data-[selected=true]/item:bg-[var(--paper)]"
                        data-ext={ext}
                      >
                        {renderFileTypeIcon(note.fileName ?? '', 14)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium leading-tight">
                            {highlightMatch(label, query)}
                          </span>
                          {note.favorite && (
                            <Star
                              size={11}
                              className="shrink-0 fill-[var(--gold-ink)] text-[var(--gold-ink)]"
                              aria-label="Favorite"
                            />
                          )}
                        </div>
                        {snippet ? (
                          <div className="truncate text-[11px] text-[var(--muted-ink)]">
                            {highlightMatch(snippet, query)}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted-ink)]">
                            <span>{folderName ?? 'Vault Root'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="uppercase">{ext}</span>
                          </div>
                        )}
                      </div>
                      <span className="ml-auto shrink-0 text-[11px] tabular-nums text-[var(--muted-ink)] group-data-[selected=true]/item:hidden">
                        {formatRelativeTime(note.updatedAt)}
                      </span>
                      <span className="ml-auto hidden shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--accent-ink)] group-data-[selected=true]/item:inline-flex">
                        Open
                        <CornerDownLeft size={12} aria-hidden="true" />
                      </span>
                    </CommandPrimitive.Item>
                  )
                })}
              </CommandPrimitive.Group>
            )}
          </CommandPrimitive.List>

          {/* Footer Hints */}
          <div className="flex items-center justify-between border-t border-[var(--rule)] bg-[var(--desk)]/60 px-4 py-2 text-[11px] text-[var(--muted-ink)]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-[var(--rule)] bg-[var(--paper)] px-1 font-mono text-[10px]">
                  ↑↓
                </kbd>
                <span>Navigate</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-[var(--rule)] bg-[var(--paper)] px-1 font-mono text-[10px]">
                  ↵
                </kbd>
                <span>Open</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="inline-flex h-4 items-center justify-center rounded border border-[var(--rule)] bg-[var(--paper)] px-1 font-mono text-[10px]">
                  Esc
                </kbd>
                <span>Close</span>
              </span>
            </div>
            <span className="hidden sm:inline">Full-text search</span>
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  )
}
