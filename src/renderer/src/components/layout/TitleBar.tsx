import { useEffect, useRef, useState, type JSX } from 'react'
import {
  ChevronDown,
  Copy,
  Home,
  Minus,
  Moon,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Square,
  Sun,
  X
} from 'lucide-react'
import { renderFileTypeIcon } from '@/components/all-files-view'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { Note } from '@/pages/dashboard/notes'
import type { ThemeMode } from '@/lib/theme'

interface TitleBarProps {
  openTabs: Note[]
  activeTabId: string | 'home'
  dirtyTabIds: Set<string>
  closedTabIds: string[]
  theme: ThemeMode
  onSelectHome: () => void
  onSelectTab: (noteId: string) => void
  onCloseTab: (noteId: string) => void
  onCloseOtherTabs: (noteId: string) => void
  onCloseAllTabs: () => void
  onReopenClosedTab: () => void
  onReorderTabs: (fromId: string, toId: string) => void
  onNewDocument: () => void
  onOpenSearch: () => void
  onToggleTheme: () => void
  onOpenSettings: () => void
}

export function TitleBar({
  openTabs,
  activeTabId,
  dirtyTabIds,
  closedTabIds,
  theme,
  onSelectHome,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  onReopenClosedTab,
  onReorderTabs,
  onNewDocument,
  onOpenSearch,
  onToggleTheme,
  onOpenSettings
}: TitleBarProps): JSX.Element {
  const [maximized, setMaximized] = useState(false)
  const [dragTabId, setDragTabId] = useState<string | null>(null)
  const tabsStripRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const winApi = window.api?.window
    if (!winApi) return
    let active = true
    void winApi.isMaximized().then((val) => {
      if (active) setMaximized(val)
    })
    const unsubscribe = winApi.onMaximizedChange((val) => setMaximized(val))
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return (
    <header
      className="wps-titlebar app-drag"
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('.app-no-drag')) return
        void window.api?.window?.toggleMaximize()
      }}
    >
      <div className="wps-titlebar-brand app-no-drag">
        <span className="wps-logo-mark" aria-hidden="true">
          <NotebookPen size={14} />
        </span>
        <span className="wps-logo-name">NoteVault</span>
      </div>

      <button
        type="button"
        className="wps-home-tab app-no-drag"
        data-active={activeTabId === 'home' || undefined}
        onClick={onSelectHome}
        title="Home (Start Screen)"
      >
        <Home size={13} aria-hidden="true" />
        <span>Home</span>
      </button>

      <div
        ref={tabsStripRef}
        className="wps-tabs-strip app-no-drag"
        role="tablist"
        aria-label="Open documents"
        onWheel={(e) => {
          if (tabsStripRef.current && Math.abs(e.deltaY) > 0) {
            tabsStripRef.current.scrollLeft += e.deltaY
          }
        }}
      >
        {openTabs.map((tab) => {
          const isActive = activeTabId === tab.id
          const isDirty = dirtyTabIds.has(tab.id)
          const label = tab.fileName ?? (tab.title.trim() || 'Untitled note')
          return (
            <ContextMenu key={tab.id}>
              <ContextMenuTrigger
                render={
                  <div
                    role="tab"
                    tabIndex={0}
                    aria-selected={isActive}
                    data-active={isActive || undefined}
                    className="wps-doc-tab"
                    draggable
                    title={label}
                    onClick={() => onSelectTab(tab.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectTab(tab.id)
                      }
                    }}
                    onDragStart={(e) => {
                      setDragTabId(tab.id)
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', tab.id)
                    }}
                    onDragOver={(e) => {
                      if (dragTabId && dragTabId !== tab.id) e.preventDefault()
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragTabId && dragTabId !== tab.id) onReorderTabs(dragTabId, tab.id)
                      setDragTabId(null)
                    }}
                    onDragEnd={() => setDragTabId(null)}
                  />
                }
              >
                <span className="wps-doc-tab-icon">{renderFileTypeIcon(tab.fileName ?? '', 13)}</span>
                <span className="wps-doc-tab-label">{label}</span>
                {isDirty && <span className="wps-doc-tab-dirty" title="Unsaved changes" />}
                <button
                  type="button"
                  className="wps-doc-tab-close"
                  aria-label={`Close ${label}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onCloseTab(tab.id)
                  }}
                >
                  <X size={11} aria-hidden="true" />
                </button>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-48">
                <ContextMenuItem onClick={() => onCloseTab(tab.id)}>Close</ContextMenuItem>
                <ContextMenuItem
                  disabled={openTabs.length <= 1}
                  onClick={() => onCloseOtherTabs(tab.id)}
                >
                  Close others
                </ContextMenuItem>
                <ContextMenuItem onClick={onCloseAllTabs}>Close all</ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem disabled={closedTabIds.length === 0} onClick={onReopenClosedTab}>
                  <RotateCcw size={13} />
                  Reopen closed tab
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          )
        })}

        <button
          type="button"
          className="wps-tab-add"
          aria-label="New document (Ctrl+N)"
          title="New document (Ctrl+N)"
          onClick={onNewDocument}
        >
          <Plus size={14} aria-hidden="true" />
        </button>

        {(openTabs.length > 0 || closedTabIds.length > 0) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="wps-tab-overflow"
                  aria-label="Tab options"
                  title="Tab options"
                />
              }
            >
              <ChevronDown size={13} aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              {openTabs.map((tab) => (
                <DropdownMenuItem key={tab.id} onClick={() => onSelectTab(tab.id)}>
                  {renderFileTypeIcon(tab.fileName ?? '', 13)}
                  <span className="truncate">{tab.fileName ?? (tab.title.trim() || 'Untitled note')}</span>
                </DropdownMenuItem>
              ))}
              {openTabs.length > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem disabled={closedTabIds.length === 0} onClick={onReopenClosedTab}>
                <RotateCcw size={13} />
                Reopen closed tab
              </DropdownMenuItem>
              {openTabs.length > 0 && (
                <DropdownMenuItem onClick={onCloseAllTabs}>Close all tabs</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="wps-titlebar-actions app-no-drag">
        <button
          type="button"
          className="wps-title-tool"
          aria-label="Global search (Ctrl+K)"
          title="Search & Command Palette (Ctrl+K)"
          onClick={onOpenSearch}
        >
          <Search size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="wps-title-tool"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="wps-title-tool"
          aria-label="Settings (Ctrl+,)"
          title="Settings (Ctrl+,)"
          onClick={onOpenSettings}
        >
          <Settings size={14} aria-hidden="true" />
        </button>

        {window.api?.window && (
          <div className="wps-win-controls" role="group" aria-label="Window controls">
            <button
              type="button"
              className="wps-win-btn"
              aria-label="Minimize"
              title="Minimize"
              onClick={() => void window.api?.window?.minimize()}
            >
              <Minus size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wps-win-btn"
              aria-label={maximized ? 'Restore' : 'Maximize'}
              title={maximized ? 'Restore' : 'Maximize'}
              onClick={() => void window.api?.window?.toggleMaximize()}
            >
              {maximized ? <Copy size={11} aria-hidden="true" /> : <Square size={11} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="wps-win-btn wps-win-close"
              aria-label="Close"
              title="Close"
              onClick={() => void window.api?.window?.close()}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
