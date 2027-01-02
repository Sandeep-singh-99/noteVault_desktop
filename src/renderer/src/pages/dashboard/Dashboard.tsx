import { createPortal } from 'react-dom'
import { openDocumentWindow, type DocumentWindow } from '@/components/layout/document-window'
import { shortcutFor, usePreferences } from '@/components/desktop-preferences'
import { restoreSession } from './desktop-session'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type JSX, type RefObject } from 'react'
import { toast } from 'sonner'
import type {
  ExternalFilePayload,
  OpenedExternalFolder,
  OsLaunchAction
} from '../../../../preload/index.d'
import {
  isInsideAnyFolder,
  isSamePath,
  partitionNotesOnFolderRemove
} from '../../../../shared/path-utils'
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  Check,
  ChevronRight,
  Database,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Hash,
  List,
  PanelLeftClose,
  Plus,
  KeyRound,
  LibraryBig,
  PenTool,
  Presentation,
  RotateCcw,
  Search,
  Star,
  TableProperties,
  Tags,
  Trash2,
  Workflow,
  X
} from 'lucide-react'
import { AppSidebar } from '@/components/app-sidebar'
import { CommandPalette } from '@/components/dialogs/CommandPalette'
import { HomeDashboard } from '@/components/home/HomeDashboard'
import { StatusBar } from '@/components/layout/StatusBar'
import { Skeleton } from '@/components/ui/skeleton'
import { TitleBar } from '@/components/layout/TitleBar'
import {
  renderFileTypeIcon,
  type FileSortMode,
  type FileTypeFilter
} from '@/components/all-files-view'
import {
  applyTheme,
  getStoredTheme,
  getStoredThemeSchedule,
  msUntilNextScheduleChange,
  resolveTheme,
  type ThemeMode,
  type ThemeSchedule
} from '@/lib/theme'
import {
  createDefaultCodeDataBody,
  type CodeDataKind
} from '@/components/code-data-editor/code-data-defaults'
import { isLegacyWorkbookJson } from '@/components/code-data-editor/csv-helpers'
import {
  createDefaultArchFlowDocument,
  serializeArchFlowDocument
} from '../../../../shared/archflow'
import { SettingsDialog, type SettingsTab } from '@/components/settings-dialog'
import { FolderView } from '@/components/folder-view'
import { ErrorBoundary } from '@/components/error-boundary'
import { validateDocumentBody } from '@/lib/safe-parse'
import { VaultSearchIndex } from './search-index'

const TrashView = lazy(() =>
  import('@/components/trash-view').then((m) => ({ default: m.TrashView }))
)

const CodeDataDocument = lazy(() =>
  import('@/components/code-data-editor/code-data-document').then((m) => ({
    default: m.CodeDataDocument
  }))
)
const CsvDocument = lazy(() =>
  import('@/components/code-data-editor/csv-document').then((m) => ({
    default: m.CsvDocument
  }))
)
const DocxDocument = lazy(() =>
  import('@/components/docx-editor/docx-document').then((m) => ({
    default: m.DocxDocument
  }))
)
const MdxDocument = lazy(() =>
  import('@/components/mdx-editor/mdx-document').then((m) => ({
    default: m.MdxDocument
  }))
)
const ExcalidrawDocument = lazy(() =>
  import('@/components/excalidraw-editor/excalidraw-document').then((m) => ({
    default: m.ExcalidrawDocument
  }))
)
const ArchFlowDocument = lazy(() =>
  import('@/components/archflow-viewer/archflow-document').then((m) => ({
    default: m.ArchFlowDocument
  }))
)
const PptxDocument = lazy(() =>
  import('@/components/pptx-editor/pptx-document').then((m) => ({
    default: m.PptxDocument
  }))
)
const XlsxDocument = lazy(() =>
  import('@/components/xlsx-editor/xlsx-document').then((m) => ({
    default: m.XlsxDocument
  }))
)
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SidebarGroupAction, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import {
  folderColors,
  externalDocxReopen,
  folders,
  foldersStorageKey,
  inView,
  library,
  loadFolders,
  loadNotes,
  loadTags,
  mdxFileName,
  purgeExpiredTrash,
  storageKey,
  tagsStorageKey,
  trashDaysLeft,
  currentTimestamp,
  hasTag,
  isTagViewId,
  normalizeTag,
  tagFromView,
  tagView,
  type FolderColor,
  type Folder as NoteFolder,
  type Note,
  type NoteFileExt,
  type View
} from './notes'

const dateShort = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})
const dateLong = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  day: 'numeric',
  year: 'numeric'
})

const noteName = (note: Note): string => note.title.trim() || 'Untitled note'
const folderColorNames = Object.keys(folderColors) as FolderColor[]

function renderNoteTypeIcon(fileName?: string): JSX.Element {
  return renderFileTypeIcon(fileName ?? '', 15)
}

const NEW_FILE_TYPES: Array<{
  ext: NoteFileExt
  label: string
  hint: string
  icon: typeof FileText
}> = [
  { ext: '.mdx', label: 'Markdown', hint: 'Notes & MDX', icon: FileText },
  { ext: '.docx', label: 'Word Doc', hint: 'Rich document', icon: FileText },
  { ext: '.pptx', label: 'Slides', hint: 'Presentation', icon: Presentation },
  { ext: '.xlsx', label: 'Spreadsheet', hint: 'Sheets & formulas', icon: FileSpreadsheet },
  { ext: '.excalidraw', label: 'Whiteboard', hint: 'Freehand canvas', icon: PenTool },
  { ext: '.archflow', label: 'ArchFlow', hint: 'Read-only DB schema', icon: Workflow },
  { ext: '.json', label: 'JSON', hint: 'Tree & table', icon: FileJson },
  { ext: '.yaml', label: 'YAML', hint: 'Config & tree', icon: FileCode2 },
  { ext: '.sql', label: 'SQL Query', hint: 'Run SQLite', icon: Database },
  { ext: '.csv', label: 'CSV Table', hint: 'Tabular data', icon: TableProperties },
  { ext: '.env', label: 'Env Config', hint: 'Masked secrets', icon: KeyRound }
]

type FolderDialog =
  | { mode: 'create'; parent?: NoteFolder }
  | { mode: 'rename' | 'delete'; folder: NoteFolder }
  | { mode: 'file'; folder?: NoteFolder }
  | { mode: 'rename-file'; note: Note }

function DocumentHeading({
  note,
  titleInput,
  onUpdate,
  onNavigate
}: {
  note: Note
  titleInput: RefObject<HTMLTextAreaElement | null>
  onUpdate: (id: string, changes: Partial<Note>) => void
  onNavigate: (view: View) => void
}): JSX.Element {
  return (
    <>
      <time dateTime={new Date(note.updatedAt).toISOString()}>
        {dateLong.format(note.updatedAt)}
      </time>
      {note.fileName ? (
        <h1 className="vault-mdx-filename">{note.fileName}</h1>
      ) : (
        <textarea
          className="vault-document-title"
          rows={1}
          ref={titleInput}
          aria-label="Note title"
          placeholder="Untitled note"
          value={note.title}
          readOnly={note.trashed}
          onChange={(event) =>
            onUpdate(note.id, {
              title: event.target.value.replace(/\n/g, ' '),
              updatedAt: Date.now()
            })
          }
        />
      )}
      {note.tags.length > 0 && (
        <div className="vault-tags">
          {note.tags.map((tag) => (
            <button type="button" key={tag} onClick={() => onNavigate(tagView(tag))}>
              <Hash size={12} />
              {tag}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default function Dashboard(): JSX.Element {
  const hasDiskVault = !!window.api?.vault
  const [notes, setNotes] = useState<Note[]>(() => (hasDiskVault ? [] : loadNotes()))
  const [customFolders, setCustomFolders] = useState<NoteFolder[]>(() =>
    hasDiskVault ? [] : loadFolders()
  )
  const [customTags, setCustomTags] = useState<string[]>(() => (hasDiskVault ? [] : loadTags()))
  const [folderDialog, setFolderDialog] = useState<FolderDialog | null>(null)
  const [folderColor, setFolderColor] = useState<FolderColor>('Lavender')
  const [newFileExt, setNewFileExt] = useState<NoteFileExt>('.mdx')
  const [folderError, setFolderError] = useState('')
  const [view, setView] = useState<View>('all')
  const [rawViewIds, setRawViewIds] = useState<Set<string>>(() => new Set())
  const [listPanelHidden, setListPanelHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('notevault.list-panel.hidden') === 'true'
    } catch {
      return false
    }
  })
  const toggleListPanel = (): void => {
    setListPanelHidden((prev) => {
      const next = !prev
      try {
        localStorage.setItem('notevault.list-panel.hidden', String(next))
      } catch {
        // Ignore storage errors.
      }
      return next
    })
  }
  const [selectedId, setSelectedId] = useState<string>()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<FileTypeFilter>('all')
  const [sort, setSort] = useState<FileSortMode>('updated')
  const [openTabIds, setOpenTabIds] = useState<string[]>([])
  const [activeTabId, setActiveTabId] = useState<string | 'home'>('home')
  const [closedTabIds, setClosedTabIds] = useState<string[]>([])
  const [dirtyTabIds, setDirtyTabIds] = useState<Set<string>>(() => new Set())
  const { keys } = usePreferences()
  const [mode, setMode] = useState<'normal' | 'focus' | 'zen'>('normal')
  const [pins, setPins] = useState<string[]>([])
  const [folderPins, setFolderPins] = useState<string[]>([])
  const [icons, setIcons] = useState<Record<string, string>>({})
  const [windows, setWindows] = useState<DocumentWindow[]>([])
  const windowMap = useRef(new Map<string, DocumentWindow>())
  const restoredDetachedRef = useRef(false)
  const [sessionKey, setSessionKey] = useState('')
  const [zoom, setZoom] = useState(100)
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme())
  const [themeSchedule, setThemeSchedule] = useState<ThemeSchedule>(() => getStoredThemeSchedule())
  const [resolvedTheme, setResolvedTheme] = useState(() =>
    resolveTheme(theme, themeSchedule)
  )
  useEffect(() => {
    const refresh = (): void => {
      applyTheme(theme, themeSchedule)
      setResolvedTheme(resolveTheme(theme, themeSchedule))
    }
    refresh()
    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)')
      media.addEventListener('change', refresh)
      return () => media.removeEventListener('change', refresh)
    }
    if (theme !== 'scheduled') return
    let timer: number | undefined
    const scheduleNext = (): void => {
      if (timer !== undefined) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        refresh()
        scheduleNext()
      }, msUntilNextScheduleChange(themeSchedule))
    }
    const onWake = (): void => {
      if (document.visibilityState === 'hidden') return
      refresh()
      scheduleNext()
    }
    scheduleNext()
    window.addEventListener('focus', onWake)
    document.addEventListener('visibilitychange', onWake)
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('focus', onWake)
      document.removeEventListener('visibilitychange', onWake)
    }
  }, [theme, themeSchedule])
  const [commandOpen, setCommandOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab | undefined>(undefined)
  const [vaultName, setVaultName] = useState('Personal Vault')
  const [vaultPath, setVaultPath] = useState('')
  const [openedFolders, setOpenedFolders] = useState<OpenedExternalFolder[]>([])
  const [externalNotes, setExternalNotes] = useState<Note[]>([])
  const [saveError, setSaveError] = useState(false)
  const [vaultLoadError, setVaultLoadError] = useState('')
  const [externalSaveStatus, setExternalSaveStatus] = useState<
    Record<string, 'pending' | 'saved' | 'failed'>
  >({})
  const searchInput = useRef<HTMLInputElement>(null)
  const noteListRef = useRef<HTMLUListElement>(null)
  const titleInput = useRef<HTMLTextAreaElement>(null)
  const focusNewNote = useRef(false)
  const diskSaveTimer = useRef<number | null>(null)
  const activeVaultPath = useRef('')
  const diskSaveInFlight = useRef<Promise<boolean> | null>(null)
  const diskSaveFailed = useRef(false)
  const dirtyNoteIdRef = useRef<string | null>(null)
  const fullSaveRequiredRef = useRef(false)
  const drawingSaveRef = useRef<(() => void) | null>(null)
  const externalSaveRequests = useRef(new Map<string, symbol>())
  const externalSaveStatusRef = useRef(externalSaveStatus)
  useEffect(() => {
    externalSaveStatusRef.current = externalSaveStatus
  }, [externalSaveStatus])
  const externalNotesRef = useRef(externalNotes)
  useEffect(() => {
    externalNotesRef.current = externalNotes
  }, [externalNotes])
  const latestVaultRef = useRef({ notes, folders: customFolders, tags: customTags, vaultName })
  useEffect(() => {
    latestVaultRef.current = { notes, folders: customFolders, tags: customTags, vaultName }
  }, [notes, customFolders, customTags, vaultName])
  const allTabNotes = useMemo(() => [...externalNotes, ...notes], [externalNotes, notes])
  const { isMobile, setOpenMobile, toggleSidebar } = useSidebar()

  const restoreDesktop = useCallback((path: string, files: Note[], dirs: NoteFolder[]) => {
    const key = 'notevault.session:' + path
    let raw: string | null = null
    try {
      raw = localStorage.getItem(key)
    } catch {
      /* Storage unavailable. */
    }
    const saved = restoreSession(raw, files, dirs)
    setOpenTabIds(saved.tabs)
    setActiveTabId(saved.active)
    setClosedTabIds(saved.closed)
    setPins(saved.pins)
    setFolderPins(saved.folders)
    setIcons(saved.icons)
    setSessionKey(key)

    if (!restoredDetachedRef.current && window.api?.window?.getDetachedWindows) {
      restoredDetachedRef.current = true
      const validIds = new Set(files.filter((file) => !file.trashed).map((file) => file.id))
      void window.api.window
        .getDetachedWindows()
        .then((ids) => {
          const toOpen = ids.filter((id) => validIds.has(id) && !windowMap.current.has(id))
          if (toOpen.length === 0) return
          const opened: string[] = []
          for (const id of toOpen) {
            const win = openDocumentWindow(id, () => {
              if (!windowMap.current.delete(id)) return
              setWindows([...windowMap.current.values()])
            })
            if (!win) continue
            windowMap.current.set(id, win)
            opened.push(id)
          }
          if (opened.length === 0) return
          setWindows([...windowMap.current.values()])
          setOpenTabIds((prev) => [...prev, ...opened.filter((id) => !prev.includes(id))])
          setActiveTabId((prev) =>
            opened.includes(prev)
              ? (saved.tabs.find((tab) => !windowMap.current.has(tab)) ?? 'home')
              : prev
          )
        })
        .catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (!sessionKey) return
    try {
      localStorage.setItem(
        sessionKey,
        JSON.stringify({
          tabs: openTabIds,
          active: activeTabId,
          closed: closedTabIds,
          pins,
          folders: folderPins,
          icons
        })
      )
    } catch {
      /* Keep the current session usable even if storage is full. */
    }
  }, [sessionKey, openTabIds, activeTabId, closedTabIds, pins, folderPins, icons])

  useEffect(() => {
    if (activeTabId === 'home') setMode('normal')
  }, [activeTabId])

  useEffect(() => {
    for (const win of windows) {
      const note = allTabNotes.find((item) => item.id === win.id && !item.trashed)
      if (!note) win.child.close()
      else if (!win.child.closed)
        win.child.document.title = (note.fileName || note.title || 'Untitled') + ' — NoteVault'
    }
  }, [allTabNotes, windows])

  const folderDialogOpen = folderDialog !== null
  const activeCustomFolders = customFolders.filter((folder) => !folder.trashed)
  const trashedFolders = useMemo(
    () => customFolders.filter((folder) => folder.trashed),
    [customFolders]
  )
  const folderOptions = [...folders, ...activeCustomFolders]
  const isTagView = isTagViewId(view)
  const activeTag = isTagView ? normalizeTag(tagFromView(view)) : undefined
  const isFolderView = !isTagView && folderOptions.some(({ id }) => id === view)
  const activeTabNote = allTabNotes.find((note) => note.id === activeTabId && !note.trashed)
  const editorOpen = !!activeTabNote
  const editorVisible =
    view !== 'trash' && (editorOpen || (view !== 'all' && (!isMobile || isFolderView)))
  const sectionName = activeTag
    ? `#${activeTag}`
    : ([...library, ...folderOptions].find(({ id }) => id === view)?.title ?? `#${view}`)
  const term = query.trim().toLowerCase()
  const folderTitleMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const f of folderOptions) map.set(f.id, f.title)
    return map
  }, [folderOptions])
  const searchIndexRef = useRef<VaultSearchIndex | null>(null)
  if (!searchIndexRef.current) searchIndexRef.current = new VaultSearchIndex()
  const matchedSearchIds = useMemo(() => {
    if (!term || view === 'trash') return null
    const index = searchIndexRef.current
    if (!index) return null
    index.sync(notes, folderTitleMap)
    return index.matchIds(term)
  }, [notes, folderTitleMap, term, view])
  // Trash handles its own search and ordering.
  const visibleNotes = (view === 'trash' ? [] : notes)
    .filter((note) => inView(note, view))
    .filter((note) => {
      if (typeFilter === 'all') return true
      const lower = note.fileName?.toLowerCase() ?? ''
      if (typeFilter === 'notes') return !lower || lower.endsWith('.md') || lower.endsWith('.mdx')
      if (typeFilter === 'office') return lower.endsWith('.docx') || lower.endsWith('.pptx') || lower.endsWith('.xlsx')
      if (typeFilter === 'draw') return lower.endsWith('.excalidraw')
      if (typeFilter === 'archflow') return lower.endsWith('.archflow')
      return (
        lower.endsWith('.json') ||
        lower.endsWith('.yaml') ||
        lower.endsWith('.yml') ||
        lower.endsWith('.sql') ||
        lower.endsWith('.csv')
      )
    })
    .filter((note) => {
      if (!term) return true
      return matchedSearchIds ? matchedSearchIds.has(note.id) : false
    })
    .sort((a, b) =>
      sort === 'title' && view !== 'recent'
        ? noteName(a).localeCompare(noteName(b))
        : b.updatedAt - a.updatedAt
    )
  const selected =
    activeTabNote ??
    (isFolderView ? undefined : (visibleNotes.find(({ id }) => id === selectedId) ?? visibleNotes[0]))
  const showingHome = view === 'all' && !editorOpen
  const activeFolderOption = isFolderView
    ? folderOptions.find(({ id }) => id === view)
    : undefined
  const activeCustomFolder = activeFolderOption
    ? activeCustomFolders.find(({ id }) => id === activeFolderOption.id)
    : undefined
  const showingFolder = !!activeFolderOption && !editorOpen
  const externalStatus = editorVisible && selected?.externalPath
    ? externalSaveStatus[selected.externalPath]
    : undefined
  const flushDiskSave = useCallback((sourcePath = activeVaultPath.current): Promise<boolean> => {
    if (!window.api?.vault || !sourcePath || sourcePath !== activeVaultPath.current) {
      return Promise.resolve(false)
    }
    if (diskSaveTimer.current !== null) {
      window.clearTimeout(diskSaveTimer.current)
      diskSaveTimer.current = null
    }
    const singleNoteId = !fullSaveRequiredRef.current ? dirtyNoteIdRef.current : null
    const singleNote = singleNoteId
      ? latestVaultRef.current.notes.find((n) => n.id === singleNoteId)
      : undefined
    dirtyNoteIdRef.current = null
    fullSaveRequiredRef.current = false
    const savePromise =
      singleNote && window.api.vault.saveNote
        ? window.api.vault.saveNote({
            vaultPath: sourcePath,
            note: singleNote,
            folders: latestVaultRef.current.folders,
            vaultName: latestVaultRef.current.vaultName
          })
        : window.api.vault.save({ ...latestVaultRef.current, vaultPath: sourcePath })
    const request = savePromise
      .then((result) => result.ok)
      .catch(() => false)
      .then((ok) => {
        if (diskSaveInFlight.current === request) {
          diskSaveInFlight.current = null
          diskSaveFailed.current = !ok
          setSaveError(!ok)
          if (ok && diskSaveTimer.current === null) setDirtyTabIds(new Set())
        }
        return ok
      })
    diskSaveInFlight.current = request
    return request
  }, [])

  const scheduleDiskSave = useCallback(
    (
      nextNotes: Note[],
      nextFolders: NoteFolder[],
      nextTags: string[],
      nextVaultName: string,
      immediate = false
    ): void => {
      latestVaultRef.current = {
        notes: nextNotes,
        folders: nextFolders,
        tags: nextTags,
        vaultName: nextVaultName
      }
      const sourcePath = activeVaultPath.current
      if (!window.api?.vault || !sourcePath) return
      if (diskSaveTimer.current !== null) window.clearTimeout(diskSaveTimer.current)
      if (immediate) {
        void flushDiskSave(sourcePath)
        return
      }
      diskSaveTimer.current = window.setTimeout(() => void flushDiskSave(sourcePath), 800)
    },
    [flushDiskSave]
  )

  const saveNotes = useCallback(
    (nextNotes: Note[], immediate = false, singleNoteId?: string): void => {
      if (singleNoteId && !fullSaveRequiredRef.current) {
        if (dirtyNoteIdRef.current && dirtyNoteIdRef.current !== singleNoteId) {
          fullSaveRequiredRef.current = true
        } else {
          dirtyNoteIdRef.current = singleNoteId
        }
      } else {
        fullSaveRequiredRef.current = true
      }
      latestVaultRef.current = { ...latestVaultRef.current, notes: nextNotes }
      setNotes(nextNotes)
      if (!window.api?.vault) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(nextNotes))
          setSaveError(false)
          setDirtyTabIds((prev) => (prev.size === 0 ? prev : new Set()))
        } catch {
          setSaveError(true)
        }
        return
      }
      scheduleDiskSave(
        nextNotes,
        latestVaultRef.current.folders,
        latestVaultRef.current.tags,
        latestVaultRef.current.vaultName,
        immediate
      )
    },
    [scheduleDiskSave]
  )

  useEffect(() => {
    if (focusNewNote.current && titleInput.current) {
      titleInput.current.focus()
      focusNewNote.current = false
    }
  }, [selected?.id])

  function navigate(nextView: View): void {
    setTypeFilter('all')
    setView(nextView)
    setActiveTabId('home')
    setSelectedId(undefined)
    setQuery('')
    setOpenMobile(false)
  }

  function openFolderDialog(dialog: FolderDialog | null): void {
    if (dialog?.mode === 'create') {
      setFolderColor(folderColorNames[customFolders.length % folderColorNames.length])
    } else if (dialog?.mode === 'rename') {
      setFolderColor(dialog.folder.color)
    }
    setFolderError('')
    setFolderDialog(dialog)
  }

  function saveFolders(nextFolders: NoteFolder[], immediate = false): boolean {
    latestVaultRef.current = { ...latestVaultRef.current, folders: nextFolders }
    if (!window.api?.vault) {
      try {
        localStorage.setItem(foldersStorageKey, JSON.stringify(nextFolders))
      } catch {
        setFolderError('Could not save the change. Try again.')
        return false
      }
    }
    setCustomFolders(nextFolders)
    setFolderDialog(null)
    scheduleDiskSave(
      latestVaultRef.current.notes,
      nextFolders,
      latestVaultRef.current.tags,
      latestVaultRef.current.vaultName,
      immediate
    )
    return true
  }

  function saveFolder(title: string, color: FolderColor, dialog: FolderDialog | null): void {
    const existingFolder = dialog?.mode === 'rename' ? dialog.folder : undefined
    const name = title.trim()
    if (!name) {
      setFolderError('Enter a folder name.')
      return
    }
    if (
      folderOptions.some(
        (folder) =>
          folder.id !== existingFolder?.id && folder.title.toLowerCase() === name.toLowerCase()
      )
    ) {
      setFolderError('A folder with this name already exists.')
      return
    }

    if (existingFolder) {
      saveFolders(
        customFolders.map((folder) =>
          folder.id === existingFolder.id ? { ...folder, title: name, color } : folder
        )
      )
      return
    }

    const parentId = dialog?.mode === 'create' ? dialog.parent?.id : undefined
    saveFolders([
      ...customFolders,
      { id: `folder:${crypto.randomUUID()}`, title: name, color, parentId }
    ])
  }

  function collectFolderSubtree(
    rootId: NoteFolder['id'],
    list: NoteFolder[]
  ): Set<NoteFolder['id']> {
    const ids = new Set<NoteFolder['id']>([rootId])
    let added = true
    while (added) {
      added = false
      for (const item of list) {
        if (item.parentId && ids.has(item.parentId) && !ids.has(item.id)) {
          ids.add(item.id)
          added = true
        }
      }
    }
    return ids
  }

  function deleteFolder(folder: NoteFolder): void {
    const now = currentTimestamp()
    const subtreeIds = collectFolderSubtree(folder.id, customFolders)
    const nextFolders = customFolders.map((item) =>
      subtreeIds.has(item.id) ? { ...item, trashed: true, trashedAt: item.trashedAt ?? now } : item
    )
    const nextNotes = notes.map((note) =>
      note.folder && subtreeIds.has(note.folder) && !note.trashed
        ? { ...note, trashed: true, trashedAt: now }
        : note
    )
    if (saveFolders(nextFolders)) {
      saveNotes(nextNotes)
      if (subtreeIds.has(view as NoteFolder['id'])) {
        navigate('all')
      }
    }
  }

  function restoreFolder(folder: NoteFolder): void {
    const subtreeIds = collectFolderSubtree(folder.id, customFolders)
    const parentIsActive =
      !folder.parentId ||
      !folder.parentId.startsWith('folder:') ||
      customFolders.some((item) => item.id === folder.parentId && !item.trashed)
    const nextFolders = customFolders.map((item) => {
      if (!subtreeIds.has(item.id)) return item
      return {
        ...item,
        parentId: item.id === folder.id && !parentIsActive ? undefined : item.parentId,
        trashed: false,
        trashedAt: undefined
      }
    })
    const nextNotes = notes.map((note) =>
      note.folder && subtreeIds.has(note.folder) && note.trashed
        ? { ...note, trashed: false, trashedAt: undefined }
        : note
    )
    if (saveFolders(nextFolders, true)) {
      saveNotes(nextNotes, true)
    }
  }

  function permanentlyDeleteFolder(folder: NoteFolder): void {
    const subtreeIds = collectFolderSubtree(folder.id, customFolders)
    const nextFolders = customFolders.filter((item) => !subtreeIds.has(item.id))
    const nextNotes = notes.filter((note) => !(note.folder && subtreeIds.has(note.folder)))
    if (saveFolders(nextFolders, true)) {
      saveNotes(nextNotes, true)
    }
  }

  function restoreNote(note: Note): void {
    if (note.folder && note.folder.startsWith('folder:')) {
      const folderIsTrashed = customFolders.some(
        (folder) => folder.id === note.folder && folder.trashed
      )
      if (folderIsTrashed) {
        const nextFolders = customFolders.map((folder) =>
          folder.id === note.folder
            ? { ...folder, trashed: false, trashedAt: undefined, parentId: undefined }
            : folder
        )
        saveFolders(nextFolders, true)
      }
    }
    saveNotes(
      notes.map((item) =>
        item.id === note.id ? { ...item, trashed: false, trashedAt: undefined } : item
      ),
      true
    )
  }

  function permanentlyDeleteNote(noteId: string): void {
    saveNotes(
      notes.filter((note) => note.id !== noteId),
      true
    )
  }

  function emptyTrash(): void {
    const nextFolders = customFolders.filter((folder) => !folder.trashed)
    const nextNotes = notes.filter((note) => !note.trashed)
    if (saveFolders(nextFolders, true)) {
      saveNotes(nextNotes, true)
    }
  }

  const openNoteInTab = useCallback(
    (note: Note, keepView = false): void => {
      const detached = windowMap.current.get(note.id)
      if (detached && !detached.child.closed) {
        detached.child.focus()
        return
      }
      if (!keepView) setView(note.folder ?? 'all')
      else setView((current) => inView(note, current) ? current : 'all')
      if (!keepView) setTypeFilter('all')
      setQuery('')
      setOpenTabIds((prev) => (prev.includes(note.id) ? prev : [...prev, note.id]))
      setClosedTabIds((prev) => prev.filter((id) => id !== note.id))
      setActiveTabId(note.id)
      setSelectedId(note.id)
      setOpenMobile(false)
    },
    [setOpenMobile]
  )

  const selectTab = useCallback((id: string): void => {
    const detached = windowMap.current.get(id)
    if (detached && !detached.child.closed) {
      detached.child.focus()
      return
    }
    setView('all')
    setQuery('')
    setTypeFilter('all')
    setActiveTabId(id)
    setSelectedId(id === 'home' ? undefined : id)
  }, [])

  const closeTab = useCallback(
    (noteId: string): void => {
      const idx = openTabIds.indexOf(noteId)
      if (idx === -1) return
      setPins((prev) => prev.filter((id) => id !== noteId))
      const next = openTabIds.filter((id) => id !== noteId)
      setOpenTabIds(next)
      if (activeTabId === noteId) {
        const available = (id: string): boolean => !windowMap.current.has(id)
        selectTab(next.slice(idx).find(available) ?? next.slice(0, idx).reverse().find(available) ?? 'home')
      }
      setClosedTabIds((prev) => [noteId, ...prev.filter((id) => id !== noteId)].slice(0, 15))
    },
    [activeTabId, openTabIds, selectTab]
  )

  function closeUnpinned(keepId = 'home'): void {
    const removed = openTabIds.filter(
      (id) => id !== keepId && !pins.includes(id) && !windowMap.current.has(id)
    )
    setClosedTabIds((prev) =>
      [...removed, ...prev.filter((id) => !removed.includes(id))].slice(0, 15)
    )
    setOpenTabIds(openTabIds.filter((id) => !removed.includes(id)))
    selectTab(keepId)
  }

  function detach(id: string): void {
    if (windowMap.current.has(id)) return
    if (id === activeTabId) drawingSaveRef.current?.()
    const win = openDocumentWindow(id, () => {
      if (!windowMap.current.delete(id)) return
      setWindows([...windowMap.current.values()])
    })
    if (!win) {
      toast.error('Could not open a document window')
      return
    }
    windowMap.current.set(id, win)
    setWindows([...windowMap.current.values()])
    if (activeTabId === id) {
      const other = openTabIds.find((tab) => !windowMap.current.has(tab))
      selectTab(other ?? 'home')
    }
  }

  function dock(id?: string): void {
    const targets = windows.filter((win) => !id || win.id === id)
    if (!targets.length) return
    for (const win of targets) {
      win.drawing.current?.()
      windowMap.current.delete(win.id)
      win.child.close()
    }
    setWindows([...windowMap.current.values()])
    selectTab(targets[0].id)
    window.focus()
  }

  useEffect(() => {
    const cleanup = windows.map((win) => {
      const handle = (event: KeyboardEvent): void => {
        if (!event.defaultPrevented && !event.repeat && shortcutFor(event) === keys['Detach tab']) {
          event.preventDefault()
          dock(win.id)
        }
      }
      win.child.addEventListener('keydown', handle)
      return () => win.child.removeEventListener('keydown', handle)
    })
    return () => cleanup.forEach((remove) => remove())
  })

  function togglePin(id: string): void {
    const next = pins.includes(id) ? pins.filter((item) => item !== id) : [...pins, id]
    setPins(next)
    setOpenTabIds([...next, ...openTabIds.filter((item) => !next.includes(item))])
  }

  const closedTabs = closedTabIds
    .map((id) => allTabNotes.find((note) => note.id === id && !note.trashed))
    .filter((note): note is Note => !!note)
  const reopenClosedTab = (): void => {
    if (closedTabs[0]) openNoteInTab(closedTabs[0], true)
  }

  const reorderTabs = useCallback(
    (fromId: string, toId: string): void => {
      if (pins.includes(fromId) !== pins.includes(toId)) return
      const reorder = (prev: string[]): string[] => {
        const fromIdx = prev.indexOf(fromId)
        const toIdx = prev.indexOf(toId)
        if (fromIdx === -1 || toIdx === -1) return prev
        const next = [...prev]
        const [moved] = next.splice(fromIdx, 1)
        next.splice(toIdx, 0, moved)
        return next
      }
      setOpenTabIds(reorder)
      if (pins.includes(fromId)) setPins(reorder)
    },
    [pins]
  )

  function openFolderNote(note: Note): void {
    openNoteInTab(note)
  }

  async function createFile(
    value: string,
    folder?: NoteFolder,
    defaultExt: NoteFileExt = '.mdx'
  ): Promise<void> {
    const fileName = mdxFileName(value, defaultExt)
    if (!fileName) {
      setFolderError('Enter a file name without path separators or reserved filename characters.')
      return
    }
    const targetFolderId = folder?.id ?? null
    if (
      notes.some(
        (note) =>
          !note.trashed &&
          note.folder === targetFolderId &&
          note.fileName?.toLowerCase() === fileName.toLowerCase()
      )
    ) {
      setFolderError(
        folder
          ? 'A file with this name already exists in this folder.'
          : 'A file with this name already exists.'
      )
      return
    }
    const lowerNew = fileName.toLowerCase()
    const isPresentation = lowerNew.endsWith('.pptx')
    const isSpreadsheet = lowerNew.endsWith('.xlsx')
    const isWordDoc = lowerNew.endsWith('.docx')
    const isDrawing = lowerNew.endsWith('.excalidraw')
    const isArchFlowFile = lowerNew.endsWith('.archflow')
    const isCsvFile = lowerNew.endsWith('.csv')
    const newCodeKind: CodeDataKind | null = lowerNew.endsWith('.json')
      ? 'json'
      : lowerNew.endsWith('.yaml') || lowerNew.endsWith('.yml')
        ? 'yaml'
        : lowerNew.endsWith('.sql')
          ? 'sql'
          : lowerNew.endsWith('.env')
            ? 'env'
            : null
    const body = isPresentation
      ? await import('@/components/pptx-editor/pptx-deck').then((m) =>
          m.serializePptxDeck(m.createDefaultPptxDeck(fileName))
        )
      : isSpreadsheet
        ? await import('@/components/xlsx-editor/xlsx-workbook').then((m) =>
            m.serializeWorkbook(m.createDefaultWorkbook())
          )
        : isWordDoc
          ? JSON.stringify({
              version: 1,
              html: '<p></p>',
              pageSetup: { orientation: 'portrait', paperSize: 'A4', showPageNumbers: true }
            })
          : isDrawing
            ? JSON.stringify({
                type: 'excalidraw',
                version: 2,
                source: 'notevault',
                elements: [],
                appState: { viewBackgroundColor: '#ffffff' }
              })
            : isArchFlowFile
              ? serializeArchFlowDocument(createDefaultArchFlowDocument(fileName))
              : isCsvFile
              ? ''
              : newCodeKind
                ? createDefaultCodeDataBody(newCodeKind, fileName)
                : ''
    const now = currentTimestamp()
    const note: Note = {
      id: crypto.randomUUID(),
      title: fileName,
      fileName,
      body,
      folder: targetFolderId,
      tags: [],
      createdAt: now,
      updatedAt: now
    }
    saveNotes([note, ...latestVaultRef.current.notes])
    openFolderNote(note)
    setFolderDialog(null)
  }

  function renameFile(value: string, note: Note): void {
    if (note.fileName) {
      const lower = note.fileName.toLowerCase()
      const defaultExt = lower.endsWith('.pptx')
        ? '.pptx'
        : lower.endsWith('.xlsx')
          ? '.xlsx'
          : lower.endsWith('.docx')
            ? '.docx'
            : lower.endsWith('.archflow')
              ? '.archflow'
              : lower.endsWith('.excalidraw')
            ? '.excalidraw'
            : lower.endsWith('.json')
              ? '.json'
              : lower.endsWith('.yaml')
                ? '.yaml'
                : lower.endsWith('.yml')
                  ? '.yml'
                  : lower.endsWith('.sql')
                    ? '.sql'
                    : lower.endsWith('.csv')
                      ? '.csv'
                      : lower.endsWith('.env')
                        ? '.env'
                        : '.mdx'
      const nextFileName = mdxFileName(value, defaultExt)
      if (!nextFileName) {
        setFolderError('Enter a file name without path separators or reserved filename characters.')
        return
      }
      if (
        notes.some(
          (item) =>
            !item.trashed &&
            item.id !== note.id &&
            item.folder === note.folder &&
            item.fileName?.toLowerCase() === nextFileName.toLowerCase()
        )
      ) {
        setFolderError('A file with this name already exists in this folder.')
        return
      }
      saveNotes(
        notes.map((item) =>
          item.id === note.id
            ? { ...item, title: nextFileName, fileName: nextFileName, updatedAt: currentTimestamp() }
            : item
        )
      )
      setFolderDialog(null)
      return
    }

    const name = value.trim()
    if (!name) {
      setFolderError('Enter a file name.')
      return
    }
    saveNotes(
      notes.map((item) =>
        item.id === note.id ? { ...item, title: name, updatedAt: currentTimestamp() } : item
      )
    )
    setFolderDialog(null)
  }

  const allTags = Array.from(
    new Set(
      [...customTags, ...notes.flatMap((n) => n.tags)]
        .map(normalizeTag)
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b))

  const createNote = useCallback((): void => {
    const folder = isTagViewId(view)
      ? undefined
      : [...folders, ...customFolders].find(({ id }) => id === view)
    const activeTagName = isTagViewId(view) ? normalizeTag(tagFromView(view)) : ''
    const hasActiveTag = activeTagName.length > 0 && allTags.includes(activeTagName)
    const now = Date.now()
    const note: Note = {
      id: crypto.randomUUID(),
      title: '',
      body: '',
      createdAt: now,
      updatedAt: now,
      folder: folder?.id ?? null,
      tags: hasActiveTag ? [activeTagName] : [],
      favorite: view === 'favorites'
    }
    if (view === 'trash') setView('all')
    saveNotes([note, ...notes])
    focusNewNote.current = true
    openNoteInTab(note, true)
  }, [view, notes, customFolders, allTags, saveNotes, openNoteInTab])

  const openSettings = useCallback(
    (tab?: SettingsTab): void => {
      setOpenMobile(false)
      setSettingsTab(tab)
      setSettingsOpen(true)
    },
    [setOpenMobile]
  )

  const toggleThemeMode = useCallback((): void => {
    const next: ThemeMode = resolvedTheme === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }, [resolvedTheme])

  function toggleMode(next: 'focus' | 'zen'): void {
    if (editorOpen) setMode((prev) => prev === next ? 'normal' : next)
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (folderDialogOpen || settingsOpen || commandOpen || event.defaultPrevented) return
      if (event.key === 'Escape' && mode !== 'normal') {
        setMode('normal')
        return
      }
      const key = shortcutFor(event)
      if (!key) return
      const cycle = ['home', ...openTabIds.filter((id) => !windowMap.current.has(id))]
      switch (key) {
        case keys['Next tab']:
        case keys['Previous tab']: {
          const step = key === keys['Next tab'] ? 1 : -1
          selectTab(cycle[(cycle.indexOf(activeTabId) + step + cycle.length) % cycle.length])
          break
        }
        case keys['New note']:
          if (!event.repeat) createNote()
          break
        case keys.Search:
          setCommandOpen(true)
          break
        case keys['Detach tab']:
          if (editorOpen && !event.repeat) detach(activeTabId)
          break
        case keys['Close tab']:
          if (!editorOpen) return
          closeTab(activeTabId)
          break
        case keys['Open file']:
          void openExternalFileFromDialog()
          break
        case keys['Open folder']:
          if (!event.repeat) void openExternalFolder()
          break
        case keys.Settings:
          openSettings()
          break
        case keys.Sidebar:
          toggleSidebar()
          break
        case keys['Reopen closed tab']:
          reopenClosedTab()
          break
        case keys['Focus mode']:
          toggleMode('focus')
          break
        case keys['Distraction-free mode']:
          toggleMode('zen')
          break
        default: return
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  function saveTagsList(next: string[]): void {
    latestVaultRef.current = { ...latestVaultRef.current, tags: next }
    setCustomTags(next)
    if (!window.api?.vault) {
      try {
        localStorage.setItem(tagsStorageKey, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return
    }
    scheduleDiskSave(
      latestVaultRef.current.notes,
      latestVaultRef.current.folders,
      next,
      latestVaultRef.current.vaultName
    )
  }

  function createTag(raw: string, attachToNoteId?: string): void {
    const clean = normalizeTag(raw)
    if (!clean) return
    if (!allTags.includes(clean)) {
      saveTagsList([...allTags, clean])
    }
    if (attachToNoteId) {
      const target = latestVaultRef.current.notes.find((n) => n.id === attachToNoteId)
      if (target && !hasTag(target.tags, clean)) {
        updateNote(attachToNoteId, { tags: [...target.tags, clean] })
      }
    }
  }

  function deleteTag(tag: string): void {
    const key = normalizeTag(tag)
    if (!key) return
    const { notes: currentNotes } = latestVaultRef.current
    saveTagsList(allTags.filter((t) => normalizeTag(t) !== key))
    saveNotes(
      currentNotes.map((n) =>
        hasTag(n.tags, key) ? { ...n, tags: n.tags.filter((t) => normalizeTag(t) !== key) } : n
      )
    )
    if (isTagViewId(view) && normalizeTag(tagFromView(view)) === key) setView('all')
  }

  function toggleNoteTag(note: Note, tag: string): void {
    const key = normalizeTag(tag)
    if (!key) return
    const current = latestVaultRef.current.notes.find((n) => n.id === note.id) ?? note
    const has = hasTag(current.tags, key)
    const nextTags = has
      ? current.tags.filter((t) => normalizeTag(t) !== key)
      : [...current.tags, key]
    updateNote(note.id, { tags: nextTags })
  }

  function removeNoteTag(id: string, tag: string): void {
    const key = normalizeTag(tag)
    if (!key) return
    const { notes: currentNotes, tags } = latestVaultRef.current
    if (!tags.some((t) => normalizeTag(t) === key)) saveTagsList([...tags, key])
    saveNotes(
      currentNotes.map((note) =>
        note.id === id ? { ...note, tags: note.tags.filter((value) => normalizeTag(value) !== key) } : note
      )
    )
    if (selectedId === id) setSelectedId(undefined)
    if (activeTabId === id && isTagViewId(view) && normalizeTag(tagFromView(view)) === key) {
      setActiveTabId('home')
    }
  }

  const openExternalPayload = useCallback(
    (payload: ExternalFilePayload): void => {
      if (!payload.ok) {
        toast.error(payload.fileName ? `Could not open ${payload.fileName}` : 'Could not open file', {
          description: payload.error || 'The file could not be loaded.'
        })
        return
      }
      const now = currentTimestamp()
      let currentNotes = latestVaultRef.current.notes
      let matchedVaultNote =
        (payload.matchedNoteId
          ? currentNotes.find((n) => n.id === payload.matchedNoteId && !n.trashed)
          : undefined) ??
        currentNotes.find((n) => isSamePath(n.externalPath, payload.filePath) && !n.trashed)
      if (isSamePath(matchedVaultNote?.externalPath, payload.filePath) && payload.revision) {
        const decision = externalDocxReopen(matchedVaultNote!, payload.revision, payload.body)
        if (decision === 'refresh') {
          const refreshed = {
            ...matchedVaultNote!,
            body: payload.body,
            externalRevision: payload.revision,
            externalEdited: undefined,
            updatedAt: now
          }
          saveNotes(currentNotes.map((note) => note.id === refreshed.id ? refreshed : note))
          matchedVaultNote = refreshed
        } else if (decision === 'preserve-edits') {
          const draft = {
            ...matchedVaultNote!,
            title: payload.fileName.replace(/\.docx$/i, ' (local edits).docx'),
            fileName: payload.fileName.replace(/\.docx$/i, ' (local edits).docx'),
            externalPath: undefined,
            externalRevision: undefined,
            externalEdited: undefined
          }
          currentNotes = currentNotes.map((note) => note.id === draft.id ? draft : note)
          matchedVaultNote = undefined
          toast.info('Opened the updated original. Your local edits are in a separate vault copy.')
        }
      }
      if (
        matchedVaultNote &&
        !payload.revision &&
        !payload.fileName.toLowerCase().endsWith('.pptx') &&
        matchedVaultNote.body !== payload.body
      ) {
        const saveState = matchedVaultNote.externalPath
          ? externalSaveStatusRef.current[matchedVaultNote.externalPath]
          : undefined
        const isStaleCsvJson =
          payload.fileName.toLowerCase().endsWith('.csv') &&
          isLegacyWorkbookJson(matchedVaultNote.body)
        if (isStaleCsvJson || (saveState !== 'pending' && saveState !== 'failed')) {
          const refreshed = { ...matchedVaultNote, body: payload.body, updatedAt: now }
          saveNotes(currentNotes.map((note) => (note.id === refreshed.id ? refreshed : note)))
          matchedVaultNote = refreshed
        } else {
          toast.warning(`Kept unsaved local edits for ${payload.fileName}`, {
            description: 'The file on disk changed, so your pending edits were not overwritten.'
          })
        }
      }
      if (matchedVaultNote) {
        openNoteInTab(matchedVaultNote)
        return
      }
      const presentation = payload.fileName.toLowerCase().endsWith('.pptx')
      if (presentation && !payload.body) {
        toast.error('Could not open presentation', {
          description: 'This PowerPoint file is no longer linked to the active vault.'
        })
        return
      }
      const name = presentation ? payload.fileName.replace(/\.pptx$/i, ' (copy).pptx') : payload.revision
        ? payload.fileName.replace(/\.docx$/i, ' (copy).docx')
        : payload.fileName
      const externalNote: Note = {
        id: crypto.randomUUID(),
        title: name,
        fileName: name,
        externalPath: presentation ? undefined : payload.filePath,
        externalRevision: payload.revision,
        body: payload.body,
        folder: null,
        tags: [],
        createdAt: now,
        updatedAt: now
      }
      saveNotes([externalNote, ...currentNotes])
      openNoteInTab(externalNote)
    },
    [saveNotes, openNoteInTab]
  )

  useEffect(() => {
    let active = true
    if (!window.api?.vault) {
      restoreDesktop('browser', latestVaultRef.current.notes, latestVaultRef.current.folders)
      return
    }
    void window.api.vault
      .load()
      .then((result) => {
        if (!active) return
        activeVaultPath.current = result.vaultPath
        setVaultPath(result.vaultPath)
        if (result.vaultName) setVaultName(result.vaultName)
        if (result.exists) {
          const purged = purgeExpiredTrash(result.notes as Note[], result.folders as NoteFolder[])
          const loadedTags = Array.isArray(result.tags) ? result.tags : []
          latestVaultRef.current = {
            notes: purged.notes,
            folders: purged.folders,
            tags: loadedTags,
            vaultName: result.vaultName || latestVaultRef.current.vaultName
          }
          setNotes(purged.notes)
          setCustomFolders(purged.folders)
          setCustomTags(loadedTags)
          if (purged.changed) {
            void flushDiskSave()
          }
        } else {
          const initialNotes = loadNotes()
          const initialFolders = loadFolders()
          const initialTags = loadTags()
          const nextVaultName = result.vaultName || latestVaultRef.current.vaultName
          latestVaultRef.current = {
            notes: initialNotes,
            folders: initialFolders,
            tags: initialTags,
            vaultName: nextVaultName
          }
          setNotes(initialNotes)
          setCustomFolders(initialFolders)
          setCustomTags(initialTags)
          void flushDiskSave()
        }
        restoreDesktop(result.vaultPath, latestVaultRef.current.notes, latestVaultRef.current.folders)
        void window.api.externalFile?.consumePending().then((payload) => {
          if (active && payload) openExternalPayload(payload)
        })
        void window.api.externalFolder?.list().then((foldersList) => {
          if (active && Array.isArray(foldersList)) setOpenedFolders(foldersList)
        })
      })
      .catch((error: unknown) => {
        if (active)
          setVaultLoadError(error instanceof Error ? error.message : 'Could not open the vault.')
      })
    const handleBeforeUnload = (): void => {
      drawingSaveRef.current?.()
      for (const win of windowMap.current.values()) win.drawing.current?.()
      if (diskSaveTimer.current !== null) void flushDiskSave()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      active = false
      window.removeEventListener('beforeunload', handleBeforeUnload)
      if (diskSaveTimer.current !== null) {
        void flushDiskSave()
      }
    }
  }, [flushDiskSave, openExternalPayload, restoreDesktop])

  const handleLaunchAction = useCallback(
    (action: OsLaunchAction): void => {
      if (action.type === 'new-note') {
        createNote()
        return
      }
      const match = latestVaultRef.current.notes.find(
        (n) => n.id === action.noteId && !n.trashed
      )
      if (match) openNoteInTab(match)
    },
    [createNote, openNoteInTab]
  )

  useEffect(() => {
    if (!vaultPath) return
    const osApi = window.api?.os
    if (!osApi) return
    let active = true
    void osApi.consumeLaunchAction().then((action) => {
      if (active && action) handleLaunchAction(action)
    })
    const unsubscribe = osApi.onLaunchAction((action) => {
      handleLaunchAction(action)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [vaultPath, handleLaunchAction])

  useEffect(() => {
    if (!vaultPath) return
    const osApi = window.api?.os
    if (!osApi) return
    const recent = notes
      .filter((note) => !note.trashed)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 8)
      .map((note) => ({
        id: note.id,
        title: note.title || 'Untitled note',
        updatedAt: note.updatedAt
      }))
    void osApi.setRecentNotes(recent).catch(() => undefined)
  }, [notes, vaultPath])

  useEffect(() => {
    const externalApi = window.api?.externalFile
    if (!externalApi) return
    return externalApi.onOpened((payload) => {
      openExternalPayload(payload)
    })
  }, [openExternalPayload])

  const openExternalFileFromDialog = useCallback((): void => {
    const externalApi = window.api?.externalFile
    if (!externalApi) return
    void externalApi.openDialog().then((result) => {
      if ('canceled' in result && result.canceled) return
      if ('filePath' in result) openExternalPayload(result)
    })
  }, [openExternalPayload])

  const applyVaultState = useCallback(
    (next: {
      vaultName: string
      vaultPath: string
      notes: Note[]
      folders: NoteFolder[]
      tags: string[]
    }): void => {
      if (diskSaveTimer.current !== null) {
        window.clearTimeout(diskSaveTimer.current)
        diskSaveTimer.current = null
      }
      const previousPath = activeVaultPath.current
      activeVaultPath.current = next.vaultPath
      setVaultLoadError('')
      setSaveError(false)
      latestVaultRef.current = {
        notes: next.notes,
        folders: next.folders,
        tags: next.tags,
        vaultName: next.vaultName
      }
      setVaultName(next.vaultName)
      if (!isSamePath(next.vaultPath, previousPath)) {
        setView('all')
        setQuery('')
        setSelectedId(undefined)
        externalNotesRef.current = []
        setExternalNotes([])
        restoreDesktop(next.vaultPath, next.notes, next.folders)
      }
      setVaultPath(next.vaultPath)
      setNotes(next.notes)
      setCustomFolders(next.folders)
      setCustomTags(next.tags)
      if (!window.api?.vault) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next.notes))
          localStorage.setItem(foldersStorageKey, JSON.stringify(next.folders))
          localStorage.setItem(tagsStorageKey, JSON.stringify(next.tags))
          setSaveError(false)
        } catch {
          // Ignore localStorage quota failures in browser mode.
        }
      }
    },
    [restoreDesktop]
  )

  const flushBeforeVaultChange = useCallback(async (): Promise<void> => {
    if (windows.length) {
      throw new Error('Return detached documents to the main window before changing vaults.')
    }
    drawingSaveRef.current?.()
    const ok =
      diskSaveTimer.current !== null || diskSaveFailed.current
        ? await flushDiskSave()
        : await (diskSaveInFlight.current ?? true)
    if (!ok) throw new Error('Could not finish saving the active vault.')
  }, [flushDiskSave, windows.length])

  const revealCurrentVault = useCallback((): void => {
    if (!vaultPath || !window.api?.vault?.openFolder) return
    void window.api.vault.openFolder(vaultPath)
  }, [vaultPath])

  const refreshExternalFolder = useCallback((folderPath?: string): void => {
    const api = window.api?.externalFolder
    if (!api) return
    void api.list(folderPath).then((foldersList) => {
      if (!Array.isArray(foldersList)) return
      if (!folderPath) {
        setOpenedFolders(foldersList)
        return
      }
      const updated = foldersList[0]
      if (!updated) return
      setOpenedFolders((prev) =>
        prev.map((item) => (isSamePath(item.path, folderPath) ? updated : item))
      )
    })
  }, [])

  const openExternalFolder = useCallback(async (): Promise<void> => {
    const api = window.api?.externalFolder
    if (!api) {
      toast.error('Restart NoteVault to enable Open Folder.')
      return
    }
    try {
      const result = await api.pick()
      if (result.canceled) return
      if (!result.ok || !result.folder) {
        throw new Error(result.error || 'Could not open folder.')
      }
      const nextFolder = result.folder
      setOpenedFolders((prev) => [
        nextFolder,
        ...prev.filter((item) => !isSamePath(item.path, nextFolder.path))
      ])
      toast.success(`Added "${nextFolder.name}" to sidebar`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not open folder.')
    }
  }, [])

  const removeExternalFolder = useCallback(
    (folderPath: string): void => {
      const api = window.api?.externalFolder
      if (!api) return

      void api.remove(folderPath).then((result) => {
        if (!result.ok) {
          toast.error(result.error || 'Could not remove folder.')
          return
        }
        setOpenedFolders((prev) => prev.filter((item) => !isSamePath(item.path, folderPath)))
        const detachedIds = new Set(windowMap.current.keys())
        const options = {
          detachedIds,
          saveStatus: externalSaveStatusRef.current,
          folderMissing: !!result.missing
        }
        const extPart = partitionNotesOnFolderRemove(externalNotesRef.current, folderPath, options)
        const vaultPart = partitionNotesOnFolderRemove(
          latestVaultRef.current.notes,
          folderPath,
          options
        )
        if (extPart.removedIds.size > 0) {
          externalNotesRef.current = extPart.kept
          setExternalNotes(extPart.kept)
        }
        if (vaultPart.removedIds.size > 0) {
          saveNotes(vaultPart.kept, true)
        }
        const removedIds = new Set([...extPart.removedIds, ...vaultPart.removedIds])
        const removedPaths = [...extPart.removedPaths, ...vaultPart.removedPaths]
        if (removedIds.size > 0) {
          setOpenTabIds((prev) => prev.filter((id) => !removedIds.has(id)))
          setClosedTabIds((prev) => prev.filter((id) => !removedIds.has(id)))
          setPins((prev) => prev.filter((id) => !removedIds.has(id)))
          setActiveTabId((prev) => (removedIds.has(prev) ? 'home' : prev))
          setSelectedId((prev) => (prev && removedIds.has(prev) ? undefined : prev))
        }
        if (removedPaths.length > 0) {
          for (const path of removedPaths) externalSaveRequests.current.delete(path)
          setExternalSaveStatus((prev) => {
            const next = { ...prev }
            for (const path of removedPaths) delete next[path]
            return next
          })
        }
        const preservedEditedDocx = extPart.preservedEditedDocx + vaultPart.preservedEditedDocx
        const preservedUnsaved = extPart.preservedUnsaved + vaultPart.preservedUnsaved
        const preservedDetached = extPart.preservedDetached + vaultPart.preservedDetached
        const notesKept: string[] = []
        if (preservedEditedDocx > 0) notesKept.push(`${preservedEditedDocx} edited Word copy`)
        if (preservedUnsaved > 0) notesKept.push(`${preservedUnsaved} unsaved file`)
        if (preservedDetached > 0) notesKept.push(`${preservedDetached} detached window`)
        if (notesKept.length > 0) {
          toast.info(`Kept ${notesKept.join(', ')} so no changes were lost.`)
        }
      })
    },
    [saveNotes]
  )

  const openExternalFolderFile = useCallback(
    (filePath: string): void => {
      const api = window.api?.externalFolder
      if (!api) return
      void api.openFile(filePath).then((payload) => {
        if (!payload.ok) {
          refreshExternalFolder()
          openExternalPayload(payload)
          return
        }
        const lower = payload.fileName.toLowerCase()
        const isDocx = lower.endsWith('.docx')
        const isPptx = lower.endsWith('.pptx')
        if (isPptx && !payload.body) {
          toast.error('Could not open presentation', {
            description: 'This PowerPoint file is no longer linked to the active vault.'
          })
          return
        }
        const now = currentTimestamp()
        let nextList = externalNotesRef.current
        let existing = nextList.find((n) =>
          isSamePath(n.externalPath ?? n.sourcePath, payload.filePath)
        )
        if (existing && isDocx && payload.revision && existing.externalPath) {
          const decision = externalDocxReopen(existing, payload.revision, payload.body)
          if (decision === 'refresh') {
            const refreshed: Note = {
              ...existing,
              body: payload.body,
              externalRevision: payload.revision,
              externalEdited: undefined,
              updatedAt: now
            }
            nextList = nextList.map((n) => (n.id === refreshed.id ? refreshed : n))
            externalNotesRef.current = nextList
            setExternalNotes(nextList)
            openNoteInTab(refreshed, true)
            return
          }
          if (decision === 'preserve-edits') {
            const draftName = payload.fileName.replace(/\.docx$/i, ' (local edits).docx')
            const draft: Note = {
              ...existing,
              title: draftName,
              fileName: draftName,
              externalPath: undefined,
              sourcePath: payload.filePath,
              externalRevision: undefined,
              externalEdited: undefined
            }
            nextList = nextList.map((n) => (n.id === draft.id ? draft : n))
            existing = undefined
            toast.info('Opened the updated original. Your local edits are in a separate open tab.')
          }
        }
        if (existing) {
          let nextNote = existing
          if (!isPptx && !isDocx && existing.body !== payload.body) {
            const saveState = existing.externalPath
              ? Object.entries(externalSaveStatusRef.current).find(([key]) =>
                  isSamePath(key, existing!.externalPath)
                )?.[1]
              : undefined
            const isStaleCsvJson =
              lower.endsWith('.csv') && isLegacyWorkbookJson(existing.body)
            if (isStaleCsvJson || (saveState !== 'pending' && saveState !== 'failed')) {
              nextNote = { ...existing, body: payload.body, updatedAt: now }
              nextList = nextList.map((n) => (n.id === nextNote.id ? nextNote : n))
              externalNotesRef.current = nextList
              setExternalNotes(nextList)
            } else {
              toast.warning(`Kept unsaved local edits for ${payload.fileName}`, {
                description: 'The file on disk changed, so your pending edits were not overwritten.'
              })
            }
          }
          openNoteInTab(nextNote, true)
          return
        }
        const displayName = isPptx
          ? payload.fileName.replace(/\.pptx$/i, ' (copy).pptx')
          : payload.fileName
        const nextNote: Note = {
          id: crypto.randomUUID(),
          title: displayName,
          fileName: displayName,
          externalPath: isPptx ? undefined : payload.filePath,
          sourcePath: isPptx ? payload.filePath : undefined,
          externalRevision: isDocx ? payload.revision : undefined,
          body: payload.body,
          folder: null,
          tags: [],
          createdAt: now,
          updatedAt: now
        }
        nextList = [nextNote, ...nextList]
        externalNotesRef.current = nextList
        setExternalNotes(nextList)
        if (isPptx) {
          toast.info('Opened as a read-safe copy', {
            description: 'Use Export to save changes. Original PowerPoint files stay untouched.'
          })
        }
        openNoteInTab(nextNote, true)
      })
    },
    [openExternalPayload, openNoteInTab, refreshExternalFolder]
  )

  const revealExternalFolder = useCallback((folderPath: string): void => {
    void window.api?.externalFolder?.reveal(folderPath)
  }, [])

  function updateNote(id: string, changes: Partial<Note>): void {
    if (!windowMap.current.has(id)) setSelectedId(id)
    setDirtyTabIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
    const externalTarget = externalNotesRef.current.find((note) => note.id === id)
    const currentNotes = latestVaultRef.current.notes
    const target = externalTarget ?? currentNotes.find((note) => note.id === id)
    const editsExternalDocx =
      !!target?.externalPath?.toLowerCase().endsWith('.docx') &&
      typeof changes.body === 'string' &&
      changes.body !== target.body
    if (externalTarget) {
      const nextList = externalNotesRef.current.map((note) =>
        note.id === id
          ? { ...note, ...changes, ...(editsExternalDocx ? { externalEdited: true } : {}) }
          : note
      )
      externalNotesRef.current = nextList
      setExternalNotes(nextList)
    } else {
      saveNotes(
        currentNotes.map((note) =>
          note.id === id
            ? { ...note, ...changes, ...(editsExternalDocx ? { externalEdited: true } : {}) }
            : note
        ),
        false,
        id
      )
    }
    if (
      !editsExternalDocx &&
      target?.externalPath &&
      typeof changes.body === 'string' &&
      window.api?.externalFile
    ) {
      const filePath = target.externalPath
      const fileBody = changes.body
      const request = Symbol()
      externalSaveRequests.current.set(filePath, request)
      setExternalSaveStatus((status) => ({ ...status, [filePath]: 'pending' }))
      const saveToDisk = (body: string): void => {
        void window.api!.externalFile!
          .save({ filePath, body })
          .then((result) => result)
          .catch((error: unknown) => ({
            ok: false,
            error: error instanceof Error ? error.message : 'Could not save file.'
          }))
          .then((result) => {
            if (externalSaveRequests.current.get(filePath) !== request) return
            externalSaveRequests.current.delete(filePath)
            setExternalSaveStatus((status) => ({
              ...status,
              [filePath]: result.ok ? 'saved' : 'failed'
            }))
            if (result.ok && externalTarget) {
              setDirtyTabIds((prev) => {
                if (!prev.has(id)) return prev
                const next = new Set(prev)
                next.delete(id)
                return next
              })
            }
            if (!result.ok) {
              toast.error(`Could not sync ${target.fileName ?? 'file'}`, {
                id: `ext-save-fail:${filePath}`,
                description: result.error || 'The file may be locked or moved.',
                action: {
                  label: 'Retry',
                  onClick: () => {
                    const latest =
                      externalNotesRef.current.find((n) => n.id === id) ??
                      latestVaultRef.current.notes.find((n) => n.id === id)
                    saveToDisk(latest?.body ?? body)
                  }
                }
              })
            }
          })
      }
      saveToDisk(fileBody)
    }
  }

  async function replaceOriginalDocx(id: string): Promise<void> {
    const externalNote = externalNotesRef.current.find((item) => item.id === id)
    const note = externalNote ?? latestVaultRef.current.notes.find((item) => item.id === id)
    if (!note?.externalPath || !note.externalRevision || !window.api?.externalFile) return
    try {
      const result = await window.api.externalFile.replaceDocx({
        filePath: note.externalPath,
        revision: note.externalRevision,
        body: note.body
      })
      if (result.canceled) return
      if (!result.ok || !result.revision) throw new Error(result.error || 'Could not replace the original.')
      if (externalNote) {
        const nextList = externalNotesRef.current.map((item) =>
          item.id === id &&
          item.externalPath === note.externalPath &&
          item.externalRevision === note.externalRevision
            ? { ...item, externalRevision: result.revision, externalEdited: item.body !== note.body }
            : item
        )
        externalNotesRef.current = nextList
        setExternalNotes(nextList)
        const updated = nextList.find((item) => item.id === id)
        if (updated && !updated.externalEdited) {
          setDirtyTabIds((prev) => {
            if (!prev.has(id)) return prev
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        }
      } else {
        const currentNotes = latestVaultRef.current.notes
        saveNotes(currentNotes.map((item) => item.id === id && item.externalPath === note.externalPath &&
          item.externalRevision === note.externalRevision
          ? { ...item, externalRevision: result.revision, externalEdited: item.body !== note.body }
          : item))
      }
      toast.success('Replaced the original Word document')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not replace the original.')
    }
  }

  const folderBeingRenamed = folderDialog?.mode === 'rename' ? folderDialog.folder : undefined
  const fileBeingRenamed = folderDialog?.mode === 'rename-file' ? folderDialog.note : undefined
  const makingFile = folderDialog?.mode === 'file'
  const isFileDialog = makingFile || !!fileBeingRenamed
  const folderAction = (
    <Dialog
      open={folderDialogOpen}
      onOpenChange={(open) => openFolderDialog(open ? { mode: 'create' } : null)}
    >
      <DialogTrigger
        render={<SidebarGroupAction className="vault-folder-create" />}
        aria-label="Create folder"
        title="Create folder"
      >
        <FolderPlus aria-hidden="true" />
      </DialogTrigger>
      {folderDialog?.mode === 'delete' ? (
        <DialogContent>
          <DialogTitle>Move folder to Trash?</DialogTitle>
          <DialogDescription>
            “{folderDialog.folder.title}” and its notes will be moved to Trash. You can recover them
            within 10 days before permanent deletion.
          </DialogDescription>
          {folderError && (
            <p role="alert" className="text-destructive">
              {folderError}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={() => deleteFolder(folderDialog.folder)}>
              Move to Trash
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : (
        <DialogContent className={makingFile ? 'sm:max-w-lg' : undefined}>
          <DialogTitle className="flex items-center gap-2">
            {isFileDialog ? (
              <FileText size={19} aria-hidden="true" />
            ) : (
              <Folder
                size={18}
                color="#3f3f46"
                fill={folderColors[folderColor]}
                aria-hidden="true"
              />
            )}
            {makingFile
              ? 'New file'
              : fileBeingRenamed
                ? 'Rename file'
                : folderBeingRenamed
                  ? 'Rename folder'
                  : 'Create folder'}
          </DialogTitle>
          {makingFile && folderDialog?.mode === 'file' && (
            <DialogDescription>
              {folderDialog.folder ? (
                <>
                  Choose a file type and name for{' '}
                  <span className="font-medium text-foreground">{folderDialog.folder.title}</span>.
                </>
              ) : (
                'Choose a file type and name for your vault.'
              )}
            </DialogDescription>
          )}
          <form
            key={
              folderDialog?.mode === 'rename'
                ? `rename:${folderDialog.folder.id}`
                : folderDialog?.mode === 'file'
                  ? `file:${folderDialog.folder?.id ?? 'root'}`
                  : folderDialog?.mode === 'rename-file'
                    ? `rename-file:${folderDialog.note.id}`
                    : 'create'
            }
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const fields = new FormData(event.currentTarget)
              const name = String(fields.get('name') ?? '')
              if (folderDialog?.mode === 'file') createFile(name, folderDialog.folder, newFileExt)
              else if (folderDialog?.mode === 'rename-file') renameFile(name, folderDialog.note)
              else saveFolder(name, folderColor, folderDialog)
            }}
          >
            {makingFile && (
              <div role="radiogroup" aria-label="File type" className="grid grid-cols-3 gap-2">
                {NEW_FILE_TYPES.map((item) => {
                  const Icon = item.icon
                  const selectedType = newFileExt === item.ext
                  return (
                    <button
                      key={item.ext}
                      type="button"
                      role="radio"
                      aria-checked={selectedType}
                      onClick={() => setNewFileExt(item.ext)}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selectedType
                          ? 'border-primary bg-accent/60 text-foreground ring-1 ring-primary/40'
                          : 'border-border bg-card hover:border-foreground/20 hover:bg-muted/40'
                      }`}
                    >
                      <Icon
                        size={16}
                        className="vault-file-icon mt-0.5 shrink-0"
                        data-ext={item.ext.slice(1)}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold leading-tight">
                          {item.label}
                        </div>
                        <div className="truncate text-[10.5px] text-muted-foreground">
                          {item.ext} · {item.hint}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="folder-name">{isFileDialog ? 'File name' : 'Folder name'}</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="folder-name"
                  name="name"
                  autoFocus
                  placeholder={makingFile ? 'untitled' : undefined}
                  defaultValue={
                    fileBeingRenamed
                      ? (fileBeingRenamed.fileName ?? fileBeingRenamed.title)
                      : folderBeingRenamed?.title
                  }
                  required
                  aria-invalid={!!folderError}
                  aria-describedby={folderError ? 'folder-error' : undefined}
                  onChange={() => setFolderError('')}
                  className="flex-1"
                />
                {makingFile && (
                  <span className="shrink-0 rounded-md border border-border bg-muted/50 px-2.5 py-2 font-mono text-xs text-muted-foreground">
                    {newFileExt}
                  </span>
                )}
              </div>
              {folderError && (
                <p id="folder-error" role="alert" className="text-destructive">
                  {folderError}
                </p>
              )}
            </div>
            {!isFileDialog && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Folder color</legend>
                <div className="flex flex-wrap gap-2">
                  {folderColorNames.map((name) => (
                    <label key={name} className="cursor-pointer" title={name}>
                      <input
                        type="radio"
                        name="color"
                        value={name}
                        aria-label={name}
                        checked={name === folderColor}
                        onChange={() => setFolderColor(name)}
                        className="sr-only"
                      />
                      <span
                        className="vault-folder-swatch"
                        style={{ backgroundColor: folderColors[name] }}
                      >
                        <Check size={15} aria-hidden="true" />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button type="submit">
                {folderBeingRenamed || fileBeingRenamed ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )

  function renderEditor(selected: Note, detached?: DocumentWindow): JSX.Element {
    const lowerFileName = selected.fileName?.toLowerCase() ?? ''
    const isPptx = lowerFileName.endsWith('.pptx')
    const isXlsx = lowerFileName.endsWith('.xlsx')
    const isDocx = lowerFileName.endsWith('.docx')
    const isExcalidraw = lowerFileName.endsWith('.excalidraw')
    const isArchFlow = lowerFileName.endsWith('.archflow')
    const isCsv = lowerFileName.endsWith('.csv')
    const codeDataKind: CodeDataKind | null = lowerFileName.endsWith('.json')
      ? 'json'
      : lowerFileName.endsWith('.yaml') || lowerFileName.endsWith('.yml')
        ? 'yaml'
        : lowerFileName.endsWith('.sql')
          ? 'sql'
          : lowerFileName.endsWith('.env')
            ? 'env'
            : null
    const isMdx =
      !!selected.fileName &&
      !isPptx &&
      !isXlsx &&
      !isDocx &&
      !isExcalidraw &&
      !isArchFlow &&
      !isCsv &&
      !codeDataKind

    const documentHeading = (
      <DocumentHeading
        note={selected}
        titleInput={detached?.title ?? titleInput}
        onUpdate={updateNote}
        onNavigate={navigate}
      />
    )
    const validation = validateDocumentBody(selected.fileName, selected.body)
    if (!validation.ok && !rawViewIds.has(selected.id)) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              Could not parse this {validation.format}
            </h3>
            <p className="text-xs text-muted-foreground">
              The file on disk was not modified. Open it as raw text to inspect or recover it.
            </p>
            <pre className="mt-2 max-h-24 overflow-auto rounded-md border border-border bg-muted/40 p-2 text-left font-mono text-[10.5px] whitespace-pre-wrap text-foreground">
              {validation.error}
            </pre>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={() =>
                setRawViewIds((prev) => {
                  const next = new Set(prev)
                  next.add(selected.id)
                  return next
                })
              }
            >
              Open raw file
            </Button>
            {vaultPath && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="cursor-pointer"
                onClick={revealCurrentVault}
              >
                Open in folder
              </Button>
            )}
          </div>
        </div>
      )
    }

    if (!validation.ok && rawViewIds.has(selected.id)) {
      return (
        <div className="flex h-full min-h-0 w-full flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              Read-only raw preview of <strong className="text-foreground">{selected.fileName}</strong>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={() =>
                setRawViewIds((prev) => {
                  const next = new Set(prev)
                  next.delete(selected.id)
                  return next
                })
              }
            >
              Back
            </Button>
          </div>
          <textarea
            readOnly
            aria-label="Raw file preview"
            className="min-h-0 flex-1 resize-none rounded-md border border-border bg-background p-3 font-mono text-xs text-foreground"
            value={selected.body}
          />
        </div>
      )
    }

    return (
      <ErrorBoundary
        key={selected.id}
        resetKey={selected.id}
        title="Could not render this document"
        onSecondaryAction={detached ? () => dock(selected.id) : () => selectTab('home')}
        secondaryActionLabel={detached ? 'Return to tab bar' : 'Switch to Home'}
        onOpenFolder={vaultPath ? revealCurrentVault : undefined}
      >
      <div className="vault-paper-scroll" style={{ zoom: `${zoom}%` }}>
        <Suspense
          fallback={
            <div className="space-y-4 p-5" role="status" aria-label="Loading editor">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          }
        >
          {isPptx ? (
            <PptxDocument
              noteId={selected.id}
              fileName={selected.fileName ?? 'Presentation.pptx'}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isXlsx ? (
            <XlsxDocument
              noteId={selected.id}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isArchFlow ? (
            <ArchFlowDocument
              appTheme={resolvedTheme}
              noteId={selected.id}
              fileName={selected.fileName ?? 'Schema.archflow'}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isExcalidraw ? (
            <ExcalidrawDocument
              appTheme={resolvedTheme}
              noteId={selected.id}
              flushSaveRef={detached?.drawing ?? drawingSaveRef}
              fileName={selected.fileName ?? 'Drawing.excalidraw'}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isDocx ? (
            <DocxDocument
              key={`${selected.id}:${selected.externalRevision ?? ''}`}
              noteId={selected.id}
              fileName={selected.fileName ?? 'Document.docx'}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              sourcePath={selected.externalPath}
              onReplaceOriginal={
                selected.externalEdited && selected.externalRevision
                  ? () => replaceOriginalDocx(selected.id)
                  : undefined
              }
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isCsv ? (
            <CsvDocument
              noteId={selected.id}
              fileName={selected.fileName ?? 'data.csv'}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : codeDataKind ? (
            <CodeDataDocument
              appTheme={resolvedTheme}
              noteId={selected.id}
              fileName={selected.fileName ?? `file.${codeDataKind}`}
              kind={codeDataKind}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : isMdx ? (
            <MdxDocument
              key={selected.id}
              notes={notes}
              openNote={(note) => openNoteInTab(note, true)}
              heading={documentHeading}
              value={selected.body}
              readOnly={selected.trashed}
              onChange={(body) => updateNote(selected.id, { body, updatedAt: Date.now() })}
            />
          ) : (
            <article className="vault-paper">
              {documentHeading}
              <div className="vault-document-divider" />
              <textarea
                className="vault-document-body"
                aria-label="Note body"
                placeholder="Start writing…"
                value={selected.body}
                readOnly={selected.trashed}
                onChange={(event) =>
                  updateNote(selected.id, {
                    body: event.target.value,
                    updatedAt: Date.now()
                  })
                }
              />
            </article>
          )}
        </Suspense>
      </div>
      </ErrorBoundary>
    )
  }

  const homeFiles = useMemo(() => {
    const openedRoots = openedFolders.map((folder) => folder.path)
    return notes.filter(
      (note) => inView(note, 'all') && !isInsideAnyFolder(note.externalPath, openedRoots)
    )
  }, [notes, openedFolders])
  const openTabs = openTabIds.filter((id) => !windows.some((win) => win.id === id))
    .map((id) => allTabNotes.find((n) => n.id === id && !n.trashed))
    .filter((n): n is Note => !!n)
  const effectiveSelected = editorVisible ? selected : undefined
  const selectedIsExternal =
    !!effectiveSelected && externalNotes.some((n) => n.id === effectiveSelected.id)

  function moveToTrash(note: Note): void {
    if (externalNotesRef.current.some((n) => n.id === note.id)) {
      closeTab(note.id)
      return
    }
    updateNote(note.id, { trashed: true, trashedAt: currentTimestamp() })
    if (openTabIds.includes(note.id)) closeTab(note.id)
  }

  return (
    <div className="wps-shell-root" data-mode={editorOpen ? mode : 'normal'}>
      {windows.map((win) => {
        const note = allTabNotes.find((n) => n.id === win.id && !n.trashed)
        if (!note || win.child.closed) return null
        return createPortal(
          <>
            <header className="vault-topbar nv-window-header">
              {renderFileTypeIcon(note.fileName || '', 16)}
              <strong className="flex-1 truncate">{note.fileName || note.title || 'Untitled'}</strong>
              <span role="status">{saveError || (note.externalPath && externalSaveStatus[note.externalPath] === 'failed')
                ? 'Save failed' : dirtyTabIds.has(note.id) || (note.externalPath && externalSaveStatus[note.externalPath] === 'pending')
                  ? 'Saving…' : 'Saved'}</span>
              <Button size="sm" variant="outline" title={'Return to main window · ' + keys['Detach tab']}
                onClick={() => dock(note.id)}>
                <ArrowLeft size={14}/> Return to tab bar
              </Button>
            </header>
            <section className="vault-editor flex-1" data-mdx={!!note.fileName || undefined}>
              {renderEditor(note, win)}
            </section>
          </>, win.host, win.id)
      })}
      {mode === 'zen' && editorOpen && (
        <button className="vault-exit-zen" onClick={() => setMode('normal')}>Exit · Esc</button>
      )}
      <TitleBar
        openTabs={openTabs}
        detachedTabs={windows.flatMap((win) =>
          allTabNotes.filter((n) => n.id === win.id && !n.trashed)
        )}
        onDock={dock}
        activeTabId={activeTabId}
        dirtyTabIds={dirtyTabIds}
        closedTabs={closedTabs}
        pins={pins}
        onPin={togglePin}
        onDetach={detach}
        onRestore={(note) => openNoteInTab(note, true)}
        mode={mode}
        onMode={toggleMode}
        theme={resolvedTheme}
        onSelectHome={() => selectTab('home')}
        onSelectTab={selectTab}
        onCloseTab={closeTab}
        onCloseOtherTabs={closeUnpinned}
        onCloseAllTabs={() => closeUnpinned()}
        onReopenClosedTab={reopenClosedTab}
        onReorderTabs={reorderTabs}
        onNewDocument={() => openFolderDialog({ mode: 'file' })}
        onToggleTheme={toggleThemeMode}
        vaultPath={vaultPath}
        onOpenExternalFile={window.api?.externalFile ? openExternalFileFromDialog : undefined}
        onOpenFolder={window.api?.externalFile ? () => void openExternalFolder() : undefined}
        onRevealVault={vaultPath ? revealCurrentVault : undefined}
      />
      <div className="wps-shell-body">
      <ErrorBoundary title="Sidebar error" compact>
      <AppSidebar
        view={view}
        notes={notes}
        selectedNoteId={effectiveSelected?.id}
        selectedExternalPath={effectiveSelected?.externalPath ?? effectiveSelected?.sourcePath}
        folders={customFolders}
        tags={allTags}
        folderAction={folderAction}
        onFolderAction={(mode, folder) =>
          openFolderDialog(mode === 'create' ? { mode, parent: folder } : { mode, folder })
        }
        onCreateRootFile={() => openFolderDialog({ mode: 'file' })}
        onOpenNote={openFolderNote}
        onRenameNote={(note) => openFolderDialog({ mode: 'rename-file', note })}
        onMoveNote={(note, folderId) =>
          saveNotes(
            notes.map((n) =>
              n.id === note.id ? { ...n, folder: folderId, updatedAt: currentTimestamp() } : n
            ),
            true
          )
        }
        onMoveFolder={(folder, parentId) =>
          saveFolders(
            customFolders.map((f) => (f.id === folder.id ? { ...f, parentId } : f)),
            true
          )
        }
        onToggleFavorite={(note) =>
          saveNotes(notes.map((n) => (n.id === note.id ? { ...n, favorite: !n.favorite } : n)))
        }
        onToggleNoteTag={toggleNoteTag}
        onDeleteNote={(note) => {
          saveNotes(
            notes.map((n) =>
              n.id === note.id ? { ...n, trashed: true, trashedAt: Date.now() } : n
            )
          )
          if (openTabIds.includes(note.id)) closeTab(note.id)
          if (selected?.id === note.id) setSelectedId(undefined)
        }}
        onDeleteItems={(targetNotes, targetFolders) => {
          const now = currentTimestamp()
          const subtreeIds = new Set<NoteFolder['id']>()
          for (const folder of targetFolders) {
            for (const id of collectFolderSubtree(folder.id, customFolders)) {
              subtreeIds.add(id)
            }
          }
          const noteIds = new Set(targetNotes.map((n) => n.id))
          let foldersOk = true
          if (subtreeIds.size > 0) {
            const nextFolders = customFolders.map((item) =>
              subtreeIds.has(item.id)
                ? { ...item, trashed: true, trashedAt: item.trashedAt ?? now }
                : item
            )
            foldersOk = saveFolders(nextFolders)
          }
          if (!foldersOk) return
          const trashedNoteIds = new Set<string>()
          const nextNotes = notes.map((note) => {
            const shouldTrash =
              !note.trashed &&
              (noteIds.has(note.id) || (!!note.folder && subtreeIds.has(note.folder)))
            if (shouldTrash) {
              trashedNoteIds.add(note.id)
              return { ...note, trashed: true, trashedAt: now }
            }
            return note
          })
          if (trashedNoteIds.size > 0) {
            saveNotes(nextNotes)
            for (const id of trashedNoteIds) {
              if (openTabIds.includes(id)) closeTab(id)
            }
            if (selected?.id && trashedNoteIds.has(selected.id)) setSelectedId(undefined)
          }
          if (subtreeIds.has(view as NoteFolder['id'])) {
            navigate('all')
          }
        }}
        onToggleFavoriteNotes={(targetNotes, favorite) => {
          const noteIds = new Set(targetNotes.map((n) => n.id))
          saveNotes(notes.map((n) => (noteIds.has(n.id) ? { ...n, favorite } : n)))
        }}
        onToggleNotesTag={(targetNotes, tag, add) => {
          const key = normalizeTag(tag)
          if (!key) return
          const noteIds = new Set(targetNotes.map((n) => n.id))
          saveNotes(
            latestVaultRef.current.notes.map((n) => {
              if (!noteIds.has(n.id)) return n
              if (add) {
                return hasTag(n.tags, key) ? n : { ...n, tags: [...n.tags, key] }
              }
              return hasTag(n.tags, key)
                ? { ...n, tags: n.tags.filter((t) => normalizeTag(t) !== key) }
                : n
            })
          )
        }}
        onPinFolders={(folderIds, pin) => {
          const idSet = new Set(folderIds)
          setFolderPins((prev) =>
            pin
              ? [...prev, ...folderIds.filter((id) => !prev.includes(id))]
              : prev.filter((id) => !idSet.has(id))
          )
        }}
        onSetFoldersIcon={(folderIds, icon) => {
          setIcons((prev) => {
            const next = { ...prev }
            for (const id of folderIds) next[id] = icon
            return next
          })
        }}
        onCreateTag={(tag) => createTag(tag)}
        onDeleteTag={deleteTag}
        shortcut={keys.Settings}
        folderPins={folderPins}
        folderIcons={icons}
        onFolderIcon={(id, icon) => setIcons((prev) => ({ ...prev, [id]: icon }))}
        onPinFolder={(id) => setFolderPins((prev) =>
          prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id])}
        onNavigate={navigate}
        onSettings={() => openSettings()}
        vaultName={vaultName}
        vaultPath={vaultPath}
        onOpenExternalFile={window.api?.externalFile ? openExternalFileFromDialog : undefined}
        onOpenFolder={window.api?.externalFile ? () => void openExternalFolder() : undefined}
        onRevealVault={vaultPath ? revealCurrentVault : undefined}
        openedFolders={openedFolders}
        onOpenExternalFolderFile={openExternalFolderFile}
        onRemoveExternalFolder={removeExternalFolder}
        onRefreshExternalFolder={refreshExternalFolder}
        onRevealExternalFolder={revealExternalFolder}
      />
      </ErrorBoundary>
      <main
        className="vault-main"
        data-editor-open={editorOpen}
        data-files-editor={editorOpen || undefined}
      >
        {!showingHome && (
          <header className="vault-topbar">
            <SidebarTrigger className="vault-tool" />
            {listPanelHidden && !isFolderView && view !== 'all' && view !== 'trash' && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="vault-tool cursor-pointer"
                aria-label="Show list panel"
                title="Show list panel"
                onClick={toggleListPanel}
              >
                <List size={15} aria-hidden="true" />
              </Button>
            )}
            <div className="vault-breadcrumb">
              <span>{vaultName}</span>
              <ChevronRight size={13} />
              <strong>{sectionName}</strong>
            </div>
            <div className="vault-search">
              <div className="vault-search-field" role="search">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchInput}
                  aria-label="Search notes"
                  placeholder="Search notes…"
                  value={query}
                  onChange={(event) => {
                    if (view === 'all') {
                      requestAnimationFrame(() => searchInput.current?.focus())
                    }
                    setActiveTabId('home')
                    setQuery(event.target.value)
                  }}
                />
                {query ? (
                  <button
                    type="button"
                    className="vault-search-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('')
                      searchInput.current?.focus()
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                ) : (
                  <kbd>{keys.Search}</kbd>
                )}
              </div>
              {editorVisible && selected && !selected.trashed && !selectedIsExternal && (
                <div className="vault-search-actions" role="group" aria-label="Note actions">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="vault-search-action"
                          aria-label={`Manage tags (${selected.tags.length} applied)`}
                          title="Manage tags"
                        />
                      }
                    >
                      <Tags aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={10} className="w-56 p-1.5">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Note tags</DropdownMenuLabel>
                        {allTags.length === 0 ? (
                          <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            No tags yet. Create one in the sidebar.
                          </div>
                        ) : (
                          allTags.map((tag) => (
                            <DropdownMenuCheckboxItem
                              key={tag}
                              checked={hasTag(selected.tags, tag)}
                              closeOnClick
                              onCheckedChange={() => toggleNoteTag(selected, tag)}
                            >
                              <span className="truncate">#{tag}</span>
                            </DropdownMenuCheckboxItem>
                          ))
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="vault-search-action"
                    aria-label="Favorite note"
                    aria-pressed={!!selected.favorite}
                    title={selected.favorite ? 'Remove favorite' : 'Add to favorites'}
                    onClick={() => updateNote(selected.id, { favorite: !selected.favorite })}
                  >
                    <Star aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="vault-search-action vault-search-trash"
                    aria-label="Move to trash"
                    title="Move to trash"
                    onClick={() => moveToTrash(selected)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </header>
        )}

        {vaultLoadError ? (
          <p role="alert" className="p-4 text-destructive">
            {vaultLoadError}
          </p>
        ) : view === 'trash' ? (
          <Suspense
            fallback={
              <div className="space-y-3 p-6">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            }
          >
            <ErrorBoundary title="Could not render Trash" onSecondaryAction={() => navigate('all')}>
            <TrashView
              trashedFolders={trashedFolders}
              allNotes={notes}
              allFolders={customFolders}
              searchTerm={query}
              onRestoreNote={restoreNote}
              onDeleteNoteForever={permanentlyDeleteNote}
              onRestoreFolder={restoreFolder}
              onDeleteFolderForever={permanentlyDeleteFolder}
              onEmptyTrash={emptyTrash}
            />
            </ErrorBoundary>
          </Suspense>
        ) : showingFolder && activeFolderOption ? (
          <ErrorBoundary title="Could not render folder" onSecondaryAction={() => navigate('all')}>
          <FolderView
            icons={icons}
            folder={activeFolderOption}
            customFolder={activeCustomFolder}
            allCustomFolders={activeCustomFolders}
            allNotes={notes}
            files={notes.filter((note) => !note.trashed && note.folder === activeFolderOption.id)}
            sort={sort}
            onSortChange={setSort}
            onNavigate={navigate}
            onCreateNote={createNote}
            onCreateFile={() => openFolderDialog({ mode: 'file', folder: activeCustomFolder })}
            onCreateSubfolder={
              activeCustomFolder
                ? () => openFolderDialog({ mode: 'create', parent: activeCustomFolder })
                : undefined
            }
            onRenameFolder={
              activeCustomFolder
                ? () => openFolderDialog({ mode: 'rename', folder: activeCustomFolder })
                : undefined
            }
            onDeleteFolder={
              activeCustomFolder
                ? () => openFolderDialog({ mode: 'delete', folder: activeCustomFolder })
                : undefined
            }
            onOpenFile={(note) => openNoteInTab(note, true)}
            onRenameFile={(note) => openFolderDialog({ mode: 'rename-file', note })}
            onToggleFavorite={(note) =>
              saveNotes(notes.map((n) => (n.id === note.id ? { ...n, favorite: !n.favorite } : n)))
            }
            onDeleteFile={(note) => {
              saveNotes(
                notes.map((n) =>
                  n.id === note.id ? { ...n, trashed: true, trashedAt: Date.now() } : n
                )
              )
              if (selected?.id === note.id) setSelectedId(undefined)
              if (openTabIds.includes(note.id)) closeTab(note.id)
            }}
          />
          </ErrorBoundary>
        ) : showingHome ? (
          <ErrorBoundary title="Could not render Home dashboard">
          <HomeDashboard
            vaultName={vaultName}
            files={homeFiles}
            folders={folderOptions}
            searchTerm={query}
            sort={sort}
            searchRef={searchInput}
            onSearchChange={setQuery}
            onSortChange={setSort}
            onQuickCreateNote={createNote}
            onQuickCreateFile={(ext) => {
              setNewFileExt(ext)
              openFolderDialog({ mode: 'file' })
            }}
            onCreateFolder={() => openFolderDialog({ mode: 'create' })}
            onOpenExternalFile={window.api?.externalFile ? openExternalFileFromDialog : undefined}
            onOpenFolderAsVault={window.api?.externalFile ? () => void openExternalFolder() : undefined}
            onOpenFile={(note) => openNoteInTab(note, true)}
            onRenameFile={(note) => openFolderDialog({ mode: 'rename-file', note })}
            onToggleFavorite={(note) =>
              saveNotes(notes.map((n) => (n.id === note.id ? { ...n, favorite: !n.favorite } : n)))
            }
            onDeleteFile={(note) => {
              saveNotes(
                notes.map((n) =>
                  n.id === note.id ? { ...n, trashed: true, trashedAt: Date.now() } : n
                )
              )
              if (selected?.id === note.id) setSelectedId(undefined)
              if (openTabIds.includes(note.id)) closeTab(note.id)
            }}
          />
          </ErrorBoundary>
        ) : (
          <div
            className="vault-panes"
            data-folder-view={isFolderView || view === 'all' || listPanelHidden || undefined}
          >
            <section
              className="vault-list"
              aria-label="Notes list"
              data-tag-panel={isTagView || undefined}
              hidden={isFolderView || view === 'all' || listPanelHidden}
            >
              <div className="vault-list-header">
                <div className="flex min-w-0 items-center gap-2.5">
                  {isTagView && activeTag && (
                    <span className="vault-list-tag-badge" aria-hidden="true">
                      <Hash size={16} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h1 className="truncate">{isTagView && activeTag ? activeTag : sectionName}</h1>
                      {!isFolderView && !isTagView && (
                        <span className="vault-list-count" aria-live="polite">
                          {visibleNotes.length}
                        </span>
                      )}
                    </div>
                    {isTagView && activeTag && (
                      <p className="vault-list-subtitle" aria-live="polite">
                        {visibleNotes.length} {visibleNotes.length === 1 ? 'item' : 'items'}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-none items-center gap-1.5">
                  {isTagView && activeTag && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="vault-tool vault-sort cursor-pointer"
                      aria-label={`New note tagged #${activeTag}`}
                      title={`New note tagged #${activeTag}`}
                      onClick={createNote}
                    >
                      <Plus size={16} />
                    </Button>
                  )}
                  {view !== 'recent' && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="vault-tool vault-sort cursor-pointer"
                            aria-label="Sort notes"
                            title="Sort notes"
                          />
                        }
                      >
                        <ArrowDownWideNarrow size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => setSort('updated')}>
                          Last edited {sort === 'updated' && <Check className="ml-auto" />}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setSort('title')}>
                          Title {sort === 'title' && <Check className="ml-auto" />}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="vault-tool vault-sort cursor-pointer"
                    aria-label="Hide list panel"
                    title="Hide list panel"
                    onClick={toggleListPanel}
                  >
                    <PanelLeftClose size={15} />
                  </Button>
                </div>
              </div>
              {!isFolderView && (
                <div className="vault-list-filters" role="tablist" aria-label="Filter by file type">
                  {(
                    [
                      ['all', 'All'],
                      ['notes', 'Notes'],
                      ['office', 'Docs'],
                      ['draw', 'Draw'],
                      ['archflow', 'ArchFlow'],
                      ['data', 'Data']
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={typeFilter === id}
                      onClick={() => {
                        setActiveTabId('home')
                        setSelectedId(undefined)
                        setTypeFilter(id)
                      }}
                      className="vault-list-filter-chip"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <ul
                ref={noteListRef}
                className="vault-note-list"
                data-tag-view={isTagView || undefined}
                tabIndex={isTagView ? -1 : undefined}
              >
                {visibleNotes.map((note) => {
                  const extLabel = note.fileName?.includes('.')
                    ? `.${note.fileName.split('.').pop()?.toLowerCase()}`
                    : '.md'
                  const extKey = extLabel.slice(1)
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        className="vault-note-row"
                        aria-current={selected?.id === note.id ? 'true' : undefined}
                        onClick={() => openNoteInTab(note, true)}
                      >
                        <span
                          className="vault-note-icon"
                          data-folder={note.folder ?? undefined}
                          data-ext={extKey}
                        >
                          {renderNoteTypeIcon(note.fileName)}
                        </span>
                        <span className="vault-note-summary">
                          <span className="vault-note-top">
                            <span className="vault-note-title">{noteName(note)}</span>
                            {note.favorite && (
                              <Star className="vault-favorite" size={12} aria-label="Favorite" />
                            )}
                          </span>
                          <span className="vault-note-meta">
                            <span className="vault-note-ext" data-ext={extKey}>
                              {extLabel}
                            </span>
                            <time dateTime={new Date(note.updatedAt).toISOString()}>
                              {dateShort.format(note.updatedAt)}
                            </time>
                          </span>
                        </span>
                      </button>
                      {isTagView && activeTag && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="vault-note-remove-tag"
                          aria-label={`Remove #${activeTag} from ${noteName(note)}`}
                          title={`Remove from #${activeTag}`}
                          onClick={(event) => {
                            const row = event.currentTarget.closest('li')
                            const nextAction =
                              row?.nextElementSibling?.querySelector<HTMLButtonElement>('.vault-note-remove-tag') ??
                              row?.previousElementSibling?.querySelector<HTMLButtonElement>('.vault-note-remove-tag')
                            const focusTarget = nextAction ?? noteListRef.current
                            focusTarget?.focus()
                            removeNoteTag(note.id, activeTag)
                          }}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      )}
                    </li>
                  )
                })}
                {!isFolderView && !visibleNotes.length && (
                  <li className="vault-list-empty">
                    {term
                      ? 'No matching notes'
                      : isTagView && activeTag
                        ? `No files tagged #${activeTag}`
                        : 'No notes in this view'}
                  </li>
                )}
              </ul>
            </section>

            <section
              className="vault-editor"
              data-mdx={!!selected?.fileName || undefined}
              aria-label="Note editor"
            >
              {selected ? (
                <>
                  {(isMobile || selected.trashed) && (
                    <div className="vault-editor-toolbar">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="vault-tool vault-back"
                        aria-label={
                          isFolderView
                            ? 'Back to folders'
                            : view === 'all'
                              ? 'Back to files'
                              : 'Back to notes'
                        }
                        onClick={() => {
                          if (isFolderView) setOpenMobile(true)
                          else if (view === 'all') selectTab('home')
                          else navigate(view)
                        }}
                      >
                        <ArrowLeft />
                      </Button>
                      {selected.trashed && (
                        <span className="vault-editor-location">
                          <Trash2 size={16} /> Trash · {trashDaysLeft(selected.trashedAt)}{' '}
                          {trashDaysLeft(selected.trashedAt) === 1 ? 'day' : 'days'} left
                        </span>
                      )}
                      {selected.trashed && (
                        <div className="vault-editor-actions">
                          <Button
                            variant="ghost"
                            className="vault-tool"
                            onClick={() => restoreNote(selected)}
                          >
                            <RotateCcw /> Restore
                          </Button>
                          <Button
                            variant="ghost"
                            className="vault-tool text-destructive"
                            onClick={() => permanentlyDeleteNote(selected.id)}
                          >
                            <Trash2 /> Delete forever
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  {windows.some((win) => win.id === selected.id) ? (
                    <button className="m-auto cursor-pointer underline" onClick={() => windowMap.current.get(selected.id)?.child.focus()}>
                      Show document in separate window
                    </button>
                  ) : renderEditor(selected)}
                </>
              ) : (
                <div className="vault-editor-empty">
                  <span>
                    <LibraryBig size={23} />
                  </span>
                  <h2>{term ? 'No matching notes' : 'The page is yours'}</h2>
                  {!term && (
                    <Button className="vault-empty-create" onClick={createNote}>
                      New note
                    </Button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      </div>
      <StatusBar
        activeNote={effectiveSelected}
        saveError={saveError}
        externalStatus={externalStatus}
        vaultPath={vaultPath}
        zoom={zoom}
        onZoomChange={setZoom}
      />
      <ErrorBoundary title="Command palette error" compact resetKey={String(commandOpen)}>
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        notes={notes}
        folderTitles={folderTitleMap}
        theme={resolvedTheme}
        onOpenNote={openFolderNote}
        onNavigate={navigate}
        onNewNote={createNote}
        onNewFile={() => openFolderDialog({ mode: 'file' })}
        onNewFolder={() => openFolderDialog({ mode: 'create' })}
        onOpenExternal={window.api?.externalFile ? () => void openExternalFileFromDialog() : undefined}
        onOpenFolder={window.api?.externalFile ? () => void openExternalFolder() : undefined}
        onToggleTheme={toggleThemeMode}
        onOpenSettings={() => openSettings()}
      />
      </ErrorBoundary>
      <ErrorBoundary title="Settings error" compact resetKey={String(settingsOpen)}>
      <SettingsDialog
        open={settingsOpen}
        initialTab={settingsTab}
        onOpenChange={setSettingsOpen}
        onThemeChange={setTheme}
        onThemeScheduleChange={setThemeSchedule}
        notes={notes}
        folders={customFolders}
        tags={allTags}
        initialVaultName={vaultName}
        initialVaultPath={vaultPath}
        flushVault={async () => {
          if (!activeVaultPath.current || vaultLoadError) {
            throw new Error('Open the vault successfully before continuing.')
          }
          drawingSaveRef.current?.()
          for (const win of windows) win.drawing.current?.()
          while (diskSaveTimer.current !== null || diskSaveInFlight.current || diskSaveFailed.current) {
            const ok = diskSaveTimer.current !== null || diskSaveFailed.current
              ? await flushDiskSave()
              : await diskSaveInFlight.current
            if (!ok) throw new Error('Could not save the active vault. NoteVault will stay open.')
          }
        }}
        beforeVaultChange={flushBeforeVaultChange}
        onVaultChanged={applyVaultState}
      />
      </ErrorBoundary>
    </div>
  )
}
