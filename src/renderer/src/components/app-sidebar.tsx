import { useState, type CSSProperties, type JSX, type ReactNode } from 'react'
import {
  ChevronRight,
  ChevronsDownUp,
  Clock,
  Database,
  Ellipsis,
  FileCode2,
  FileJson,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FolderIcon,
  FolderOpen,
  FolderPlus,
  Info,
  LibraryBig,
  NotebookPen,
  Pencil,
  PenTool,
  Plus,
  Presentation,
  Settings,
  Star,
  TableProperties,
  Tags,
  Trash2,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar'
import {
  folderColors,
  inView,
  library,
  type Folder,
  type Note,
  type View
} from '@/pages/dashboard/notes'

const libraryIcons = { all: LibraryBig, favorites: Star, recent: Clock, trash: Trash2 }

interface AppSidebarProps {
  view: View
  notes: Note[]
  selectedNoteId?: string
  folders: Folder[]
  tags: string[]
  folderAction: JSX.Element
  shortcut: string
  onNavigate: (view: View) => void
  onFolderAction: (mode: 'create' | 'file' | 'rename' | 'delete', folder: Folder) => void
  onCreateRootFile: () => void
  onOpenNote: (note: Note) => void
  onRenameNote: (note: Note) => void
  onMoveNote: (note: Note, folderId: Folder['id'] | null) => void
  onMoveFolder: (folder: Folder, parentId?: Folder['id']) => void
  onToggleFavorite: (note: Note) => void
  onToggleNoteTag: (note: Note, tag: string) => void
  onDeleteNote: (note: Note) => void
  onCreateTag: (tag: string) => void
  onDeleteTag: (tag: string) => void
  onSettings: () => void
}

export function AppSidebar({
  view,
  notes,
  selectedNoteId,
  folders,
  tags,
  folderAction,
  shortcut,
  onNavigate,
  onFolderAction,
  onCreateRootFile,
  onOpenNote,
  onRenameNote,
  onMoveNote,
  onMoveFolder,
  onToggleFavorite,
  onToggleNoteTag,
  onDeleteNote,
  onCreateTag,
  onDeleteTag,
  onSettings
}: AppSidebarProps): JSX.Element {
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
  const [tagDialogOpen, setTagDialogOpen] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [tagError, setTagError] = useState('')
  const [propertiesNote, setPropertiesNote] = useState<Note | null>(null)
  const [dragItem, setDragItem] = useState<
    { kind: 'file'; id: string } | { kind: 'folder'; id: Folder['id'] } | null
  >(null)
  const [dropTarget, setDropTarget] = useState<Folder['id'] | 'root' | null>(null)
  const hasExpandedFolders = Object.values(expandedFolders).some(Boolean)

  function renderFileIcon(fileName?: string): JSX.Element {
    const lower = fileName?.toLowerCase() ?? ''
    if (lower.endsWith('.pptx')) {
      return (
        <Presentation size={15} className="vault-tree-file-icon" data-ext="pptx" aria-hidden="true" />
      )
    }
    if (lower.endsWith('.xlsx')) {
      return (
        <FileSpreadsheet
          size={15}
          className="vault-tree-file-icon"
          data-ext="xlsx"
          aria-hidden="true"
        />
      )
    }
    if (lower.endsWith('.docx')) {
      return (
        <FileText size={15} className="vault-tree-file-icon" data-ext="docx" aria-hidden="true" />
      )
    }
    if (lower.endsWith('.excalidraw')) {
      return (
        <PenTool
          size={15}
          className="vault-tree-file-icon"
          data-ext="excalidraw"
          aria-hidden="true"
        />
      )
    }
    if (lower.endsWith('.json')) {
      return (
        <FileJson size={15} className="vault-tree-file-icon" data-ext="json" aria-hidden="true" />
      )
    }
    if (lower.endsWith('.yaml') || lower.endsWith('.yml')) {
      return (
        <FileCode2 size={15} className="vault-tree-file-icon" data-ext="yaml" aria-hidden="true" />
      )
    }
    if (lower.endsWith('.sql')) {
      return (
        <Database size={15} className="vault-tree-file-icon" data-ext="sql" aria-hidden="true" />
      )
    }
    if (lower.endsWith('.csv')) {
      return (
        <TableProperties
          size={15}
          className="vault-tree-file-icon"
          data-ext="csv"
          aria-hidden="true"
        />
      )
    }
    return <FileText size={15} className="vault-tree-file-icon" data-ext="mdx" aria-hidden="true" />
  }

  const navItem = (
    id: View,
    title: string,
    icon: JSX.Element,
    {
      showCount = true,
      actions,
      children,
      onClick
    }: {
      showCount?: boolean
      actions?: JSX.Element
      children?: ReactNode
      onClick?: () => void
    } = {}
  ): JSX.Element => {
    const row = (
      <>
        <SidebarMenuButton
          className="vault-nav-button"
          isActive={view === id}
          aria-current={view === id ? 'page' : undefined}
          tooltip={title}
          onClick={onClick ?? (() => onNavigate(id))}
        >
          {icon}
          <span>{title}</span>
        </SidebarMenuButton>
        {showCount && (
          <SidebarMenuBadge>
            {id === 'trash'
              ? notes.filter((note) => inView(note, id)).length +
                folders.filter((folder) => folder.trashed).length
              : notes.filter((note) => inView(note, id)).length}
          </SidebarMenuBadge>
        )}
        {actions}
      </>
    )
    return (
      <SidebarMenuItem key={id}>
        {actions ? <div className="vault-folder-row relative">{row}</div> : row}
        {children}
      </SidebarMenuItem>
    )
  }

  function isFolderInSubtree(candidateId: Folder['id'], rootId: Folder['id']): boolean {
    let curr: Folder['id'] | undefined = candidateId
    while (curr) {
      if (curr === rootId) return true
      curr = folders.find((f) => f.id === curr)?.parentId
    }
    return false
  }

  function clearDrag(): void {
    setDragItem(null)
    setDropTarget(null)
  }

  function canDropOnFolder(targetFolderId: Folder['id']): boolean {
    if (!dragItem) return false
    if (dragItem.kind === 'folder') return !isFolderInSubtree(targetFolderId, dragItem.id)
    return true
  }

  function handleDropOnTarget(targetFolderId: Folder['id'] | null): void {
    if (!dragItem) return
    if (dragItem.kind === 'file') {
      const note = notes.find((n) => n.id === dragItem.id)
      if (note && note.folder !== targetFolderId) {
        onMoveNote(note, targetFolderId)
        if (targetFolderId) setExpandedFolders((prev) => ({ ...prev, [targetFolderId]: true }))
      }
    } else {
      const folder = folders.find((f) => f.id === dragItem.id)
      const nextParent = targetFolderId ?? undefined
      if (folder && folder.parentId !== nextParent && (!targetFolderId || canDropOnFolder(targetFolderId))) {
        onMoveFolder(folder, nextParent)
        if (targetFolderId) setExpandedFolders((prev) => ({ ...prev, [targetFolderId]: true }))
      }
    }
    clearDrag()
  }

  function renderFileNode(note: Note, depth: number, activeView: View): JSX.Element {
    const isCurrent = view === activeView && selectedNoteId === note.id
    const title = note.fileName ?? (note.title.trim() || 'Untitled note')
    return (
      <li key={note.id} className="vault-tree-node">
        <ContextMenu>
          <ContextMenuTrigger
            render={
              <div
                className="vault-tree-row"
                style={{ '--tree-depth': depth } as CSSProperties}
                data-active={isCurrent || undefined}
                data-dragging={
                  dragItem?.kind === 'file' && dragItem.id === note.id ? 'true' : undefined
                }
                draggable
                onDragStart={(e) => {
                  e.stopPropagation()
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', note.id)
                  setDragItem({ kind: 'file', id: note.id })
                }}
                onDragEnd={clearDrag}
              />
            }
          >
            <Button
              variant="ghost"
              size="sm"
              className="vault-tree-item vault-tree-file h-full flex-1 justify-start rounded-none px-0 font-normal hover:bg-transparent hover:text-inherit"
              data-active={isCurrent || undefined}
              aria-current={isCurrent ? 'page' : undefined}
              title={title}
              onClick={() => onOpenNote(note)}
            >
              <span className="vault-tree-spacer" aria-hidden="true" />
              {renderFileIcon(note.fileName)}
              <span className="vault-tree-label">{title}</span>
            </Button>
          </ContextMenuTrigger>
          <ContextMenuContent className="vault-sidebar-menu w-52">
            <ContextMenuItem onClick={() => onRenameNote(note)}>
              <Pencil />
              Rename
            </ContextMenuItem>
            <ContextMenuItem onClick={() => onToggleFavorite(note)}>
              <Star className={note.favorite ? 'fill-amber-400 text-amber-400' : ''} />
              {note.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
            </ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                <Tags />
                Tags
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="vault-sidebar-menu w-44 shadow-lg">
                {tags.length === 0 ? (
                  <ContextMenuItem disabled>No tags yet</ContextMenuItem>
                ) : (
                  tags.map((tag) => (
                    <ContextMenuCheckboxItem
                      key={tag}
                      checked={note.tags.includes(tag)}
                      onCheckedChange={() => onToggleNoteTag(note, tag)}
                    >
                      #{tag}
                    </ContextMenuCheckboxItem>
                  ))
                )}
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuItem onClick={() => setPropertiesNote(note)}>
              <Info />
              Properties
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onClick={() => onDeleteNote(note)}>
              <Trash2 />
              Delete
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </li>
    )
  }

  function renderFolders(parentId?: Folder['id'], depth = 0): JSX.Element[] {
    return folders
      .filter((folder) => !folder.trashed && folder.parentId === parentId)
      .map((folder) => {
        const subfolders = renderFolders(folder.id, depth + 1)
        const folderNotes = notes.filter((note) => note.folder === folder.id && !note.trashed)
        const hasChildren = subfolders.length > 0 || folderNotes.length > 0
        const isExpanded = !!expandedFolders[folder.id]
        const isFolderActive = view === folder.id && !selectedNoteId

        return (
          <li key={folder.id} className="vault-tree-node">
            <Collapsible
              open={isExpanded}
              onOpenChange={(open) => {
                setExpandedFolders((prev) => ({ ...prev, [folder.id]: open }))
                onNavigate(folder.id)
              }}
            >
              <div
                className="vault-tree-row"
                style={{ '--tree-depth': depth } as CSSProperties}
                data-active={isFolderActive || undefined}
                data-dragging={
                  dragItem?.kind === 'folder' && dragItem.id === folder.id ? 'true' : undefined
                }
                data-drop-target={dropTarget === folder.id ? 'true' : undefined}
                draggable
                onDragStart={(e) => {
                  e.stopPropagation()
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', folder.id)
                  setDragItem({ kind: 'folder', id: folder.id })
                }}
                onDragEnd={clearDrag}
                onDragOver={(e) => {
                  if (!canDropOnFolder(folder.id)) return
                  e.preventDefault()
                  e.stopPropagation()
                  e.dataTransfer.dropEffect = 'move'
                  if (dropTarget !== folder.id) setDropTarget(folder.id)
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    if (dropTarget === folder.id) setDropTarget(null)
                  }
                }}
                onDrop={(e) => {
                  if (!canDropOnFolder(folder.id)) return
                  e.preventDefault()
                  e.stopPropagation()
                  handleDropOnTarget(folder.id)
                }}
              >
                <CollapsibleTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="vault-tree-item h-full flex-1 justify-start rounded-none px-0 font-normal hover:bg-transparent hover:text-inherit aria-expanded:bg-transparent aria-expanded:text-inherit"
                      data-active={isFolderActive || undefined}
                      aria-current={isFolderActive ? 'page' : undefined}
                      title={folder.title}
                    />
                  }
                >
                  <ChevronRight
                    size={14}
                    aria-hidden="true"
                    className={`vault-tree-chevron ${isExpanded ? 'rotate-90' : ''} ${
                      hasChildren ? 'opacity-85' : 'opacity-30'
                    }`}
                  />
                  {isExpanded ? (
                    <FolderOpen
                      size={15}
                      color={folderColors[folder.color]}
                      fill={isFolderActive ? `${folderColors[folder.color]}33` : 'none'}
                      className="vault-tree-folder-icon"
                      aria-hidden="true"
                    />
                  ) : (
                    <FolderIcon
                      size={15}
                      color={folderColors[folder.color]}
                      fill={isFolderActive ? `${folderColors[folder.color]}33` : 'none'}
                      className="vault-tree-folder-icon"
                      aria-hidden="true"
                    />
                  )}
                  <span className="vault-tree-label">{folder.title}</span>
                </CollapsibleTrigger>

                <div className="vault-tree-actions">
                  <button
                    type="button"
                    className="vault-tree-action-btn"
                    aria-label={`New file in ${folder.title}`}
                    title="New file..."
                    onClick={() => {
                      setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                      onFolderAction('file', folder)
                    }}
                  >
                    <FilePlus size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="vault-tree-action-btn"
                    aria-label={`New folder in ${folder.title}`}
                    title="New folder..."
                    onClick={() => {
                      setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                      onFolderAction('create', folder)
                    }}
                  >
                    <FolderPlus size={13} aria-hidden="true" />
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className="vault-tree-action-btn"
                      aria-label={`Actions for ${folder.title}`}
                      title="More actions..."
                    >
                      <Ellipsis size={13} aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="vault-sidebar-menu">
                      <DropdownMenuItem
                        onClick={() => {
                          setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                          onFolderAction('create', folder)
                        }}
                      >
                        New folder
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                          onFolderAction('file', folder)
                        }}
                      >
                        New file
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onFolderAction('rename', folder)}>
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => onFolderAction('delete', folder)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {hasChildren && (
                <CollapsibleContent>
                  <ul
                    className="vault-tree-children group-data-[collapsible=icon]:hidden"
                    role="group"
                    style={{ '--tree-depth': depth } as CSSProperties}
                  >
                    {subfolders}
                    {folderNotes.map((note) => renderFileNode(note, depth + 1, folder.id))}
                  </ul>
                </CollapsibleContent>
              )}
            </Collapsible>
          </li>
        )
      })
  }

  return (
    <Sidebar collapsible="icon">
      <div className="vault-sidebar flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="vault-sidebar-header">
          <div className="vault-brand">
            <span className="vault-brand-icon">
              <NotebookPen size={20} />
            </span>
            <span className="vault-brand-text">
              <strong>NoteVault</strong>
              <span>Personal Vault</span>
            </span>
          </div>
        </SidebarHeader>

        <SidebarContent
          className="vault-navigation"
          role="navigation"
          aria-label="Note collections"
        >
          <SidebarGroup>
            <SidebarGroupLabel>Library</SidebarGroupLabel>
            <SidebarMenu>
              {library.map(({ id, title }) => {
                const Icon = libraryIcons[id]
                return navItem(id, title, <Icon />, { showCount: id !== 'recent' })
              })}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup className="vault-folders-group">
            <div className="vault-folders-header">
              <SidebarGroupLabel className="vault-folders-label">Files</SidebarGroupLabel>
              <div className="vault-folders-toolbar">
                {hasExpandedFolders && (
                  <button
                    type="button"
                    className="vault-folder-toolbar-btn"
                    aria-label="Collapse all folders"
                    title="Collapse all folders"
                    onClick={() => setExpandedFolders({})}
                  >
                    <ChevronsDownUp size={14} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="vault-folder-toolbar-btn cursor-pointer"
                  aria-label="New file"
                  title="New file..."
                  onClick={onCreateRootFile}
                >
                  <FilePlus size={14} aria-hidden="true" />
                </button>
                {folderAction}
              </div>
            </div>
            <ul
              className="vault-tree"
              aria-label="Files"
              data-drop-target={dropTarget === 'root' ? 'true' : undefined}
              onDragOver={(e) => {
                if (!dragItem) return
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (dropTarget !== 'root') setDropTarget('root')
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  if (dropTarget === 'root') setDropTarget(null)
                }
              }}
              onDrop={(e) => {
                if (!dragItem) return
                e.preventDefault()
                handleDropOnTarget(null)
              }}
            >
              {renderFolders()}
              {notes
                .filter((note) => note.folder === null && !note.trashed && !!note.fileName)
                .map((note) => renderFileNode(note, 0, 'all'))}
            </ul>
          </SidebarGroup>
          <SidebarGroup className="vault-folders-group">
            <div className="vault-folders-header">
              <SidebarGroupLabel className="vault-folders-label">Tags</SidebarGroupLabel>
              <div className="vault-folders-toolbar">
                <button
                  type="button"
                  className="vault-folder-toolbar-btn cursor-pointer"
                  title="Create tag"
                  aria-label="Create tag"
                  onClick={() => {
                    setNewTagName('')
                    setTagError('')
                    setTagDialogOpen(true)
                  }}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
            <SidebarMenu>
              {tags.map((tag) => (
                <SidebarMenuItem key={tag}>
                  <SidebarMenuButton
                    className="vault-nav-button"
                    isActive={view === tag}
                    aria-current={view === tag ? 'page' : undefined}
                    onClick={() => onNavigate(tag)}
                    tooltip={tag}
                  >
                    <Tags />
                    <span>{tag}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>
                    {notes.filter((n) => !n.trashed && n.tags.includes(tag)).length}
                  </SidebarMenuBadge>
                  <button
                    type="button"
                    aria-label={`Delete tag ${tag}`}
                    title={`Delete tag ${tag}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteTag(tag)
                    }}
                    className="vault-tag-delete"
                  >
                    <X size={12} />
                  </button>
                </SidebarMenuItem>
              ))}
              {tags.length === 0 && (
                <li className="px-3 py-1 text-xs" style={{ color: 'var(--sidebar-muted)' }}>
                  No tags yet
                </li>
              )}
            </SidebarMenu>
          </SidebarGroup>

          <Dialog open={tagDialogOpen} onOpenChange={setTagDialogOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogTitle className="flex items-center gap-2">
                <Tags size={18} aria-hidden="true" />
                Create tag
              </DialogTitle>
              <DialogDescription>
                Create a custom tag to organize and filter your notes and files.
              </DialogDescription>
              <form
                className="grid gap-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  const clean = newTagName.trim().replace(/^#/, '').toLowerCase()
                  if (!clean) {
                    setTagError('Enter a tag name.')
                    return
                  }
                  if (tags.includes(clean)) {
                    setTagError('This tag already exists.')
                    return
                  }
                  onCreateTag(clean)
                  setTagDialogOpen(false)
                  setNewTagName('')
                }}
              >
                <div className="grid gap-2">
                  <Label htmlFor="new-tag-name">Tag name</Label>
                  <Input
                    id="new-tag-name"
                    autoFocus
                    placeholder="e.g. work, finance, urgent"
                    value={newTagName}
                    onChange={(e) => {
                      setNewTagName(e.target.value)
                      setTagError('')
                    }}
                    aria-invalid={!!tagError}
                  />
                  {tagError && (
                    <p role="alert" className="text-xs text-destructive">
                      {tagError}
                    </p>
                  )}
                </div>
                <DialogFooter>
                  <DialogClose render={<Button type="button" variant="outline" />}>
                    Cancel
                  </DialogClose>
                  <Button type="submit">Create tag</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={!!propertiesNote}
            onOpenChange={(open) => {
              if (!open) setPropertiesNote(null)
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogTitle>File properties</DialogTitle>
              <DialogDescription>Details for this workspace file.</DialogDescription>
              {propertiesNote && (
                <dl className="divide-y divide-border/60 text-sm">
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="truncate font-medium text-foreground">
                      {propertiesNote.fileName ??
                        (propertiesNote.title.trim() || 'Untitled note')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Type</dt>
                    <dd className="font-mono text-xs text-foreground">
                      {propertiesNote.fileName?.includes('.')
                        ? `.${propertiesNote.fileName.split('.').pop()?.toLowerCase()}`
                        : '.mdx'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Folder</dt>
                    <dd className="truncate text-foreground">
                      {folders.find((f) => f.id === propertiesNote.folder)?.title ??
                        propertiesNote.folder ??
                        'Unfiled'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="text-foreground">
                      {new Date(propertiesNote.createdAt ?? propertiesNote.updatedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Modified</dt>
                    <dd className="text-foreground">
                      {new Date(propertiesNote.updatedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Size</dt>
                    <dd className="text-foreground">
                      {new Blob([propertiesNote.body]).size.toLocaleString()} bytes
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Favorite</dt>
                    <dd className="text-foreground">{propertiesNote.favorite ? 'Yes' : 'No'}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Tags</dt>
                    <dd className="text-right text-foreground">
                      {propertiesNote.tags.length > 0
                        ? propertiesNote.tags.map((t) => `#${t}`).join(', ')
                        : 'None'}
                    </dd>
                  </div>
                </dl>
              )}
              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </SidebarContent>

        <SidebarFooter className="vault-sidebar-footer">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className="vault-nav-button"
                tooltip="Settings"
                aria-label="Settings"
                onClick={onSettings}
              >
                <Settings />
                <span>Settings</span>
                <kbd>{shortcut},</kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <div className="vault-local">
            <span />
            Local workspace
          </div>
        </SidebarFooter>
      </div>
    </Sidebar>
  )
}
