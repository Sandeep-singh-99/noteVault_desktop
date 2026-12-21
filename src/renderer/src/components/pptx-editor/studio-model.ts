import type { CanvasItem as Item, PptxSlide, SlideMaster } from './pptx-deck'

export function item(patch: Partial<Item>): Item {
  return {
    id: crypto.randomUUID(),
    kind: 'text',
    text: 'Text',
    x: 20,
    y: 35,
    w: 36,
    h: 12,
    size: 22,
    ...patch
  }
}
export function detach(s: PptxSlide): Partial<PptxSlide> {
  if (s.freeform) return {}
  const hero = s.layout === 'title' || s.layout === 'section'
  const items: Item[] = []
  const box = (
    text: string | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    bold = false
  ): void => {
    if (text)
      items.push(
        item({
          text,
          x,
          y,
          w,
          h,
          size,
          align: s.align,
          bold: bold || s.bold,
          color: s.textColor,
          font: s.fontFamily,
          italic: s.italic,
          underline: s.underline
        })
      )
  }
  box(s.title, 6, hero ? 28 : 5, 88, hero ? 20 : 14, hero ? 42 : 30, true)
  if (hero) box(s.subtitle, 6, 49, 88, 14, 21)
  else if (s.layout === 'two-column') {
    box(s.leftHeading, 6, 20, 42, 12, 22, true)
    box(s.rightHeading, 52, 20, 42, 12, 22, true)
    box(s.body, 6, 32, 42, 52, 18)
    box(s.rightBody, 52, 32, 42, 52, 18)
  } else {
    if (s.body) box(s.body, 6, 23, s.layout === 'image' ? 40 : 88, 60, s.fontSizePt || 19)
    if (s.imageUrl && s.layout === 'image')
      items.push(item({ kind: 'image', src: s.imageUrl, text: '', x: 51, y: 24, w: 43, h: 60 }))
    const data = { x: 7, y: 23, w: 86, h: 63, size: 15, text: '' }
    if (s.layout === 'chart' && s.chart)
      items.push(item({ ...data, kind: 'chart', chart: s.chart }))
    if (s.layout === 'media' && s.media)
      items.push(item({ ...data, kind: 'media', media: s.media }))
    if (s.layout === 'table')
      items.push(
        item({ ...data, kind: 'table', text: s.tableData?.map((r) => r.join('\t')).join('\n') })
      )
  }
  for (const a of s.shapes || [])
    items.push(
      item({
        kind: 'shape',
        shape: a.kind,
        x: a.x * 7.5,
        y: (a.y * 100) / 7.5,
        w: a.w * 7.5,
        h: (a.h * 100) / 7.5,
        fill: a.fill || '#2563eb',
        border: a.line,
        color: a.textColor || '#ffffff',
        text: a.text || '',
        align: 'center',
        size: 15
      })
    )
  return { freeform: true, shapes: undefined, objects: [...items, ...(s.objects || [])] }
}
export function diagram(org: boolean): Item[] {
  const group = crypto.randomUUID()
  const node = (text: string, x: number, y: number) =>
    item({
      group,
      kind: 'shape',
      shape: 'roundRect',
      x,
      y,
      w: 22,
      h: 14,
      text,
      fill: '#1d4ed8',
      color: '#ffffff',
      size: 15,
      align: 'center'
    })
  const line = (x: number, y: number, w: number, h: number) =>
    item({ group, kind: 'shape', shape: 'rect', text: '', x, y, w, h, fill: '#60a5fa' })
  return org
    ? [
        line(49.8, 33, 0.4, 19),
        line(19, 51, 62, 0.7),
        ...[19, 50, 81].map((x) => line(x, 51, 0.4, 11)),
        node('Team lead', 39, 24),
        node('Design', 8, 61),
        node('Product', 39, 61),
        node('Engineering', 70, 61)
      ]
    : [
        node('Start', 8, 43),
        node('Process', 39, 43),
        node('Finish', 70, 43),
        ...[31, 62].map((x) =>
          item({
            group,
            kind: 'shape',
            shape: 'rightArrow',
            x,
            y: 47,
            w: 7,
            h: 6,
            fill: '#60a5fa',
            text: ''
          })
        )
      ]
}
export interface SlideTemplateSpec {
  id: string
  label: string
  kicker: string
  bg: string
  gradient: string
  color: string
  accent: string
  theme: PptxSlide['theme']
  font: string
  align: 'left' | 'center' | 'right'
  textX: number
  textW: number
  kickerY: number
  titleY: number
  titleSize: number
  subY: number
  decor: Array<Partial<Item>>
}

export const slideTemplates: readonly SlideTemplateSpec[] = [
  {
    id: 'facet-azure',
    label: 'Facet Azure',
    kicker: 'STRATEGY  ·  OVERVIEW',
    bg: '#f8fafc',
    gradient: '#e0f2fe',
    color: '#0f172a',
    accent: '#0284c7',
    theme: 'slate',
    font: 'Segoe UI',
    align: 'left',
    textX: 7,
    textW: 56,
    kickerY: 22,
    titleY: 34,
    titleSize: 40,
    subY: 66,
    decor: [
      {
        kind: 'shape',
        shape: 'rect',
        x: 68,
        y: -15,
        w: 46,
        h: 135,
        rotation: 14,
        fill: 'linear-gradient(160deg, #0c4a6e, #0284c7)'
      },
      {
        kind: 'shape',
        shape: 'triangle',
        x: 76,
        y: -8,
        w: 36,
        h: 72,
        rotation: -12,
        fill: '#38bdf8',
        opacity: 38
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 66,
        y: 68,
        w: 18,
        h: 32,
        fill: '#0ea5e9',
        opacity: 22
      },
      { kind: 'shape', shape: 'rect', x: 7, y: 31, w: 10, h: 1, fill: '#0284c7' },
      { kind: 'shape', shape: 'rect', x: 0, y: 97, w: 100, h: 3, fill: '#0c4a6e' }
    ]
  },
  {
    id: 'pitch-deck',
    label: 'Pitch Deck',
    kicker: 'PRODUCT  ·  2026',
    bg: '#0b1020',
    gradient: '#1b1e4b',
    color: '#f8fafc',
    accent: '#818cf8',
    theme: 'dark',
    font: 'Segoe UI',
    align: 'left',
    textX: 7,
    textW: 58,
    kickerY: 22,
    titleY: 32,
    titleSize: 42,
    subY: 65,
    decor: [
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 62,
        y: -18,
        w: 50,
        h: 88,
        fill: 'radial-gradient(circle, #6366f1, transparent 70%)',
        opacity: 68
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 54,
        y: 48,
        w: 40,
        h: 72,
        fill: 'radial-gradient(circle, #06b6d4, transparent 70%)',
        opacity: 38
      },
      {
        kind: 'shape',
        shape: 'roundRect',
        x: 70,
        y: 20,
        w: 22,
        h: 58,
        radius: 14,
        fill: '#ffffff',
        opacity: 10,
        border: '#ffffff33'
      },
      { kind: 'shape', shape: 'rect', x: 73, y: 29, w: 16, h: 1.8, fill: '#818cf8' },
      { kind: 'shape', shape: 'rect', x: 73, y: 36, w: 10, h: 1.4, fill: '#38bdf8', opacity: 75 },
      { kind: 'shape', shape: 'rect', x: 73, y: 46, w: 16, h: 22, radius: 6, fill: '#6366f1', opacity: 32 },
      {
        kind: 'shape',
        shape: 'rect',
        x: 7,
        y: 61,
        w: 14,
        h: 1.3,
        fill: 'linear-gradient(90deg, #818cf8, #06b6d4)'
      }
    ]
  },
  {
    id: 'swiss-editorial',
    label: 'Swiss Editorial',
    kicker: 'QUARTERLY  REVIEW',
    bg: '#ffffff',
    gradient: '#f4f4f5',
    color: '#18181b',
    accent: '#dc2626',
    theme: 'light',
    font: 'Georgia',
    align: 'left',
    textX: 8,
    textW: 62,
    kickerY: 22,
    titleY: 32,
    titleSize: 42,
    subY: 64,
    decor: [
      { kind: 'shape', shape: 'rect', x: 0, y: 0, w: 2.4, h: 100, fill: '#dc2626' },
      { kind: 'shape', shape: 'rect', x: 8, y: 12, w: 84, h: 0.6, fill: '#d4d4d8' },
      { kind: 'shape', shape: 'rect', x: 76, y: 18, w: 16, h: 64, fill: '#18181b' },
      { kind: 'shape', shape: 'rect', x: 76, y: 68, w: 16, h: 14, fill: '#dc2626' },
      { kind: 'shape', shape: 'rect', x: 8, y: 88, w: 84, h: 0.6, fill: '#d4d4d8' }
    ]
  },
  {
    id: 'horizon-spotlight',
    label: 'Horizon',
    kicker: 'KEYNOTE  PRESENTATION',
    bg: '#0f172a',
    gradient: '#312e81',
    color: '#ffffff',
    accent: '#38bdf8',
    theme: 'royal',
    font: 'Segoe UI',
    align: 'center',
    textX: 14,
    textW: 72,
    kickerY: 22,
    titleY: 32,
    titleSize: 44,
    subY: 65,
    decor: [
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 18,
        y: 8,
        w: 64,
        h: 84,
        fill: 'radial-gradient(circle, #38bdf8, transparent 70%)',
        opacity: 24
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: -8,
        y: -10,
        w: 32,
        h: 14,
        rotation: -18,
        fill: 'linear-gradient(90deg, #38bdf8, #818cf8)',
        opacity: 82
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: 76,
        y: 94,
        w: 32,
        h: 14,
        rotation: -18,
        fill: 'linear-gradient(90deg, #818cf8, #c084fc)',
        opacity: 82
      },
      {
        kind: 'shape',
        shape: 'roundRect',
        x: 10,
        y: 13,
        w: 80,
        h: 74,
        radius: 10,
        border: '#ffffff24'
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: 42,
        y: 60,
        w: 16,
        h: 1.1,
        fill: 'linear-gradient(90deg, #38bdf8, #a78bfa)'
      }
    ]
  },
  {
    id: 'terracotta-studio',
    label: 'Terracotta',
    kicker: 'CREATIVE  PORTFOLIO',
    bg: '#fbf5ee',
    gradient: '#f6e4d2',
    color: '#2c1e16',
    accent: '#c2410c',
    theme: 'warm',
    font: 'Georgia',
    align: 'left',
    textX: 41,
    textW: 52,
    kickerY: 22,
    titleY: 34,
    titleSize: 38,
    subY: 66,
    decor: [
      {
        kind: 'shape',
        shape: 'rect',
        x: 0,
        y: 0,
        w: 28,
        h: 100,
        fill: 'linear-gradient(180deg, #2c1e16, #4a2e1f)'
      },
      { kind: 'shape', shape: 'ellipse', x: 18, y: 20, w: 19, h: 34, fill: '#ea580c' },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 5,
        y: 65,
        w: 14,
        h: 25,
        fill: '#fdba74',
        opacity: 58
      },
      { kind: 'shape', shape: 'rect', x: 41, y: 31, w: 10, h: 1, fill: '#c2410c' },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 88,
        y: 82,
        w: 6,
        h: 11,
        fill: '#c2410c',
        opacity: 24
      }
    ]
  },
  {
    id: 'emerald-finance',
    label: 'Boardroom',
    kicker: 'EXECUTIVE  REPORT',
    bg: '#052e2b',
    gradient: '#0f4c45',
    color: '#ecfdf5',
    accent: '#34d399',
    theme: 'emerald',
    font: 'Segoe UI',
    align: 'left',
    textX: 7,
    textW: 55,
    kickerY: 22,
    titleY: 32,
    titleSize: 40,
    subY: 65,
    decor: [
      {
        kind: 'shape',
        shape: 'rect',
        x: 0,
        y: 0,
        w: 100,
        h: 2,
        fill: 'linear-gradient(90deg, #34d399, #fbbf24)'
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 64,
        y: 12,
        w: 46,
        h: 82,
        fill: '#115e59',
        opacity: 65
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 69,
        y: 21,
        w: 36,
        h: 64,
        border: '#34d39955'
      },
      { kind: 'shape', shape: 'rect', x: 77, y: 60, w: 4, h: 18, fill: '#34d399' },
      { kind: 'shape', shape: 'rect', x: 83, y: 48, w: 4, h: 30, fill: '#fbbf24' },
      { kind: 'shape', shape: 'rect', x: 89, y: 36, w: 4, h: 42, fill: '#a7f3d0' },
      { kind: 'shape', shape: 'rect', x: 7, y: 61, w: 16, h: 1.1, fill: '#fbbf24' }
    ]
  },
  {
    id: 'aurora-glass',
    label: 'Aurora Glass',
    kicker: 'DESIGN  SYSTEM',
    bg: '#f8fafc',
    gradient: '#eef2ff',
    color: '#1e1b4b',
    accent: '#7c3aed',
    theme: 'slate',
    font: 'Segoe UI',
    align: 'left',
    textX: 11,
    textW: 72,
    kickerY: 22,
    titleY: 34,
    titleSize: 40,
    subY: 66,
    decor: [
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 56,
        y: -22,
        w: 54,
        h: 94,
        fill: 'radial-gradient(circle, #c4b5fd, transparent 70%)',
        opacity: 85
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: -14,
        y: 54,
        w: 48,
        h: 84,
        fill: 'radial-gradient(circle, #fbcfe8, transparent 70%)',
        opacity: 85
      },
      {
        kind: 'shape',
        shape: 'ellipse',
        x: 52,
        y: 50,
        w: 46,
        h: 80,
        fill: 'radial-gradient(circle, #bae6fd, transparent 70%)',
        opacity: 75
      },
      {
        kind: 'shape',
        shape: 'roundRect',
        x: 6,
        y: 12,
        w: 88,
        h: 76,
        radius: 14,
        fill: '#ffffff',
        opacity: 84,
        border: '#e2e8f0',
        shadow: true
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: 11,
        y: 31,
        w: 12,
        h: 1.3,
        fill: 'linear-gradient(90deg, #7c3aed, #ec4899)'
      }
    ]
  },
  {
    id: 'executive-charcoal',
    label: 'Obsidian Gold',
    kicker: 'ANNUAL  STRATEGY',
    bg: '#121212',
    gradient: '#232329',
    color: '#fafafa',
    accent: '#f59e0b',
    theme: 'dark',
    font: 'Georgia',
    align: 'left',
    textX: 9,
    textW: 58,
    kickerY: 22,
    titleY: 32,
    titleSize: 40,
    subY: 64,
    decor: [
      { kind: 'shape', shape: 'rect', x: 5, y: 14, w: 0.7, h: 62, fill: '#f59e0b' },
      { kind: 'shape', shape: 'rect', x: 0, y: 84, w: 100, h: 16, fill: '#09090b' },
      {
        kind: 'shape',
        shape: 'rect',
        x: 0,
        y: 84,
        w: 100,
        h: 0.9,
        fill: 'linear-gradient(90deg, #f59e0b, #fbbf24, transparent)'
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: 74,
        y: 22,
        w: 16,
        h: 28,
        rotation: 45,
        border: '#f59e0b88'
      },
      {
        kind: 'shape',
        shape: 'rect',
        x: 78,
        y: 29,
        w: 8,
        h: 14,
        rotation: 45,
        fill: '#f59e0b',
        opacity: 22
      }
    ]
  }
]

function buildDecorItems(spec: SlideTemplateSpec): Item[] {
  return spec.decor.map((patch) =>
    item({
      ...patch,
      text: '',
      templateRole: 'decor'
    })
  )
}

function isBuiltInKicker(text?: string): boolean {
  return !!text && slideTemplates.some((t) => t.kicker === text)
}

export function applyTemplate(slide: PptxSlide, index: number): Partial<PptxSlide> {
  const spec = slideTemplates[index]
  const base: Partial<PptxSlide> = {
    theme: spec.theme,
    bgColor: spec.bg,
    gradient: spec.gradient,
    textColor: spec.color,
    fontFamily: spec.font,
    backdrop: undefined
  }
  if (!slide.objects?.length) return base

  const hasTemplateParts = slide.objects.some((o) => !!o.templateRole)
  if (!hasTemplateParts) {
    return {
      ...base,
      objects: slide.objects.map((o) =>
        o.kind === 'text' || o.kind === 'icon' || o.kind === 'math'
          ? { ...o, color: spec.color, font: spec.font }
          : o
      )
    }
  }

  const kept = slide.objects
    .filter((o) => o.templateRole !== 'decor')
    .map((o) => {
      if (o.templateRole === 'kicker') {
        return {
          ...o,
          text: isBuiltInKicker(o.text) ? spec.kicker : o.text,
          x: spec.textX,
          y: spec.kickerY,
          w: spec.textW,
          color: spec.accent,
          font: spec.font,
          align: spec.align
        }
      }
      if (o.templateRole === 'title') {
        return {
          ...o,
          x: spec.textX,
          y: spec.titleY,
          w: spec.textW,
          size: spec.titleSize,
          color: spec.color,
          font: spec.font,
          align: spec.align
        }
      }
      if (o.templateRole === 'subtitle') {
        return {
          ...o,
          x: spec.textX,
          y: spec.subY,
          w: spec.textW,
          color: spec.color,
          font: spec.font,
          align: spec.align
        }
      }
      if (o.kind === 'text' || o.kind === 'icon' || o.kind === 'math') {
        return { ...o, color: spec.color }
      }
      return o
    })

  return {
    ...base,
    objects: [...buildDecorItems(spec), ...kept]
  }
}

export function template(index: number, title: string): Partial<PptxSlide> {
  const spec = slideTemplates[index]
  return {
    theme: spec.theme,
    freeform: true,
    bgColor: spec.bg,
    gradient: spec.gradient,
    textColor: spec.color,
    fontFamily: spec.font,
    objects: [
      ...buildDecorItems(spec),
      item({
        templateRole: 'kicker',
        text: spec.kicker,
        x: spec.textX,
        y: spec.kickerY,
        w: spec.textW,
        h: 7,
        size: 13,
        color: spec.accent,
        font: spec.font,
        align: spec.align,
        bold: true
      }),
      item({
        templateRole: 'title',
        text: title || spec.label,
        x: spec.textX,
        y: spec.titleY,
        w: spec.textW,
        h: 26,
        size: spec.titleSize,
        color: spec.color,
        font: spec.font,
        align: spec.align,
        bold: true
      }),
      item({
        templateRole: 'subtitle',
        text: 'Add your subtitle or presenter details',
        x: spec.textX,
        y: spec.subY,
        w: spec.textW,
        h: 12,
        size: 19,
        color: spec.color,
        font: spec.font,
        align: spec.align,
        opacity: 82
      })
    ]
  }
}
export function replaceText(slide: PptxSlide, query: string, replacement: string): PptxSlide {
  const swap = (text: string) => text.split(query).join(replacement)
  const change = (text?: string) => (text === undefined ? undefined : swap(text))
  const chart = (c: PptxSlide['chart']) =>
    c && {
      ...c,
      title: change(c.title),
      categories: c.categories.map(swap),
      series: c.series.map((s) => ({ ...s, name: swap(s.name) }))
    }
  return {
    ...slide,
    title: swap(slide.title),
    body: swap(slide.body),
    subtitle: change(slide.subtitle),
    notes: change(slide.notes),
    leftHeading: change(slide.leftHeading),
    rightHeading: change(slide.rightHeading),
    rightBody: change(slide.rightBody),
    tableData: slide.tableData?.map((r) => r.map(swap)),
    chart: chart(slide.chart),
    shapes: slide.shapes?.map((o) => ({ ...o, text: change(o.text) })),
    objects: slide.objects?.map((o) => ({
      ...o,
      text: o.kind === 'icon' ? o.text : change(o.text),
      chart: chart(o.chart)
    }))
  }
}
export function resizeDeck(master: SlideMaster, width: number, height: number): SlideMaster {
  return {
    ...master,
    width: Math.max(2, Math.min(56, width)),
    height: Math.max(2, Math.min(56, height))
  }
}
export function readImage(file: File, compress = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(Error('Unable to read image'))
    reader.onload = async () => {
      try {
        const src = String(reader.result)
        if (!compress) {
          resolve(src)
          return
        }
        const img = new Image()
        img.src = src
        await img.decode()
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const next = canvas.toDataURL('image/webp', 0.82)
        resolve(next.length < src.length ? next : src)
      } catch (error) {
        reject(error)
      }
    }
    reader.readAsDataURL(file)
  })
}
