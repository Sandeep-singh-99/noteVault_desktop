import { useCallback, useEffect, useMemo, useRef, useState, type JSX, type ReactNode, type RefObject } from 'react'
import {
  Excalidraw,
  Footer,
  MainMenu,
  MIME_TYPES,
  THEME,
  TTDDialog,
  WelcomeScreen,
  exportToBlob,
  exportToClipboard,
  exportToSvg,
  languages,
  loadFromBlob,
  restore,
  serializeAsJSON,
  useHandleLibrary
} from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  LibraryItems
} from '@excalidraw/excalidraw/types'
import {
  ClipboardCopy,
  Download,
  Expand,
  ExternalLink,
  Focus,
  Grid2x2,
  Image as ImageIcon,
  Maximize2,
  Moon,
  PenTool,
  Shrink,
  Sun,
  Upload
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { HintTooltip } from '@/components/ui/tooltip'

const LIBRARY_STORAGE_KEY = 'notevault.excalidraw.library'

interface ExcalidrawDocumentProps {
  appTheme: 'light' | 'dark'
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  flushSaveRef?: RefObject<(() => void) | null>
  onChange: (value: string) => void
}

export function createDefaultExcalidrawScene(): string {
  return JSON.stringify({
    type: 'excalidraw',
    version: 2,
    source: 'notevault',
    elements: [],
    appState: {
      viewBackgroundColor: '#ffffff',
      gridSize: 20
    },
    files: {}
  })
}

function parseInitialScene(raw: string): ExcalidrawInitialDataState {
  let savedLibrary: LibraryItems = []
  try {
    const libRaw = localStorage.getItem(LIBRARY_STORAGE_KEY)
    if (libRaw) {
      const parsedLib = JSON.parse(libRaw)
      if (Array.isArray(parsedLib)) savedLibrary = parsedLib as LibraryItems
    }
  } catch {
    // Ignore malformed library cache
  }

  try {
    if (raw.trim()) {
      const parsed = JSON.parse(raw) as {
        elements?: OrderedExcalidrawElement[]
        appState?: Partial<AppState>
        files?: BinaryFiles
      }
      const restored = restore(
        {
          elements: Array.isArray(parsed.elements) ? parsed.elements : [],
          appState: parsed.appState ?? {},
          files: parsed.files ?? {}
        },
        null,
        null
      )
      return {
        elements: restored.elements,
        appState: restored.appState,
        files: restored.files,
        libraryItems: savedLibrary,
        scrollToContent: true
      }
    }
  } catch {
    // Fallback to empty scene
  }

  return {
    elements: [],
    appState: { viewBackgroundColor: '#ffffff', gridSize: 20 },
    files: {},
    libraryItems: savedLibrary
  }
}

export function ExcalidrawDocument({
  appTheme,
  noteId,
  fileName,
  heading,
  value,
  readOnly,
  flushSaveRef,
  onChange
}: ExcalidrawDocumentProps): JSX.Element {
  const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null)
  const [theme, setTheme] = useState(appTheme)
  useEffect(() => setTheme(appTheme), [appTheme])
  const [gridMode, setGridMode] = useState(false)
  const [zenMode, setZenMode] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [langCode, setLangCode] = useState('en')
  const [elementCount, setElementCount] = useState(0)
  const containerRef = useRef<HTMLElement>(null)
  const saveTimerRef = useRef<number | null>(null)
  const pendingSaveRef = useRef<(() => void) | null>(null)
  const lastSavedRef = useRef<string>(value)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useHandleLibrary({ excalidrawAPI })

  const initialData = useMemo(() => parseInitialScene(value), [noteId])

  useEffect(() => {
    lastSavedRef.current = value
  }, [value])

  const flushPendingSave = useCallback((): void => {
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = null
    const save = pendingSaveRef.current
    pendingSaveRef.current = null
    save?.()
  }, [])

  useEffect(() => {
    if (flushSaveRef) flushSaveRef.current = flushPendingSave
    return () => {
      if (flushSaveRef?.current === flushPendingSave) flushSaveRef.current = null
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
      pendingSaveRef.current = null
    }
  }, [flushPendingSave, flushSaveRef, noteId])

  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement
      setIsFullscreen(!!fsEl && fsEl === containerRef.current)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFullscreen])

  async function toggleFullscreen(): Promise<void> {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement === el) {
      await document.exitFullscreen().catch(() => setIsFullscreen(false))
      return
    }
    if (isFullscreen) {
      setIsFullscreen(false)
      return
    }
    try {
      await el.requestFullscreen()
      setIsFullscreen(true)
    } catch {
      setIsFullscreen(true)
    }
  }

  const handleSceneChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      setElementCount(elements.filter((el) => !el.isDeleted).length)
      if (readOnly) return

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
      }
      pendingSaveRef.current = () => {
        const serialized = serializeAsJSON(elements, appState, files, 'local')
        if (serialized !== lastSavedRef.current) {
          lastSavedRef.current = serialized
          onChange(serialized)
        }
      }
      saveTimerRef.current = window.setTimeout(flushPendingSave, 300)
    },
    [flushPendingSave, onChange, readOnly]
  )

  const handleLibraryChange = useCallback((items: LibraryItems) => {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const baseName = fileName.replace(/\.excalidraw$/i, '') || 'drawing'

  async function handleExportPng(): Promise<void> {
    if (!excalidrawAPI) return
    const elements = excalidrawAPI.getSceneElements()
    if (!elements.length) {
      toast.info('Canvas is empty')
      return
    }
    const blob = await exportToBlob({
      elements,
      appState: { ...excalidrawAPI.getAppState(), exportWithDarkMode: theme === THEME.DARK },
      files: excalidrawAPI.getFiles(),
      mimeType: MIME_TYPES.png
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${baseName}.png`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported PNG')
  }

  async function handleExportSvg(): Promise<void> {
    if (!excalidrawAPI) return
    const elements = excalidrawAPI.getSceneElements()
    if (!elements.length) {
      toast.info('Canvas is empty')
      return
    }
    const svg = await exportToSvg({
      elements,
      appState: { ...excalidrawAPI.getAppState(), exportWithDarkMode: theme === THEME.DARK },
      files: excalidrawAPI.getFiles()
    })
    const serializer = new XMLSerializer()
    const svgText = serializer.serializeToString(svg)
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${baseName}.svg`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported SVG')
  }

  function handleExportJson(): void {
    if (!excalidrawAPI) return
    const json = serializeAsJSON(
      excalidrawAPI.getSceneElements(),
      excalidrawAPI.getAppState(),
      excalidrawAPI.getFiles(),
      'local'
    )
    const blob = new Blob([json], { type: MIME_TYPES.excalidraw })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${baseName}.excalidraw`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported .excalidraw')
  }

  async function handleCopyPng(): Promise<void> {
    if (!excalidrawAPI) return
    const elements = excalidrawAPI.getSceneElements()
    if (!elements.length) {
      toast.info('Canvas is empty')
      return
    }
    try {
      await exportToClipboard({
        elements,
        appState: excalidrawAPI.getAppState(),
        files: excalidrawAPI.getFiles(),
        type: 'png'
      })
      toast.success('Copied PNG to clipboard')
    } catch {
      toast.error('Clipboard copy not available')
    }
  }

  async function handleImportFile(file: File): Promise<void> {
    if (!excalidrawAPI) return
    try {
      const scene = await loadFromBlob(file, excalidrawAPI.getAppState(), excalidrawAPI.getSceneElements())
      excalidrawAPI.updateScene({
        elements: scene.elements,
        appState: scene.appState
      })
      if (scene.files) {
        excalidrawAPI.addFiles(Object.values(scene.files))
      }
      excalidrawAPI.scrollToContent(scene.elements, { fitToContent: true })
      toast.success(`Imported ${file.name}`)
    } catch {
      toast.error('Failed to load Excalidraw file')
    }
  }

  return (
    <article
      ref={containerRef}
      className="vault-excalidraw-document"
      data-fullscreen={isFullscreen || undefined}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".excalidraw,.json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleImportFile(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon" data-ext="excalidraw">
            <PenTool size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex flex-wrap items-center gap-1.5">
          {!readOnly && (
            <HintTooltip label="Import .excalidraw file">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} aria-hidden="true" />
                Import
              </Button>
            </HintTooltip>
          )}
          <HintTooltip label="Export as PNG">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => void handleExportPng()}
            >
              <ImageIcon size={13} aria-hidden="true" />
              PNG
            </Button>
          </HintTooltip>
          <HintTooltip label="Export as SVG">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => void handleExportSvg()}
            >
              <Download size={13} aria-hidden="true" />
              SVG
            </Button>
          </HintTooltip>
          <HintTooltip label="Copy PNG to clipboard">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => void handleCopyPng()}
            >
              <ClipboardCopy size={13} aria-hidden="true" />
              Copy
            </Button>
          </HintTooltip>
          <HintTooltip label="Zoom to fit content">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom to fit"
              onClick={() => excalidrawAPI?.scrollToContent(undefined, { fitToContent: true })}
            >
              <Focus size={14} />
            </Button>
          </HintTooltip>
          <HintTooltip label="Toggle grid">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Toggle grid"
              aria-pressed={gridMode}
              onClick={() => setGridMode((v) => !v)}
            >
              <Grid2x2 size={14} />
            </Button>
          </HintTooltip>
          <HintTooltip label="Toggle zen mode">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Toggle zen mode"
              aria-pressed={zenMode}
              onClick={() => setZenMode((v) => !v)}
            >
              <Maximize2 size={14} />
            </Button>
          </HintTooltip>
          <HintTooltip label="Toggle canvas theme">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Toggle canvas theme"
              onClick={() => setTheme((t) => (t === THEME.LIGHT ? THEME.DARK : THEME.LIGHT))}
            >
              {theme === THEME.LIGHT ? <Moon size={14} /> : <Sun size={14} />}
            </Button>
          </HintTooltip>
          <HintTooltip label={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}>
            <Button
              type="button"
              variant={isFullscreen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-pressed={isFullscreen}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? <Shrink size={13} aria-hidden="true" /> : <Expand size={13} aria-hidden="true" />}
              <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </Button>
          </HintTooltip>
          {window.api?.vault?.openNoteFile && (
            <HintTooltip label="Open .excalidraw file on disk">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => void window.api.vault.openNoteFile(noteId)}
              >
                <ExternalLink size={13} aria-hidden="true" />
                Open
              </Button>
            </HintTooltip>
          )}
        </div>
      </header>

      <div className="vault-excalidraw-canvas">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          initialData={initialData}
          onChange={handleSceneChange}
          onLibraryChange={handleLibraryChange}
          viewModeEnabled={readOnly}
          zenModeEnabled={zenMode}
          gridModeEnabled={gridMode}
          theme={theme}
          langCode={langCode}
          name={baseName}
          UIOptions={{
            canvasActions: {
              loadScene: true,
              saveToActiveFile: true,
              export: { saveFileToDisk: true },
              saveAsImage: true,
              clearCanvas: true,
              changeViewBackgroundColor: true,
              toggleTheme: true
            }
          }}
        >
          <MainMenu>
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.SaveToActiveFile />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.Item onSelect={handleExportJson}>
              Export .excalidraw
            </MainMenu.Item>
            <MainMenu.DefaultItems.SearchMenu />
            <MainMenu.DefaultItems.Help />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.Separator />
            <MainMenu.DefaultItems.ToggleTheme />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
            <MainMenu.ItemCustom>
              <label className="flex items-center justify-between gap-2 px-2 py-1 text-xs">
                <span>Language</span>
                <select
                  value={langCode}
                  onChange={(e) => setLangCode(e.target.value)}
                  className="rounded border border-border bg-transparent px-1 py-0.5 text-xs"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>
            </MainMenu.ItemCustom>
          </MainMenu>

          <WelcomeScreen>
            <WelcomeScreen.Hints.MenuHint />
            <WelcomeScreen.Hints.ToolbarHint />
            <WelcomeScreen.Hints.HelpHint />
            <WelcomeScreen.Center>
              <WelcomeScreen.Center.Heading>
                NoteVault Whiteboard
              </WelcomeScreen.Center.Heading>
              <WelcomeScreen.Center.Menu>
                <WelcomeScreen.Center.MenuItemLoadScene />
                <WelcomeScreen.Center.MenuItemHelp />
              </WelcomeScreen.Center.Menu>
            </WelcomeScreen.Center>
          </WelcomeScreen>

          <Footer>
            <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
              <span>{elementCount} items</span>
            </div>
          </Footer>

          <TTDDialog __fallback />
        </Excalidraw>
      </div>
    </article>
  )
}
