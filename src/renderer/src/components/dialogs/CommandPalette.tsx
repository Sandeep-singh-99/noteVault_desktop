import { usePreferences } from '../desktop-preferences'
import type { JSX } from 'react'
import { FilePlus, FolderOpen, FolderPlus, Home, Moon, Settings, Star, Sun, Trash2 } from 'lucide-react'
import { renderFileTypeIcon } from '@/components/all-files-view'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut
} from '@/components/ui/command'
import { isSameVaultPath } from '@/components/open-vault-menu'
import type { Note, View } from '@/pages/dashboard/notes'
import type { ThemeMode } from '@/lib/theme'
import type { RecentVaultEntry } from '../../../../preload/index.d'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: Note[]
  theme: ThemeMode
  onOpenNote: (note: Note) => void
  onNavigate: (view: View) => void
  onNewNote: () => void
  onNewFile: () => void
  onNewFolder: () => void
  onOpenExternal?: () => void
  onOpenFolder?: () => void
  onSwitchVault?: (folderPath: string) => void
  vaultPath?: string
  recentVaults?: RecentVaultEntry[]
  onToggleTheme: () => void
  onOpenSettings: () => void
}

export function CommandPalette({
  open,
  onOpenChange,
  notes,
  theme,
  onOpenNote,
  onNavigate,
  onNewNote,
  onNewFile,
  onNewFolder,
  onOpenExternal,
  onOpenFolder,
  onSwitchVault,
  vaultPath = '',
  recentVaults = [],
  onToggleTheme,
  onOpenSettings
}: CommandPaletteProps): JSX.Element {
  const { keys } = usePreferences()
  const activeNotes = open ? notes.filter((n) => !n.trashed) : []
  const otherRecentVaults = open
    ? recentVaults.filter((entry) => !isSameVaultPath(entry.vaultPath, vaultPath))
    : []

  function run(fn: () => void): void {
    onOpenChange(false)
    fn()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search & Commands"
      description="Jump to a file, create a document, or run a workspace command."
    >
      <CommandInput placeholder="Search files or type a command…" />
      <CommandList>
        <CommandEmpty>No matching files or commands.</CommandEmpty>

        <CommandGroup heading="Quick Actions">
          <CommandItem onSelect={() => run(onNewNote)}>
            <FilePlus />
            <span>New Note</span>
            <CommandShortcut>{keys['New note']}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(onNewFile)}>
            <FilePlus />
            <span>New Document / File…</span>
          </CommandItem>
          <CommandItem onSelect={() => run(onNewFolder)}>
            <FolderPlus />
            <span>New Folder</span>
          </CommandItem>
          {onOpenExternal && (
            <CommandItem onSelect={() => run(onOpenExternal)}>
              <FolderOpen />
              <span>Open Local File…</span>
              <CommandShortcut>{keys['Open file']}</CommandShortcut>
            </CommandItem>
          )}
          {onOpenFolder && (
            <CommandItem onSelect={() => run(onOpenFolder)}>
              <FolderOpen />
              <span>Open Folder…</span>
              <CommandShortcut>{keys['Open folder']}</CommandShortcut>
            </CommandItem>
          )}
          <CommandItem onSelect={() => run(onToggleTheme)}>
            {theme === 'dark' ? <Sun /> : <Moon />}
            <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme</span>
          </CommandItem>
          <CommandItem onSelect={() => run(onOpenSettings)}>
            <Settings />
            <span>Open Settings</span>
            <CommandShortcut>{keys.Settings}</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => run(() => onNavigate('all'))}>
            <Home />
            <span>Home / All Files</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => onNavigate('favorites'))}>
            <Star />
            <span>Favorites</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => onNavigate('trash'))}>
            <Trash2 />
            <span>Trash</span>
          </CommandItem>
        </CommandGroup>

        {otherRecentVaults.length > 0 && onSwitchVault && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Recent Vaults">
              {otherRecentVaults.map((entry) => (
                <CommandItem
                  key={entry.vaultPath}
                  value={`vault ${entry.vaultName} ${entry.vaultPath}`}
                  onSelect={() => run(() => onSwitchVault(entry.vaultPath))}
                >
                  <FolderOpen />
                  <span className="truncate">{entry.vaultName}</span>
                  <span className="ml-auto max-w-[45%] truncate text-[11px] text-muted-foreground">
                    {entry.vaultPath}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {activeNotes.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Files">
              {activeNotes.slice(0, 30).map((note) => {
                const label = note.fileName ?? (note.title.trim() || 'Untitled note')
                return (
                  <CommandItem key={note.id} value={label} onSelect={() => run(() => onOpenNote(note))}>
                    {renderFileTypeIcon(note.fileName ?? '', 14)}
                    <span className="truncate">{label}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  )
}
