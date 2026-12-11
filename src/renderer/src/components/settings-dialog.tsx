import { useState, type JSX } from 'react'
import {
  Check,
  FileText,
  FolderOpen,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  SlidersHorizontal,
  Sun
} from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

type SettingsTab = 'general' | 'appearance' | 'editor' | 'shortcuts'
type ThemeOption = 'light' | 'dark' | 'system'
type FontSizeOption = 'sm' | 'md' | 'lg'
type NoteFormatOption = 'md' | 'txt'

const tabs: { id: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'editor', label: 'Editor', icon: FileText },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard }
]

const themeOptions: {
  value: ThemeOption
  label: string
  description: string
  icon: typeof Sun
  previewBg: string
  previewSidebar: string
  previewLine: string
}[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Clean bright workspace',
    icon: Sun,
    previewBg: 'bg-white border-zinc-200',
    previewSidebar: 'bg-zinc-100',
    previewLine: 'bg-zinc-300'
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Easy on the eyes',
    icon: Moon,
    previewBg: 'bg-zinc-950 border-zinc-800',
    previewSidebar: 'bg-zinc-900',
    previewLine: 'bg-zinc-700'
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match OS setting',
    icon: Monitor,
    previewBg: 'bg-gradient-to-r from-white via-white to-zinc-950 border-zinc-300',
    previewSidebar: 'bg-zinc-200',
    previewLine: 'bg-zinc-400'
  }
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
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps): JSX.Element {
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance')
  const [vaultName, setVaultName] = useState('Personal Vault')
  const [vaultPath, setVaultPath] = useState('C:/Users/Documents/NoteVault')
  const [openLastVault, setOpenLastVault] = useState(true)
  const [fontSize, setFontSize] = useState<FontSizeOption>('md')
  const [noteFormat, setNoteFormat] = useState<NoteFormatOption>('md')
  const [autoSave, setAutoSave] = useState(true)
  const [spellCheck, setSpellCheck] = useState(true)
  const [showLineNumbers, setShowLineNumbers] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent): void => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      onOpenChange(false)
    }, 500)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Configure NoteVault general, appearance, editor, and shortcut preferences.
        </DialogDescription>

        <form onSubmit={handleSave} className="flex h-[500px] flex-col sm:flex-row">
          {/* Left Navigation Rail */}
          <aside className="flex shrink-0 flex-col border-b border-border bg-muted/30 p-3 sm:w-48 sm:border-r sm:border-b-0">
            <div className="px-2.5 pt-1 pb-3">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">Settings</h2>
              <p className="text-[11px] text-muted-foreground">NoteVault Desktop</p>
            </div>

            <nav aria-label="Settings sections" role="tablist" className="flex gap-1 sm:flex-col">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                      isActive
                        ? 'bg-accent text-accent-foreground shadow-2xs'
                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                    }`}
                  >
                    <tab.icon className="size-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* Right Content Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'general' && (
                <div className="space-y-5">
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
                          className="shrink-0 cursor-pointer"
                        >
                          <FolderOpen className="size-4" />
                        </Button>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:bg-muted/40">
                      <Checkbox
                        checked={openLastVault}
                        onCheckedChange={(checked) => setOpenLastVault(Boolean(checked))}
                        className="mt-0.5"
                      />
                      <div className="space-y-0.5">
                        <span className="block text-sm font-medium">
                          Open last vault on startup
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          Automatically restore your previous workspace when launching NoteVault.
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {activeTab === 'appearance' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">Appearance</h3>
                    <p className="text-xs text-muted-foreground">
                      Choose how NoteVault looks across light, dark, or system themes.
                    </p>
                  </div>

                  <Separator />

                  {/* Theme Cards */}
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Theme
                    </Label>
                    <div className="grid grid-cols-3 gap-3">
                      {themeOptions.map((option) => {
                        const isSelected = theme === option.value
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setTheme(option.value)}
                            aria-pressed={isSelected}
                            className={`group flex cursor-pointer flex-col gap-2 rounded-lg border p-2.5 text-left transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                              isSelected
                                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                : 'border-border bg-background hover:bg-muted/50'
                            }`}
                          >
                            {/* Mini window preview */}
                            <div
                              className={`flex h-14 w-full overflow-hidden rounded-md border ${option.previewBg}`}
                            >
                              <div className={`w-1/3 border-r border-black/10 p-1.5 ${option.previewSidebar}`}>
                                <div className={`h-1.5 w-full rounded-full ${option.previewLine}`} />
                                <div className={`mt-1 h-1.5 w-2/3 rounded-full opacity-70 ${option.previewLine}`} />
                              </div>
                              <div className="flex-1 space-y-1.5 p-2">
                                <div className={`h-1.5 w-3/4 rounded-full ${option.previewLine}`} />
                                <div className={`h-1.5 w-1/2 rounded-full opacity-60 ${option.previewLine}`} />
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                                <option.icon className="size-3.5" />
                                {option.label}
                              </span>
                              {isSelected && <Check className="size-3.5 text-primary" />}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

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
                            className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                              isSelected
                                ? 'border-primary bg-primary/10 text-foreground'
                                : 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                            }`}
                          >
                            <span>{size.label}</span>
                            <span className="font-mono text-[11px] opacity-70">{size.sample}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'editor' && (
                <div className="space-y-5">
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
                </div>
              )}

              {activeTab === 'shortcuts' && (
                <div className="space-y-5">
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
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm"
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
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-6 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="min-w-24 cursor-pointer">
                {saved ? (
                  <span className="flex items-center gap-1.5">
                    <Check className="size-3.5" />
                    Saved
                  </span>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
