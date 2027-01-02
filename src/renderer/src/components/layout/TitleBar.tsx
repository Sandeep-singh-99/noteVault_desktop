import { usePreferences } from '../desktop-preferences'
import { useEffect, useRef, useState, type JSX } from 'react'
import {
  AppWindow,
  ExternalLink,
  ArrowDownLeft,
  Pin,
  Focus,
  Maximize,
  ChevronDown,
  Copy,
  FolderOpen,
  Home,
  Minus,
  Moon,
  Plus,
  RotateCcw,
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
import { OpenVaultMenuItems } from '@/components/open-vault-menu'
import type { Note } from '@/pages/dashboard/notes'
import type { ThemeMode } from '@/lib/theme'

interface TitleBarProps {
  openTabs: Note[]
  detachedTabs: Note[]
  onDock: (id?: string) => void
  activeTabId: string | 'home'
  dirtyTabIds: Set<string>
  closedTabs: Note[]
  pins: string[]
  onPin: (id: string) => void
  onDetach: (id: string) => void
  onRestore: (note: Note) => void
  mode: string
  onMode: (mode: 'focus' | 'zen') => void
  theme: ThemeMode
  onSelectHome: () => void
  onSelectTab: (noteId: string) => void
  onCloseTab: (noteId: string) => void
  onCloseOtherTabs: (noteId: string) => void
  onCloseAllTabs: () => void
  onReopenClosedTab: () => void
  onReorderTabs: (fromId: string, toId: string) => void
  onNewDocument: () => void
  onToggleTheme: () => void
  vaultPath?: string
  onOpenExternalFile?: () => void
  onOpenFolder?: () => void
  onRevealVault?: () => void
}

export function TitleBar({
  openTabs,
  detachedTabs,
  onDock,
  activeTabId,
  dirtyTabIds,
  closedTabs,
  pins,
  onPin,
  onDetach,
  onRestore,
  mode,
  onMode,
  theme,
  onSelectHome,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  onReopenClosedTab,
  onReorderTabs,
  onNewDocument,
  onToggleTheme,
  vaultPath = '',
  onOpenExternalFile,
  onOpenFolder,
  onRevealVault
}: TitleBarProps): JSX.Element {
  const [maximized, setMaximized] = useState(false)
  const { keys } = usePreferences()
  const [dragging, setDragging] = useState<{
    id: string
    label: string
    detach: boolean
    target?: string
  }>()
  const ghost = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const tabsStripRef = useRef<HTMLDivElement>(null)

  function dragDestination(x: number, y: number, from: string) {
    const detach = x < 0 || y < 0 || x >= innerWidth || y >= Math.min(innerHeight, 90)
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-tab-id]')
      ?.dataset.tabId
    const allowed = target && target !== from && pins.includes(target) === pins.includes(from)
    return { detach, target: allowed ? target : undefined }
  }

  useEffect(() => {
    function clearDrag(): void {
      drag.current = null
      setDragging(undefined)
    }
    function cancel(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || !drag.current) return
      event.stopPropagation()
      clearDrag()
    }
    window.addEventListener('keydown', cancel, true)
    window.addEventListener('blur', clearDrag)
    window.addEventListener('pointerup', clearDrag)
    window.addEventListener('pointercancel', clearDrag)
    return () => {
      window.removeEventListener('keydown', cancel, true)
      window.removeEventListener('blur', clearDrag)
      window.removeEventListener('pointerup', clearDrag)
      window.removeEventListener('pointercancel', clearDrag)
    }
  }, [])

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
      <div
        ref={ghost}
        hidden={!dragging || !openTabs.some((item) => item.id === dragging.id)}
        className="nv-tab-ghost"
      >
        {dragging?.detach ? <ExternalLink size={15} /> : <AppWindow size={15} />}
        <span className="truncate">{dragging?.label}</span>
        <small>{dragging?.detach ? 'Release to open a window' : 'Drag down to detach'}</small>
      </div>
      <div className="wps-titlebar-brand">
        <span className="wps-logo-mark" aria-hidden="true" />
        <span className="wps-logo-name">NoteVault</span>
      </div>

      {(onOpenExternalFile || onOpenFolder) && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="wps-open-btn app-no-drag"
                aria-label="Open file or folder"
                title={`Open file (${keys['Open file']}) or folder (${keys['Open folder']})`}
              />
            }
          >
            <FolderOpen size={13} aria-hidden="true" />
            <span>Open</span>
            <ChevronDown size={11} aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={6} className="w-72">
            <OpenVaultMenuItems
              vaultPath={vaultPath}
              onOpenFile={onOpenExternalFile}
              onOpenFolder={onOpenFolder}
              onRevealVault={onRevealVault}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      )}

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
        className="wps-tabs-strip"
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
                    className="wps-doc-tab app-no-drag"
                    data-tab-id={tab.id}
                    data-dragging={dragging?.id === tab.id || undefined}
                    data-drop-side={
                      dragging?.target === tab.id
                        ? openTabs.findIndex((item) => item.id === dragging.id) <
                          openTabs.indexOf(tab)
                          ? 'right'
                          : 'left'
                        : undefined
                    }
                    title={label + ' · Drag down or outside to open a window'}
                    onClick={(event) => {
                      if (!event.detail) onSelectTab(tab.id)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectTab(tab.id)
                      }
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0 || (event.target as Element).closest('button')) return
                      drag.current = { x: event.clientX, y: event.clientY }
                      event.currentTarget.setPointerCapture(event.pointerId)
                    }}
                    onPointerMove={(event) => {
                      const start = drag.current
                      if (
                        start &&
                        Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6
                      ) {
                        const { clientX: x, clientY: y } = event
                        if (ghost.current) {
                          ghost.current.style.left =
                            Math.max(4, Math.min(innerWidth - 270, x + 10)) + 'px'
                          ghost.current.style.top =
                            Math.max(4, Math.min(innerHeight - 68, y + 14)) + 'px'
                        }
                        const { detach, target } = dragDestination(x, y, tab.id)
                        if (
                          dragging?.id !== tab.id ||
                          dragging.detach !== detach ||
                          dragging.target !== target
                        ) {
                          setDragging({ id: tab.id, label, detach, target })
                        }
                      }
                    }}
                    onPointerCancel={() => {
                      drag.current = null
                      setDragging(undefined)
                    }}
                    onLostPointerCapture={() => {
                      drag.current = null
                      setDragging(undefined)
                    }}
                    onPointerUp={(event) => {
                      const start = drag.current
                      drag.current = null
                      setDragging(undefined)
                      if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return
                      event.currentTarget.releasePointerCapture(event.pointerId)
                      const { clientX: x, clientY: y } = event
                      if (Math.hypot(x - start.x, y - start.y) < 6) onSelectTab(tab.id)
                      else {
                        const { detach, target } = dragDestination(x, y, tab.id)
                        if (detach) onDetach(tab.id)
                        else if (target) onReorderTabs(tab.id, target)
                      }
                    }}
                  />
                }
              >
                {pins.includes(tab.id) && <Pin size={12} aria-label="Pinned" />}
                <span className="wps-doc-tab-icon">
                  {renderFileTypeIcon(tab.fileName ?? '', 13)}
                </span>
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
                <ContextMenuItem onClick={() => onPin(tab.id)}>
                  {pins.includes(tab.id) ? 'Unpin tab' : 'Pin tab'}
                </ContextMenuItem>
                <ContextMenuItem onClick={() => onDetach(tab.id)}>
                  Move to new window
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => onCloseTab(tab.id)}>Close</ContextMenuItem>
                <ContextMenuItem
                  disabled={openTabs.length <= 1}
                  onClick={() => onCloseOtherTabs(tab.id)}
                >
                  Close others
                </ContextMenuItem>
                <ContextMenuItem onClick={onCloseAllTabs}>Close unpinned tabs</ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem disabled={closedTabs.length === 0} onClick={onReopenClosedTab}>
                  <RotateCcw size={13} />
                  Reopen closed tab
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          )
        })}

        <button
          type="button"
          className="wps-tab-add app-no-drag"
          aria-label="New document"
          title="New document"
          onClick={onNewDocument}
        >
          <Plus size={14} aria-hidden="true" />
        </button>

        {(openTabs.length > 0 || closedTabs.length > 0) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="wps-tab-overflow app-no-drag"
                  aria-label="Tab options"
                  title="Tab options"
                />
              }
            >
              <ChevronDown size={13} aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60 max-h-[70vh] overflow-y-auto">
              {openTabs.map((tab) => (
                <DropdownMenuItem key={tab.id} onClick={() => onSelectTab(tab.id)}>
                  {renderFileTypeIcon(tab.fileName ?? '', 13)}
                  <span className="truncate">
                    {tab.fileName ?? (tab.title.trim() || 'Untitled note')}
                  </span>
                </DropdownMenuItem>
              ))}
              {openTabs.length > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem disabled={closedTabs.length === 0} onClick={onReopenClosedTab}>
                <RotateCcw size={13} />
                Reopen closed tab
              </DropdownMenuItem>
              {closedTabs.length > 0 && (
                <>
                  <div className="px-2 py-1 text-xs text-muted-foreground">Recently closed</div>
                  {closedTabs.map((note) => (
                    <DropdownMenuItem key={note.id} onClick={() => onRestore(note)}>
                      {renderFileTypeIcon(note.fileName ?? '', 13)}
                      <span className="truncate">
                        {note.fileName || note.title || 'Untitled note'}
                      </span>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                </>
              )}
              {openTabs.length > 0 && (
                <DropdownMenuItem onClick={onCloseAllTabs}>Close unpinned tabs</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="wps-titlebar-actions app-no-drag">
        {detachedTabs.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="nv-window-count"
                  aria-label="Detached windows"
                  title="Detached windows"
                />
              }
            >
              <AppWindow size={14} />
              {detachedTabs.length}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 max-h-[70vh] overflow-y-auto">
              <div className="px-2 py-1 text-xs text-muted-foreground">Detached windows</div>
              {detachedTabs.map((note) => {
                const label = note.fileName || note.title || 'Untitled'
                return (
                  <div className="flex items-center" key={note.id}>
                    <DropdownMenuItem
                      className="flex-1 min-w-0"
                      onClick={() => onSelectTab(note.id)}
                    >
                      {renderFileTypeIcon(note.fileName || '', 14)}
                      <span className="truncate">{label}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      aria-label={'Return ' + label}
                      title="Return to tab bar"
                      onClick={() => onDock(note.id)}
                    >
                      <ArrowDownLeft size={15} />
                    </DropdownMenuItem>
                  </div>
                )
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onDock()}>Return all to tab bar</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {activeTabId !== 'home' && (
          <button
            type="button"
            className="wps-title-tool"
            title={'Move to new window · ' + keys['Detach tab']}
            aria-label="Detach tab"
            onClick={() => onDetach(activeTabId)}
          >
            <ExternalLink size={14} />
          </button>
        )}
        {activeTabId !== 'home' && (
          <>
            <button
              className="wps-title-tool"
              title={'Focus mode · ' + keys['Focus mode']}
              aria-label="Focus mode"
              aria-pressed={mode === 'focus'}
              onClick={() => onMode('focus')}
            >
              <Focus size={14} />
            </button>
            <button
              className="wps-title-tool"
              title={'Distraction-free mode · ' + keys['Distraction-free mode']}
              aria-label="Distraction-free mode"
              onClick={() => onMode('zen')}
            >
              <Maximize size={14} />
            </button>
          </>
        )}
        <button
          type="button"
          className="wps-title-tool"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? (
            <Sun size={14} aria-hidden="true" />
          ) : (
            <Moon size={14} aria-hidden="true" />
          )}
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
              {maximized ? (
                <Copy size={11} aria-hidden="true" />
              ) : (
                <Square size={11} aria-hidden="true" />
              )}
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
