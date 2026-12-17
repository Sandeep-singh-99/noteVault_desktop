import { useEffect, useState, type JSX } from 'react'
import {
  Check,
  ExternalLink,
  FileCode2,
  FolderCog,
  FolderOpen,
  HardDrive,
  Info,
  Keyboard,
  NotebookPen,
  Palette,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs } from '@base-ui/react/tabs'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  applyDocWidth,
  applyTheme,
  getStoredDocWidth,
  getStoredTheme,
  type DocumentWidth,
  type ThemeMode
} from '@/lib/theme'
import type { Folder, Note } from '@/pages/dashboard/notes'
import type { AppUpdateState } from '../../../preload/index.d'
import { toast } from 'sonner'
import { StorageManagement } from './storage-management'

export type SettingsTab =
  | 'general'
  | 'appearance'
  | 'editor'
  | 'files'
  | 'storage'
  | 'shortcuts'
  | 'updates'
  | 'about'

const tabs: { id: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'editor', label: 'Editor', icon: FileCode2 },
  { id: 'files', label: 'Files', icon: FolderCog },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { id: 'updates', label: 'Updates', icon: RefreshCw },
  { id: 'about', label: 'About', icon: Info }
]

const shortcuts = [
  { action: 'Create new note', keys: ['Ctrl', 'N'] },
  { action: 'Open local file', keys: ['Ctrl', 'O'] },
  { action: 'Close active tab', keys: ['Ctrl', 'W'] },
  { action: 'Switch next tab', keys: ['Ctrl', 'Tab'] },
  { action: 'Global search & commands', keys: ['Ctrl', 'K'] },
  { action: 'Toggle sidebar', keys: ['Ctrl', 'B'] },
  { action: 'Open settings', keys: ['Ctrl', ','] }
]

interface SettingsDialogProps {
  open: boolean
  initialTab?: SettingsTab
  onOpenChange: (open: boolean) => void
  onThemeChange?: (theme: ThemeMode) => void
  onDocWidthChange?: (width: DocumentWidth) => void
  notes?: Note[]
  folders?: Folder[]
  tags?: string[]
  initialVaultName?: string
  initialVaultPath?: string
  beforeVaultChange: () => Promise<void>
  flushVault: () => Promise<void>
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
  initialTab,
  onOpenChange,
  onThemeChange,
  onDocWidthChange,
  notes = [],
  folders = [],
  tags = [],
  initialVaultName = 'Personal Vault',
  initialVaultPath = '',
  beforeVaultChange,
  flushVault,
  onVaultChanged
}: SettingsDialogProps): JSX.Element {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredTheme())
  const [docWidth, setDocWidth] = useState<DocumentWidth>(() => getStoredDocWidth())
  const [vaultName, setVaultName] = useState(initialVaultName)
  const [vaultPath, setVaultPath] = useState(initialVaultPath)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [update, setUpdate] = useState<AppUpdateState>()
  const [updateError, setUpdateError] = useState('')
  const [restarting, setRestarting] = useState(false)
  const isMobile = useIsMobile()
  const installing = restarting || update?.status === 'installing'
  const unsavedSettings =
    vaultName.trim() !== initialVaultName || vaultPath.trim() !== initialVaultPath

  useEffect(() => {
    const api = window.api?.updates
    if (!api) return
    let active = true
    let receivedEvent = false
    const showState = (state: AppUpdateState): void => {
      setUpdate(state)
      if (state.status === 'ready' && !state.error) {
        toast.info(`NoteVault ${state.version} is ready to install`, {
          id: `update-${state.version}`,
          description: 'Open Settings → Updates to restart when ready.'
        })
      }
    }
    const unsubscribe = api.onChange((state) => {
      receivedEvent = true
      showState(state)
    })
    void api
      .getState()
      .then((state) => {
        if (active && !receivedEvent) showState(state)
      })
      .catch(() => {
        if (active && !receivedEvent) setUpdateError('Could not read the update status.')
      })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  async function checkForUpdates(): Promise<void> {
    const api = window.api?.updates
    if (!api) return
    setUpdateError('')
    try {
      await api.check()
    } catch {
      setUpdateError('Could not check for updates. Try again later.')
    }
  }

  async function restartToUpdate(): Promise<void> {
    const api = window.api?.updates
    if (!api || installing || unsavedSettings || saving) return
    setRestarting(true)
    setUpdateError('')
    try {
      await flushVault()
      const result = await api.restart()
      if (!result.ok) throw new Error(result.error || 'Could not restart to install the update.')
    } catch (error) {
      setUpdateError(
        error instanceof Error ? error.message : 'Could not restart to install the update.'
      )
    } finally {
      setRestarting(false)
    }
  }

  const updateMessage = {
    unavailable: 'Automatic updates are available in supported installed builds.',
    idle: 'NoteVault checks for updates when it starts.',
    checking: 'Checking GitHub Releases…',
    current: 'NoteVault is up to date.',
    downloading: `Downloading ${update?.version ?? 'the update'}${update?.progress === undefined ? '…' : ` · ${update.progress}%`}`,
    ready: `Version ${update?.version} is ready to install.`,
    installing: 'Installing the update…',
    error: 'The update check or download failed.'
  }[update?.status ?? 'unavailable']

  useEffect(() => {
    if (!open) return
    setThemeMode(getStoredTheme())
    setDocWidth(getStoredDocWidth())
    setActiveTab(initialTab && tabs.some((t) => t.id === initialTab) ? initialTab : 'general')
  }, [open, initialTab])

  useEffect(() => {
    if (!open || !window.api?.vault) return
    let active = true
    void window.api.vault
      .getConfig()
      .then((config) => {
        if (!active) return
        setVaultPath(config.vaultPath)
        setVaultName(config.vaultName)
        setSaveError('')
      })
      .catch(() => {
        if (active) setSaveError('Could not read the active vault settings.')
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
    if (saving || saved || installing) return
    if (!window.api?.vault || !vaultPath.trim()) {
      setSaveError('Choose a vault folder in the desktop app.')
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      await beforeVaultChange()
      const result = await window.api.vault.changeLocation({
        currentPath: initialVaultPath,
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving && !installing) onOpenChange(next)
      }}
    >
      <DialogContent className="vault-settings gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Manage the vault location, view keyboard shortcuts, and install updates.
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
              className="grid grid-cols-3 gap-1 md:flex md:flex-col"
            >
              {tabs.map(({ id, label, icon: Icon }) => (
                <Tabs.Tab key={id} value={id} disabled={installing} className="vault-settings-tab">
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
                    Name your vault and choose its storage folder.
                  </p>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="vault-name">Vault Name</Label>
                    <Input
                      id="vault-name"
                      disabled={installing}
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
                        disabled={installing}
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
                        disabled={installing}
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
                        disabled={installing}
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
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="appearance" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Appearance</h3>
                  <p className="text-xs text-muted-foreground">
                    Choose light, dark, or system-matched desktop appearance.
                  </p>
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'dark', 'system'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setThemeMode(mode)
                        applyTheme(mode)
                        onThemeChange?.(mode)
                      }}
                      className={`cursor-pointer rounded-md border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                        themeMode === mode
                          ? 'border-primary bg-accent text-accent-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="editor" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Editor</h3>
                  <p className="text-xs text-muted-foreground">
                    Configure default reading width for notes and Markdown documents.
                  </p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label>Document Page Width</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['narrow', 'standard', 'wide'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => {
                          setDocWidth(w)
                          applyDocWidth(w)
                          onDocWidthChange?.(w)
                        }}
                        className={`cursor-pointer rounded-md border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                          docWidth === w
                            ? 'border-primary bg-accent text-accent-foreground'
                            : 'border-border bg-card text-foreground hover:bg-muted'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="files" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">File Management</h3>
                  <p className="text-xs text-muted-foreground">
                    Local-first vault storage and recovery rules.
                  </p>
                </div>
                <Separator />
                <div className="divide-y divide-border rounded-md border border-border text-xs">
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-muted-foreground">Total Notes & Files</span>
                    <span className="font-medium tabular-nums">{notes.length}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-muted-foreground">Folders</span>
                    <span className="font-medium tabular-nums">{folders.length}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-muted-foreground">Tags</span>
                    <span className="font-medium tabular-nums">{tags.length}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-muted-foreground">Trash Retention</span>
                    <span className="font-medium">10 days</span>
                  </div>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="about" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">About NoteVault</h3>
                  <p className="text-xs text-muted-foreground">
                    Local-first desktop office & knowledge workspace.
                  </p>
                </div>
                <Separator />
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">
                    NoteVault Desktop {update?.currentVersion ? `v${update.currentVersion}` : ''}
                  </p>
                  <p>
                    Supports Markdown/MDX, Word (.docx), Spreadsheets (.xlsx/.csv), Presentations
                    (.pptx), Whiteboards (.excalidraw), JSON, YAML, and SQLite SQL.
                  </p>
                </div>
              </Tabs.Panel>

              <Tabs.Panel value="updates" className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Updates</h3>
                  {update && (
                    <p className="text-xs text-muted-foreground">
                      Installed version {update.currentVersion}
                    </p>
                  )}
                </div>
                <Separator />
                <p role="status" className="text-sm text-muted-foreground">
                  {restarting ? 'Finishing saves before restarting…' : updateMessage}
                </p>
                {(updateError || update?.error) && (
                  <p role="alert" className="text-sm text-destructive">
                    {updateError || update?.error}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      !update ||
                      installing ||
                      ['unavailable', 'checking', 'downloading', 'ready'].includes(update.status)
                    }
                    onClick={() => void checkForUpdates()}
                  >
                    <RefreshCw size={14} /> Check for updates
                  </Button>
                  {(update?.status === 'ready' || installing) && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={installing || saving || unsavedSettings}
                      onClick={() => void restartToUpdate()}
                    >
                      Restart to update
                    </Button>
                  )}
                </div>
                {update?.status === 'ready' && unsavedSettings && (
                  <p className="text-xs text-muted-foreground">
                    Save your vault settings before restarting.
                  </p>
                )}
              </Tabs.Panel>

              <Tabs.Panel value="storage">
                {open && activeTab === 'storage' && (
                  <StorageManagement key={initialVaultPath} path={initialVaultPath} flush={flushVault} />
                )}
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
                disabled={saving || installing}
                onClick={() => onOpenChange(false)}
                className="vault-settings-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving || saved || installing}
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
