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
  LibraryBig,
  NotebookPen,
  PenTool,
  Presentation,
  Settings,
  Star,
  TableProperties,
  Tags,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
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
  tags,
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
  folderAction: JSX.Element
  shortcut: string
  onNavigate: (view: View) => void
  onFolderAction: (mode: 'create' | 'file' | 'rename' | 'delete', folder: Folder) => void
  onOpenNote: (note: Note) => void
  onRenameNote: (note: Note) => void
  onSettings: () => void
}

export function AppSidebar({
  view,
  notes,
  selectedNoteId,
  folders,
  folderAction,
  shortcut,
  onNavigate,
  onFolderAction,
  onOpenNote,
  onRenameNote,
  onSettings
}: AppSidebarProps): JSX.Element {
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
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
                      className="vault-tree-folder-icon"
                      aria-hidden="true"
                    />
                  ) : (
                    <FolderIcon
                      size={15}
                      color={folderColors[folder.color]}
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
                    <DropdownMenuContent align="end">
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
                    {folderNotes.map((note) => {
                      const isCurrent = view === folder.id && selectedNoteId === note.id
                      const title = note.fileName ?? (note.title.trim() || 'Untitled note')
                      return (
                        <li key={note.id} className="vault-tree-node">
                          <div
                            className="vault-tree-row"
                            style={{ '--tree-depth': depth + 1 } as CSSProperties}
                            data-active={isCurrent || undefined}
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
                            <div className="vault-tree-actions">
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  className="vault-tree-action-btn"
                                  aria-label={`Actions for ${title}`}
                                  title="More actions..."
                                >
                                  <Ellipsis size={13} aria-hidden="true" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => onRenameNote(note)}>
                                    Rename
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </li>
                      )
                    })}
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
              <SidebarGroupLabel className="vault-folders-label">Folders</SidebarGroupLabel>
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
                {folderAction}
              </div>
            </div>
            <ul className="vault-tree" aria-label="Folders">
              {renderFolders()}
            </ul>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Tags</SidebarGroupLabel>
            <SidebarMenu>
              {tags.map((tag) => navItem(tag, tag, <Tags />, { showCount: false }))}
            </SidebarMenu>
          </SidebarGroup>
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
