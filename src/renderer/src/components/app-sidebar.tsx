import { useState, type JSX } from 'react'
import {
  ChevronDown,
  Clock,
  Folder,
  LibraryBig,
  NotebookPen,
  Plus,
  Settings,
  Star,
  Tags,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { folders, inView, library, tags, type Note, type View } from '@/pages/dashboard/notes'

const libraryIcons = { all: LibraryBig, favorites: Star, recent: Clock, trash: Trash2 }

interface AppSidebarProps {
  view: View
  notes: Note[]
  shortcut: string
  onNavigate: (view: View) => void
  onCreate: () => void
  onSettings: () => void
}

export function AppSidebar({
  view,
  notes,
  shortcut,
  onNavigate,
  onCreate,
  onSettings
}: AppSidebarProps): JSX.Element {
  const [foldersOpen, setFoldersOpen] = useState(true)

  const navItem = (id: View, title: string, icon: JSX.Element, showCount = true): JSX.Element => (
    <SidebarMenuItem key={id}>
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
          <Button
            className="vault-create"
            onClick={onCreate}
            aria-label="New note"
            title="New note"
          >
            <Plus size={17} />
            <span className="vault-create-label">New note</span>
            <kbd>{shortcut}N</kbd>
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
                return navItem(id, title, <Icon />, id !== 'recent')
              })}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel
              render={
                <button
                  type="button"
                  aria-expanded={foldersOpen}
                  onClick={() => setFoldersOpen(!foldersOpen)}
                />
              }
            >
              Folders
              <ChevronDown className={foldersOpen ? '' : '-rotate-90'} />
            </SidebarGroupLabel>
            {foldersOpen && (
              <SidebarMenu>
                {folders.map(({ id, title }) =>
                  navItem(id, title, <Folder className={`vault-folder-${id}`} />)
                )}
              </SidebarMenu>
            )}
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
