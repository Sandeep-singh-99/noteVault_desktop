import JSZip from 'jszip'
import { DOMParser } from '@xmldom/xmldom'
import { posix } from 'node:path'
import { randomUUID } from 'node:crypto'
import type {
  CanvasItem,
  PptxSlide,
  SlideShapeKind,
  SlideChart
} from '../renderer/src/components/pptx-editor/pptx-deck'

const all = (e: Element | undefined, name: string) =>
  e ? Array.from(e.getElementsByTagNameNS('*', name)) : []
const first = (e: Element | undefined, name: string) => all(e, name)[0]
const attr = (e: Element | undefined, k: string) => e?.getAttribute(k) || ''
const num = (e: Element | undefined, k: string) => Number(attr(e, k)) || 0
const children = (e: Element) =>
  Array.from(e.childNodes).filter((x): x is Element => x.nodeType === 1)

export async function importPresentation(data: Buffer): Promise<string> {
  if (data.length > 80 * 1024 * 1024) throw Error('Choose a presentation smaller than 80 MB.')
  const zip = await JSZip.loadAsync(data)
  let bytes = 0
  for (const file of Object.values(zip.files)) {
    bytes +=
      (file as unknown as { _data?: { uncompressedSize: number } })._data?.uncompressedSize || 0
    if (bytes > 256 * 1024 * 1024) throw Error('Presentation is too large to unpack.')
  }
  async function xml(path: string) {
    const content = await zip.file(path)?.async('string')
    if (!content) return undefined
    if (/<!DOCTYPE/i.test(content)) throw Error('Unsupported XML document.')
    return new DOMParser().parseFromString(content, 'application/xml').documentElement
  }
  async function links(path: string) {
    const dir = posix.dirname(path)
    const rels = await xml(posix.join(dir, '_rels', posix.basename(path) + '.rels'))
    const map = new Map<string, string>()
    for (const r of all(rels, 'Relationship')) {
      const target = attr(r, 'Target')
      if (attr(r, 'TargetMode') !== 'External' && target)
        map.set(attr(r, 'Id'), posix.resolve('/', dir, target).slice(1))
    }
    return map
  }
  const root = await xml('ppt/presentation.xml')
  const rel = await links('ppt/presentation.xml')
  const size = first(root, 'sldSz')
  const w = num(size, 'cx') || 12192000,
    h = num(size, 'cy') || 6858000
  async function chartAt(path: string): Promise<SlideChart | undefined> {
    const chart = await xml(path)
    const types = ['bar', 'line', 'area', 'pie', 'doughnut', 'radar'] as const
    const type = types.find((t) => first(chart, t + 'Chart'))
    const series = all(chart, 'ser')
    if (!type || !series.length) return
    const points = (el?: Element) => all(el, 'pt').map((pt) => first(pt, 'v')?.textContent || '')
    return {
      type,
      title: all(first(chart, 'title'), 't')
        .map((t) => t.textContent)
        .join(''),
      categories: points(first(series[0], 'cat')),
      series: series.map((s, i) => ({
        name: first(first(s, 'tx'), 'v')?.textContent || 'Series ' + (i + 1),
        values: points(first(s, 'val')).map((v) => Number(v) || 0)
      })),
      showLegend: !!first(chart, 'legend')
    }
  }
  const slides: PptxSlide[] = []
  const theme = first(await xml('ppt/theme/theme1.xml'), 'clrScheme')
  const palette: Record<string, string> = {
    tx1: '000000',
    bg1: 'FFFFFF',
    tx2: '334155',
    bg2: 'EEEEEE'
  }
  if (theme)
    for (const n of children(theme))
      palette[n.localName] = attr(first(n, 'srgbClr'), 'val') || attr(first(n, 'sysClr'), 'lastClr')
  function color(e?: Element) {
    const val = attr(first(e, 'srgbClr'), 'val') || palette[attr(first(e, 'schemeClr'), 'val')]
    return /^[0-9a-f]{6}$/i.test(val) ? '#' + val : undefined
  }
  let embedded = 0
  for (const id of all(root, 'sldId')) {
    const path = rel.get(attr(id, 'r:id'))
    if (!path) throw Error('Missing slide relationship.')
    const doc = await xml(path),
      tree = first(doc, 'spTree')
    if (!tree) throw Error('Unreadable slide in presentation.')
    const refs = await links(path)
    const layoutPath = [...refs.values()].find((p) => p.includes('/slideLayouts/'))
    const layout = layoutPath ? await xml(layoutPath) : undefined
    const layoutLinks = layoutPath ? await links(layoutPath) : new Map<string, string>()
    const masterPath = [...layoutLinks.values()].find((p) => p.includes('/slideMasters/'))
    const master = masterPath ? await xml(masterPath) : undefined
    const masterLinks = masterPath ? await links(masterPath) : new Map<string, string>()
    const placeholders = all(layout, 'sp')
    const objects: CanvasItem[] = []
    async function image(e: Element | undefined, sources = refs) {
      const src = sources.get(attr(first(e, 'blip'), 'r:embed'))
      if (!src || !/[.](png|jpe?g|gif|webp)$/i.test(src)) return
      const raw = await zip.file(src)?.async('nodebuffer')
      if (!raw) return
      embedded += raw.length
      if (embedded > 90 * 1024 * 1024) throw Error('Too much embedded image data.')
      return (
        'data:image/' +
        src.split('.').pop()!.toLowerCase().replace(/^jpg$/, 'jpeg') +
        ';base64,' +
        raw.toString('base64')
      )
    }
    async function walk(
      parent: Element,
      sx = 1,
      sy = 1,
      dx = 0,
      dy = 0,
      group?: string,
      sources = refs
    ) {
      for (const n of children(parent)) {
        if (!['sp', 'pic', 'cxnSp', 'graphicFrame', 'grpSp'].includes(n.localName)) continue
        const ph = first(n, 'ph')
        if (ph && sources !== refs) continue
        const base = ph
          ? placeholders.find(
              (p) => first(p, 'ph') && attr(first(p, 'ph'), 'idx') === attr(ph, 'idx')
            )
          : undefined
        const xf = first(n, 'xfrm') || first(base, 'xfrm')
        const off = first(xf, 'off'),
          ext = first(xf, 'ext')
        const x = dx + num(off, 'x') * sx,
          y = dy + num(off, 'y') * sy
        if (n.localName === 'grpSp') {
          const origin = first(xf, 'chOff'),
            bounds = first(xf, 'chExt')
          const a = sx * (num(ext, 'cx') / num(bounds, 'cx') || 1),
            b = sy * (num(ext, 'cy') / num(bounds, 'cy') || 1)
          await walk(
            n,
            a,
            b,
            x - num(origin, 'x') * a,
            y - num(origin, 'y') * b,
            group || randomUUID(),
            sources
          )
          continue
        }
        const chartPath = refs.get(attr(first(n, 'chart'), 'r:id'))
        const chart = chartPath ? await chartAt(chartPath) : undefined
        const table = first(n, 'tbl')
        const text = table
          ? all(table, 'tr')
              .map((row) =>
                all(row, 'tc')
                  .map((cell) =>
                    all(cell, 't')
                      .map((t) => t.textContent)
                      .join('')
                  )
                  .join('\t')
              )
              .join('\n')
          : all(n, 'p')
              .map((p) =>
                all(p, 't')
                  .map((t) => t.textContent)
                  .join('')
              )
              .join('\n')
        const props = first(n, 'spPr'),
          font = first(n, 'rPr') || first(n, 'defRPr')
        const fill = color(children(props || n).find((c) => c.localName === 'solidFill'))
        const src = await image(n, sources)
        const shape = attr(first(props, 'prstGeom'), 'prst')
        const kind = chart
          ? 'chart'
          : src
            ? 'image'
            : table
              ? 'table'
              : shape && shape !== 'rect'
                ? 'shape'
                : text
                  ? 'text'
                  : 'shape'
        const title = attr(ph, 'type').toLowerCase().includes('title')
        const align = attr(first(n, 'pPr'), 'algn')
        objects.push({
          id: randomUUID(),
          kind,
          group,
          src,
          text,
          chart,
          locked: sources !== refs,
          shape: ([
            'ellipse',
            'triangle',
            'diamond',
            'rightArrow',
            'leftArrow',
            'roundRect',
            'star5',
            'line'
          ].includes(shape)
            ? shape
            : 'rect') as SlideShapeKind,
          x: off ? (100 * x) / w : 6,
          y: off ? (100 * y) / h : 6 + objects.length * 15,
          w: Math.max(0.1, (100 * (num(ext, 'cx') || w * 0.85) * sx) / w),
          h: Math.max(0.1, (100 * (num(ext, 'cy') || h * 0.13) * sy) / h),
          rotation: num(xf, 'rot') / 60000,
          fill: fill || 'transparent',
          border: color(first(props, 'ln')),
          font: attr(first(font, 'latin'), 'type') || undefined,
          size: num(font, 'sz') / 100 || (title ? 36 : 18),
          color: color(font),
          bold: attr(font, 'b') === '1',
          italic: attr(font, 'i') === '1',
          underline: attr(font, 'u') === 'sng',
          align: align === 'ctr' ? 'center' : align === 'r' ? 'right' : 'left'
        })
      }
    }
    const masterTree = first(master, 'spTree'),
      layoutTree = first(layout, 'spTree')
    if (masterTree && attr(doc, 'showMasterSp') !== '0' && attr(layout, 'showMasterSp') !== '0')
      await walk(masterTree, 1, 1, 0, 0, undefined, masterLinks)
    if (layoutTree) await walk(layoutTree, 1, 1, 0, 0, undefined, layoutLinks)
    await walk(tree)
    const notes = await xml([...refs.values()].find((p) => p.includes('/notesSlides/')) || '')
    const bg = first(doc, 'bg') || first(layout, 'bg') || first(master, 'bg')
    const stops = all(bg, 'gs')
    const bgSources = first(doc, 'bg') ? refs : first(layout, 'bg') ? layoutLinks : masterLinks
    const transition = first(doc, 'transition')
    slides.push({
      id: randomUUID(),
      layout: 'content',
      body: '',
      freeform: true,
      objects,
      title: objects.find((o) => o.text)?.text?.slice(0, 90) || 'Slide ' + (slides.length + 1),
      hidden: attr(doc, 'show') === '0',
      bgColor: color(bg) || '#ffffff',
      gradient: color(stops.at(-1)),
      backdrop: await image(bg, bgSources),
      motion: first(transition, 'fade')
        ? 'fade'
        : first(transition, 'push')
          ? 'slide'
          : first(transition, 'wipe')
            ? 'wipe'
            : 'none',
      advance: num(transition, 'advTm') / 1000,
      notes: all(notes, 'sp')
        .filter((n) => attr(first(n, 'ph'), 'type') === 'body')
        .flatMap((n) => all(n, 't').map((t) => t.textContent))
        .join('\n')
    })
  }
  if (!slides.length) throw Error('No slides found in this PowerPoint file.')
  return JSON.stringify({
    version: 1,
    theme: 'light',
    showSlideNumbers: false,
    master: { width: w / 914400, height: h / 914400 },
    slides,
    importWarning:
      'Imported copy. Check fonts, master elements, charts, media and animations before sharing. The original is unchanged.'
  })
}
