import { useEffect, useState, type JSX } from 'react'
import {
  Check,
  ExternalLink,
  FileText,
  FolderOpen,
  Keyboard,
  NotebookPen,
  Palette,
  SlidersHorizontal
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs } from '@base-ui/react/tabs'
import { useIsMobile } from '@/hooks/use-mobile'
import type { Folder, Note } from '@/pages/dashboard/notes'

type SettingsTab = 'general' | 'appearance' | 'editor' | 'shortcuts'
type FontSizeOption = 'sm' | 'md' | 'lg'
type NoteFormatOption = 'md' | 'txt'

const tabs: { id: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'editor', label: 'Editor', icon: FileText },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard }
]

const shortcuts = [
  { action: 'Create new note', keys: ['Ctrl', 'N'] },
  { action: 'Quick search & jump', keys: ['Ctrl', 'K'] },
  { action: 'Toggle sidebar', keys: ['Ctrl', 'B'] },
  { action: 'Open settings', keys: ['Ctrl', ','] }
]

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes?: Note[]
  folders?: Folder[]
  tags?: string[]
  initialVaultName?: string
  initialVaultPath?: string
  onVaultChanged?: (next: {
    vaultName: string
    vaultPath: string
    notes: Note[]
    folders: Folder[]
    tags: string[]
  }) => void
}

export function SettingsDialog({
  open,
  onOpenChange,
  notes = [],
  folders = [],
  tags = [],
  initialVaultName = 'Personal Vault',
  initialVaultPath = '',
  onVaultChanged
}: SettingsDialogProps): JSX.Element {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [vaultName, setVaultName] = useState(initialVaultName)
  const [vaultPath, setVaultPath] = useState(initialVaultPath)
  const [openLastVault, setOpenLastVault] = useState(true)
  const [fontSize, setFontSize] = useState<FontSizeOption>('md')
  const [noteFormat, setNoteFormat] = useState<NoteFormatOption>('md')
  const [autoSave, setAutoSave] = useState(true)
  const [spellCheck, setSpellCheck] = useState(true)
  const [showLineNumbers, setShowLineNumbers] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const isMobile = useIsMobile()

  useEffect(() => {
    if (!open || !window.api?.vault) return
    let active = true
    void window.api.vault.getConfig().then((config) => {
      if (!active) return
      setVaultPath(config.vaultPath)
      setVaultName(config.vaultName)
      setSaveError('')
    })
    return () => {
      active = false
    }
  }, [open])

  async function browseVaultFolder(): Promise<void> {
    if (!window.api?.vault?.pickFolder) {
      setSaveError('Folder picker is unavailable. Restart the app to reload desktop APIs.')
      return
    }
    try {
      const picked = await window.api.vault.pickFolder()
      if (picked) {
        setVaultPath(picked)
        setSaveError('')
      }
    } catch {
      setSaveError('Could not open the folder picker. Try again.')
    }
  }

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!window.api?.vault || !vaultPath.trim()) {
      setSaved(true)
      setTimeout(() => {
        setSaved(false)
        onOpenChange(false)
      }, 400)
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      const result = await window.api.vault.changeLocation({
        nextPath: vaultPath.trim(),
        vaultName: vaultName.trim() || 'Personal Vault',
        notes,
        folders,
        tags
      })
      if (!result.ok) {
        setSaveError(
          result.error || 'Could not save vault location. Check folder permissions and try again.'
        )
        return
      }
      onVaultChanged?.({
        vaultName: result.vaultName,
        vaultPath: result.vaultPath,
        notes: result.notes as Note[],
        folders: result.folders as Folder[],
        tags: Array.isArray(result.tags) ? result.tags : []
      })
      setSaved(true)
      setTimeout(() => {
        setSaved(false)
        onOpenChange(false)
      }, 450)
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Could not save vault location. Check folder permissions and try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="vault-settings gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Configure NoteVault general, appearance, editor, and shortcut preferences.
        </DialogDescription>

        <Tabs.Root
          render={<form onSubmit={handleSave} />}
          value={activeTab}
          onValueChange={setActiveTab}
          orientation={isMobile ? 'horizontal' : 'vertical'}
          className="flex h-[min(29rem,calc(100dvh-2rem))] min-h-0 flex-col md:flex-row"
        >
          {/* Left Navigation Rail */}
          <aside className="vault-settings-sidebar flex shrink-0 flex-col gap-3 p-3 md:w-46 md:gap-5 md:p-4">
            <div className="flex items-center gap-2.5 px-1 pt-1">
              <span className="vault-brand-icon" aria-hidden="true">
                <NotebookPen size={18} />
              </span>
              <div className="leading-tight">
                <h2 className="text-sm font-semibold">Settings</h2>
                <p className="vault-settings-sidebar-caption mt-0.5 text-[11px]">NoteVault</p>
              </div>
            </div>

            <Tabs.List
              aria-label="Settings sections"
              className="grid grid-cols-4 gap-1 md:flex md:flex-col"
            >
              {tabs.map(({ id, label, icon: Icon }) => (
                <Tabs.Tab key={id} value={id} className="vault-settings-tab">
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </aside>

          {/* Right Content Area */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="vault-settings-content min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
              <Tabs.Panel value="general" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">General</h3>
                  <p className="text-xs text-muted-foreground">
                    Manage your local vault identity and startup behavior.
                  </p>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="vault-name">Vault Name</Label>
                    <Input
                      id="vault-name"
                      value={vaultName}
                      onChange={(e) => setVaultName(e.target.value)}
                      placeholder="Enter vault name"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="vault-path">Vault Folder Path</Label>
                    <div className="flex gap-2">
                      <Input
                        id="vault-path"
                        value={vaultPath}
                        onChange={(e) => setVaultPath(e.target.value)}
                        placeholder="Select vault folder"
                        className="font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Browse vault folder"
                        title="Choose vault folder"
                        className="shrink-0 cursor-pointer"
                        onClick={() => void browseVaultFolder()}
                      >
                        <FolderOpen className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Open vault folder in Explorer"
                        title="Open in File Explorer"
                        className="shrink-0 cursor-pointer"
                        onClick={() => void window.api?.vault?.openFolder?.(vaultPath)}
                      >
                        <ExternalLink className="size-4" />
                      </Button>
                    </div>
                    {saveError && (
                      <p className="text-xs text-destructive" role="alert">
                        {saveError}
                      </p>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:bg-muted/40">
                    <Checkbox
                      checked={openLastVault}
                      onCheckedChange={(checked) => setOpenLastVault(Boolean(checked))}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="block text-sm font-medium">Open last vault on startup</span>
                      <span className="block text-xs text-muted-foreground">
                        Automatically restore your previous workspace when launching NoteVault.
                      </span>
                    </div>
                  </label>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="appearance" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Appearance</h3>
                  <p className="text-xs text-muted-foreground">Choose your editor text size.</p>
                </div>

                <Separator />

                {/* Editor Font Size */}
                <div className="space-y-2.5">
                  <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Editor Font Size
                  </Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'sm', label: 'Compact', sample: '13px' },
                        { id: 'md', label: 'Default', sample: '15px' },
                        { id: 'lg', label: 'Comfortable', sample: '17px' }
                      ] as const
                    ).map((size) => {
                      const isSelected = fontSize === size.id
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setFontSize(size.id)}
                          aria-pressed={isSelected}
                          className={`flex cursor-pointer flex-col gap-1 rounded-md border px-2 py-2 text-xs font-medium sm:flex-row sm:items-center sm:justify-between sm:px-3 ${
                            isSelected
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                          }`}
                        >
                          <span>{size.label}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {size.sample}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="editor" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Editor</h3>
                  <p className="text-xs text-muted-foreground">
                    Configure note formatting, auto-save, and writing assistance.
                  </p>
                </div>

                <Separator />

                <div className="space-y-2.5">
                  <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Default Note Format
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'md', label: 'Markdown (.md)' },
                        { id: 'txt', label: 'Plain Text (.txt)' }
                      ] as const
                    ).map((fmt) => {
                      const isSelected = noteFormat === fmt.id
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setNoteFormat(fmt.id)}
                          aria-pressed={isSelected}
                          className={`cursor-pointer rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                            isSelected
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:bg-muted/40">
                    <Checkbox
                      checked={autoSave}
                      onCheckedChange={(checked) => setAutoSave(Boolean(checked))}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="block text-sm font-medium">Auto-save notes</span>
                      <span className="block text-xs text-muted-foreground">
                        Automatically write changes to disk while you type.
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:bg-muted/40">
                    <Checkbox
                      checked={spellCheck}
                      onCheckedChange={(checked) => setSpellCheck(Boolean(checked))}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="block text-sm font-medium">Spell check</span>
                      <span className="block text-xs text-muted-foreground">
                        Highlight spelling mistakes inside the note editor.
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:bg-muted/40">
                    <Checkbox
                      checked={showLineNumbers}
                      onCheckedChange={(checked) => setShowLineNumbers(Boolean(checked))}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span className="block text-sm font-medium">Show line numbers</span>
                      <span className="block text-xs text-muted-foreground">
                        Display gutter line numbers in Markdown source view.
                      </span>
                    </div>
                  </label>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="shortcuts" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Keyboard Shortcuts</h3>
                  <p className="text-xs text-muted-foreground">
                    Quickly navigate and manage notes without leaving your keyboard.
                  </p>
                </div>

                <Separator />

                <div className="divide-y divide-border rounded-lg border border-border">
                  {shortcuts.map((item) => (
                    <div
                      key={item.action}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <span className="text-foreground">{item.action}</span>
                      <div className="flex items-center gap-1">
                        {item.keys.map((key) => (
                          <kbd
                            key={key}
                            className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground"
                          >
                            {key}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Tabs.Panel>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3 md:px-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="vault-settings-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving || saved}
                className="vault-create vault-settings-save"
              >
                {saved ? (
                  <span className="flex items-center gap-1.5">
                    <Check className="size-3.5" />
                    Saved
                  </span>
                ) : saving ? (
                  'Saving…'
                ) : (
                  'Save Changes'
                )}
              </Button>
            </div>
          </div>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  )
}
