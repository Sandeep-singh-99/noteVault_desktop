import JSZip from 'jszip'
import { DOMParser } from '@xmldom/xmldom'
import { posix } from 'node:path'
import { randomUUID } from 'node:crypto'
import { resolvePptxIconName } from '../shared/pptx-icons'
import type {
  CanvasItem,
  PptxSlide,
  SlideAlign,
  SlideShapeKind,
  SlideChart,
  TextParagraph,
  TextRun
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
  function colorWithAlpha(e?: Element): { color?: string; alpha?: number } {
    if (!e) return {}
    const clrNode = first(e, 'srgbClr') || first(e, 'schemeClr')
    const val = attr(first(e, 'srgbClr'), 'val') || palette[attr(first(e, 'schemeClr'), 'val')]
    const alphaNode = clrNode ? first(clrNode, 'alpha') : first(e, 'alpha')
    const rawAlpha = alphaNode ? Number(attr(alphaNode, 'val')) : NaN
    const alpha =
      Number.isFinite(rawAlpha) && rawAlpha >= 0 && rawAlpha < 100000
        ? Math.round(rawAlpha / 1000)
        : undefined
    return {
      color: /^[0-9a-f]{6}$/i.test(val) ? '#' + val : undefined,
      alpha
    }
  }
  function color(e?: Element) {
    return colorWithAlpha(e).color
  }
  function parseFontFace(raw?: string, boldAttr?: string): { font?: string; weight?: number; bold: boolean } {
    if (!raw) return { bold: boldAttr === '1', weight: boldAttr === '1' ? 700 : undefined }
    const suffixMatch = /^(.*?)\s+(ExtraBold|SemiBold|DemiBold|Medium|Black|Heavy|Bold|Light|Thin)$/i.exec(
      raw.trim()
    )
    if (suffixMatch) {
      const base = suffixMatch[1].trim() || raw.trim()
      const kind = suffixMatch[2].toLowerCase()
      const weight =
        kind === 'extrabold' || kind === 'black' || kind === 'heavy'
          ? 800
          : kind === 'bold'
            ? 700
            : kind === 'semibold' || kind === 'demibold'
              ? 600
              : kind === 'medium'
                ? 500
                : 300
      return { font: base, weight, bold: weight >= 700 || boldAttr === '1' }
    }
    return { font: raw, bold: boldAttr === '1', weight: boldAttr === '1' ? 700 : undefined }
  }
  const toAlign = (v?: string): SlideAlign => (v === 'ctr' ? 'center' : v === 'r' ? 'right' : 'left')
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
        const props = first(n, 'spPr')
        const geomNode = first(props, 'prstGeom')
        const shape = attr(geomNode, 'prst')
        const isLine = n.localName === 'cxnSp' || shape === 'line'
        const hasNoFill = !!props && children(props).some((c) => c.localName === 'noFill')
        const solidFillNode = children(props || n).find((c) => c.localName === 'solidFill')
        const styleFillRef = first(first(n, 'style'), 'fillRef')
        const parsedFill = solidFillNode
          ? colorWithAlpha(solidFillNode)
          : !hasNoFill && styleFillRef && attr(styleFillRef, 'idx') !== '0'
            ? colorWithAlpha(styleFillRef)
            : {}
        const fill =
          isLine || parsedFill.alpha === 0 ? undefined : parsedFill.color
        const fillOpacity =
          !isLine && parsedFill.alpha !== undefined && parsedFill.alpha > 0
            ? parsedFill.alpha
            : undefined
        const lnNode = first(props, 'ln')
        const lnNoFill = !!lnNode && children(lnNode).some((c) => c.localName === 'noFill')
        const parsedLn = lnNode && !lnNoFill ? colorWithAlpha(lnNode) : {}
        const border = parsedLn.alpha === 0 ? undefined : parsedLn.color
        const lnWidthEmu = lnNode ? Number(attr(lnNode, 'w')) : NaN
        const strokeWidth =
          border && Number.isFinite(lnWidthEmu) && lnWidthEmu > 0
            ? Math.round((lnWidthEmu / 12700) * 100) / 100
            : undefined
        const dashVal = attr(first(lnNode, 'prstDash'), 'val')
        const strokeStyle: CanvasItem['strokeStyle'] =
          /dash/i.test(dashVal) ? 'dashed' : /dot/i.test(dashVal) ? 'dotted' : undefined
        const headEnd = attr(first(lnNode, 'headEnd'), 'type')
        const tailEnd = attr(first(lnNode, 'tailEnd'), 'type')
        const arrowStart = !!headEnd && headEnd !== 'none'
        const arrowEnd = !!tailEnd && tailEnd !== 'none'
        const src = await image(n, sources)
        const adjFmla = attr(first(geomNode, 'gd'), 'fmla')
        const adjVal = /val\s+(\d+)/i.exec(adjFmla)?.[1]
        const radius =
          shape === 'roundRect'
            ? Math.max(4, Math.min(28, adjVal ? Math.round((Number(adjVal) / 100000) * 90) : 12))
            : undefined

        // Parse rich paragraphs & runs for non-table shapes
        const bodyPr = first(first(n, 'txBody'), 'bodyPr')
        const anchorAttr = attr(bodyPr, 'anchor')
        const valign: CanvasItem['valign'] =
          anchorAttr === 't' ? 'top' : anchorAttr === 'b' ? 'bottom' : anchorAttr === 'ctr' ? 'middle' : undefined
        const hasInsets =
          bodyPr &&
          ['tIns', 'rIns', 'bIns', 'lIns'].some((k) => bodyPr.hasAttribute(k))
        const padding: CanvasItem['padding'] = hasInsets
          ? [
              Math.round(((Number(bodyPr!.getAttribute('tIns')) || 0) / 12700) * 10) / 10,
              Math.round(((Number(bodyPr!.getAttribute('rIns')) || 0) / 12700) * 10) / 10,
              Math.round(((Number(bodyPr!.getAttribute('bIns')) || 0) / 12700) * 10) / 10,
              Math.round(((Number(bodyPr!.getAttribute('lIns')) || 0) / 12700) * 10) / 10
            ]
          : undefined

        const parsedParagraphs: TextParagraph[] = []
        if (!table && !chart && !src) {
          for (const pEl of all(n, 'p')) {
            const pPr = children(pEl).find((c) => c.localName === 'pPr')
            const defRPr = pPr ? first(pPr, 'defRPr') : undefined
            const spcBefPts = first(first(pPr, 'spcBef'), 'spcPts')
            const spcAftPts = first(first(pPr, 'spcAft'), 'spcPts')
            const lnSpcPct = first(first(pPr, 'lnSpc'), 'spcPct')
            const spaceBefore = spcBefPts ? (Number(attr(spcBefPts, 'val')) || 0) / 100 : undefined
            const spaceAfter = spcAftPts ? (Number(attr(spcAftPts, 'val')) || 0) / 100 : undefined
            const lineSpacing = lnSpcPct
              ? Math.round(((Number(attr(lnSpcPct, 'val')) || 100000) / 100000) * 100) / 100
              : undefined
            const buNone = !!pPr && !!first(pPr, 'buNone')
            const buCharNode = pPr && !buNone ? first(pPr, 'buChar') : undefined
            const buChar = buCharNode ? attr(buCharNode, 'char') : ''
            const runs: TextRun[] = []
            for (const c of children(pEl)) {
              if (c.localName === 'br') {
                runs.push({ text: '\n' })
                continue
              }
              if (c.localName !== 'r') continue
              const rText = first(c, 't')?.textContent || ''
              if (!rText) continue
              const rPr = children(c).find((x) => x.localName === 'rPr') || defRPr
              const rawFace =
                attr(first(rPr, 'latin'), 'typeface') || attr(first(defRPr, 'latin'), 'typeface')
              const isIconFont = !!rawFace && /material|icon|symbol|awesome/i.test(rawFace)
              if (isIconFont && !rText.trim()) continue
              const iconName = isIconFont ? resolvePptxIconName(rText, rawFace) : undefined
              const { font: rFont, weight: rWeight, bold: rBold } = parseFontFace(
                rawFace,
                attr(rPr, 'b')
              )
              const rSize = num(rPr, 'sz') / 100 || num(defRPr, 'sz') / 100 || undefined
              const rColor = color(rPr) || color(defRPr)
              const rItalic = attr(rPr, 'i') === '1'
              const rUnderline = attr(rPr, 'u') === 'sng'
              runs.push({
                text: rText,
                ...(rFont ? { font: rFont } : {}),
                ...(rSize ? { size: rSize } : {}),
                ...(rBold ? { bold: true } : {}),
                ...(rWeight ? { weight: rWeight } : {}),
                ...(rItalic ? { italic: true } : {}),
                ...(rUnderline ? { underline: true } : {}),
                ...(rColor ? { color: rColor } : {}),
                ...(iconName ? { icon: iconName } : {})
              })
            }
            if (buChar && runs.some((r) => !r.icon && r.text.trim())) {
              const firstTextRun = runs.find((r) => !r.icon && r.text.trim())
              runs.unshift({
                text: buChar + ' ',
                ...(firstTextRun?.font ? { font: firstTextRun.font } : {}),
                ...(firstTextRun?.size ? { size: firstTextRun.size } : {}),
                ...(firstTextRun?.color ? { color: firstTextRun.color } : {})
              })
            }
            if (runs.length) {
              parsedParagraphs.push({
                align: pPr?.hasAttribute('algn') ? toAlign(attr(pPr, 'algn')) : undefined,
                ...(spaceBefore ? { spaceBefore } : {}),
                ...(spaceAfter ? { spaceAfter } : {}),
                ...(lineSpacing ? { lineSpacing } : {}),
                runs
              })
            }
          }
        }

        const allRuns = parsedParagraphs.flatMap((p) => p.runs)
        const firstTextRun = allRuns.find((r) => !r.icon && r.text.trim()) || allRuns[0]
        const font = first(n, 'rPr') || first(n, 'defRPr')
        const rawFirstFont = firstTextRun?.font || attr(first(font, 'latin'), 'typeface') || undefined
        const parsedFirstFace = parseFontFace(
          firstTextRun?.font ? undefined : rawFirstFont,
          attr(font, 'b')
        )
        const fontName = firstTextRun?.font || parsedFirstFace.font
        const nvIconMatch = /^nv-icon:(.+)$/i.exec(attr(first(n, 'cNvPr'), 'name'))
        const nonIconText = parsedParagraphs
          .map((p) =>
            p.runs
              .filter((r) => !r.icon)
              .map((r) => r.text)
              .join('')
          )
          .filter((s) => s.trim())
          .join('\n')
        const singleIconName =
          allRuns.length === 1 && allRuns[0].icon
            ? allRuns[0].icon
            : !table && !chart && !src && text && allRuns.length <= 1
              ? resolvePptxIconName(text, attr(first(font, 'latin'), 'typeface') || undefined)
              : undefined
        const iconName = nvIconMatch?.[1] || singleIconName

        // Skip completely invisible empty wrapper shapes (e.g. Google Slides alpha=0 group boxes)
        if (!iconName && !chart && !src && !table && !fill && !border && !text.trim() && !isLine) {
          continue
        }

        const hasRichParagraphs =
          !iconName &&
          !table &&
          !chart &&
          !src &&
          (parsedParagraphs.length > 1 ||
            allRuns.length > 1 ||
            parsedParagraphs.some((p) => p.spaceBefore || p.spaceAfter || p.lineSpacing) ||
            allRuns.some((r) => r.icon || (r.weight && r.weight !== 400 && r.weight !== 700)))

        const kind = iconName
          ? 'icon'
          : chart
            ? 'chart'
            : src
              ? 'image'
              : table
                ? 'table'
                : isLine || (shape && shape !== 'rect')
                  ? 'shape'
                  : text
                    ? 'text'
                    : 'shape'
        const title = attr(ph, 'type').toLowerCase().includes('title')
        const align = attr(first(n, 'pPr'), 'algn')
        const rawW = num(ext, 'cx')
        const rawH = num(ext, 'cy')
        const itemW = isLine
          ? Math.max(0, (100 * rawW * sx) / w)
          : Math.max(0.1, (100 * (rawW || w * 0.85) * sx) / w)
        const itemH = isLine
          ? Math.max(0, (100 * rawH * sy) / h)
          : Math.max(0.1, (100 * (rawH || h * 0.13) * sy) / h)
        objects.push({
          id: randomUUID(),
          kind,
          group,
          src,
          text: iconName ?? (hasRichParagraphs ? nonIconText : text),
          ...(hasRichParagraphs ? { paragraphs: parsedParagraphs } : {}),
          ...(valign ? { valign } : {}),
          ...(padding ? { padding } : {}),
          chart,
          locked: sources !== refs,
          shape: (isLine
            ? 'line'
            : [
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
          w: itemW,
          h: itemH,
          rotation: num(xf, 'rot') / 60000,
          fill: fill || 'transparent',
          ...(fillOpacity !== undefined ? { fillOpacity } : {}),
          border,
          ...(strokeWidth !== undefined ? { strokeWidth } : {}),
          ...(radius !== undefined ? { radius } : {}),
          ...(strokeStyle ? { strokeStyle } : {}),
          ...(arrowStart ? { arrowStart: true } : {}),
          ...(arrowEnd ? { arrowEnd: true } : {}),
          font: fontName,
          size: firstTextRun?.size || num(font, 'sz') / 100 || (title ? 36 : 18),
          color: firstTextRun?.color || color(font),
          bold: firstTextRun?.bold ?? parsedFirstFace.bold,
          ...(firstTextRun?.weight ?? parsedFirstFace.weight
            ? { weight: firstTextRun?.weight ?? parsedFirstFace.weight }
            : {}),
          italic: firstTextRun?.italic ?? attr(font, 'i') === '1',
          underline: firstTextRun?.underline ?? attr(font, 'u') === 'sng',
          align: align ? toAlign(align) : parsedParagraphs[0]?.align || 'left'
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
      title:
        objects
          .find((o) => o.kind !== 'icon' && o.text?.trim())
          ?.text?.split('\n')[0]
          ?.slice(0, 90) || 'Slide ' + (slides.length + 1),
      hidden: attr(doc, 'show') === '0',
      bgColor: color(bg) || '#ffffff',
      gradient: color(stops.at(-1)),
      backdrop: await image(bg, bgSources),
      motion: first(transition, 'fade')
        ? 'fade'
        : first(transition, 'push')
          ? 'push'
          : first(transition, 'zoom')
            ? 'zoom'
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
