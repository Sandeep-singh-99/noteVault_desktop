import type { JSX } from 'react'
import { ExternalLink, FileText, FolderOpen } from 'lucide-react'
import { usePreferences } from '@/components/desktop-preferences'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from '@/components/ui/dropdown-menu'

interface OpenVaultMenuItemsProps {
  vaultPath: string
  onOpenFile?: () => void
  onOpenFolder?: () => void
  onRevealVault?: () => void
}

export function OpenVaultMenuItems({
  vaultPath,
  onOpenFile,
  onOpenFolder,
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
          <DropdownMenuItem onClick={onOpenFolder}>
            <FolderOpen size={14} aria-hidden="true" />
            <span>Open Folder…</span>
            <DropdownMenuShortcut>{keys['Open folder']}</DropdownMenuShortcut>
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>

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
