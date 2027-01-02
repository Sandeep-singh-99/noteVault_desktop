import {
  ColorSettings,
  ShortcutSettings,
  SystemAppearanceToggles,
  TransparentChromeToggle
} from './desktop-preferences'
import { useEffect, useState, type JSX } from 'react'
import {
  Activity,
  Check,
  Clock,
  ExternalLink,
  FileCode2,
  FolderCog,
  FolderOpen,
  HardDrive,
  Info,
  Keyboard,
  Moon,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  Sun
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
  getStoredThemeSchedule,
  isValidScheduleTime,
  resolveScheduledTheme,
  saveThemeSchedule,
  type DocumentWidth,
  type ThemeMode,
  type ThemeSchedule
} from '@/lib/theme'
import type { Folder, Note } from '@/pages/dashboard/notes'
import type { AppUpdateState } from '../../../preload/index.d'
import { toast } from 'sonner'
import { StorageManagement } from './storage-management'
import { DiagnosticsPanel } from './diagnostics-panel'

export type SettingsTab =
  | 'general'
  | 'appearance'
  | 'editor'
  | 'files'
  | 'storage'
  | 'shortcuts'
  | 'updates'
  | 'diagnostics'
  | 'about'

const tabs: { id: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'editor', label: 'Editor', icon: FileCode2 },
  { id: 'files', label: 'Files', icon: FolderCog },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { id: 'updates', label: 'Updates', icon: RefreshCw },
  { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
  { id: 'about', label: 'About', icon: Info }
]

interface SettingsDialogProps {
  open: boolean
  initialTab?: SettingsTab
  onOpenChange: (open: boolean) => void
  onThemeChange?: (theme: ThemeMode) => void
  onThemeScheduleChange?: (schedule: ThemeSchedule) => void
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
  onThemeScheduleChange,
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
  const [themeSchedule, setThemeSchedule] = useState<ThemeSchedule>(() => getStoredThemeSchedule())
  function chooseMode(mode: ThemeMode): void {
    setThemeMode(mode)
    applyTheme(mode, themeSchedule)
    onThemeChange?.(mode)
  }
  function updateSchedule(patch: Partial<ThemeSchedule>): void {
    const next: ThemeSchedule = {
      lightStart: isValidScheduleTime(patch.lightStart)
        ? patch.lightStart
        : themeSchedule.lightStart,
      darkStart: isValidScheduleTime(patch.darkStart) ? patch.darkStart : themeSchedule.darkStart
    }
    setThemeSchedule(next)
    saveThemeSchedule(next)
    if (themeMode === 'scheduled') applyTheme('scheduled', next)
    onThemeScheduleChange?.(next)
  }
  const activeScheduledTheme = resolveScheduledTheme(themeSchedule)
  const sameScheduleTime = themeSchedule.lightStart === themeSchedule.darkStart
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
    vaultName.trim() !== initialVaultName.trim() || vaultPath.trim() !== initialVaultPath.trim()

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
    setThemeSchedule(getStoredThemeSchedule())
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
    if (!unsavedSettings) {
      onOpenChange(false)
      return
    }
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
          className={`flex min-h-0 min-w-0 w-full flex-col md:flex-row ${
            activeTab === 'appearance' || activeTab === 'storage'
              ? 'h-[min(41rem,calc(100dvh-2rem))]'
              : 'h-[min(34rem,calc(100dvh-2rem))]'
          }`}
        >
          {/* Left Navigation Rail */}
          <aside className="vault-settings-sidebar flex min-h-0 shrink-0 flex-col gap-3 p-3 md:w-46 md:gap-4 md:p-4">
            <div className="flex shrink-0 items-center gap-2.5 px-1 pt-1">
              <span className="vault-brand-icon" aria-hidden="true" />
              <div className="leading-tight">
                <h2 className="text-sm font-semibold">Settings</h2>
                <p className="vault-settings-sidebar-caption mt-0.5 text-[11px]">NoteVault</p>
              </div>
            </div>

            <Tabs.List
              aria-label="Settings sections"
              className="grid grid-cols-3 gap-1 overflow-y-auto md:flex md:min-h-0 md:flex-1 md:flex-col md:pr-0.5"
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
            <div className="vault-settings-content min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6">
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
                    Theme and color changes apply immediately to all windows.
                  </p>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Theme mode">
                  {(['light', 'dark', 'system', 'scheduled'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={installing}
                      onClick={() => chooseMode(mode)}
                      className="nv-theme-mode"
                      aria-pressed={themeMode === mode}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                {themeMode === 'scheduled' && (
                  <section className="nv-schedule-card" aria-label="Theme schedule">
                    <div className="nv-schedule-header">
                      <strong>
                        <Clock size={14} aria-hidden="true" />
                        Scheduled switch
                      </strong>
                      <span className="nv-schedule-badge">
                        {activeScheduledTheme === 'dark' ? (
                          <Moon size={12} aria-hidden="true" />
                        ) : (
                          <Sun size={12} aria-hidden="true" />
                        )}
                        Active: {activeScheduledTheme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </div>
                    <div className="nv-schedule-grid">
                      <label className="nv-schedule-field" htmlFor="theme-light-start">
                        <span>
                          <Sun size={13} aria-hidden="true" />
                          Light starts
                        </span>
                        <input
                          id="theme-light-start"
                          type="time"
                          disabled={installing}
                          value={themeSchedule.lightStart}
                          onChange={(e) => updateSchedule({ lightStart: e.target.value })}
                        />
                      </label>
                      <label className="nv-schedule-field" htmlFor="theme-dark-start">
                        <span>
                          <Moon size={13} aria-hidden="true" />
                          Dark starts
                        </span>
                        <input
                          id="theme-dark-start"
                          type="time"
                          disabled={installing}
                          value={themeSchedule.darkStart}
                          onChange={(e) => updateSchedule({ darkStart: e.target.value })}
                        />
                      </label>
                    </div>
                    <p role="status" className="nv-schedule-note">
                      {sameScheduleTime
                        ? 'Choose different times for light and dark themes.'
                        : `Light from ${themeSchedule.lightStart} to ${themeSchedule.darkStart} · Dark from ${themeSchedule.darkStart} to ${themeSchedule.lightStart} (local time).`}
                    </p>
                  </section>
                )}
                <TransparentChromeToggle disabled={installing} />
                <SystemAppearanceToggles disabled={installing} />
                <ColorSettings onDark={() => chooseMode('dark')} />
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

              <Tabs.Panel value="diagnostics" className="space-y-5">
                <DiagnosticsPanel
                  vaultPath={vaultPath}
                  noteCount={notes.filter((n) => !n.trashed).length}
                  folderCount={folders.filter((f) => !f.trashed).length}
                />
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
                    (.pptx), Whiteboards (.excalidraw), ArchFlow schemas (.archflow), JSON, YAML,
                    and SQLite SQL.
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

              <Tabs.Panel value="storage" className="min-w-0">
                {open && activeTab === 'storage' && (
                  <StorageManagement
                    key={initialVaultPath}
                    path={initialVaultPath}
                    flush={flushVault}
                    notes={notes}
                    folders={folders}
                    tags={tags}
                    onVaultChanged={onVaultChanged}
                  />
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

                <ShortcutSettings />
              </Tabs.Panel>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3 md:px-6">
              <p className="text-xs text-muted-foreground">
                {saved
                  ? 'Vault settings saved.'
                  : unsavedSettings
                    ? 'Unsaved vault changes.'
                    : 'Other changes apply immediately.'}
              </p>
              <div className="flex items-center gap-2">
                {unsavedSettings || saving || saved ? (
                  <>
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
                      disabled={saving || saved || installing || !unsavedSettings}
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
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={installing}
                    onClick={() => onOpenChange(false)}
                  >
                    Done
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  )
}
