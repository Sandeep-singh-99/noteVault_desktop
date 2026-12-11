import type { JSX } from 'react'
import {
  Clock,
  Ellipsis,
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
  folders: Folder[]
  folderAction: JSX.Element
  shortcut: string
  onNavigate: (view: View) => void
  onFolderAction: (mode: 'rename' | 'delete', folder: Folder) => void
  onSettings: () => void
}

export function AppSidebar({
  view,
  notes,
  folders,
  folderAction,
  shortcut,
  onNavigate,
  onFolderAction,
  onSettings
}: AppSidebarProps): JSX.Element {
  const navItem = (
    id: View,
    title: string,
    icon: JSX.Element,
    showCount = true,
    actions?: JSX.Element
  ): JSX.Element => (
    <SidebarMenuItem key={id} className={actions ? 'vault-folder-row' : undefined}>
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
    </SidebarMenuItem>
  )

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
                return navItem(id, title, <Icon />, id !== 'recent')
              })}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel className="vault-folders-label">Folders</SidebarGroupLabel>
            {folderAction}
            <SidebarMenu>
              {folders.map((folder) =>
                navItem(
                  folder.id,
                  folder.title,
                  <FolderIcon color={folderColors[folder.color]} aria-hidden="true" />,
                  true,
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={<SidebarMenuAction className="vault-folder-menu" />}
                      aria-label={`Actions for ${folder.title}`}
                    >
                      <Ellipsis aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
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
                )
              )}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Tags</SidebarGroupLabel>
            <SidebarMenu>{tags.map((tag) => navItem(tag, tag, <Tags />, false))}</SidebarMenu>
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
