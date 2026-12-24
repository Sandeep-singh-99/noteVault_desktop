import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type ReactNode,
  type RefObject
} from 'react'
import {
  CaptureUpdateAction,
  Excalidraw,
  FONT_FAMILY,
  Footer,
  MainMenu,
  MIME_TYPES,
  THEME,
  TTDDialog,
  WelcomeScreen,
  convertToExcalidrawElements,
  exportToBlob,
  exportToClipboard,
  exportToSvg,
  languages,
  loadFromBlob,
  newElementWith,
  restore,
  serializeAsJSON,
  useHandleLibrary
} from '@excalidraw/excalidraw'
import type { ExcalidrawElementSkeleton } from '@excalidraw/excalidraw/data/transform'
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
  Activity,
  AlertOctagon,
  AlertTriangle,
  AppWindow,
  Archive,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Binary,
  BookOpen,
  Bookmark,
  Bot,
  Boxes,
  Braces,
  Brackets,
  Brain,
  Briefcase,
  Bug,
  Building2,
  Cable,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  ClipboardCopy,
  Clock,
  Cloud,
  Code2,
  Compass,
  Container,
  Cpu,
  CreditCard,
  Crosshair,
  Database,
  Diamond,
  DollarSign,
  Download,
  Expand,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  Filter,
  Fingerprint,
  Flag,
  FlaskConical,
  Focus,
  Folder,
  Gauge,
  GitBranch,
  GitCommitHorizontal,
  GitCompareArrows,
  GitFork,
  GitMerge,
  GitPullRequest,
  Globe,
  GraduationCap,
  Grid2x2,
  Hammer,
  Handshake,
  HardDrive,
  HeartPulse,
  HelpCircle,
  Hexagon,
  History,
  Hourglass,
  Image as ImageIcon,
  Inbox,
  Info,
  Kanban,
  Key,
  KeyRound,
  Keyboard,
  Laptop,
  Layers,
  Layers3,
  LifeBuoy,
  Lightbulb,
  LineChart,
  Link2,
  ListChecks,
  ListOrdered,
  Lock,
  LockOpen,
  Mail,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  MemoryStick,
  MessageCircle,
  MessageSquare,
  Mic,
  Microscope,
  Monitor,
  Moon,
  Network,
  Package,
  Paperclip,
  PauseCircle,
  PenLine,
  PenTool,
  Phone,
  PieChart,
  Pin,
  PlayCircle,
  Presentation,
  Puzzle,
  QrCode,
  Radar,
  Radio,
  Receipt,
  RefreshCw,
  Regex,
  Repeat,
  Rocket,
  RotateCcw,
  Router,
  Scale,
  ScanLine,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Shrink,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SquareDashed,
  SquareFunction,
  SquareTerminal,
  Stamp,
  Star,
  StickyNote,
  Sun,
  Table2,
  Tag,
  Target,
  Terminal,
  TestTube2,
  ThumbsUp,
  Ticket,
  Timer,
  TrendingUp,
  Trophy,
  Upload,
  Usb,
  User,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wallet,
  Webhook,
  Wifi,
  WifiOff,
  Workflow,
  Wrench,
  X,
  XCircle,
  Zap,
  type LucideIcon
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { HintTooltip } from '@/components/ui/tooltip'
import {
  ICON_GROUPS,
  SYSTEM_DESIGN_BLOCKS,
  SYSTEM_DESIGN_CATEGORIES,
  SYSTEM_DESIGN_TONES,
  buildBlockSkeletons,
  type IconGroup,
  type SystemDesignCategory,
  type SystemDesignIconKey,
  type SystemDesignSkeleton
} from './system-design-kits'

const CORE_NODE_CATEGORY_IDS = new Set<SystemDesignCategory>([
  'frontend',
  'mobile',
  'backend',
  'ai',
  'data',
  'messaging',
  'ops',
  'layout'
])
const CLOUD_NODE_CATEGORY_IDS = new Set<SystemDesignCategory>(['aws', 'gcp', 'azure', 'platforms'])

const BLOCK_ICONS: Record<SystemDesignIconKey, LucideIcon> = {
  user: User,
  web: AppWindow,
  spa: Globe,
  ssr: Layers,
  state: RefreshCw,
  ui: Grid2x2,
  cdn: Globe,
  realtime: Radio,
  pwa: WifiOff,
  mobile: Smartphone,
  apple: Smartphone,
  android: Smartphone,
  bell: Bell,
  sync: RefreshCw,
  link: Link2,
  lb: GitFork,
  proxy: ArrowLeftRight,
  nginx: Hexagon,
  gateway: Shield,
  server: Server,
  service: Cpu,
  api: Braces,
  graphql: Hexagon,
  grpc: Workflow,
  worker: Cloud,
  serverless: Zap,
  clock: Clock,
  ai: Sparkles,
  agent: Bot,
  rag: Layers,
  vector: Database,
  embed: Braces,
  gpu: Cpu,
  tools: Wrench,
  prompt: MessageSquare,
  memory: Database,
  docling: FileText,
  graph: Network,
  audio: Mic,
  vision: Eye,
  registry: Package,
  hitl: UserCheck,
  sql: Database,
  nosql: Database,
  cache: Zap,
  storage: HardDrive,
  search: Search,
  timeseries: TrendingUp,
  warehouse: BarChart3,
  queue: ListOrdered,
  bus: Workflow,
  pubsub: Radio,
  dlq: AlertOctagon,
  webhook: Webhook,
  cdc: RefreshCw,
  k8s: Container,
  docker: Container,
  cicd: GitBranch,
  auth: Lock,
  waf: Shield,
  vault: KeyRound,
  dns: Globe,
  metrics: Activity,
  external: ExternalLink,
  flag: Flag,
  zone: SquareDashed,
  decision: Diamond,
  step: CircleDot,
  note: StickyNote,
  // Coding & DevTools
  code: Code2,
  terminal: Terminal,
  filecode: FileCode2,
  binary: Binary,
  regex: Regex,
  bug: Bug,
  func: SquareFunction,
  pkg: Package,
  hammer: Hammer,
  settings: Settings,
  sliders: SlidersHorizontal,
  layers3: Layers3,
  puzzle: Puzzle,
  brackets: Brackets,
  keyboard: Keyboard,
  monitor: Monitor,
  laptop: Laptop,
  usb: Usb,
  circuit: Cpu,
  ram: MemoryStick,
  // Git & CI
  gitcommit: GitCommitHorizontal,
  gitpr: GitPullRequest,
  gitmerge: GitMerge,
  gitcompare: GitCompareArrows,
  tag: Tag,
  history: History,
  rocket: Rocket,
  archive: Archive,
  rollback: RotateCcw,
  filter: Filter,
  // Testing, Security, Network & Observe
  testtube: TestTube2,
  flask: FlaskConical,
  gauge: Gauge,
  shieldcheck: ShieldCheck,
  shieldalert: ShieldAlert,
  fingerprint: Fingerprint,
  key: Key,
  scan: ScanLine,
  router: Router,
  wifi: Wifi,
  cable: Cable,
  ssh: SquareTerminal,
  shieldban: ShieldBan,
  lockopen: LockOpen,
  siren: Siren,
  heartpulse: HeartPulse,
  microscope: Microscope,
  target: Target,
  crosshair: Crosshair,
  radar: Radar,
  // Workflow & Business
  lightbulb: Lightbulb,
  brain: Brain,
  kanban: Kanban,
  checklist: ListChecks,
  calendar: Calendar,
  timer: Timer,
  hourglass: Hourglass,
  bookmark: Bookmark,
  trophy: Trophy,
  book: BookOpen,
  pen: PenLine,
  presentation: Presentation,
  mail: Mail,
  inbox: Inbox,
  send: Send,
  chat: MessageCircle,
  phone: Phone,
  video: Video,
  users: Users,
  userplus: UserPlus,
  briefcase: Briefcase,
  building: Building2,
  handshake: Handshake,
  wallet: Wallet,
  card: CreditCard,
  receipt: Receipt,
  dollar: DollarSign,
  scale: Scale,
  lifebuoy: LifeBuoy,
  ticket: Ticket,
  megaphone: Megaphone,
  thumbsup: ThumbsUp,
  star: Star,
  folder: Folder,
  paperclip: Paperclip,
  alert: AlertTriangle,
  info: Info,
  help: HelpCircle,
  checkcircle: CheckCircle2,
  xcircle: XCircle,
  play: PlayCircle,
  pause: PauseCircle,
  repeat: Repeat,
  compass: Compass,
  map: MapIcon,
  piechart: PieChart,
  linechart: LineChart,
  table: Table2,
  calculator: Calculator,
  qrcode: QrCode,
  graduation: GraduationCap,
  stamp: Stamp,
  pin: Pin
}

function materializeSkeletons(skeletons: SystemDesignSkeleton[]): OrderedExcalidrawElement[] {
  const converted = convertToExcalidrawElements(
    skeletons as unknown as ExcalidrawElementSkeleton[],
    { regenerateIds: false }
  )
  const groupMap = new Map<string, readonly string[]>()
  for (const skel of skeletons) {
    if ('groupIds' in skel && skel.groupIds?.length) {
      groupMap.set(skel.id, skel.groupIds)
    }
  }
  if (!groupMap.size) return converted
  return converted.map((el) => {
    const groups = groupMap.get(el.id)
    if (!groups) return el
    return newElementWith(el, { groupIds: groups })
  })
}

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

interface PendingSaveEntry {
  noteId: string
  commit: () => void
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
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved')
  const [trayOpen, setTrayOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<SystemDesignCategory>('frontend')
  const [lastNodeCategory, setLastNodeCategory] = useState<SystemDesignCategory>('frontend')
  const [activeIconGroup, setActiveIconGroup] = useState<IconGroup | 'all'>('all')
  const [blockQuery, setBlockQuery] = useState('')
  const [recentBlockIds, setRecentBlockIds] = useState<string[]>([])

  const containerRef = useRef<HTMLElement>(null)
  const saveTimerRef = useRef<number | null>(null)
  const pendingSaveRef = useRef<PendingSaveEntry | null>(null)
  const lastSavedRef = useRef<string>(value)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const insertCounterRef = useRef(1)
  const stepCounterRef = useRef(1)
  const onChangeRef = useRef(onChange)
  const noteIdRef = useRef(noteId)

  useEffect(() => {
    onChangeRef.current = onChange
    noteIdRef.current = noteId
  }, [onChange, noteId])

  useEffect(() => {
    stepCounterRef.current = 1
  }, [noteId])

  useHandleLibrary({ excalidrawAPI })

  const initialData = useMemo(() => parseInitialScene(value), [noteId])

  useEffect(() => {
    lastSavedRef.current = value
  }, [value])

  const flushPendingSave = useCallback((): void => {
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = null
    const pending = pendingSaveRef.current
    pendingSaveRef.current = null
    pending?.commit()
    setSaveState('saved')
  }, [])

  useEffect(() => {
    if (flushSaveRef) flushSaveRef.current = flushPendingSave
    return () => {
      if (flushSaveRef?.current === flushPendingSave) flushSaveRef.current = null
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null
      pending?.commit()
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

      const capturedNoteId = noteIdRef.current
      const capturedOnChange = onChangeRef.current
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
      }
      setSaveState('saving')
      pendingSaveRef.current = {
        noteId: capturedNoteId,
        commit: () => {
          const serialized = serializeAsJSON(elements, appState, files, 'local')
          if (capturedNoteId === noteIdRef.current && serialized === lastSavedRef.current) return
          if (capturedNoteId === noteIdRef.current) lastSavedRef.current = serialized
          capturedOnChange(serialized)
        }
      }
      saveTimerRef.current = window.setTimeout(flushPendingSave, 300)
    },
    [flushPendingSave, readOnly]
  )

  const handleLibraryChange = useCallback((items: LibraryItems) => {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const getViewportCenter = useCallback((): { x: number; y: number } => {
    if (!excalidrawAPI) return { x: 480, y: 300 }
    const appState = excalidrawAPI.getAppState()
    const zoom = appState.zoom?.value || 1
    return {
      x: Math.round(appState.width / (2 * zoom) - appState.scrollX),
      y: Math.round(appState.height / (2 * zoom) - appState.scrollY)
    }
  }, [excalidrawAPI])

  const handleInsertBlock = useCallback(
    (blockId: string) => {
      if (!excalidrawAPI || readOnly) return
      const nonce = `${Date.now().toString(36)}-${insertCounterRef.current++}`
      const stepNum = blockId === 'step-badge' ? stepCounterRef.current++ : undefined
      const center = getViewportCenter()
      const offset = ((insertCounterRef.current % 4) - 1.5) * 18
      const skeletons = buildBlockSkeletons(
        blockId,
        { x: center.x + offset, y: center.y + offset },
        nonce,
        stepNum,
        FONT_FAMILY.Helvetica
      )
      if (!skeletons.length) return

      const created = materializeSkeletons(skeletons)
      const existing = excalidrawAPI.getSceneElements()
      const selectedElementIds: Record<string, true> = Object.fromEntries(
        created
          .filter((el) => el.type !== 'text' || !el.containerId)
          .map((el) => [el.id, true as const])
      )
      excalidrawAPI.updateScene({
        elements: [...existing, ...created],
        appState: {
          selectedElementIds,
          activeTool: {
            type: 'selection',
            customType: null,
            locked: false,
            lastActiveTool: null
          }
        },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY
      })
      setRecentBlockIds((prev) => [blockId, ...prev.filter((id) => id !== blockId)].slice(0, 4))
    },
    [excalidrawAPI, getViewportCenter, readOnly]
  )

  const categoryCounts = useMemo(() => {
    const counts = new Map<SystemDesignCategory, number>()
    for (const b of SYSTEM_DESIGN_BLOCKS) {
      counts.set(b.category, (counts.get(b.category) ?? 0) + 1)
    }
    return counts
  }, [])

  const totalNodeCount = useMemo(
    () => SYSTEM_DESIGN_BLOCKS.length - (categoryCounts.get('icons') ?? 0),
    [categoryCounts]
  )
  const totalIconCount = categoryCounts.get('icons') ?? 0
  const coreCategories = useMemo(
    () => SYSTEM_DESIGN_CATEGORIES.filter((c) => CORE_NODE_CATEGORY_IDS.has(c.id)),
    []
  )
  const cloudCategories = useMemo(
    () => SYSTEM_DESIGN_CATEGORIES.filter((c) => CLOUD_NODE_CATEGORY_IDS.has(c.id)),
    []
  )
  const iconGroupLabelMap = useMemo(() => new Map(ICON_GROUPS.map((g) => [g.id, g.label])), [])

  const selectNodeCategory = useCallback((cat: SystemDesignCategory) => {
    setActiveCategory(cat)
    if (cat !== 'icons') setLastNodeCategory(cat)
  }, [])

  const categoryLabelMap = useMemo(() => {
    return new Map(SYSTEM_DESIGN_CATEGORIES.map((c) => [c.id, c.label]))
  }, [])

  const recentBlocks = useMemo(() => {
    if (blockQuery.trim() || !recentBlockIds.length) return []
    return recentBlockIds
      .map((id) => SYSTEM_DESIGN_BLOCKS.find((b) => b.id === id))
      .filter((b): b is (typeof SYSTEM_DESIGN_BLOCKS)[number] => Boolean(b))
  }, [blockQuery, recentBlockIds])

  const filteredBlocks = useMemo(() => {
    const q = blockQuery.trim().toLowerCase()
    if (!q) {
      if (activeCategory === 'icons' && activeIconGroup !== 'all') {
        return SYSTEM_DESIGN_BLOCKS.filter(
          (b) => b.category === 'icons' && b.group === activeIconGroup
        )
      }
      return SYSTEM_DESIGN_BLOCKS.filter((b) => b.category === activeCategory)
    }
    return SYSTEM_DESIGN_BLOCKS.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.subtitle.toLowerCase().includes(q) ||
        b.shortLabel.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.keywords.some((k) => k.includes(q))
    )
  }, [activeCategory, activeIconGroup, blockQuery])

  const isSearching = blockQuery.trim().length > 0
  const { matchedNodes, matchedIcons } = useMemo(() => {
    if (!isSearching) return { matchedNodes: [], matchedIcons: [] }
    const nodes: (typeof SYSTEM_DESIGN_BLOCKS)[number][] = []
    const icons: (typeof SYSTEM_DESIGN_BLOCKS)[number][] = []
    for (const block of filteredBlocks) {
      if (block.category === 'icons') icons.push(block)
      else nodes.push(block)
    }
    return { matchedNodes: nodes, matchedIcons: icons }
  }, [filteredBlocks, isSearching])

  const renderBlockTile = (
    block: (typeof SYSTEM_DESIGN_BLOCKS)[number],
    hint: string
  ): JSX.Element => {
    const Icon = BLOCK_ICONS[block.icon]
    const tone = SYSTEM_DESIGN_TONES[block.tone]
    const isIconOnly = block.category === 'icons'
    return (
      <button
        key={block.id}
        type="button"
        className="vault-excalidraw-node-tile"
        data-kind={isIconOnly ? 'icon' : 'node'}
        style={{ '--node-accent': tone.accent } as CSSProperties}
        title={`${block.title}${isIconOnly ? ' (Icon only)' : ''}${block.subtitle ? ` — ${block.subtitle}` : ''}\n${block.description}`}
        onClick={() => handleInsertBlock(block.id)}
      >
        <span className="vault-excalidraw-node-icon">
          <Icon size={15} strokeWidth={1.85} aria-hidden="true" />
        </span>
        <span className="vault-excalidraw-node-meta">
          <span className="vault-excalidraw-node-name">{block.shortLabel}</span>
          <span className="vault-excalidraw-node-sub">{hint}</span>
        </span>
      </button>
    )
  }

  const baseName = fileName.replace(/\.excalidraw$/i, '') || 'drawing'

  async function handleExportPng(options?: {
    transparent?: boolean
    scale?: 1 | 2
    forceLight?: boolean
  }): Promise<void> {
    if (!excalidrawAPI) return
    const elements = excalidrawAPI.getSceneElements()
    if (!elements.length) {
      toast.info('Canvas is empty')
      return
    }
    const appState = excalidrawAPI.getAppState()
    const blob = await exportToBlob({
      elements,
      appState: {
        ...appState,
        exportBackground: !options?.transparent,
        exportWithDarkMode: options?.forceLight ? false : theme === THEME.DARK
      },
      files: excalidrawAPI.getFiles(),
      mimeType: MIME_TYPES.png,
      exportPadding: 24,
      getDimensions: (width, height) => {
        const scale = options?.scale ?? 1
        return { width: width * scale, height: height * scale, scale }
      }
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const suffix = options?.transparent ? '-transparent' : options?.scale === 2 ? '@2x' : ''
    a.download = `${baseName}${suffix}.png`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(
      options?.transparent
        ? 'Exported transparent PNG'
        : options?.scale === 2
          ? 'Exported crisp 2× PNG'
          : options?.forceLight
            ? 'Exported light PNG'
            : 'Exported PNG'
    )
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
      const scene = await loadFromBlob(
        file,
        excalidrawAPI.getAppState(),
        excalidrawAPI.getSceneElements()
      )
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
            <HintTooltip label="Toggle system design blocks tray">
              <Button
                type="button"
                variant={trayOpen ? 'secondary' : 'outline'}
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                aria-pressed={trayOpen}
                onClick={() => setTrayOpen((v) => !v)}
              >
                <Boxes size={13} aria-hidden="true" />
                Blocks
              </Button>
            </HintTooltip>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                />
              }
            >
              <Download size={13} aria-hidden="true" />
              Export
              <ChevronDown size={12} aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Image & file export</DropdownMenuLabel>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => void handleExportPng({ scale: 2 })}
                >
                  <ImageIcon size={14} />
                  <span>PNG (2× crisp)</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => void handleExportPng({ transparent: true, scale: 2 })}
                >
                  <ImageIcon size={14} />
                  <span>PNG (Transparent)</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => void handleExportPng({ forceLight: true, scale: 2 })}
                >
                  <Sun size={14} />
                  <span>PNG (Light mode)</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => void handleExportSvg()}>
                  <Download size={14} />
                  <span>SVG vector</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" onClick={() => void handleCopyPng()}>
                  <ClipboardCopy size={14} />
                  <span>Copy PNG</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem className="cursor-pointer" onClick={handleExportJson}>
                  <Download size={14} />
                  <span>Export .excalidraw</span>
                </DropdownMenuItem>
                {!readOnly && (
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>Import .excalidraw</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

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
              {isFullscreen ? (
                <Shrink size={13} aria-hidden="true" />
              ) : (
                <Expand size={13} aria-hidden="true" />
              )}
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

      <div className="vault-excalidraw-shell">
        {trayOpen && !readOnly && (
          <aside className="vault-excalidraw-tray" aria-label="Architecture Kit">
            <div className="vault-excalidraw-tray-head">
              <div className="flex min-w-0 items-center gap-2">
                <span className="vault-excalidraw-tray-badge">
                  <Boxes size={14} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs leading-tight font-semibold">
                      Architecture Kit
                    </span>
                    <span className="vault-excalidraw-count-pill">
                      {SYSTEM_DESIGN_BLOCKS.length}
                    </span>
                  </div>
                  <span className="block truncate text-[10px] leading-tight text-muted-foreground">
                    Click any node to insert
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="h-6 w-6 shrink-0"
                aria-label="Close blocks tray"
                onClick={() => setTrayOpen(false)}
              >
                <X size={13} />
              </Button>
            </div>

            <div className="vault-excalidraw-search-wrap">
              <Search size={13} aria-hidden="true" className="vault-excalidraw-search-icon" />
              <Input
                value={blockQuery}
                onChange={(e) => setBlockQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && blockQuery) {
                    e.stopPropagation()
                    setBlockQuery('')
                  }
                }}
                placeholder={`Search ${SYSTEM_DESIGN_BLOCKS.length} nodes…`}
                aria-label="Filter system design blocks"
                className="h-8 pr-7 pl-7.5 text-xs"
              />
              {blockQuery && (
                <button
                  type="button"
                  className="vault-excalidraw-search-clear"
                  aria-label="Clear search"
                  onClick={() => setBlockQuery('')}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {!blockQuery.trim() && (
              <div className="vault-excalidraw-nav">
                <div
                  className="vault-excalidraw-mode-switch"
                  role="tablist"
                  aria-label="Kit library mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory !== 'icons'}
                    className="vault-excalidraw-mode-btn"
                    data-active={activeCategory !== 'icons' || undefined}
                    onClick={() => setActiveCategory(lastNodeCategory)}
                  >
                    <Boxes size={12} aria-hidden="true" />
                    <span>Nodes</span>
                    <span className="vault-excalidraw-mode-count">{totalNodeCount}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'icons'}
                    className="vault-excalidraw-mode-btn"
                    data-active={activeCategory === 'icons' || undefined}
                    onClick={() => setActiveCategory('icons')}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <span>Icons</span>
                    <span className="vault-excalidraw-mode-count">{totalIconCount}</span>
                  </button>
                </div>

                {activeCategory !== 'icons' ? (
                  <div className="vault-excalidraw-tab-groups">
                    <div className="vault-excalidraw-tab-group">
                      <span className="vault-excalidraw-tab-group-label">Core</span>
                      <div
                        className="vault-excalidraw-tray-tabs"
                        role="tablist"
                        aria-label="Core architecture categories"
                      >
                        {coreCategories.map((cat) => {
                          const count = categoryCounts.get(cat.id) ?? 0
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              role="tab"
                              aria-selected={activeCategory === cat.id}
                              className="vault-excalidraw-tray-tab"
                              data-active={activeCategory === cat.id || undefined}
                              title={`${cat.label} (${count})`}
                              onClick={() => selectNodeCategory(cat.id)}
                            >
                              {cat.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="vault-excalidraw-tab-group">
                      <span className="vault-excalidraw-tab-group-label">Cloud</span>
                      <div
                        className="vault-excalidraw-tray-tabs"
                        role="tablist"
                        aria-label="Cloud provider categories"
                      >
                        {cloudCategories.map((cat) => {
                          const count = categoryCounts.get(cat.id) ?? 0
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              role="tab"
                              aria-selected={activeCategory === cat.id}
                              className="vault-excalidraw-tray-tab"
                              data-active={activeCategory === cat.id || undefined}
                              title={`${cat.label} (${count})`}
                              onClick={() => selectNodeCategory(cat.id)}
                            >
                              {cat.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="vault-excalidraw-tab-group">
                    <span className="vault-excalidraw-tab-group-label">Filter icons</span>
                    <div
                      className="vault-excalidraw-tray-tabs"
                      data-cols="3"
                      role="tablist"
                      aria-label="Icon groups"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeIconGroup === 'all'}
                        className="vault-excalidraw-tray-tab"
                        data-active={activeIconGroup === 'all' || undefined}
                        onClick={() => setActiveIconGroup('all')}
                      >
                        All
                      </button>
                      {ICON_GROUPS.map((grp) => (
                        <button
                          key={grp.id}
                          type="button"
                          role="tab"
                          aria-selected={activeIconGroup === grp.id}
                          className="vault-excalidraw-tray-tab"
                          data-active={activeIconGroup === grp.id || undefined}
                          onClick={() => setActiveIconGroup(grp.id)}
                        >
                          {grp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="vault-excalidraw-tray-scroll">
              {recentBlocks.length > 0 && (
                <section className="vault-excalidraw-section" aria-label="Recently used nodes">
                  <div className="vault-excalidraw-section-head">
                    <span>Recent</span>
                    <button
                      type="button"
                      className="vault-excalidraw-link-btn"
                      onClick={() => setRecentBlockIds([])}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="vault-excalidraw-recent-row">
                    {recentBlocks.map((block) => {
                      const Icon = BLOCK_ICONS[block.icon]
                      const tone = SYSTEM_DESIGN_TONES[block.tone]
                      const isIconOnly = block.category === 'icons'
                      return (
                        <HintTooltip
                          key={block.id}
                          label={isIconOnly ? `Insert ${block.title} (icon only)` : `Insert ${block.title}`}
                        >
                          <button
                            type="button"
                            className="vault-excalidraw-recent-btn"
                            data-kind={isIconOnly ? 'icon' : 'node'}
                            style={{ '--node-accent': tone.accent } as CSSProperties}
                            onClick={() => handleInsertBlock(block.id)}
                          >
                            <Icon size={14} strokeWidth={1.85} aria-hidden="true" />
                          </button>
                        </HintTooltip>
                      )
                    })}
                  </div>
                </section>
              )}

              {isSearching ? (
                filteredBlocks.length === 0 ? (
                  <section className="vault-excalidraw-section">
                    <div className="vault-excalidraw-section-head">
                      <span>Matches</span>
                      <span className="tabular-nums">0</span>
                    </div>
                    <div className="vault-excalidraw-empty">
                      <Search size={18} strokeWidth={1.6} aria-hidden="true" />
                      <p>No nodes or icons match “{blockQuery.trim()}”</p>
                      <button
                        type="button"
                        className="vault-excalidraw-link-btn"
                        onClick={() => setBlockQuery('')}
                      >
                        Clear search
                      </button>
                    </div>
                  </section>
                ) : (
                  <>
                    {matchedNodes.length > 0 && (
                      <section className="vault-excalidraw-section" aria-label="Matching nodes">
                        <div className="vault-excalidraw-section-head">
                          <span className="vault-excalidraw-match-label">
                            <span>Nodes</span>
                            <span className="vault-excalidraw-kind-pill">Card</span>
                          </span>
                          <span className="tabular-nums">{matchedNodes.length}</span>
                        </div>
                        <div className="vault-excalidraw-tray-list">
                          {matchedNodes.map((block) =>
                            renderBlockTile(
                              block,
                              categoryLabelMap.get(block.category) ?? block.subtitle
                            )
                          )}
                        </div>
                      </section>
                    )}

                    {matchedIcons.length > 0 && (
                      <section className="vault-excalidraw-section" aria-label="Matching icons">
                        <div className="vault-excalidraw-section-head">
                          <span className="vault-excalidraw-match-label">
                            <span>Icons</span>
                            <span className="vault-excalidraw-kind-pill" data-kind="icon">
                              Icon only
                            </span>
                          </span>
                          <span className="tabular-nums">{matchedIcons.length}</span>
                        </div>
                        <div className="vault-excalidraw-tray-list">
                          {matchedIcons.map((block) =>
                            renderBlockTile(block, block.subtitle || block.description)
                          )}
                        </div>
                      </section>
                    )}
                  </>
                )
              ) : (
                <section className="vault-excalidraw-section">
                  <div className="vault-excalidraw-section-head">
                    <span className="vault-excalidraw-match-label">
                      <span>
                        {activeCategory === 'icons' && activeIconGroup !== 'all'
                          ? (iconGroupLabelMap.get(activeIconGroup) ?? 'Icons')
                          : (categoryLabelMap.get(activeCategory) ?? activeCategory)}
                      </span>
                      {activeCategory === 'icons' && (
                        <span className="vault-excalidraw-kind-pill" data-kind="icon">
                          Icon only
                        </span>
                      )}
                    </span>
                    <span className="tabular-nums">{filteredBlocks.length}</span>
                  </div>
                  <div className="vault-excalidraw-tray-list">
                    {filteredBlocks.map((block) =>
                      renderBlockTile(block, block.subtitle || block.description)
                    )}
                  </div>
                </section>
              )}
            </div>
          </aside>
        )}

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
              <MainMenu.Item onSelect={handleExportJson}>Export .excalidraw</MainMenu.Item>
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
                <WelcomeScreen.Center.Heading>NoteVault Whiteboard</WelcomeScreen.Center.Heading>
                <WelcomeScreen.Center.Menu>
                  <WelcomeScreen.Center.MenuItemLoadScene />
                  <WelcomeScreen.Center.MenuItemHelp />
                </WelcomeScreen.Center.Menu>
              </WelcomeScreen.Center>
            </WelcomeScreen>

            <Footer>
              <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
                <span>{elementCount} items</span>
                {!readOnly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
                  </>
                )}
              </div>
            </Footer>

            <TTDDialog __fallback />
          </Excalidraw>
        </div>
      </div>
    </article>
  )
}
