import { useState, type JSX } from 'react'
import {
  Bold,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Code2,
  Copy,
  FilePlus,
  FolderOpen,
  FolderPlus,
  Heading1,
  Heading2,
  Italic,
  Keyboard,
  Link2,
  List,
  Minus,
  Moon,
  PanelLeft,
  Quote,
  Redo2,
  Scissors,
  Search,
  Settings,
  Star,
  Strikethrough,
  Sun,
  Table2,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut
} from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { DocumentWidth, ThemeMode } from '@/lib/theme'

export type RibbonTabId = 'file' | 'home' | 'insert' | 'layout' | 'view' | 'tools'

interface RibbonProps {
  isFavorite?: boolean
  canOpenExternal: boolean
  theme: ThemeMode
  docWidth: DocumentWidth
  zoom: number
  onNewNote: () => void
  onNewFile: () => void
  onNewFolder: () => void
  onOpenExternal?: () => void
  onCloseTab: () => void
  onToggleFavorite?: () => void
  onTrashNote?: () => void
  onInsertMarkdown: (snippet: string) => void
  onDocWidthChange: (width: DocumentWidth) => void
  onToggleSidebar: () => void
  onZoomChange: (next: number) => void
  onToggleTheme: () => void
  onOpenSearch: () => void
  onOpenSettings: (tab?: 'general' | 'shortcuts') => void
}

const RIBBON_TABS: Array<{ id: RibbonTabId; label: string }> = [
  { id: 'file', label: 'File' },
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'layout', label: 'Layout' },
  { id: 'view', label: 'View' },
  { id: 'tools', label: 'Tools' }
]

function RibbonButton({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  compact,
  onClick
}: {
  icon: typeof Bold
  label: string
  shortcut?: string
  active?: boolean
  disabled?: boolean
  compact?: boolean
  onClick: () => void
}): JSX.Element {
  const btn = (
    <button
      type="button"
      className={compact ? 'wps-ribbon-btn-sm' : 'wps-ribbon-btn'}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={14} aria-hidden="true" />
      {!compact && <span>{label}</span>}
    </button>
  )
  return (
    <Tooltip>
      <TooltipTrigger render={btn} />
      <TooltipContent side="bottom">
        {label}
        {shortcut ? ` (${shortcut})` : ''}
      </TooltipContent>
    </Tooltip>
  )
}

export function Ribbon({
  isFavorite,
  canOpenExternal,
  theme,
  docWidth,
  zoom,
  onNewNote,
  onNewFile,
  onNewFolder,
  onOpenExternal,
  onCloseTab,
  onToggleFavorite,
  onTrashNote,
  onInsertMarkdown,
  onDocWidthChange,
  onToggleSidebar,
  onZoomChange,
  onToggleTheme,
  onOpenSearch,
  onOpenSettings
}: RibbonProps): JSX.Element {
  const [activeTab, setActiveTab] = useState<RibbonTabId>('home')
  const [collapsed, setCollapsed] = useState(false)

  function execEdit(command: 'undo' | 'redo' | 'cut' | 'copy'): void {
    try {
      document.execCommand(command)
    } catch {
      // Ignore unsupported execCommand in non-editable focus
    }
  }

  return (
    <div className="wps-ribbon" role="region" aria-label="Workspace ribbon">
      <div className="wps-ribbon-tabs" role="tablist" aria-label="Ribbon tabs">
        {RIBBON_TABS.map((tab) => {
          const selected = !collapsed && activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className="wps-ribbon-tab"
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false)
                  setActiveTab(tab.id)
                } else if (activeTab === tab.id) {
                  setCollapsed(true)
                } else {
                  setActiveTab(tab.id)
                }
              }}
            >
              {tab.label}
            </button>
          )
        })}
        <button
          type="button"
          className="wps-ribbon-collapse"
          aria-label={collapsed ? 'Expand ribbon' : 'Collapse ribbon'}
          title={collapsed ? 'Expand ribbon' : 'Collapse ribbon'}
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>
      </div>

      {!collapsed && (
        <div className="wps-ribbon-panel" role="tabpanel">
          {activeTab === 'file' && (
            <>
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={FilePlus}
                  label="New Note"
                  shortcut="Ctrl+N"
                  onClick={onNewNote}
                />
                <RibbonButton icon={FilePlus} label="New File" onClick={onNewFile} />
                <RibbonButton icon={FolderPlus} label="New Folder" onClick={onNewFolder} />
                {canOpenExternal && onOpenExternal && (
                  <RibbonButton
                    icon={FolderOpen}
                    label="Open File"
                    shortcut="Ctrl+O"
                    onClick={onOpenExternal}
                  />
                )}
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={Star}
                  label={isFavorite ? 'Unfavorite' : 'Favorite'}
                  active={isFavorite}
                  onClick={() => onToggleFavorite?.()}
                />
                <RibbonButton icon={Trash2} label="Move to Trash" onClick={() => onTrashNote?.()} />
                <RibbonButton
                  icon={Minus}
                  label="Close Tab"
                  shortcut="Ctrl+W"
                  onClick={onCloseTab}
                />
              </div>
            </>
          )}

          {activeTab === 'home' && (
            <>
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={Undo2}
                  label="Undo"
                  shortcut="Ctrl+Z"
                  compact
                  onClick={() => execEdit('undo')}
                />
                <RibbonButton
                  icon={Redo2}
                  label="Redo"
                  shortcut="Ctrl+Y"
                  compact
                  onClick={() => execEdit('redo')}
                />
                <RibbonButton
                  icon={Scissors}
                  label="Cut"
                  shortcut="Ctrl+X"
                  compact
                  onClick={() => execEdit('cut')}
                />
                <RibbonButton
                  icon={Copy}
                  label="Copy"
                  shortcut="Ctrl+C"
                  compact
                  onClick={() => execEdit('copy')}
                />
                <RibbonButton
                  icon={Clipboard}
                  label="Paste"
                  shortcut="Ctrl+V"
                  compact
                  onClick={() => {
                    void navigator.clipboard?.readText?.().then((txt) => {
                      if (txt) onInsertMarkdown(txt)
                    })
                  }}
                />
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={Heading1}
                  label="Heading 1"
                  compact
                  onClick={() => onInsertMarkdown('\n# ')}
                />
                <RibbonButton
                  icon={Heading2}
                  label="Heading 2"
                  compact
                  onClick={() => onInsertMarkdown('\n## ')}
                />
                <RibbonButton
                  icon={Bold}
                  label="Bold"
                  compact
                  onClick={() => onInsertMarkdown('**bold**')}
                />
                <RibbonButton
                  icon={Italic}
                  label="Italic"
                  compact
                  onClick={() => onInsertMarkdown('*italic*')}
                />
                <RibbonButton
                  icon={Strikethrough}
                  label="Strikethrough"
                  compact
                  onClick={() => onInsertMarkdown('~~text~~')}
                />
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={List}
                  label="Bullet List"
                  compact
                  onClick={() => onInsertMarkdown('\n- ')}
                />
                <RibbonButton
                  icon={CheckSquare}
                  label="Checklist"
                  compact
                  onClick={() => onInsertMarkdown('\n- [ ] ')}
                />
                <RibbonButton
                  icon={Quote}
                  label="Quote"
                  compact
                  onClick={() => onInsertMarkdown('\n> ')}
                />
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton icon={FilePlus} label="New File" onClick={onNewFile} />
                <RibbonButton
                  icon={Star}
                  label={isFavorite ? 'Favorited' : 'Favorite'}
                  active={isFavorite}
                  onClick={() => onToggleFavorite?.()}
                />
              </div>
            </>
          )}

          {activeTab === 'insert' && (
            <>
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={Table2}
                  label="Table"
                  onClick={() =>
                    onInsertMarkdown(
                      '\n| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |\n'
                    )
                  }
                />
                <RibbonButton
                  icon={Code2}
                  label="Code Block"
                  onClick={() => onInsertMarkdown('\n```\n\n```\n')}
                />
                <RibbonButton
                  icon={Link2}
                  label="Link"
                  onClick={() => onInsertMarkdown('[title](https://)')}
                />
                <RibbonButton
                  icon={Minus}
                  label="Divider"
                  onClick={() => onInsertMarkdown('\n---\n')}
                />
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton icon={FolderPlus} label="New Folder" onClick={onNewFolder} />
                <RibbonButton icon={FilePlus} label="New File" onClick={onNewFile} />
              </div>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <div className="wps-ribbon-group">
                {(['narrow', 'standard', 'wide'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    className="wps-ribbon-btn"
                    aria-pressed={docWidth === w}
                    onClick={() => onDocWidthChange(w)}
                  >
                    <span className="capitalize">{w} Width</span>
                  </button>
                ))}
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={PanelLeft}
                  label="Toggle Sidebar"
                  shortcut="Ctrl+B"
                  onClick={onToggleSidebar}
                />
              </div>
            </>
          )}

          {activeTab === 'view' && (
            <>
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={ZoomOut}
                  label="Zoom Out"
                  compact
                  disabled={zoom <= 50}
                  onClick={() => onZoomChange(Math.max(50, zoom - 10))}
                />
                <button
                  type="button"
                  className="wps-ribbon-btn"
                  onClick={() => onZoomChange(100)}
                  title="Reset zoom to 100%"
                >
                  <span className="tabular-nums">{zoom}%</span>
                </button>
                <RibbonButton
                  icon={ZoomIn}
                  label="Zoom In"
                  compact
                  disabled={zoom >= 200}
                  onClick={() => onZoomChange(Math.min(200, zoom + 10))}
                />
              </div>
              <div className="wps-ribbon-sep" />
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={theme === 'dark' ? Sun : Moon}
                  label={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
                  onClick={onToggleTheme}
                />
                <RibbonButton
                  icon={PanelLeft}
                  label="Sidebar"
                  shortcut="Ctrl+B"
                  onClick={onToggleSidebar}
                />
              </div>
            </>
          )}

          {activeTab === 'tools' && (
            <>
              <div className="wps-ribbon-group">
                <RibbonButton
                  icon={Search}
                  label="Global Search"
                  shortcut="Ctrl+K"
                  onClick={onOpenSearch}
                />
                <RibbonButton
                  icon={Keyboard}
                  label="Shortcuts"
                  onClick={() => onOpenSettings('shortcuts')}
                />
                <RibbonButton
                  icon={Settings}
                  label="Settings"
                  shortcut="Ctrl+,"
                  onClick={() => onOpenSettings('general')}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
