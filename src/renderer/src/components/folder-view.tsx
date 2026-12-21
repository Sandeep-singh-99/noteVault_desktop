import { useDeferredValue, useMemo, useState, type JSX } from 'react'
import {
  ArrowDownWideNarrow,
  Check,
  ChevronRight,
  Ellipsis,
  FilePlus,
  Folder,
  FolderPlus,
  Home,
  LayoutGrid,
  List,
  NotebookPen,
  Palette,
  Pencil,
  Search,
  Star,
  Trash2,
  X
} from 'lucide-react'
import {
  getFileExtension,
  matchesFileCategory,
  renderFileTypeIcon,
  type FileSortMode,
  type FileTypeFilter
} from '@/components/all-files-view'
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
import {
  folderColors,
  type Folder as NoteFolder,
  type FolderColor,
  type Note
} from '@/pages/dashboard/notes'

type FolderFilter = FileTypeFilter | 'favorites'

interface FolderViewProps {
  icons: Record<string, string>
  folder: { id: string; title: string; color?: FolderColor }
  customFolder?: NoteFolder
  allCustomFolders: readonly NoteFolder[]
  allNotes: readonly Note[]
  files: readonly Note[]
  sort: FileSortMode
  onSortChange: (next: FileSortMode) => void
  onNavigate: (view: string) => void
  onCreateNote: () => void
  onCreateFile: () => void
  onCreateSubfolder?: () => void
  onRenameFolder?: () => void
  onDeleteFolder?: () => void
  onOpenFile: (note: Note) => void
  onRenameFile: (note: Note) => void
  onToggleFavorite: (note: Note) => void
  onDeleteFile: (note: Note) => void
}

const FILTER_TABS: ReadonlyArray<{ id: FolderFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'notes', label: 'Markdown' },
  { id: 'office', label: 'Docs & Slides' },
  { id: 'draw', label: 'Whiteboard' },
  { id: 'archflow', label: 'ArchFlow' },
  { id: 'data', label: 'Data & Config' },
  { id: 'favorites', label: 'Starred' }
]

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

function formatBytes(text: string): string {
  const bytes = text.length
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FolderView({
  icons,
  folder,
  customFolder,
  allCustomFolders,
  allNotes,
  files,
  sort,
  onSortChange,
  onNavigate,
  onCreateNote,
  onCreateFile,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
  onOpenFile,
  onRenameFile,
  onToggleFavorite,
  onDeleteFile
}: FolderViewProps): JSX.Element {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FolderFilter>('all')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const deferredSearch = useDeferredValue(search)
  const term = deferredSearch.trim().toLowerCase()

  const breadcrumbs = useMemo(() => {
    const trail: NoteFolder[] = []
    const seen = new Set<string>()
    let current = customFolder
    while (current?.parentId && !seen.has(current.parentId)) {
      seen.add(current.parentId)
      const parent = allCustomFolders.find((item) => item.id === current?.parentId && !item.trashed)
      if (!parent) break
      trail.unshift(parent)
      current = parent
    }
    return trail
  }, [customFolder, allCustomFolders])

  const subfolders = useMemo(() => {
    if (!customFolder) return []
    return allCustomFolders
      .filter((item) => !item.trashed && item.parentId === customFolder.id)
      .filter((item) => !term || item.title.toLowerCase().includes(term))
      .sort((a, b) => a.title.localeCompare(b.title))
  }, [customFolder, allCustomFolders, term])

  const subfolderCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const sf of subfolders) {
      const childFolders = allCustomFolders.filter((f) => !f.trashed && f.parentId === sf.id).length
      const childNotes = allNotes.filter((n) => !n.trashed && n.folder === sf.id).length
      counts.set(sf.id, childFolders + childNotes)
    }
    return counts
  }, [subfolders, allCustomFolders, allNotes])

  const filteredFiles = useMemo(() => {
    return [...files]
      .filter((note) => {
        if (filter === 'favorites' && !note.favorite) return false
        if (filter !== 'favorites' && !matchesFileCategory(note.fileName ?? 'note.mdx', filter)) {
          return false
        }
        if (!term) return true
        const title = (note.fileName ?? note.title).toLowerCase()
        return (
          title.includes(term) ||
          note.tags.some((t) => t.toLowerCase().includes(term)) ||
          note.body.toLowerCase().includes(term)
        )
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
  }, [files, filter, term, sort])

  const sortLabel = sort === 'title' ? 'Name' : sort === 'type' ? 'Type' : 'Modified'
  const fill = folder.color ? folderColors[folder.color] : folderColors.Gold
  const isFiltered = Boolean(term || filter !== 'all')

  return (
    <div className="wps-home">
      <header className="wps-home-header flex-col !items-stretch gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Folder path"
            className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-[var(--muted-ink)]"
          >
            <button
              type="button"
              onClick={() => onNavigate('all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
            >
              <Home size={12} aria-hidden="true" />
              <span>All files</span>
            </button>
            {breadcrumbs.map((crumb) => (
              <span key={crumb.id} className="inline-flex items-center gap-1">
                <ChevronRight size={12} aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onNavigate(crumb.id)}
                  className="cursor-pointer rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                >
                  {crumb.title}
                </button>
              </span>
            ))}
            <ChevronRight size={12} aria-hidden="true" />
            <span className="truncate font-medium text-[var(--ink)]">{folder.title}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="xs" className="cursor-pointer" onClick={onCreateNote}>
              <NotebookPen size={13} aria-hidden="true" />
              New note
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              className="cursor-pointer"
              onClick={onCreateFile}
            >
              <FilePlus size={13} aria-hidden="true" />
              New file
            </Button>
            {customFolder && onCreateSubfolder && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="cursor-pointer"
                onClick={onCreateSubfolder}
              >
                <FolderPlus size={13} aria-hidden="true" />
                Subfolder
              </Button>
            )}
            {customFolder && (onRenameFolder || onDeleteFolder) && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="cursor-pointer"
                      aria-label="Folder options"
                    />
                  }
                >
                  <Ellipsis size={15} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {onRenameFolder && (
                    <DropdownMenuItem onClick={onRenameFolder}>
                      <Palette />
                      Rename & color
                    </DropdownMenuItem>
                  )}
                  {onRenameFolder && onDeleteFolder && <DropdownMenuSeparator />}
                  {onDeleteFolder && (
                    <DropdownMenuItem variant="destructive" onClick={onDeleteFolder}>
                      <Trash2 />
                      Move to Trash
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div
              className="grid size-10 shrink-0 place-items-center rounded-xl border"
              style={{
                backgroundColor: `color-mix(in srgb, ${fill} 24%, var(--list))`,
                borderColor: `color-mix(in srgb, ${fill} 55%, var(--rule))`
              }}
            >
              {icons[folder.id] || <Folder size={20} color="#3f3f46" fill={fill} aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <h1 className="truncate" title={folder.title}>
                {folder.title}
              </h1>
              <p>
                {subfolders.length > 0 &&
                  `${subfolders.length} ${subfolders.length === 1 ? 'folder' : 'folders'} · `}
                {files.length} {files.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <div className="wps-home-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              aria-label="Filter folder contents"
              placeholder={`Search in ${folder.title}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="wps-home-search-clear"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="wps-home-toolbar">
        <div className="wps-home-tabs" role="tablist" aria-label="Filter folder files">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className="wps-category-tab"
              onClick={() => setFilter(tab.id)}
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

      <div className="wps-home-content space-y-5">
        {subfolders.length > 0 && filter === 'all' && (
          <section aria-label="Subfolders" className="space-y-2.5">
            <h2 className="text-[11px] font-semibold tracking-wider text-[var(--muted-ink)] uppercase">
              Folders ({subfolders.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {subfolders.map((sf) => {
                const count = subfolderCounts.get(sf.id) ?? 0
                const sfColor = folderColors[sf.color]
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => onNavigate(sf.id)}
                    className="group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-[12px] border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-3 text-left transition-all duration-150 hover:-translate-y-px hover:border-[var(--selection-line)] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-[var(--focus)] motion-reduce:transition-none"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ backgroundColor: sfColor }}
                    />
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-[8px] border"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${sfColor} 22%, var(--list))`,
                        borderColor: `color-mix(in srgb, ${sfColor} 50%, var(--rule))`
                      }}
                    >
                      {icons[sf.id] || <Folder size={16} color="#3f3f46" fill={sfColor} aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
                        {sf.title}
                      </span>
                      <span className="block text-[11.5px] text-[var(--muted-ink)]">
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                    </span>
                    <ChevronRight
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-[var(--muted-ink)] opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {filteredFiles.length > 0 ? (
          <section aria-label="Files" className="space-y-2.5">
            {subfolders.length > 0 && filter === 'all' && (
              <h2 className="text-[11px] font-semibold tracking-wider text-[var(--muted-ink)] uppercase">
                Files ({filteredFiles.length})
              </h2>
            )}

            {layout === 'grid' ? (
              <div className="vault-files-grid">
                {filteredFiles.map((file) => {
                  const ext = getFileExtension(file.fileName)
                  const displayName = file.fileName ?? (file.title.trim() || 'Untitled note')
                  return (
                    <ContextMenu key={file.id}>
                      <ContextMenuTrigger
                        render={<article className="vault-file-card" />}
                      >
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
                          {file.tags.length > 0 && (
                            <div className="vault-file-card-tags">
                              {file.tags.slice(0, 3).map((tag) => (
                                <span key={tag} className="vault-file-tag-pill">
                                  #{tag}
                                </span>
                              ))}
                              {file.tags.length > 3 && (
                                <span className="vault-file-tag-pill">+{file.tags.length - 3}</span>
                              )}
                            </div>
                          )}
                        </div>

                        <footer className="vault-file-card-footer">
                          <span className="vault-file-folder-pill">
                            <span
                              className="vault-file-folder-dot"
                              style={{ backgroundColor: fill }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{folder.title}</span>
                          </span>
                          <time dateTime={new Date(file.updatedAt).toISOString()}>
                            {dateFormatter.format(file.updatedAt)}
                          </time>
                        </footer>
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
              </div>
            ) : (
              <div className="vault-files-table-wrap">
                <table className="vault-files-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Type</th>
                      <th scope="col">Tags</th>
                      <th scope="col">Modified</th>
                      <th scope="col">Size</th>
                      <th scope="col" className="text-right">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFiles.map((file) => {
                      const ext = getFileExtension(file.fileName)
                      const displayName = file.fileName ?? (file.title.trim() || 'Untitled note')
                      return (
                        <ContextMenu key={file.id}>
                          <ContextMenuTrigger
                            render={
                              <tr
                                className="vault-files-row"
                                onDoubleClick={() => onOpenFile(file)}
                              />
                            }
                          >
                            <td>
                              <button
                                type="button"
                                className="vault-files-row-trigger"
                                onClick={() => onOpenFile(file)}
                              >
                                <span
                                  className="vault-note-icon vault-files-row-icon"
                                  data-ext={ext}
                                >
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
                              {file.tags.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {file.tags.slice(0, 2).map((tag) => (
                                    <span key={tag} className="vault-file-tag-pill">
                                      #{tag}
                                    </span>
                                  ))}
                                  {file.tags.length > 2 && (
                                    <span className="vault-file-tag-pill">
                                      +{file.tags.length - 2}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-[var(--muted-ink)]">—</span>
                              )}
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
                            <ContextMenuItem onClick={() => onRenameFile(file)}>
                              Rename
                            </ContextMenuItem>
                            <ContextMenuItem onClick={() => onToggleFavorite(file)}>
                              {file.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
                            </ContextMenuItem>
                            <ContextMenuSeparator />
                            <ContextMenuItem
                              variant="destructive"
                              onClick={() => onDeleteFile(file)}
                            >
                              Move to Trash
                            </ContextMenuItem>
                          </ContextMenuContent>
                        </ContextMenu>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          (!subfolders.length || isFiltered) && (
            <div className="vault-files-empty">
              <div
                className="vault-files-empty-icon"
                style={{
                  backgroundColor: `color-mix(in srgb, ${fill} 22%, var(--list))`,
                  border: `1px solid color-mix(in srgb, ${fill} 50%, var(--rule))`
                }}
              >
                {icons[folder.id] || <Folder size={22} color="#3f3f46" fill={fill} aria-hidden="true" />}
              </div>
              <h2>{isFiltered ? 'No matching files' : 'This folder is empty'}</h2>
              <p>
                {isFiltered
                  ? 'Try clearing your search or switching the category filter.'
                  : 'Create a note, Markdown document, or subfolder to organize your work.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {isFiltered ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => {
                      setSearch('')
                      setFilter('all')
                    }}
                  >
                    Reset filters
                  </Button>
                ) : (
                  <>
                    <Button type="button" size="sm" className="cursor-pointer" onClick={onCreateNote}>
                      <NotebookPen size={14} aria-hidden="true" />
                      New note
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="cursor-pointer"
                      onClick={onCreateFile}
                    >
                      <FilePlus size={14} aria-hidden="true" />
                      New file
                    </Button>
                  </>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  )
}
