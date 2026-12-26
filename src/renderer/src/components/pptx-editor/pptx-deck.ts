export type SlideLayout =
  'title' | 'content' | 'two-column' | 'section' | 'image' | 'table' | 'chart' | 'media' | 'shapes'
export type SlideTheme = 'light' | 'dark' | 'royal' | 'warm' | 'emerald' | 'slate'
export type SlideAlign = 'left' | 'center' | 'right'
export type SlideTransition = 'none' | 'fade' | 'slide' | 'push' | 'wipe' | 'zoom' | 'flip'
export type SlideChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'area' | 'radar'
export type SlideShapeKind =
  | 'rect'
  | 'roundRect'
  | 'ellipse'
  | 'triangle'
  | 'rightArrow'
  | 'leftArrow'
  | 'star5'
  | 'diamond'
  | 'line'
export type SlideMediaType = 'video' | 'audio' | 'online'

export interface SlideChartSeries {
  name: string
  values: number[]
  color?: string
}

export interface SlideChart {
  type: SlideChartType
  title?: string
  categories: string[]
  series: SlideChartSeries[]
  showLegend?: boolean
  showValue?: boolean
}

export interface SlideShape {
  id: string
  kind: SlideShapeKind
  x: number
  y: number
  w: number
  h: number
  fill?: string
  line?: string
  text?: string
  textColor?: string
}

export interface SlideMedia {
  type: SlideMediaType
  src: string
  name?: string
}

export type Motion = 'none' | 'fade' | 'zoom' | 'fly' | 'wipe' | 'bounce' | 'slide' | 'push' | 'flip'
export interface SlideComment {
  id: string
  text: string
  author?: string
  createdAt: string
  resolved?: boolean
}
export interface TextRun {
  text: string
  font?: string
  size?: number
  bold?: boolean
  weight?: number
  italic?: boolean
  underline?: boolean
  color?: string
  icon?: string
}
export interface TextParagraph {
  align?: SlideAlign
  spaceBefore?: number
  spaceAfter?: number
  lineSpacing?: number
  runs: TextRun[]
}
export interface CanvasItem {
  id: string
  kind: 'text' | 'image' | 'shape' | 'icon' | 'code' | 'math' | 'chart' | 'table' | 'media'
  x: number
  y: number
  w: number
  h: number
  text?: string
  paragraphs?: TextParagraph[]
  valign?: 'top' | 'middle' | 'bottom'
  padding?: [number, number, number, number]
  src?: string
  shape?: SlideShapeKind
  rotation?: number
  group?: string
  locked?: boolean
  font?: string
  size?: number
  bold?: boolean
  weight?: number
  italic?: boolean
  underline?: boolean
  align?: SlideAlign
  color?: string
  fill?: string
  fillOpacity?: number
  border?: string
  strokeWidth?: number
  radius?: number
  shadow?: boolean
  opacity?: number
  language?: string
  href?: string
  lineHeight?: number
  strokeStyle?: 'solid' | 'dashed' | 'dotted'
  arrowStart?: boolean
  arrowEnd?: boolean
  crop?: number
  panX?: number
  panY?: number
  effect?: Motion
  delay?: number
  duration?: number
  click?: boolean
  order?: number
  templateRole?: 'decor' | 'kicker' | 'title' | 'subtitle'
  chart?: SlideChart
  media?: SlideMedia
}
export interface SlideMaster {
  width?: number
  height?: number
  font?: string
  ink?: string
  paper?: string
  accent?: string
  logo?: string
  showDate?: boolean
  footerAlign?: SlideAlign
}
export interface PptxSlide {
  objects?: CanvasItem[]
  freeform?: boolean
  backdrop?: string
  backdropBlur?: number
  backdropDim?: number
  gradient?: string
  gradientAngle?: number
  comments?: SlideComment[]
  motion?: Motion
  speed?: number
  advance?: number
  id: string
  layout: SlideLayout
  title: string
  subtitle?: string
  body: string
  rightBody?: string
  leftHeading?: string
  rightHeading?: string
  imageUrl?: string
  imageSizing?: 'contain' | 'cover'
  imageRounding?: boolean
  imageFlipH?: boolean
  imageFlipV?: boolean
  tableData?: string[][]
  chart?: SlideChart
  media?: SlideMedia
  shapes?: SlideShape[]
  theme?: SlideTheme
  bgColor?: string
  textColor?: string
  hidden?: boolean
  align?: SlideAlign
  fontSize?: 'sm' | 'md' | 'lg'
  fontSizePt?: number
  fontFamily?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  notes?: string
}

export const slideFontFamilies = [
  'Segoe UI',
  'Calibri',
  'Arial',
  'Georgia',
  'Times New Roman',
  'Verdana',
  'Trebuchet MS',
  'Consolas'
] as const

export const slideFontSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 44, 54] as const

export interface PptxDeck {
  master?: SlideMaster
  versions?: { date: string; label?: string; body: string }[]
  importWarning?: string
  version: 1
  theme: SlideTheme
  transition?: SlideTransition
  showSlideNumbers?: boolean
  footerText?: string
  slides: PptxSlide[]
}

export const slideThemes: Record<
  SlideTheme,
  {
    label: string
    bg: string
    fg: string
    muted: string
    accent: string
    cardBg: string
    border: string
  }
> = {
  light: {
    label: 'Clean Light',
    bg: '#ffffff',
    fg: '#1f2328',
    muted: '#57606a',
    accent: '#694476',
    cardBg: '#f6f5f0',
    border: '#e4e1d6'
  },
  dark: {
    label: 'Midnight',
    bg: '#1c1e26',
    fg: '#f1f3f9',
    muted: '#a6adbb',
    accent: '#c084fc',
    cardBg: '#252834',
    border: '#353a4a'
  },
  royal: {
    label: 'Royal Blue',
    bg: '#0f2544',
    fg: '#f8fafc',
    muted: '#b6c6de',
    accent: '#60a5fa',
    cardBg: '#17335c',
    border: '#274b7d'
  },
  warm: {
    label: 'Warm Paper',
    bg: '#fffcf5',
    fg: '#2d2830',
    muted: '#6d626c',
    accent: '#936319',
    cardBg: '#f4f0e4',
    border: '#e4decb'
  },
  emerald: {
    label: 'Emerald',
    bg: '#0d2b24',
    fg: '#ecfdf5',
    muted: '#a7f3d0',
    accent: '#34d399',
    cardBg: '#133b31',
    border: '#1f594a'
  },
  slate: {
    label: 'Slate Pro',
    bg: '#f8fafc',
    fg: '#0f172a',
    muted: '#475569',
    accent: '#2563eb',
    cardBg: '#eff6ff',
    border: '#cbd5e1'
  }
}

export const slideLayoutLabels: Record<SlideLayout, string> = {
  title: 'Title Slide',
  content: 'Title & Content',
  'two-column': 'Two Columns',
  section: 'Section Header',
  image: 'Image & Text',
  table: 'Data Table',
  chart: 'Chart',
  media: 'Media',
  shapes: 'Shapes Canvas'
}

export const slideChartTypeLabels: Record<SlideChartType, string> = {
  bar: 'Bar',
  line: 'Line',
  pie: 'Pie',
  doughnut: 'Doughnut',
  area: 'Area',
  radar: 'Radar'
}

export const slideShapeLabels: Record<SlideShapeKind, string> = {
  rect: 'Rectangle',
  roundRect: 'Rounded Box',
  ellipse: 'Circle / Oval',
  triangle: 'Triangle',
  rightArrow: 'Right Arrow',
  leftArrow: 'Left Arrow',
  star5: '5-Point Star',
  diamond: 'Diamond',
  line: 'Line'
}

export const defaultChartData = (type: SlideChartType = 'bar'): SlideChart => ({
  type,
  title: 'Quarterly Performance',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Revenue', values: [42, 68, 74, 92] },
    { name: 'Target', values: [50, 60, 75, 85] }
  ],
  showLegend: true,
  showValue: false
})

export function createShape(kind: SlideShapeKind = 'roundRect', index = 0): SlideShape {
  const offset = (index % 5) * 0.45
  return {
    id: crypto.randomUUID(),
    kind,
    x: Number((1.2 + offset).toFixed(2)),
    y: Number((1.9 + offset).toFixed(2)),
    w: kind === 'line' ? 4 : 2.6,
    h: kind === 'line' ? 0.1 : 1.5,
    text: kind === 'line' ? undefined : slideShapeLabels[kind]
  }
}

export const defaultTableData = (): string[][] => [
  ['Metric', 'Q1', 'Q2', 'Target'],
  ['Adoption', '42%', '68%', '80%'],
  ['Latency', '120ms', '74ms', '50ms']
]

export function createSlide(layout: SlideLayout = 'content', title = ''): PptxSlide {
  return {
    id: crypto.randomUUID(),
    layout,
    title,
    subtitle:
      layout === 'title' || layout === 'section' ? 'Subtitle or section summary' : undefined,
    leftHeading: layout === 'two-column' ? 'Column A' : undefined,
    rightHeading: layout === 'two-column' ? 'Column B' : undefined,
    tableData: layout === 'table' ? defaultTableData() : undefined,
    chart: layout === 'chart' ? defaultChartData() : undefined,
    shapes:
      layout === 'shapes' ? [createShape('roundRect', 0), createShape('rightArrow', 1)] : undefined,
    body:
      layout === 'title' ||
      layout === 'section' ||
      layout === 'table' ||
      layout === 'chart' ||
      layout === 'media' ||
      layout === 'shapes'
        ? ''
        : '• Key point one\n• Key point two\n• Key point three',
    rightBody: layout === 'two-column' ? '• Supporting detail\n• Next step' : undefined,
    align: layout === 'title' || layout === 'section' ? 'center' : 'left',
    fontSize: 'md',
    notes: ''
  }
}

export function createDefaultPptxDeck(_title = 'Presentation'): PptxDeck {
  return {
    version: 1,
    theme: 'light',
    transition: 'fade',
    showSlideNumbers: true,
    slides: [
      {
        id: crypto.randomUUID(),
        layout: 'title',
        title: '',
        subtitle: '',
        body: '',
        align: 'left',
        fontSize: 'md',
        notes: ''
      }
    ]
  }
}

const validLayouts = new Set<SlideLayout>([
  'title',
  'content',
  'two-column',
  'section',
  'image',
  'table',
  'chart',
  'media',
  'shapes'
])

const validChartTypes = new Set<SlideChartType>(['bar', 'line', 'pie', 'doughnut', 'area', 'radar'])

const validShapeKinds = new Set<SlideShapeKind>([
  'rect',
  'roundRect',
  'ellipse',
  'triangle',
  'rightArrow',
  'leftArrow',
  'star5',
  'diamond',
  'line'
])

function parseChart(raw: unknown): SlideChart | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const c = raw as Partial<SlideChart>
  const type: SlideChartType = c.type && validChartTypes.has(c.type) ? c.type : 'bar'
  const categories = Array.isArray(c.categories)
    ? c.categories.map((v) => String(v ?? ''))
    : ['Q1', 'Q2', 'Q3']
  const series = Array.isArray(c.series)
    ? c.series
        .filter((s): s is SlideChartSeries => Boolean(s && typeof s === 'object'))
        .map((s) => ({
          name: typeof s.name === 'string' ? s.name : 'Series',
          values: Array.isArray(s.values) ? s.values.map((n) => Number(n) || 0) : [],
          color: typeof s.color === 'string' ? s.color : undefined
        }))
    : []
  return {
    type,
    title: typeof c.title === 'string' ? c.title : undefined,
    categories,
    series: series.length > 0 ? series : defaultChartData(type).series,
    showLegend: c.showLegend ?? true,
    showValue: Boolean(c.showValue)
  }
}

function parseMedia(raw: unknown): SlideMedia | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const m = raw as Partial<SlideMedia>
  if (typeof m.src !== 'string' || !m.src.trim()) return undefined
  const type: SlideMediaType =
    m.type === 'audio' || m.type === 'online' || m.type === 'video' ? m.type : 'video'
  return {
    type,
    src: m.src,
    name: typeof m.name === 'string' ? m.name : undefined
  }
}

function parseShapes(raw: unknown): SlideShape[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const items = raw
    .filter((item): item is Partial<SlideShape> => Boolean(item && typeof item === 'object'))
    .map((s) => ({
      id: typeof s.id === 'string' && s.id ? s.id : crypto.randomUUID(),
      kind: s.kind && validShapeKinds.has(s.kind) ? s.kind : 'rect',
      x: typeof s.x === 'number' && Number.isFinite(s.x) ? s.x : 1,
      y: typeof s.y === 'number' && Number.isFinite(s.y) ? s.y : 1.5,
      w: typeof s.w === 'number' && s.w > 0.2 ? s.w : 2.5,
      h: typeof s.h === 'number' && s.h > 0.05 ? s.h : 1.4,
      fill: typeof s.fill === 'string' ? s.fill : undefined,
      line: typeof s.line === 'string' ? s.line : undefined,
      text: typeof s.text === 'string' ? s.text : undefined,
      textColor: typeof s.textColor === 'string' ? s.textColor : undefined
    }))
  return items.length > 0 ? items : undefined
}

export function parsePptxDeck(raw: string, fallbackTitle?: string): PptxDeck {
  try {
    const parsed = JSON.parse(raw) as Partial<PptxDeck>
    if (parsed && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
      const theme: SlideTheme =
        parsed.theme && Object.hasOwn(slideThemes, parsed.theme) ? parsed.theme : 'light'
      return {
        version: 1,
        theme,
        master: parsed.master,
        importWarning: parsed.importWarning,
        versions: Array.isArray(parsed.versions) ? parsed.versions : [],
        transition:
          parsed.transition === 'none' ||
          parsed.transition === 'fade' ||
          parsed.transition === 'slide'
            ? parsed.transition
            : 'fade',
        showSlideNumbers: parsed.showSlideNumbers ?? true,
        footerText: typeof parsed.footerText === 'string' ? parsed.footerText : '',
        slides: parsed.slides.map((slide) => ({
          id: typeof slide.id === 'string' && slide.id ? slide.id : crypto.randomUUID(),
          objects: Array.isArray(slide.objects)
            ? slide.objects.filter(
                (o) => o && typeof o.id === 'string' && [o.x, o.y, o.w, o.h].every(Number.isFinite)
              )
            : [],
          freeform: !!slide.freeform,
          backdrop: slide.backdrop,
          gradient: slide.gradient,
          motion: slide.motion,
          speed: slide.speed,
          advance: slide.advance,
          layout: slide.layout && validLayouts.has(slide.layout) ? slide.layout : 'content',
          title: typeof slide.title === 'string' ? slide.title : '',
          subtitle: typeof slide.subtitle === 'string' ? slide.subtitle : undefined,
          body: typeof slide.body === 'string' ? slide.body : '',
          rightBody: typeof slide.rightBody === 'string' ? slide.rightBody : undefined,
          leftHeading: typeof slide.leftHeading === 'string' ? slide.leftHeading : undefined,
          rightHeading: typeof slide.rightHeading === 'string' ? slide.rightHeading : undefined,
          imageUrl: typeof slide.imageUrl === 'string' ? slide.imageUrl : undefined,
          imageSizing:
            slide.imageSizing === 'cover' || slide.imageSizing === 'contain'
              ? slide.imageSizing
              : undefined,
          imageRounding: Boolean(slide.imageRounding),
          imageFlipH: Boolean(slide.imageFlipH),
          imageFlipV: Boolean(slide.imageFlipV),
          tableData: Array.isArray(slide.tableData)
            ? slide.tableData.map((row) =>
                Array.isArray(row) ? row.map((cell) => String(cell ?? '')) : []
              )
            : undefined,
          chart: parseChart(slide.chart),
          media: parseMedia(slide.media),
          shapes: parseShapes(slide.shapes),
          theme: slide.theme && Object.hasOwn(slideThemes, slide.theme) ? slide.theme : undefined,
          bgColor: typeof slide.bgColor === 'string' ? slide.bgColor : undefined,
          textColor: typeof slide.textColor === 'string' ? slide.textColor : undefined,
          hidden: Boolean(slide.hidden),
          align:
            slide.align === 'left' || slide.align === 'center' || slide.align === 'right'
              ? slide.align
              : 'left',
          fontSize:
            slide.fontSize === 'sm' || slide.fontSize === 'md' || slide.fontSize === 'lg'
              ? slide.fontSize
              : 'md',
          fontSizePt:
            typeof slide.fontSizePt === 'number' && slide.fontSizePt >= 10 && slide.fontSizePt <= 96
              ? slide.fontSizePt
              : undefined,
          fontFamily: typeof slide.fontFamily === 'string' ? slide.fontFamily : undefined,
          bold: Boolean(slide.bold),
          italic: Boolean(slide.italic),
          underline: Boolean(slide.underline),
          notes: typeof slide.notes === 'string' ? slide.notes : ''
        }))
      }
    }
  } catch {
    // Fallback to a fresh default deck when content is empty or invalid JSON.
  }
  return createDefaultPptxDeck(fallbackTitle)
}

export function serializePptxDeck(deck: PptxDeck): string {
  return JSON.stringify(deck)
}
