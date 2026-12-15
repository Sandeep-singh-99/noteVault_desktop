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
export function template(index: number, title: string): Partial<PptxSlide> {
  const colors = [
    ['#10233f', '#e8f3ff', '#4f9bff'],
    ['#fff7ed', '#492d20', '#ea580c'],
    ['#082f2c', '#e7fff5', '#34d399']
  ]
  const [bg, color, fill] = colors[index]
  const x = index === 1 ? 34 : 8
  return {
    freeform: true,
    bgColor: bg,
    objects: [
      item({
        kind: 'shape',
        shape: index === 2 ? 'ellipse' : 'rect',
        fill,
        text: '',
        x: index === 1 ? 0 : 72,
        y: index === 2 ? 19 : 0,
        w: 25,
        h: index === 2 ? 45 : 100
      }),
      item({
        text: ['STRATEGY   /   BRIEF', 'STUDIO   /   PORTFOLIO', 'RESEARCH   /   REPORT'][index],
        x,
        y: 19,
        h: 9,
        w: 55,
        size: 14,
        color: fill,
        bold: true
      }),
      item({
        text: title || 'Presentation title',
        x,
        y: 31,
        w: 60,
        h: 28,
        size: 42,
        color,
        bold: true
      }),
      item({ text: 'Add your summary here', x, y: 63, w: 57, h: 12, size: 20, color })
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
