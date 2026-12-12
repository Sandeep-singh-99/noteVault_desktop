import { useRef, useState, type JSX, type KeyboardEvent } from 'react'
import {
  ArrowDownWideNarrow,
  Check,
  Database,
  Ellipsis,
  FileCode2,
  FileJson,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  PenTool,
  Presentation,
  Star,
  TableProperties,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { folderColors, noteExtension, type Note } from '@/pages/dashboard/notes'

export type FileTypeFilter = 'all' | 'notes' | 'office' | 'draw' | 'data'
export type FileSortMode = 'updated' | 'title' | 'type'
type LayoutMode = 'grid' | 'list'

export interface FolderOption {
  id: string
  title: string
  color?: keyof typeof folderColors
}

interface AllFilesViewProps {
  files: Note[]
  folders: readonly FolderOption[]
  typeFilter: FileTypeFilter
  sort: FileSortMode
  searchTerm: string
  onTypeFilterChange: (next: FileTypeFilter) => void
  onSortChange: (next: FileSortMode) => void
  onClearSearch: () => void
  onOpenExternalFile?: () => void
  onCreateFile: () => void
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

const FILE_FILTER_TABS: Array<{ id: FileTypeFilter; label: string }> = [
  { id: 'all', label: 'All files' },
  { id: 'notes', label: 'Markdown' },
  { id: 'office', label: 'Docs & Slides' },
  { id: 'draw', label: 'Whiteboard' },
  { id: 'data', label: 'Data & Config' }
]

export function getFileExtension(fileName?: string): string {
  return fileName && fileName.includes('.') ? noteExtension(fileName) : 'file'
}

export function matchesFileCategory(fileName: string | undefined, category: FileTypeFilter): boolean {
  if (category === 'all') return true
  const lower = fileName?.toLowerCase() ?? ''
  if (category === 'notes') return lower.endsWith('.md') || lower.endsWith('.mdx')
  if (category === 'office') {
    return lower.endsWith('.docx') || lower.endsWith('.pptx') || lower.endsWith('.xlsx')
  }
  if (category === 'draw') return lower.endsWith('.excalidraw')
  return (
    lower.endsWith('.json') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('.yml') ||
    lower.endsWith('.sql') ||
    lower.endsWith('.csv')
  )
}

const FILE_TYPE_META: Record<string, { label: string; icon: typeof FileText; dataExt: string }> = {
  mdx: { label: 'Markdown', icon: FileText, dataExt: 'mdx' },
  md: { label: 'Markdown', icon: FileText, dataExt: 'mdx' },
  docx: { label: 'Word Doc', icon: FileText, dataExt: 'docx' },
  pptx: { label: 'Slides', icon: Presentation, dataExt: 'pptx' },
  xlsx: { label: 'Spreadsheet', icon: FileSpreadsheet, dataExt: 'xlsx' },
  excalidraw: { label: 'Whiteboard', icon: PenTool, dataExt: 'excalidraw' },
  json: { label: 'JSON', icon: FileJson, dataExt: 'json' },
  yaml: { label: 'YAML', icon: FileCode2, dataExt: 'yaml' },
  yml: { label: 'YAML', icon: FileCode2, dataExt: 'yaml' },
  sql: { label: 'SQL Query', icon: Database, dataExt: 'sql' },
  csv: { label: 'CSV Table', icon: TableProperties, dataExt: 'csv' }
}

function getFileTypeLabel(ext: string): string {
  return FILE_TYPE_META[ext]?.label ?? ext.toUpperCase()
}

function getFilePreviewText(file: Note, ext: string): string {
  const raw = file.body.trim()
  if (!raw) return 'Empty file'
  if (ext === 'pptx') {
    try {
      const parsed = JSON.parse(raw) as { slides?: unknown[] }
      const count = Array.isArray(parsed?.slides) ? parsed.slides.length : 0
      return `${count} ${count === 1 ? 'slide' : 'slides'}`
    } catch {
      return 'Presentation'
    }
  }
  if (ext === 'xlsx') {
    try {
      const parsed = JSON.parse(raw) as { sheets?: unknown[] }
      const count = Array.isArray(parsed?.sheets) ? parsed.sheets.length : 0
      return `${count} ${count === 1 ? 'sheet' : 'sheets'}`
    } catch {
      return 'Spreadsheet'
    }
  }
  if (ext === 'excalidraw') {
    try {
      const parsed = JSON.parse(raw) as { elements?: unknown[] }
      const count = Array.isArray(parsed?.elements) ? parsed.elements.length : 0
      return count ? `${count} ${count === 1 ? 'element' : 'elements'}` : 'Empty canvas'
    } catch {
      return 'Whiteboard'
    }
  }
  if (ext === 'docx') {
    try {
      const parsed = JSON.parse(raw) as { html?: string }
      const text = (parsed?.html ?? raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      return text || 'Empty document'
    } catch {
      return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || 'Empty document'
    }
  }
  if (ext === 'csv') {
    const rows = raw.split(/\r?\n/).filter((line) => line.trim().length > 0).length
    return `${rows} ${rows === 1 ? 'row' : 'rows'}`
  }
  const firstLine = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s#>*`-]+/, '').trim())
    .find(Boolean)
  return firstLine || 'Empty file'
}

export function renderFileTypeIcon(
  extOrFileName: string,
  size = 18,
  options?: { className?: string; withDataExt?: boolean }
): JSX.Element {
  const ext = extOrFileName.includes('.') ? noteExtension(extOrFileName) : extOrFileName.toLowerCase()
  const meta = FILE_TYPE_META[ext] ?? FILE_TYPE_META.mdx
  const Icon = meta.icon
  return (
    <Icon
      size={size}
      className={options?.className}
      data-ext={options?.withDataExt ? meta.dataExt : undefined}
      aria-hidden="true"
    />
  )
}

function FileActionsMenu({
  file,
  displayName,
  onOpenFile,
  onRenameFile,
  onToggleFavorite,
  onDeleteFile
}: {
  file: Note
  displayName: string
  onOpenFile: (note: Note) => void
  onRenameFile: (note: Note) => void
  onToggleFavorite: (note: Note) => void
  onDeleteFile: (note: Note) => void
}): JSX.Element {
  return (
    <>
      <button
        type="button"
        className="vault-file-action-btn"
        aria-label={
          file.favorite
            ? `Remove ${displayName} from favorites`
            : `Add ${displayName} to favorites`
        }
        aria-pressed={!!file.favorite}
        onClick={() => onToggleFavorite(file)}
      >
        <Star size={14} className={file.favorite ? 'vault-favorite' : undefined} aria-hidden="true" />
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
          <Ellipsis size={14} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem className="cursor-pointer" onClick={() => onOpenFile(file)}>
            <FileText size={14} />
            <span>Open</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onClick={() => onRenameFile(file)}>
            <Pencil size={14} />
            <span>Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onClick={() => onToggleFavorite(file)}>
            <Star size={14} />
            <span>{file.favorite ? 'Unfavorite' : 'Favorite'}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onClick={() => onDeleteFile(file)}
          >
            <Trash2 size={14} />
            <span>Move to Trash</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

export function AllFilesView({
  files,
  folders,
  typeFilter,
  sort,
  searchTerm,
  onTypeFilterChange,
  onSortChange,
  onClearSearch,
  onOpenExternalFile,
  onCreateFile,
  onOpenFile,
  onRenameFile,
  onToggleFavorite,
  onDeleteFile
}: AllFilesViewProps): JSX.Element {
  const [layout, setLayout] = useState<LayoutMode>('grid')
  const [statusMessage, setStatusMessage] = useState('')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const term = searchTerm.trim().toLowerCase()
  const folderById = new Map<string, FolderOption>(folders.map((folder) => [folder.id, folder]))

  const searchMatched = files.filter((note) => {
    if (!term) return true
    const folderTitle = note.folder ? (folderById.get(note.folder)?.title ?? '') : ''
    return `${note.fileName ?? note.title} ${note.body} ${note.tags.join(' ')} ${folderTitle}`
      .toLowerCase()
      .includes(term)
  })

  const filteredFiles = searchMatched
    .filter((note) => matchesFileCategory(note.fileName, typeFilter))
    .sort((a, b) => {
      if (sort === 'title') {
        return (a.fileName ?? a.title).localeCompare(b.fileName ?? b.title)
      }
      if (sort === 'type') {
        const extCmp = getFileExtension(a.fileName).localeCompare(getFileExtension(b.fileName))
        return extCmp !== 0
          ? extCmp
          : (a.fileName ?? a.title).localeCompare(b.fileName ?? b.title)
      }
      return b.updatedAt - a.updatedAt
    })

  const categoryCounts: Record<FileTypeFilter, number> = {
    all: searchMatched.length,
    notes: searchMatched.filter((n) => matchesFileCategory(n.fileName, 'notes')).length,
    office: searchMatched.filter((n) => matchesFileCategory(n.fileName, 'office')).length,
    draw: searchMatched.filter((n) => matchesFileCategory(n.fileName, 'draw')).length,
    data: searchMatched.filter((n) => matchesFileCategory(n.fileName, 'data')).length
  }

  function selectFilter(next: FileTypeFilter): void {
    onTypeFilterChange(next)
    const count = categoryCounts[next]
    const label = FILE_FILTER_TABS.find((t) => t.id === next)?.label ?? 'All files'
    setStatusMessage(`Showing ${count} ${count === 1 ? 'file' : 'files'} in ${label}`)
  }

  function selectSort(next: FileSortMode): void {
    onSortChange(next)
    const sortLabel = next === 'title' ? 'name' : next === 'type' ? 'file type' : 'last edited'
    setStatusMessage(
      `Sorted by ${sortLabel}, ${filteredFiles.length} ${filteredFiles.length === 1 ? 'file' : 'files'}`
    )
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % FILE_FILTER_TABS.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + FILE_FILTER_TABS.length) % FILE_FILTER_TABS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = FILE_FILTER_TABS.length - 1

    if (nextIndex >= 0) {
      event.preventDefault()
      const nextTab = FILE_FILTER_TABS[nextIndex]
      selectFilter(nextTab.id)
      tabRefs.current[nextIndex]?.focus()
    }
  }

  const sortLabel = sort === 'title' ? 'Name' : sort === 'type' ? 'Type' : 'Last edited'

  return (
    <section className="vault-files-view" aria-label="All files">
      <p role="status" className="sr-only">
        {statusMessage}
      </p>

      <header className="vault-files-header">
        <div className="vault-files-title-group">
          <div className="flex items-center gap-2.5">
            <h1>Files</h1>
            <span className="vault-files-count">
              {filteredFiles.length} {filteredFiles.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          <p className="vault-files-subtitle">
            Browse and open documents, spreadsheets, slides, whiteboards, and data files across your
            vault.
          </p>
        </div>

        <div className="vault-files-controls">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="vault-files-sort-btn cursor-pointer gap-1.5"
                  aria-label={`Sort files: ${sortLabel}`}
                />
              }
            >
              <ArrowDownWideNarrow size={14} aria-hidden="true" />
              <span>{sortLabel}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem className="cursor-pointer" onClick={() => selectSort('updated')}>
                Last edited {sort === 'updated' && <Check className="ml-auto" size={14} />}
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => selectSort('title')}>
                Name (A–Z) {sort === 'title' && <Check className="ml-auto" size={14} />}
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => selectSort('type')}>
                File type {sort === 'type' && <Check className="ml-auto" size={14} />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="vault-files-layout-toggle" role="group" aria-label="Layout mode">
            <button
              type="button"
              className="vault-files-layout-btn"
              aria-label="Grid view"
              aria-pressed={layout === 'grid'}
              onClick={() => setLayout('grid')}
            >
              <LayoutGrid size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="vault-files-layout-btn"
              aria-label="List view"
              aria-pressed={layout === 'list'}
              onClick={() => setLayout('list')}
            >
              <List size={15} aria-hidden="true" />
            </button>
          </div>

          {onOpenExternalFile && (
            <Button
              variant="outline"
              size="sm"
              className="vault-files-sort-btn cursor-pointer gap-1.5"
              onClick={onOpenExternalFile}
            >
              <FolderOpen size={15} aria-hidden="true" />
              <span>Open file</span>
            </Button>
          )}

          <Button size="sm" className="vault-files-new-btn cursor-pointer gap-1.5" onClick={onCreateFile}>
            <FilePlus size={15} aria-hidden="true" />
            <span>New file</span>
          </Button>
        </div>
      </header>

      <div className="vault-files-tabs-bar">
        <div className="vault-files-tablist" role="tablist" aria-label="Filter by file type">
          {FILE_FILTER_TABS.map((tab, index) => {
            const active = typeFilter === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el
                }}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => selectFilter(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className="vault-files-tab"
              >
                <span>{tab.label}</span>
                <span className="vault-files-tab-count">{categoryCounts[tab.id]}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="vault-files-body">
        {filteredFiles.length === 0 ? (
          <div className="vault-files-empty">
            <div className="vault-files-empty-icon">
              <FolderOpen size={24} aria-hidden="true" />
            </div>
            <h2>{files.length === 0 ? 'No files yet' : 'No matching files'}</h2>
            <p>
              {files.length === 0
                ? 'Create a Markdown, Word, Slides, Spreadsheet, Whiteboard, or Data file to see it here.'
                : 'Try adjusting your search or switching the file type filter.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {files.length > 0 && (term || typeFilter !== 'all') && (
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  onClick={() => {
                    onClearSearch()
                    onTypeFilterChange('all')
                  }}
                >
                  Clear filters
                </Button>
              )}
              <Button size="sm" className="cursor-pointer gap-1.5" onClick={onCreateFile}>
                <FilePlus size={15} aria-hidden="true" />
                <span>New file</span>
              </Button>
            </div>
          </div>
        ) : layout === 'grid' ? (
          <div className="vault-files-grid">
            {filteredFiles.map((file) => {
              const ext = getFileExtension(file.fileName)
              const folder = file.folder ? folderById.get(file.folder) : undefined
              const folderDotColor = folder?.color ? folderColors[folder.color] : undefined
              const displayName = file.fileName ?? (file.title.trim() || 'Untitled file')

              return (
                <article key={file.id} className="vault-file-card">
                  <div className="vault-file-card-top">
                    <span className="vault-note-icon vault-file-card-icon" data-ext={ext}>
                      {renderFileTypeIcon(ext, 18)}
                    </span>
                    <span className="vault-note-ext" data-ext={ext}>
                      .{ext}
                    </span>

                    <div className="vault-file-card-actions">
                      <FileActionsMenu
                        file={file}
                        displayName={displayName}
                        onOpenFile={onOpenFile}
                        onRenameFile={onRenameFile}
                        onToggleFavorite={onToggleFavorite}
                        onDeleteFile={onDeleteFile}
                      />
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
                    <p className="vault-file-card-preview">{getFilePreviewText(file, ext)}</p>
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
                        style={folderDotColor ? { backgroundColor: folderDotColor } : undefined}
                        aria-hidden="true"
                      />
                      <span className="truncate">{folder?.title ?? 'Unfiled'}</span>
                    </span>
                    <time dateTime={new Date(file.updatedAt).toISOString()}>
                      {dateFormatter.format(file.updatedAt)}
                    </time>
                  </footer>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="vault-files-table-wrap">
            <table className="vault-files-table">
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">Type</th>
                  <th scope="col">Folder</th>
                  <th scope="col">Modified</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map((file) => {
                  const ext = getFileExtension(file.fileName)
                  const folder = file.folder ? folderById.get(file.folder) : undefined
                  const folderDotColor = folder?.color ? folderColors[folder.color] : undefined
                  const displayName = file.fileName ?? (file.title.trim() || 'Untitled file')

                  return (
                    <tr key={file.id} className="vault-files-row">
                      <td>
                        <button
                          type="button"
                          className="vault-files-row-trigger"
                          onClick={() => onOpenFile(file)}
                        >
                          <span className="vault-note-icon vault-files-row-icon" data-ext={ext}>
                            {renderFileTypeIcon(ext, 15)}
                          </span>
                          <span className="vault-files-row-name">{displayName}</span>
                        </button>
                      </td>
                      <td>
                        <span className="vault-note-ext" data-ext={ext}>
                          {getFileTypeLabel(ext)}
                        </span>
                      </td>
                      <td>
                        <span className="vault-file-folder-pill">
                          <span
                            className="vault-file-folder-dot"
                            style={folderDotColor ? { backgroundColor: folderDotColor } : undefined}
                            aria-hidden="true"
                          />
                          <span className="truncate">{folder?.title ?? 'Unfiled'}</span>
                        </span>
                      </td>
                      <td className="vault-files-row-date">
                        <time dateTime={new Date(file.updatedAt).toISOString()}>
                          {dateFormatter.format(file.updatedAt)}
                        </time>
                      </td>
                      <td className="vault-files-row-actions">
                        <FileActionsMenu
                          file={file}
                          displayName={displayName}
                          onOpenFile={onOpenFile}
                          onRenameFile={onRenameFile}
                          onToggleFavorite={onToggleFavorite}
                          onDeleteFile={onDeleteFile}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
