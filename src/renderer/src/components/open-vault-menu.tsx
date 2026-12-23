import type { JSX } from 'react'
import { Check, ExternalLink, FileText, FolderOpen } from 'lucide-react'
import { usePreferences } from '@/components/desktop-preferences'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from '@/components/ui/dropdown-menu'
import type { RecentVaultEntry } from '../../../preload/index.d'

interface OpenVaultMenuItemsProps {
  vaultPath: string
  recentVaults: RecentVaultEntry[]
  onOpenFile?: () => void
  onOpenFolder?: () => void
  onSwitchVault?: (folderPath: string) => void
  onRevealVault?: () => void
}

export function isSameVaultPath(a: string, b: string): boolean {
  const norm = (value: string): string => value.trim().replace(/[\\/]+$/, '').replace(/\\/g, '/').toLowerCase()
  return Boolean(a && b && norm(a) === norm(b))
}

export function OpenVaultMenuItems({
  vaultPath,
  recentVaults,
  onOpenFile,
  onOpenFolder,
  onSwitchVault,
  onRevealVault
}: OpenVaultMenuItemsProps): JSX.Element {
  const { keys } = usePreferences()

  return (
    <>
      <DropdownMenuGroup>
        {onOpenFile && (
          <DropdownMenuItem onClick={onOpenFile}>
            <FileText size={14} aria-hidden="true" />
            <span>Open File…</span>
            <DropdownMenuShortcut>{keys['Open file']}</DropdownMenuShortcut>
          </DropdownMenuItem>
        )}
        {onOpenFolder && (
          <DropdownMenuItem onClick={() => onOpenFolder()}>
            <FolderOpen size={14} aria-hidden="true" />
            <span>Open Folder…</span>
            <DropdownMenuShortcut>{keys['Open folder']}</DropdownMenuShortcut>
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>

      {recentVaults.length > 1 && onSwitchVault && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Recent Vaults</DropdownMenuLabel>
            {recentVaults.map((entry) => {
              const active = isSameVaultPath(entry.vaultPath, vaultPath)
              return (
                <DropdownMenuItem
                  key={entry.vaultPath}
                  title={entry.vaultPath}
                  onClick={() => {
                    if (!active) onSwitchVault(entry.vaultPath)
                  }}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium leading-tight">{entry.vaultName}</span>
                    <span className="truncate text-[11px] text-muted-foreground leading-tight">
                      {entry.vaultPath}
                    </span>
                  </span>
                  {active && (
                    <Check size={13} className="ml-auto shrink-0 text-primary" aria-label="Active" />
                  )}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </>
      )}

      {vaultPath && onRevealVault && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onRevealVault}>
            <ExternalLink size={14} aria-hidden="true" />
            <span>Reveal Vault in Explorer</span>
          </DropdownMenuItem>
        </>
      )}
    </>
  )
}
