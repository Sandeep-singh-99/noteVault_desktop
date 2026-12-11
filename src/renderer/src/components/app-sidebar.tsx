import type { JSX, ReactNode } from 'react'
import {
  Clock,
  Ellipsis,
  FileText,
  FolderIcon,
  LibraryBig,
  NotebookPen,
  Settings,
  Star,
  Tags,
  Trash2
} from 'lucide-react'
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
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub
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
  onSettings
}: AppSidebarProps): JSX.Element {
  const navItem = (
    id: View,
    title: string,
    icon: JSX.Element,
    {
      showCount = true,
      actions,
      children
    }: { showCount?: boolean; actions?: JSX.Element; children?: ReactNode } = {}
  ): JSX.Element => {
    const row = (
      <>
        <SidebarMenuButton
          className="vault-nav-button"
          isActive={view === id}
          aria-current={view === id ? 'page' : undefined}
          tooltip={title}
          onClick={() => onNavigate(id)}
        >
          {icon}
          <span>{title}</span>
        </SidebarMenuButton>
        {showCount && (
          <SidebarMenuBadge>{notes.filter((note) => inView(note, id)).length}</SidebarMenuBadge>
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

  function renderFolders(parentId?: Folder['id']): JSX.Element[] {
    return folders
      .filter((folder) => folder.parentId === parentId)
      .map((folder) => {
        const subfolders = renderFolders(folder.id)
        const folderNotes = notes.filter((note) => note.folder === folder.id && !note.trashed)
        return navItem(
          folder.id,
          folder.title,
          <FolderIcon color={folderColors[folder.color]} aria-hidden="true" />,
          {
            actions: (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<SidebarMenuAction className="vault-folder-menu" />}
                  aria-label={`Actions for ${folder.title}`}
                >
                  <Ellipsis aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onFolderAction('create', folder)}>
                    New folder
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onFolderAction('file', folder)}>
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
            ),
            children: (subfolders.length > 0 || folderNotes.length > 0) && (
              <SidebarMenuSub className="mx-0 ms-2 ps-2 pe-0">
                {subfolders}
                {folderNotes.map((note) => {
                  const isCurrent = view === folder.id && selectedNoteId === note.id
                  const title = note.fileName ?? (note.title.trim() || 'Untitled note')
                  return (
                    <SidebarMenuItem key={note.id}>
                      <SidebarMenuButton
                        className="vault-nav-button"
                        isActive={isCurrent}
                        aria-current={isCurrent || undefined}
                        tooltip={title}
                        onClick={() => onOpenNote(note)}
                      >
                        <FileText aria-hidden="true" />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenuSub>
            )
          }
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
          <SidebarGroup>
            <SidebarGroupLabel className="vault-folders-label">Folders</SidebarGroupLabel>
            {folderAction}
            <SidebarMenu>{renderFolders()}</SidebarMenu>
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
