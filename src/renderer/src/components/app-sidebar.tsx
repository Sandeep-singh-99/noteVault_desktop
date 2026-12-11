import { useMemo, useState, type JSX } from 'react'
import {
  ChevronDown,
  Clock,
  FileText,
  Folder,
  Hash,
  NotebookPen,
  Plus,
  Search,
  Settings,
  SquarePen,
  Star,
  Trash2,
  X
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { SettingsDialog } from '@/components/settings-dialog'

const navItems = [
  { id: 'all-notes', title: 'All Notes', icon: FileText, count: 24 },
  { id: 'favorites', title: 'Favorites', icon: Star, count: 5 },
  { id: 'recent', title: 'Recent', icon: Clock },
  { id: 'trash', title: 'Trash', icon: Trash2, count: 2 }
]

const folders = [
  { id: 'folder-work', title: 'Work', count: 11, color: 'text-sky-600' },
  { id: 'folder-personal', title: 'Personal', count: 8, color: 'text-emerald-600' },
  { id: 'folder-ideas', title: 'Ideas', count: 5, color: 'text-amber-600' }
]

const tags = [
  { id: 'tag-project', title: 'project' },
  { id: 'tag-reading', title: 'reading' },
  { id: 'tag-journal', title: 'journal' }
]

export function AppSidebar(): JSX.Element {
  const [activeId, setActiveId] = useState('all-notes')
  const [searchQuery, setSearchQuery] = useState('')
  const [foldersOpen, setFoldersOpen] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredFolders = useMemo(
    () => folders.filter((folder) => folder.title.toLowerCase().includes(normalizedQuery)),
    [normalizedQuery]
  )

  const filteredTags = useMemo(
    () => tags.filter((tag) => tag.title.toLowerCase().includes(normalizedQuery)),
    [normalizedQuery]
  )

  const hasNoFilterMatches =
    normalizedQuery.length > 0 && filteredFolders.length === 0 && filteredTags.length === 0

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-2.5 p-3">
        {/* Brand header */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="NoteVault — Personal Vault"
              className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <NotebookPen className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-tight">NoteVault</span>
                <span className="truncate text-xs text-muted-foreground">Personal Vault</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Primary CTA: New Note */}
        <Button
          size="sm"
          className="w-full cursor-pointer justify-start gap-2 font-medium transition-colors duration-150 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 motion-reduce:transition-none"
          onClick={() => setActiveId('all-notes')}
        >
          <SquarePen className="size-4 shrink-0" />
          <span className="group-data-[collapsible=icon]:hidden">New Note</span>
          <kbd className="ml-auto rounded bg-primary-foreground/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary-foreground/90 group-data-[collapsible=icon]:hidden">
            Ctrl+N
          </kbd>
        </Button>

        {/* Live Search Filter */}
        <div className="relative group-data-[collapsible=icon]:hidden">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <SidebarInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter folders & tags..."
            aria-label="Filter folders and tags"
            className="h-8 bg-background/80 pr-7 pl-8 text-xs shadow-none transition-colors duration-150 focus-visible:bg-background motion-reduce:transition-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:outline-none"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          )}
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="px-1 py-1">
        {/* Core Workspace Views */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={activeId === item.id}
                    tooltip={item.title}
                    onClick={() => setActiveId(item.id)}
                    className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
                  >
                    <item.icon className="size-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                  {item.count !== undefined && (
                    <SidebarMenuBadge className="tabular-nums text-muted-foreground">
                      {item.count}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Collapsible Folders */}
        {(!normalizedQuery || filteredFolders.length > 0) && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
              <button
                type="button"
                onClick={() => setFoldersOpen((prev) => !prev)}
                className="flex w-full cursor-pointer items-center gap-1 text-left hover:text-foreground focus-visible:outline-none"
              >
                <ChevronDown
                  className={`size-3.5 transition-transform duration-150 motion-reduce:transition-none ${
                    foldersOpen ? 'rotate-0' : '-rotate-90'
                  }`}
                />
                <span>Folders</span>
              </button>
            </SidebarGroupLabel>
            <SidebarGroupAction
              title="New Folder"
              aria-label="New Folder"
              className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
            >
              <Plus />
              <span className="sr-only">New Folder</span>
            </SidebarGroupAction>

            {foldersOpen && (
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {filteredFolders.map((folder) => (
                    <SidebarMenuItem key={folder.id}>
                      <SidebarMenuButton
                        isActive={activeId === folder.id}
                        tooltip={folder.title}
                        onClick={() => setActiveId(folder.id)}
                        className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
                      >
                        <Folder className={`size-4 ${folder.color}`} />
                        <span>{folder.title}</span>
                      </SidebarMenuButton>
                      <SidebarMenuBadge className="tabular-nums text-muted-foreground">
                        {folder.count}
                      </SidebarMenuBadge>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>
        )}

        {/* Tags */}
        {(!normalizedQuery || filteredTags.length > 0) && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
              Tags
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {filteredTags.map((tag) => (
                  <SidebarMenuItem key={tag.id}>
                    <SidebarMenuButton
                      isActive={activeId === tag.id}
                      tooltip={`#${tag.title}`}
                      onClick={() => setActiveId(tag.id)}
                      className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
                    >
                      <Hash className="size-3.5 text-muted-foreground" />
                      <span>{tag.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {hasNoFilterMatches && (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            No folders or tags match &ldquo;{searchQuery}&rdquo;
          </p>
        )}
      </SidebarContent>

      <SidebarSeparator />

      {/* Footer: Vault status + Settings */}
      <SidebarFooter className="gap-1.5 p-2">
        <div className="flex items-center justify-between rounded-md bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground ring-1 ring-sidebar-border/80 group-data-[collapsible=icon]:hidden">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Local Vault
          </span>
          <span className="tabular-nums">24 notes</span>
        </div>

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={settingsOpen}
              tooltip="Settings (Ctrl+,)"
              onClick={() => setSettingsOpen(true)}
              className="cursor-pointer transition-colors duration-150 motion-reduce:transition-none"
            >
              <Settings className="size-4" />
              <span>Settings</span>
              <kbd className="ml-auto rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground group-data-[collapsible=icon]:hidden">
                Ctrl+,
              </kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </Sidebar>
  )
}
