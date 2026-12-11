export type SlideLayout = 'title' | 'content' | 'two-column' | 'section' | 'image' | 'table'
export type SlideTheme = 'light' | 'dark' | 'royal' | 'warm' | 'emerald' | 'slate'
export type SlideAlign = 'left' | 'center' | 'right'
export type SlideTransition = 'none' | 'fade' | 'slide'

export interface PptxSlide {
  id: string
  layout: SlideLayout
  title: string
  subtitle?: string
  body: string
  rightBody?: string
  leftHeading?: string
  rightHeading?: string
  imageUrl?: string
  tableData?: string[][]
  theme?: SlideTheme
  bgColor?: string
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
  table: 'Data Table'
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
    body:
      layout === 'title' || layout === 'section' || layout === 'table'
        ? ''
        : '• Key point one\n• Key point two\n• Key point three',
    rightBody: layout === 'two-column' ? '• Supporting detail\n• Next step' : undefined,
    align: layout === 'title' || layout === 'section' ? 'center' : 'left',
    fontSize: 'md',
    notes: ''
  }
}

export function createDefaultPptxDeck(title = 'Presentation'): PptxDeck {
  const cleanTitle = title.replace(/\.pptx$/i, '').trim() || 'Presentation'
  return {
    version: 1,
    theme: 'light',
    transition: 'fade',
    showSlideNumbers: true,
    slides: [
      {
        id: crypto.randomUUID(),
        layout: 'title',
        title: cleanTitle,
        subtitle: 'Created in NoteVault',
        body: '',
        align: 'left',
        fontSize: 'md',
        notes: ''
      },
      {
        id: crypto.randomUUID(),
        layout: 'content',
        title: 'Agenda',
        body: '• Overview\n• Key Highlights\n• Next Steps',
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
  'table'
])

export function parsePptxDeck(raw: string, fallbackTitle?: string): PptxDeck {
  try {
    const parsed = JSON.parse(raw) as Partial<PptxDeck>
    if (parsed && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
      const theme: SlideTheme =
        parsed.theme && Object.hasOwn(slideThemes, parsed.theme) ? parsed.theme : 'light'
      return {
        version: 1,
        theme,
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
          layout: slide.layout && validLayouts.has(slide.layout) ? slide.layout : 'content',
          title: typeof slide.title === 'string' ? slide.title : '',
          subtitle: typeof slide.subtitle === 'string' ? slide.subtitle : undefined,
          body: typeof slide.body === 'string' ? slide.body : '',
          rightBody: typeof slide.rightBody === 'string' ? slide.rightBody : undefined,
          leftHeading: typeof slide.leftHeading === 'string' ? slide.leftHeading : undefined,
          rightHeading: typeof slide.rightHeading === 'string' ? slide.rightHeading : undefined,
          imageUrl: typeof slide.imageUrl === 'string' ? slide.imageUrl : undefined,
          tableData: Array.isArray(slide.tableData)
            ? slide.tableData.map((row) =>
                Array.isArray(row) ? row.map((cell) => String(cell ?? '')) : []
              )
            : undefined,
          theme: slide.theme && Object.hasOwn(slideThemes, slide.theme) ? slide.theme : undefined,
          bgColor: typeof slide.bgColor === 'string' ? slide.bgColor : undefined,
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
