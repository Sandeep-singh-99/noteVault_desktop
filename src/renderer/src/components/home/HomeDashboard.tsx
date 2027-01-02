import { memo, useDeferredValue, useMemo, useRef, useState, type JSX, type Ref } from 'react'
import {
  ArrowDownWideNarrow,
  Check,
  Ellipsis,
  FileCode,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderPlus,
  KeyRound,
  LayoutGrid,
  List,
  NotebookPen,
  Pencil,
  PenTool,
  Presentation,
  Search,
  Star,
  Trash2,
  Workflow,
  X
} from 'lucide-react'
import {
  getFileExtension,
  renderFileTypeIcon,
  type FileSortMode,
  type FolderOption
} from '@/components/all-files-view'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { formatBytes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useVirtualWindow } from '@/hooks/use-virtual-window'
import { VaultSearchIndex } from '@/pages/dashboard/search-index'
import { folderColors, type Note, type NoteFileExt } from '@/pages/dashboard/notes'

export type HomeCategoryFilter =
  'all' | 'notes' | 'docx' | 'xlsx' | 'pptx' | 'draw' | 'archflow' | 'data' | 'favorites'

interface HomeDashboardProps {
  vaultName: string
  files: Note[]
  folders: readonly FolderOption[]
  searchTerm: string
  sort: FileSortMode
  searchRef: Ref<HTMLInputElement>
  onSearchChange: (next: string) => void
  onSortChange: (next: FileSortMode) => void
  onQuickCreateNote: () => void
  onQuickCreateFile: (ext: NoteFileExt) => void
  onCreateFolder: () => void
  onOpenExternalFile?: () => void
  onOpenFolderAsVault?: () => void
  onOpenFile: (note: Note) => void
  onRenameFile: (note: Note) => void
  onToggleFavorite: (note: Note) => void
  onDeleteFile: (note: Note) => void
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

function matchesHomeCategory(note: Note, cat: HomeCategoryFilter): boolean {
  if (cat === 'all') return true
  if (cat === 'favorites') return !!note.favorite
  const lower = (note.fileName ?? '').toLowerCase()
  if (cat === 'notes') return !note.fileName || lower.endsWith('.md') || lower.endsWith('.mdx')
  if (cat === 'docx') return lower.endsWith('.docx')
  if (cat === 'xlsx') return lower.endsWith('.xlsx') || lower.endsWith('.csv')
  if (cat === 'pptx') return lower.endsWith('.pptx')
  if (cat === 'draw') return lower.endsWith('.excalidraw')
  if (cat === 'archflow') return lower.endsWith('.archflow')
  return (
    lower.endsWith('.json') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('.yml') ||
    lower.endsWith('.sql') ||
    lower.endsWith('.env')
  )
}

const QUICK_ACTIONS: Array<{
  id: string
  label: string
  sub: string
  icon: typeof FileText
  accent?: string
  ext?: NoteFileExt
  kind: 'note' | 'file' | 'folder' | 'open-file' | 'open-folder'
}> = [
  {
    id: 'note',
    label: 'New Note',
    sub: 'Quick note',
    icon: NotebookPen,
    accent: '#2563eb',
    kind: 'note'
  },
  {
    id: 'mdx',
    label: 'Markdown',
    sub: '.mdx document',
    icon: FileCode,
    ext: '.mdx',
    kind: 'file'
  },
  {
    id: 'docx',
    label: 'Document',
    sub: '.docx writer',
    icon: FileText,
    ext: '.docx',
    kind: 'file'
  },
  {
    id: 'xlsx',
    label: 'Spreadsheet',
    sub: '.xlsx workbook',
    icon: FileSpreadsheet,
    ext: '.xlsx',
    kind: 'file'
  },
  {
    id: 'pptx',
    label: 'Presentation',
    sub: '.pptx slides',
    icon: Presentation,
    ext: '.pptx',
    kind: 'file'
  },
  {
    id: 'draw',
    label: 'Whiteboard',
    sub: '.excalidraw',
    icon: PenTool,
    ext: '.excalidraw',
    kind: 'file'
  },
  {
    id: 'archflow',
    label: 'ArchFlow',
    sub: '.archflow schema',
    icon: Workflow,
    ext: '.archflow',
    kind: 'file'
  },
  {
    id: 'env',
    label: 'Env Config',
    sub: '.env secrets',
    icon: KeyRound,
    ext: '.env',
    kind: 'file'
  },
  {
    id: 'folder',
    label: 'New Folder',
    sub: 'Organize files',
    icon: FolderPlus,
    accent: '#64748b',
    kind: 'folder'
  },
  {
    id: 'open-file',
    label: 'Open File',
    sub: 'From computer',
    icon: FolderOpen,
    accent: '#0369a1',
    kind: 'open-file'
  },
  {
    id: 'open-folder',
    label: 'Open Folder',
    sub: 'Show in sidebar',
    icon: FolderOpen,
    accent: '#0f766e',
    kind: 'open-folder'
  }
]

const CATEGORY_TABS: Array<{ id: HomeCategoryFilter; label: string }> = [
  { id: 'all', label: 'Recent & All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'notes', label: 'Notes & MD' },
  { id: 'docx', label: 'Documents' },
  { id: 'xlsx', label: 'Spreadsheets' },
  { id: 'pptx', label: 'Presentations' },
  { id: 'draw', label: 'Whiteboards' },
  { id: 'archflow', label: 'ArchFlow' },
  { id: 'data', label: 'Data & SQL' }
]

export const HomeDashboard = memo(function HomeDashboard({
  vaultName,
  files,
  folders,
  searchTerm,
  sort,
  searchRef,
  onSearchChange,
  onSortChange,
  onQuickCreateNote,
  onQuickCreateFile,
  onCreateFolder,
  onOpenExternalFile,
  onOpenFolderAsVault,
  onOpenFile,
  onRenameFile,
  onToggleFavorite,
  onDeleteFile
}: HomeDashboardProps): JSX.Element {
  const [category, setCategory] = useState<HomeCategoryFilter>('all')
  const [layout, setLayout] = useState<'list' | 'grid'>('list')
  const [showAllFiles, setShowAllFiles] = useState(false)
  const deferredSearch = useDeferredValue(searchTerm)
  const listBodyRef = useRef<HTMLTableSectionElement>(null)
  const searchIndexRef = useRef<VaultSearchIndex | null>(null)
  if (!searchIndexRef.current) searchIndexRef.current = new VaultSearchIndex()

  const folderById = useMemo(
    () => new Map<string, FolderOption>(folders.map((f) => [f.id, f])),
    [folders]
  )

  const folderTitleMap = useMemo(
    () => new Map<string, string>(folders.map((f) => [f.id, f.title])),
    [folders]
  )

  const filteredFiles = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase()
    let matchedIds: Set<string> | null = null
    if (term) {
      const index = searchIndexRef.current
      if (index) {
        index.sync(files, folderTitleMap)
        matchedIds = index.matchIds(term)
      }
    }
    return files
      .filter((note) => {
        if (!matchesHomeCategory(note, category)) return false
        if (!term) return true
        return matchedIds ? matchedIds.has(note.id) : false
      })
      .sort((a, b) => {
        if (sort === 'title') {
          return (a.fileName ?? a.title).localeCompare(b.fileName ?? b.title)
        }
        if (sort === 'type') {
          return getFileExtension(a.fileName).localeCompare(getFileExtension(b.fileName))
        }
        return b.updatedAt - a.updatedAt
      })
  }, [files, category, deferredSearch, sort, folderTitleMap])

  const shouldVirtualizeList = layout === 'list' && filteredFiles.length > 60
  const listWindow = useVirtualWindow(listBodyRef, filteredFiles.length, 40, shouldVirtualizeList, 10)

  const visibleFiles = useMemo(() => {
    if (shouldVirtualizeList) {
      return filteredFiles.slice(listWindow.start, listWindow.end)
    }
    return showAllFiles || filteredFiles.length <= 120 ? filteredFiles : filteredFiles.slice(0, 120)
  }, [filteredFiles, showAllFiles, shouldVirtualizeList, listWindow.start, listWindow.end])

  const sortLabel = sort === 'title' ? 'Name' : sort === 'type' ? 'Type' : 'Modified'

  return (
    <div className="wps-home">
      <header className="wps-home-header">
        <SidebarTrigger className="vault-tool" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate" title={vaultName}>
            {vaultName}
          </h1>
          <p>
            {files.length} {files.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="wps-home-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="text"
            ref={searchRef}
            aria-label="Search files"
            placeholder="Search documents, notes, folders…"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="wps-home-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </header>

      <section className="wps-quick-create" aria-label="Quick create">
        {QUICK_ACTIONS.filter((a) => {
          if (a.kind === 'open-file') return !!onOpenExternalFile
          if (a.kind === 'open-folder') return !!onOpenFolderAsVault
          return true
        }).map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className="wps-quick-tile"
              onClick={() => {
                if (item.kind === 'note') onQuickCreateNote()
                else if (item.kind === 'file' && item.ext) onQuickCreateFile(item.ext)
                else if (item.kind === 'folder') onCreateFolder()
                else if (item.kind === 'open-file') onOpenExternalFile?.()
                else if (item.kind === 'open-folder') onOpenFolderAsVault?.()
              }}
            >
              <span
                className="wps-quick-tile-icon"
                data-ext={item.ext?.slice(1)}
                style={item.accent ? {
                  color: `light-dark(${item.accent}, color-mix(in srgb, ${item.accent} 48%, white))`
                } : undefined}
              >
                <Icon size={17} aria-hidden="true" />
              </span>
              <span className="wps-quick-tile-text">
                <strong>{item.label}</strong>
                <span>{item.sub}</span>
              </span>
            </button>
          )
        })}
      </section>

      <div className="wps-home-toolbar">
        <div className="wps-home-tabs" role="tablist" aria-label="Filter files">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              className="wps-category-tab"
              onClick={() => setCategory(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="wps-home-controls">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="xs" className="cursor-pointer gap-1.5">
                  <ArrowDownWideNarrow size={13} />
                  <span>{sortLabel}</span>
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => onSortChange('updated')}>
                Last modified {sort === 'updated' && <Check className="ml-auto" size={13} />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSortChange('title')}>
                Name (A–Z) {sort === 'title' && <Check className="ml-auto" size={13} />}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSortChange('type')}>
                File type {sort === 'type' && <Check className="ml-auto" size={13} />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="vault-files-layout-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className="vault-files-layout-btn"
              aria-label="List view"
              aria-pressed={layout === 'list'}
              onClick={() => setLayout('list')}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              className="vault-files-layout-btn"
              aria-label="Grid view"
              aria-pressed={layout === 'grid'}
              onClick={() => setLayout('grid')}
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="wps-home-content">
        {filteredFiles.length === 0 ? (
          <div className="vault-files-empty">
            <div className="vault-files-empty-icon">
              <FolderOpen size={22} />
            </div>
            <h2>{files.length === 0 ? 'No files yet' : 'No matching files'}</h2>
            <p>
              {files.length === 0
                ? 'Create a note, Markdown document, spreadsheet, or presentation above.'
                : 'Try clearing your search or selecting a different category.'}
            </p>
            <Button size="sm" onClick={onQuickCreateNote}>
              <FilePlus size={14} />
              New Note
            </Button>
          </div>
        ) : layout === 'list' ? (
          <div className="vault-files-table-wrap">
            <table className="vault-files-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Location</th>
                  <th scope="col">Modified</th>
                  <th scope="col">Size</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody ref={listBodyRef}>
                {shouldVirtualizeList && listWindow.topSpacer > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={6} style={{ height: listWindow.topSpacer, padding: 0, border: 0 }} />
                  </tr>
                )}
                {visibleFiles.map((file) => {
                  const ext = getFileExtension(file.fileName)
                  const folder = file.folder ? folderById.get(file.folder) : undefined
                  const displayName = file.fileName ?? (file.title.trim() || 'Untitled note')
                  const dotColor = folder?.color ? folderColors[folder.color] : undefined

                  return (
                    <ContextMenu key={file.id}>
                      <ContextMenuTrigger
                        render={
                          <tr className="vault-files-row" onDoubleClick={() => onOpenFile(file)} />
                        }
                      >
                        <td>
                          <button
                            type="button"
                            className="vault-files-row-trigger"
                            onClick={() => onOpenFile(file)}
                          >
                            <span className="vault-note-icon vault-files-row-icon" data-ext={ext}>
                              {renderFileTypeIcon(file.fileName ?? '', 14)}
                            </span>
                            <span className="vault-files-row-name">{displayName}</span>
                          </button>
                        </td>
                        <td>
                          <span className="vault-note-ext" data-ext={ext}>
                            .{file.fileName ? ext : 'md'}
                          </span>
                        </td>
                        <td>
                          <span className="vault-file-folder-pill">
                            <span
                              className="vault-file-folder-dot"
                              style={dotColor ? { backgroundColor: dotColor } : undefined}
                            />
                            <span className="truncate">{folder?.title ?? 'Vault Root'}</span>
                          </span>
                        </td>
                        <td className="vault-files-row-date">
                          {dateFormatter.format(file.updatedAt)}
                        </td>
                        <td className="vault-files-row-date">{formatBytes(file.body)}</td>
                        <td className="vault-files-row-actions">
                          <button
                            type="button"
                            className="vault-file-action-btn"
                            aria-label={file.favorite ? 'Unfavorite' : 'Favorite'}
                            onClick={() => onToggleFavorite(file)}
                          >
                            <Star
                              size={13}
                              className={file.favorite ? 'vault-favorite' : undefined}
                            />
                          </button>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <button
                                  type="button"
                                  className="vault-file-action-btn"
                                  aria-label={`Actions for ${displayName}`}
                                />
                              }
                            >
                              <Ellipsis size={13} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => onOpenFile(file)}>
                                Open
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onRenameFile(file)}>
                                <Pencil size={13} /> Rename
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onToggleFavorite(file)}>
                                <Star size={13} /> {file.favorite ? 'Unfavorite' : 'Favorite'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => onDeleteFile(file)}
                              >
                                <Trash2 size={13} /> Move to Trash
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </ContextMenuTrigger>
                      <ContextMenuContent className="w-44">
                        <ContextMenuItem onClick={() => onOpenFile(file)}>Open</ContextMenuItem>
                        <ContextMenuItem onClick={() => onRenameFile(file)}>Rename</ContextMenuItem>
                        <ContextMenuItem onClick={() => onToggleFavorite(file)}>
                          {file.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        <ContextMenuItem variant="destructive" onClick={() => onDeleteFile(file)}>
                          Move to Trash
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  )
                })}
                {shouldVirtualizeList && listWindow.bottomSpacer > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={6} style={{ height: listWindow.bottomSpacer, padding: 0, border: 0 }} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="vault-files-grid">
            {visibleFiles.map((file) => {
              const ext = getFileExtension(file.fileName)
              const folder = file.folder ? folderById.get(file.folder) : undefined
              const displayName = file.fileName ?? (file.title.trim() || 'Untitled note')
              return (
                <article key={file.id} className="vault-file-card">
                  <div className="vault-file-card-top">
                    <span className="vault-note-icon vault-file-card-icon" data-ext={ext}>
                      {renderFileTypeIcon(file.fileName ?? '', 16)}
                    </span>
                    <span className="vault-note-ext" data-ext={ext}>
                      .{file.fileName ? ext : 'md'}
                    </span>
                    <div className="vault-file-card-actions">
                      <button
                        type="button"
                        className="vault-file-action-btn"
                        aria-label={file.favorite ? 'Unfavorite' : 'Favorite'}
                        onClick={() => onToggleFavorite(file)}
                      >
                        <Star size={13} className={file.favorite ? 'vault-favorite' : undefined} />
                      </button>
                    </div>
                  </div>
                  <div className="vault-file-card-content">
                    <h2 className="vault-file-card-heading">
                      <button
                        type="button"
                        className="vault-file-card-trigger"
                        onClick={() => onOpenFile(file)}
                      >
                        {displayName}
                      </button>
                    </h2>
                  </div>
                  <footer className="vault-file-card-footer">
                    <span className="vault-file-folder-pill truncate">
                      {folder?.title ?? 'Vault Root'}
                    </span>
                    <time>{dateFormatter.format(file.updatedAt)}</time>
                  </footer>
                </article>
              )
            })}
          </div>
        )}
        {!shouldVirtualizeList && !showAllFiles && filteredFiles.length > 120 && (
          <div className="flex justify-center py-3">
            <Button size="sm" variant="outline" onClick={() => setShowAllFiles(true)}>
              Show all {filteredFiles.length} items
            </Button>
          </div>
        )}
      </div>
    </div>
  )
})
