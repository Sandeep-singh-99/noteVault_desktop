import { folderIcons as iconChoices } from '@/pages/dashboard/desktop-session'
import { memo, useMemo, useRef, useState, type CSSProperties, type JSX, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  applySidebarWidth,
  clampSidebarWidth,
  setStoredSidebarWidth
} from '@/lib/sidebar-prefs'
import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  ExternalLink,
  FilePlus,
  FolderIcon,
  FolderOpen,
  FolderPlus,
  Hash,
  Info,
  LibraryBig,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Star,
  Tags,
  Trash2,
  X
} from 'lucide-react'
import { renderFileTypeIcon } from '@/components/all-files-view'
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
import { OpenVaultMenuItems } from '@/components/open-vault-menu'
import { useVirtualWindow } from '@/hooks/use-virtual-window'
import type { ExternalFolderNode, OpenedExternalFolder } from '../../../preload/index.d'
import { isInsideAnyFolder, isSamePath } from '../../../shared/path-utils'
import {
  folderColors,
  hasTag,
  inView,
  isTagViewId,
  library,
  normalizeTag,
  tagFromView,
  tagView,
  type Folder,
  type Note,
  type View
} from '@/pages/dashboard/notes'

const libraryIcons = { all: LibraryBig, favorites: Star, recent: Clock, trash: Trash2 }
const folderInkColors: Record<Folder['color'], string> = {
  Lavender: '#6366f1',
  Blue: '#2563eb',
  Mint: '#16a34a',
  Gold: '#ca8a04',
  Rose: '#e11d48',
  Peach: '#ea580c'
}

interface AppSidebarProps {
  view: View
  notes: Note[]
  selectedNoteId?: string
  selectedExternalPath?: string
  folders: Folder[]
  tags: string[]
  folderAction: JSX.Element
  shortcut: string
  folderPins: string[]
  folderIcons: Record<string, string>
  onPinFolder: (id: string) => void
  onFolderIcon: (id: string, icon: string) => void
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
  onDeleteItems?: (notes: Note[], folders: Folder[]) => void
  onToggleFavoriteNotes?: (notes: Note[], favorite: boolean) => void
  onToggleNotesTag?: (notes: Note[], tag: string, add: boolean) => void
  onPinFolders?: (folderIds: string[], pin: boolean) => void
  onSetFoldersIcon?: (folderIds: string[], icon: string) => void
  onCreateTag: (tag: string) => void
  onDeleteTag: (tag: string) => void
  onSettings: () => void
  vaultName?: string
  vaultPath?: string
  onOpenExternalFile?: () => void
  onOpenFolder?: () => void
  onRevealVault?: () => void
  openedFolders?: OpenedExternalFolder[]
  onOpenExternalFolderFile?: (filePath: string) => void
  onRemoveExternalFolder?: (folderPath: string) => void
  onRefreshExternalFolder?: (folderPath: string) => void
  onRevealExternalFolder?: (folderPath: string) => void
}

const TREE_ROW_HEIGHT = 28
const TREE_VIRTUAL_THRESHOLD = 60

function VirtualFileSlice({
  notes,
  renderNode
}: {
  notes: Note[]
  renderNode: (note: Note) => JSX.Element
}): JSX.Element {
  const listRef = useRef<HTMLLIElement>(null)
  const enabled = notes.length > TREE_VIRTUAL_THRESHOLD
  const range = useVirtualWindow(listRef, notes.length, TREE_ROW_HEIGHT, enabled, 12)

  if (!enabled) {
    return <>{notes.map(renderNode)}</>
  }

  return (
    <li ref={listRef} className="vault-tree-node" role="presentation">
      <ul role="group" className="m-0 list-none p-0">
        {range.topSpacer > 0 && (
          <li aria-hidden="true" style={{ height: range.topSpacer }} />
        )}
        {notes.slice(range.start, range.end).map(renderNode)}
        {range.bottomSpacer > 0 && (
          <li aria-hidden="true" style={{ height: range.bottomSpacer }} />
        )}
      </ul>
    </li>
  )
}

export const AppSidebar = memo(function AppSidebar({
  view,
  notes,
  selectedNoteId,
  selectedExternalPath,
  folders,
  tags,
  folderAction,
  shortcut, folderPins, folderIcons, onPinFolder, onFolderIcon,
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
  onDeleteItems,
  onToggleFavoriteNotes,
  onToggleNotesTag,
  onPinFolders,
  onSetFoldersIcon,
  onCreateTag,
  onDeleteTag,
  onSettings,
  vaultName = 'Personal Vault',
  vaultPath = '',
  onOpenExternalFile,
  onOpenFolder,
  onRevealVault,
  openedFolders = [],
  onOpenExternalFolderFile,
  onRemoveExternalFolder,
  onRefreshExternalFolder,
  onRevealExternalFolder
}: AppSidebarProps): JSX.Element {
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
  const [expandedExternal, setExpandedExternal] = useState<Record<string, boolean>>({})
  const [tagDialogOpen, setTagDialogOpen] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [tagError, setTagError] = useState('')
  const [propertiesNote, setPropertiesNote] = useState<Note | null>(null)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(() => new Set())
  const suppressFolderToggleRef = useRef<string | null>(null)
  const [dragItem, setDragItem] = useState<
    { kind: 'file'; id: string } | { kind: 'folder'; id: Folder['id'] } | null
  >(null)
  const [dropTarget, setDropTarget] = useState<Folder['id'] | 'root' | null>(null)
  const hasExpandedFolders = Object.values(expandedFolders).some(Boolean)

  const { selectedNotes, selectedFolders, selectedCount } = useMemo(() => {
    if (selectedItems.size === 0) {
      return { selectedNotes: [] as Note[], selectedFolders: [] as Folder[], selectedCount: 0 }
    }
    const sNotes = notes.filter((n) => !n.trashed && selectedItems.has(`file:${n.id}`))
    const sFolders = folders.filter((f) => !f.trashed && selectedItems.has(`folder:${f.id}`))
    return {
      selectedNotes: sNotes,
      selectedFolders: sFolders,
      selectedCount: sNotes.length + sFolders.length
    }
  }, [selectedItems, notes, folders])

  function clearSelection(): void {
    setSelectedItems((prev) => (prev.size === 0 ? prev : new Set()))
  }

  function toggleSelection(key: string): void {
    setSelectedItems((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function handleItemContextMenu(key: string): void {
    if (!selectedItems.has(key)) {
      clearSelection()
    }
  }

  function renderSelectionSummary(): string {
    const parts: string[] = []
    if (selectedNotes.length > 0) {
      parts.push(`${selectedNotes.length} ${selectedNotes.length === 1 ? 'file' : 'files'}`)
    }
    if (selectedFolders.length > 0) {
      parts.push(`${selectedFolders.length} ${selectedFolders.length === 1 ? 'folder' : 'folders'}`)
    }
    return `${parts.join(', ')} selected`
  }

  function renderMultiContextMenuContent(): JSX.Element {
    const allNotesFavorite =
      selectedNotes.length > 0 && selectedNotes.every((n) => n.favorite)
    const allFoldersPinned =
      selectedFolders.length > 0 && selectedFolders.every((f) => folderPins.includes(f.id))
    const anyFolderHasIcon = selectedFolders.some((f) => !!folderIcons[f.id])
    const folderIds = selectedFolders.map((f) => f.id)

    return (
      <ContextMenuContent className="vault-sidebar-menu w-56">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          {renderSelectionSummary()}
        </div>
        <ContextMenuSeparator />
        {selectedNotes.length > 0 && (
          <>
            <ContextMenuItem
              onClick={() => {
                if (onToggleFavoriteNotes) {
                  onToggleFavoriteNotes(selectedNotes, !allNotesFavorite)
                } else {
                  for (const n of selectedNotes) {
                    if (n.favorite === allNotesFavorite) onToggleFavorite(n)
                  }
                }
              }}
            >
              <Star className={allNotesFavorite ? 'fill-amber-400 text-amber-400' : ''} />
              {allNotesFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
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
                  tags.map((tag) => {
                    const allHave = selectedNotes.every((n) => hasTag(n.tags, tag))
                    return (
                      <ContextMenuCheckboxItem
                        key={tag}
                        checked={allHave}
                        onCheckedChange={() => {
                          if (onToggleNotesTag) {
                            onToggleNotesTag(selectedNotes, tag, !allHave)
                          } else {
                            for (const n of selectedNotes) {
                              if (hasTag(n.tags, tag) === allHave) onToggleNoteTag(n, tag)
                            }
                          }
                        }}
                      >
                        #{tag}
                      </ContextMenuCheckboxItem>
                    )
                  })
                )}
              </ContextMenuSubContent>
            </ContextMenuSub>
          </>
        )}
        {selectedFolders.length > 0 && (
          <>
            {selectedNotes.length > 0 && <ContextMenuSeparator />}
            <ContextMenuItem
              onClick={() => {
                if (onPinFolders) {
                  onPinFolders(folderIds, !allFoldersPinned)
                } else {
                  for (const f of selectedFolders) {
                    if (folderPins.includes(f.id) === allFoldersPinned) onPinFolder(f.id)
                  }
                }
              }}
            >
              <Star className={allFoldersPinned ? 'fill-amber-400 text-amber-400' : ''} />
              {allFoldersPinned ? 'Unpin folders' : 'Pin folders'}
            </ContextMenuItem>
            <div className="px-2 pt-1 text-xs text-muted-foreground">Folder icon</div>
            <div className="grid grid-cols-5">
              {iconChoices.map((icon) => (
                <ContextMenuItem
                  key={icon}
                  aria-label={'Use ' + icon}
                  className="justify-center"
                  onClick={() => {
                    if (onSetFoldersIcon) {
                      onSetFoldersIcon(folderIds, icon)
                    } else {
                      for (const f of selectedFolders) onFolderIcon(f.id, icon)
                    }
                  }}
                >
                  {icon}
                </ContextMenuItem>
              ))}
            </div>
            {anyFolderHasIcon && (
              <ContextMenuItem
                onClick={() => {
                  if (onSetFoldersIcon) {
                    onSetFoldersIcon(folderIds, '')
                  } else {
                    for (const f of selectedFolders) onFolderIcon(f.id, '')
                  }
                }}
              >
                Reset icon
              </ContextMenuItem>
            )}
          </>
        )}
        <ContextMenuSeparator />
        <ContextMenuItem onClick={clearSelection}>
          <X />
          Clear selection
        </ContextMenuItem>
        <ContextMenuItem
          variant="destructive"
          onClick={() => {
            if (onDeleteItems) {
              onDeleteItems(selectedNotes, selectedFolders)
            } else {
              for (const n of selectedNotes) onDeleteNote(n)
              for (const f of selectedFolders) onFolderAction('delete', f)
            }
            clearSelection()
          }}
        >
          <Trash2 />
          Delete {selectedCount} items
        </ContextMenuItem>
      </ContextMenuContent>
    )
  }

  const { notesByFolder, rootFiles, tagCounts, viewCounts, trashedFolderCount } = useMemo(() => {
    const openedRoots = openedFolders.map((f) => f.path)
    const byFolder = new Map<string, Note[]>()
    const roots: Note[] = []
    const tCounts = new Map<string, number>()
    const vCounts: Record<string, number> = { all: 0, favorites: 0, trash: 0 }
    for (const note of notes) {
      if (note.trashed) {
        vCounts.trash++
        continue
      }
      vCounts.all++
      if (note.favorite) vCounts.favorites++
      if (note.folder) {
        const list = byFolder.get(note.folder)
        if (list) list.push(note)
        else byFolder.set(note.folder, [note])
      } else if (note.fileName && !isInsideAnyFolder(note.externalPath, openedRoots)) {
        roots.push(note)
      }
      for (const t of note.tags) {
        const key = normalizeTag(t)
        if (key) tCounts.set(key, (tCounts.get(key) ?? 0) + 1)
      }
    }
    let trashedFolders = 0
    for (const folder of folders) {
      if (folder.trashed) trashedFolders++
    }
    return {
      notesByFolder: byFolder,
      rootFiles: roots,
      tagCounts: tCounts,
      viewCounts: vCounts,
      trashedFolderCount: trashedFolders
    }
  }, [notes, folders, openedFolders])

  function renderFileIcon(fileName?: string): JSX.Element {
    return renderFileTypeIcon(fileName ?? '', 15)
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
          isActive={view === id && !(id === 'all' && selectedNoteId)}
          aria-current={view === id && !(id === 'all' && selectedNoteId) ? 'page' : undefined}
          tooltip={title}
          onClick={onClick ?? (() => onNavigate(id))}
        >
          {icon}
          <span>{title}</span>
        </SidebarMenuButton>
        {showCount && (
          <SidebarMenuBadge>
            {id === 'trash'
              ? viewCounts.trash + trashedFolderCount
              : id in viewCounts
                ? viewCounts[id]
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
    const selectionKey = `file:${note.id}`
    const isMultiSelected = selectedItems.has(selectionKey)
    const isCurrent = view === activeView && selectedNoteId === note.id
    const showMultiMenu = isMultiSelected && selectedCount > 1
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
                data-multi-selected={isMultiSelected || undefined}
                aria-selected={isMultiSelected || undefined}
                data-dragging={
                  dragItem?.kind === 'file' && dragItem.id === note.id ? 'true' : undefined
                }
                draggable
                onContextMenu={() => handleItemContextMenu(selectionKey)}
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
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey) {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleSelection(selectionKey)
                  return
                }
                clearSelection()
                onOpenNote(note)
              }}
            >
              <span className="vault-tree-spacer" aria-hidden="true" />
              {renderFileIcon(note.fileName)}
              <span className="vault-tree-label">{title}</span>
            </Button>
          </ContextMenuTrigger>
          {showMultiMenu ? (
            renderMultiContextMenuContent()
          ) : (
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
                        checked={hasTag(note.tags, tag)}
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
          )}
        </ContextMenu>
      </li>
    )
  }

  function renderExternalNodes(nodes: ExternalFolderNode[], depth: number): JSX.Element[] {
    return nodes.map((node) => {
      if (node.kind === 'file') {
        const isCurrent =
          isSamePath(selectedExternalPath, node.path) ||
          (!!selectedNoteId &&
            notes.some((n) => n.id === selectedNoteId && isSamePath(n.externalPath, node.path)))
        return (
          <li key={`ext-file:${node.path}`} className="vault-tree-node">
            <div
              className="vault-tree-row"
              style={{ '--tree-depth': depth } as CSSProperties}
              data-active={isCurrent || undefined}
            >
              <Button
                variant="ghost"
                size="sm"
                className="vault-tree-item vault-tree-file h-full flex-1 justify-start rounded-none px-0 font-normal hover:bg-transparent hover:text-inherit"
                data-active={isCurrent || undefined}
                aria-current={isCurrent ? 'page' : undefined}
                title={node.path}
                onClick={() => onOpenExternalFolderFile?.(node.path)}
              >
                <span className="vault-tree-spacer" aria-hidden="true" />
                {renderFileIcon(node.name)}
                <span className="vault-tree-label">{node.name}</span>
              </Button>
            </div>
          </li>
        )
      }
      const key = `ext-dir:${node.path}`
      const isExpanded = !!expandedExternal[key]
      const children = node.children ?? []
      return (
        <li key={key} className="vault-tree-node">
          <Collapsible
            open={isExpanded}
            onOpenChange={(open) => setExpandedExternal((prev) => ({ ...prev, [key]: open }))}
          >
            <div className="vault-tree-row" style={{ '--tree-depth': depth } as CSSProperties}>
              <CollapsibleTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="vault-tree-item h-full flex-1 justify-start rounded-none px-0 font-normal hover:bg-transparent hover:text-inherit aria-expanded:bg-transparent aria-expanded:text-inherit"
                    title={node.path}
                  />
                }
              >
                <ChevronRight
                  size={14}
                  aria-hidden="true"
                  className={`vault-tree-chevron ${isExpanded ? 'rotate-90' : ''} ${
                    children.length > 0 ? 'opacity-85' : 'opacity-30'
                  }`}
                />
                {isExpanded ? (
                  <FolderOpen size={15} className="vault-tree-folder-icon" aria-hidden="true" />
                ) : (
                  <FolderIcon size={15} className="vault-tree-folder-icon" aria-hidden="true" />
                )}
                <span className="vault-tree-label">{node.name}</span>
              </CollapsibleTrigger>
            </div>
            {children.length > 0 && (
              <CollapsibleContent>
                <ul
                  className="vault-tree-children group-data-[collapsible=icon]:hidden"
                  role="group"
                  style={{ '--tree-depth': depth } as CSSProperties}
                >
                  {renderExternalNodes(children, depth + 1)}
                </ul>
              </CollapsibleContent>
            )}
          </Collapsible>
        </li>
      )
    })
  }

  function renderOpenedFolders(): JSX.Element[] {
    return openedFolders.map((folder) => {
      const key = `ext-root:${folder.path}`
      const isExpanded = !!expandedExternal[key]
      const hasChildren = folder.tree.length > 0
      const hasMenuActions = onRefreshExternalFolder || (onRevealExternalFolder && !folder.missing) || onRemoveExternalFolder
      const row = (
        <div className="vault-tree-row" style={{ '--tree-depth': 0 } as CSSProperties}>
          <CollapsibleTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="vault-tree-item h-full flex-1 justify-start rounded-none px-0 font-normal hover:bg-transparent hover:text-inherit aria-expanded:bg-transparent aria-expanded:text-inherit"
                title={folder.missing ? `${folder.path} (missing)` : folder.path}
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
                color="#0f766e"
                fill="#ccfbf1"
                className="vault-tree-folder-icon"
                aria-hidden="true"
              />
            ) : (
              <FolderIcon
                size={15}
                color="#0f766e"
                fill="#ccfbf1"
                className="vault-tree-folder-icon"
                aria-hidden="true"
              />
            )}
            <span className={`vault-tree-label ${folder.missing ? 'opacity-50 line-through' : ''}`}>
              {folder.name}
            </span>
          </CollapsibleTrigger>
        </div>
      )
      return (
        <li key={key} className="vault-tree-node">
          <Collapsible
            open={isExpanded}
            onOpenChange={(open) => setExpandedExternal((prev) => ({ ...prev, [key]: open }))}
          >
            {hasMenuActions ? (
              <ContextMenu>
                <ContextMenuTrigger render={row} />
                <ContextMenuContent className="vault-sidebar-menu w-48">
                  {onRefreshExternalFolder && (
                    <ContextMenuItem onClick={() => onRefreshExternalFolder(folder.path)}>
                      <RefreshCw size={13} aria-hidden="true" />
                      Refresh folder
                    </ContextMenuItem>
                  )}
                  {onRevealExternalFolder && !folder.missing && (
                    <ContextMenuItem onClick={() => onRevealExternalFolder(folder.path)}>
                      <ExternalLink size={13} aria-hidden="true" />
                      Reveal in Explorer
                    </ContextMenuItem>
                  )}
                  {onRemoveExternalFolder && (onRefreshExternalFolder || (onRevealExternalFolder && !folder.missing)) && (
                    <ContextMenuSeparator />
                  )}
                  {onRemoveExternalFolder && (
                    <ContextMenuItem
                      onClick={() => {
                        setExpandedExternal((prev) =>
                          Object.fromEntries(
                            Object.entries(prev).filter(
                              ([entryKey]) =>
                                entryKey !== key &&
                                !isInsideAnyFolder(entryKey.replace(/^ext-dir:/, ''), [folder.path])
                            )
                          )
                        )
                        onRemoveExternalFolder(folder.path)
                      }}
                    >
                      <X size={13} aria-hidden="true" />
                      Remove from sidebar
                    </ContextMenuItem>
                  )}
                </ContextMenuContent>
              </ContextMenu>
            ) : (
              row
            )}
            {folder.missing ? (
              <CollapsibleContent>
                <div
                  className="px-6 py-1 text-[11px] group-data-[collapsible=icon]:hidden"
                  style={{ color: 'var(--sidebar-muted)' }}
                >
                  Folder not found
                </div>
              </CollapsibleContent>
            ) : hasChildren ? (
              <CollapsibleContent>
                <ul
                  className="vault-tree-children group-data-[collapsible=icon]:hidden"
                  role="group"
                  style={{ '--tree-depth': 0 } as CSSProperties}
                >
                  {renderExternalNodes(folder.tree, 1)}
                  {folder.truncated && (
                    <li
                      className="px-6 py-1 text-[11px]"
                      style={{ color: 'var(--sidebar-muted)' }}
                    >
                      Showing first 500 items (max depth 4)
                    </li>
                  )}
                </ul>
              </CollapsibleContent>
            ) : (
              <CollapsibleContent>
                <div
                  className="px-6 py-1 text-[11px] group-data-[collapsible=icon]:hidden"
                  style={{ color: 'var(--sidebar-muted)' }}
                >
                  No supported files
                </div>
              </CollapsibleContent>
            )}
          </Collapsible>
        </li>
      )
    })
  }

  function renderFolders(parentId?: Folder['id'], depth = 0): JSX.Element[] {
    return folders
      .filter((folder) => !folder.trashed && folder.parentId === parentId)
      .map((folder) => {
        const subfolders = renderFolders(folder.id, depth + 1)
        const folderNotes = notesByFolder.get(folder.id) ?? []
        const hasChildren = subfolders.length > 0 || folderNotes.length > 0
        const isExpanded = !!expandedFolders[folder.id]
        const isFolderActive = view === folder.id && !selectedNoteId

        const selectionKey = `folder:${folder.id}`
        const isMultiSelected = selectedItems.has(selectionKey)
        const showMultiMenu = isMultiSelected && selectedCount > 1

        return (
          <li key={folder.id} className="vault-tree-node">
            <Collapsible
              open={isExpanded}
              onOpenChange={(open) => {
                if (suppressFolderToggleRef.current === folder.id) {
                  suppressFolderToggleRef.current = null
                  return
                }
                clearSelection()
                setExpandedFolders((prev) => ({ ...prev, [folder.id]: open }))
                onNavigate(folder.id)
              }}
            >
              <ContextMenu>
                <ContextMenuTrigger
                  render={
                    <div
                      className="vault-tree-row"
                      style={{ '--tree-depth': depth } as CSSProperties}
                      data-active={isFolderActive || undefined}
                      data-multi-selected={isMultiSelected || undefined}
                      aria-selected={isMultiSelected || undefined}
                      data-dragging={
                        dragItem?.kind === 'folder' && dragItem.id === folder.id ? 'true' : undefined
                      }
                      data-drop-target={dropTarget === folder.id ? 'true' : undefined}
                      draggable
                      onContextMenu={() => handleItemContextMenu(selectionKey)}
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
                    />
                  }
                >
                  <CollapsibleTrigger
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey) {
                        e.preventDefault()
                        e.stopPropagation()
                        suppressFolderToggleRef.current = folder.id
                        toggleSelection(selectionKey)
                      }
                    }}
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
                    {folderIcons[folder.id] ? (
                      <span aria-hidden="true">{folderIcons[folder.id]}</span>
                    ) : isExpanded ? (
                      <FolderOpen
                        size={15}
                        color={folderInkColors[folder.color]}
                        fill={folderColors[folder.color]}
                        className="vault-tree-folder-icon"
                        aria-hidden="true"
                      />
                    ) : (
                      <FolderIcon
                        size={15}
                        color={folderInkColors[folder.color]}
                        fill={folderColors[folder.color]}
                        className="vault-tree-folder-icon"
                        aria-hidden="true"
                      />
                    )}
                    <span className="vault-tree-label">{folder.title}</span>
                  </CollapsibleTrigger>
                </ContextMenuTrigger>
                {showMultiMenu ? (
                  renderMultiContextMenuContent()
                ) : (
                  <ContextMenuContent className="vault-sidebar-menu w-52">
                    <ContextMenuItem
                      onClick={() => {
                        setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                        onFolderAction('create', folder)
                      }}
                    >
                      <FolderPlus />
                      New folder
                    </ContextMenuItem>
                    <ContextMenuItem
                      onClick={() => {
                        setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }))
                        onFolderAction('file', folder)
                      }}
                    >
                      <FilePlus />
                      New file
                    </ContextMenuItem>
                    <ContextMenuItem onClick={() => onPinFolder(folder.id)}>
                      <Star className={folderPins.includes(folder.id) ? 'fill-amber-400 text-amber-400' : ''} />
                      {folderPins.includes(folder.id) ? 'Unpin folder' : 'Pin folder'}
                    </ContextMenuItem>
                    <div className="px-2 pt-1 text-xs text-muted-foreground">Folder icon</div>
                    <div className="grid grid-cols-5">
                      {iconChoices.map((icon) => (
                        <ContextMenuItem
                          key={icon}
                          aria-label={'Use ' + icon}
                          className="justify-center"
                          onClick={() => onFolderIcon(folder.id, icon)}
                        >
                          {icon}
                        </ContextMenuItem>
                      ))}
                    </div>
                    {folderIcons[folder.id] && (
                      <ContextMenuItem onClick={() => onFolderIcon(folder.id, '')}>
                        Reset icon
                      </ContextMenuItem>
                    )}
                    <ContextMenuSeparator />
                    <ContextMenuItem onClick={() => onFolderAction('rename', folder)}>
                      <Pencil />
                      Rename
                    </ContextMenuItem>
                    <ContextMenuItem
                      variant="destructive"
                      onClick={() => onFolderAction('delete', folder)}
                    >
                      <Trash2 />
                      Delete
                    </ContextMenuItem>
                  </ContextMenuContent>
                )}
              </ContextMenu>

              {hasChildren && (
                <CollapsibleContent>
                  <ul
                    className="vault-tree-children group-data-[collapsible=icon]:hidden"
                    role="group"
                    style={{ '--tree-depth': depth } as CSSProperties}
                  >
                    {subfolders}
                    <VirtualFileSlice
                      notes={folderNotes}
                      renderNode={(note) => renderFileNode(note, depth + 1, folder.id)}
                    />
                  </ul>
                </CollapsibleContent>
              )}
            </Collapsible>
          </li>
        )
      })
  }

  const startResize = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    event.preventDefault()
    const handle = event.currentTarget
    const sidebarEl = handle.closest<HTMLElement>('[data-slot="sidebar-container"]')
    const startX = event.clientX
    const startWidth = sidebarEl?.getBoundingClientRect().width ?? 232
    let latestWidth = clampSidebarWidth(startWidth)
    document.body.dataset.resizingSidebar = 'true'
    handle.setPointerCapture(event.pointerId)

    const onMove = (moveEvent: PointerEvent): void => {
      latestWidth = clampSidebarWidth(startWidth + (moveEvent.clientX - startX))
      applySidebarWidth(latestWidth)
    }
    const onEnd = (): void => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onEnd)
      handle.removeEventListener('pointercancel', onEnd)
      delete document.body.dataset.resizingSidebar
      setStoredSidebarWidth(latestWidth)
    }
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onEnd)
    handle.addEventListener('pointercancel', onEnd)
  }

  return (
    <Sidebar collapsible="icon">
      <div className="vault-sidebar flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="vault-sidebar-header gap-2.5">
          <div className="vault-brand">
            <span className="vault-brand-icon" aria-hidden="true" />
            <span className="vault-brand-text">
              <strong>NoteVault</strong>
              <span>Office Suite</span>
            </span>
          </div>
          <Button
            type="button"
            className="vault-create cursor-pointer group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0"
            aria-label="New file"
            title="New file..."
            onClick={onCreateRootFile}
          >
            <Plus size={15} aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">Create</span>
          </Button>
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
          {folders.some((f) => !f.trashed && folderPins.includes(f.id)) && (
            <SidebarGroup>
              <SidebarGroupLabel>Pinned folders</SidebarGroupLabel>
              <SidebarMenu>
                {folders.filter((f) => !f.trashed && folderPins.includes(f.id)).map((f) =>
                  navItem(f.id, f.title, folderIcons[f.id] ? <span>{folderIcons[f.id]}</span> : <FolderIcon />, { showCount: false })
                )}
              </SidebarMenu>
            </SidebarGroup>
          )}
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
              onKeyDown={(e) => {
                if (e.key === 'Escape' && selectedItems.size > 0) {
                  e.stopPropagation()
                  clearSelection()
                }
              }}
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
              {renderOpenedFolders()}
              <VirtualFileSlice
                notes={rootFiles}
                renderNode={(note) => renderFileNode(note, 0, 'all')}
              />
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
              {tags.map((tag) => {
                const tagKey = normalizeTag(tag)
                const isActive = isTagViewId(view) && normalizeTag(tagFromView(view)) === tagKey
                return (
                <SidebarMenuItem key={tag} className="vault-tag-item">
                  <SidebarMenuButton
                    className="vault-nav-button vault-tag-button"
                    isActive={isActive}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onNavigate(tagView(tag))}
                    tooltip={`#${tag}`}
                  >
                    <Hash size={13} className="vault-tag-hash" aria-hidden="true" />
                    <span className="truncate">{tag}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{tagCounts.get(tagKey) ?? 0}</SidebarMenuBadge>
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
                )
              })}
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
                  const clean = normalizeTag(newTagName)
                  if (!clean) {
                    setTagError('Enter a tag name.')
                    return
                  }
                  if (tags.some((t) => normalizeTag(t) === clean)) {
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
              <DialogTitle className="flex items-center gap-2 text-base">
                <Info size={16} className="text-muted-foreground" aria-hidden="true" />
                File properties
              </DialogTitle>
              <DialogDescription>Details for this workspace file.</DialogDescription>
              {propertiesNote && (
                <dl className="min-w-0 divide-y divide-border/70 rounded-lg border border-border bg-muted/20 px-3.5 text-sm">
                  <div className="flex min-w-0 items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Name</dt>
                    <dd className="min-w-0 text-right font-medium text-foreground wrap-anywhere">
                      {propertiesNote.fileName ??
                        (propertiesNote.title.trim() || 'Untitled note')}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Type</dt>
                    <dd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {propertiesNote.fileName?.includes('.')
                        ? `.${propertiesNote.fileName.split('.').pop()?.toLowerCase()}`
                        : '.mdx'}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Folder</dt>
                    <dd className="min-w-0 text-right text-foreground wrap-anywhere">
                      {folders.find((f) => f.id === propertiesNote.folder)?.title ??
                        propertiesNote.folder ??
                        'Unfiled'}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Created</dt>
                    <dd className="text-right tabular-nums text-foreground">
                      {new Date(propertiesNote.createdAt ?? propertiesNote.updatedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Modified</dt>
                    <dd className="text-right tabular-nums text-foreground">
                      {new Date(propertiesNote.updatedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Size</dt>
                    <dd className="tabular-nums text-foreground">
                      {new Blob([propertiesNote.body]).size.toLocaleString()} bytes
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Favorite</dt>
                    <dd className="text-foreground">{propertiesNote.favorite ? 'Yes' : 'No'}</dd>
                  </div>
                  <div className="flex min-w-0 items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">Tags</dt>
                    <dd className="flex min-w-0 flex-wrap justify-end gap-1 text-foreground">
                      {propertiesNote.tags.length > 0 ? (
                        propertiesNote.tags.map((t) => (
                          <span
                            key={t}
                            className="max-w-full rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground wrap-anywhere"
                          >
                            #{t}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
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
            {(onOpenExternalFile || onOpenFolder) && (
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <SidebarMenuButton
                        className="vault-nav-button vault-switcher-btn"
                        tooltip={`Open file or folder (${vaultName})`}
                        aria-label={`Open file or folder (${vaultName})`}
                      />
                    }
                  >
                    <FolderOpen />
                    <span className="truncate">{vaultName}</span>
                    <ChevronsUpDown className="ml-auto opacity-60" size={13} aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    side="top"
                    align="start"
                    sideOffset={6}
                    className="vault-sidebar-menu w-72"
                  >
                    <OpenVaultMenuItems
                      vaultPath={vaultPath}
                      onOpenFile={onOpenExternalFile}
                      onOpenFolder={onOpenFolder}
                      onRevealVault={onRevealVault}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            )}
            <SidebarMenuItem>
              <SidebarMenuButton
                className="vault-nav-button"
                tooltip="Settings"
                aria-label="Settings"
                onClick={onSettings}
              >
                <Settings />
                <span>Settings</span>
                <kbd>{shortcut}</kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <div className="vault-local">
            <span />
            Local workspace
          </div>
        </SidebarFooter>
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        title="Drag to resize sidebar (double-click to reset)"
        className="vault-sidebar-resizer group-data-[collapsible=icon]:hidden"
        onPointerDown={startResize}
        onDoubleClick={() => {
          applySidebarWidth(null)
          setStoredSidebarWidth(null)
        }}
      />
    </Sidebar>
  )
})
