import { DOMParser } from '@xmldom/xmldom'
import JSZip from 'jszip'
import { posix } from 'node:path'
import type { DocxPageSetup, DocxPaperSize } from './docx-service'

const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
const GRAPHIC = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const OFFICE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'

const descendants = (
  node: Element | Document | undefined,
  name: string,
  namespace = WORD
): Element[] => (node ? Array.from(node.getElementsByTagNameNS(namespace, name)) : [])
const child = (node: Element | undefined, name: string): Element | undefined =>
  node &&
  Array.from(node.childNodes).find(
    (item): item is Element =>
      item.nodeType === 1 &&
      (item as Element).namespaceURI === WORD &&
      (item as Element).localName === name
  )
const wordAttr = (node: Element | undefined, name: string): string | undefined =>
  node?.getAttributeNS(WORD, name) || undefined

function partPath(base: string, target: string): string {
  return (target.startsWith('/') ? posix.normalize(target) : posix.join(base, target)).replace(
    /^\//,
    ''
  )
}

function readHeaderFooter(part: Document | undefined): {
  text?: string
  watermark?: string
  hasPages: boolean
  hasTotal: boolean
} {
  let hasPages = false
  let hasTotal = false
  let watermark: string | undefined
  const paragraphs = descendants(part, 'p').map((paragraph) => {
    let fieldDepth = 0
    let text = ''
    for (const node of descendants(paragraph, '*')) {
      if (node.localName === 'instrText' || node.localName === 'fldSimple') {
        const instruction = wordAttr(node, 'instr') ?? node.textContent ?? ''
        if (/^\s*PAGE\b/i.test(instruction)) hasPages = true
        if (/^\s*NUMPAGES\b/i.test(instruction)) {
          hasPages = true
          hasTotal = true
        }
      }
      if (node.localName === 'fldChar') {
        const type = wordAttr(node, 'fldCharType')
        if (type === 'begin') fieldDepth++
        if (type === 'end') fieldDepth = Math.max(0, fieldDepth - 1)
      }
      if (node.localName === 't' && fieldDepth === 0) {
        let parent = node.parentNode as Element | null
        while (parent && parent !== paragraph && parent.localName !== 'fldSimple') {
          parent = parent.parentNode as Element | null
        }
        if (parent === paragraph) text += node.textContent ?? ''
      }
    }
    const clean = text.trim()
    const jc = wordAttr(child(child(paragraph, 'pPr'), 'jc'), 'val')
    const rPr = child(child(paragraph, 'r'), 'rPr')
    const isWatermark =
      !!clean &&
      jc === 'center' &&
      wordAttr(child(rPr, 'color'), 'val')?.toUpperCase() === 'CBD5E1' &&
      !!child(rPr, 'i')
    if (isWatermark) {
      watermark = clean
      return ''
    }
    return clean
  })
  const text = paragraphs.filter(Boolean).join('\n')
  return {
    text: (hasPages ? text.replace(/(?:^|\s)Page(?:\s+of)?\s*$/i, '').trim() : text) || undefined,
    watermark,
    hasPages,
    hasTotal
  }
}

export interface DocxImageExtent {
  alt: string
  width: number
  height: number
}

interface WordListItem {
  id: string
  start: number
  ordered: boolean
}

export async function readDocxMetadata(
  buffer: Buffer,
  papers: Record<DocxPaperSize, [number, number]>
): Promise<{
  pageSetup?: DocxPageSetup
  images: Array<DocxImageExtent | undefined>
  listItems: WordListItem[]
}> {
  const zip = await JSZip.loadAsync(buffer)
  const read = async (path: string): Promise<Document | undefined> => {
    const contents = await zip.file(path)?.async('string')
    return contents ? new DOMParser().parseFromString(contents, 'application/xml') : undefined
  }
  const relationshipTag = (part: Document | undefined): Element[] =>
    descendants(part, 'Relationship', PACKAGE_REL)
  const office = relationshipTag(await read('_rels/.rels')).find(
    (entry) => entry.getAttribute('Type') === OFFICE_REL + '/officeDocument'
  )
  const path = partPath('', office?.getAttribute('Target') || 'word/document.xml')
  const folder = posix.dirname(path)
  const [main, relations] = await Promise.all([
    read(path),
    read(posix.join(folder, '_rels', posix.basename(path) + '.rels'))
  ])
  const relationships = relationshipTag(relations).filter(
    (entry) => entry.getAttribute('TargetMode') !== 'External'
  )
  const readRelation = (entry: Element | undefined): Promise<Document | undefined> => {
    const target = entry?.getAttribute('Target')
    return target ? read(partPath(folder, target)) : Promise.resolve(undefined)
  }
  // shortcut: the editor has one page setup, so use the final section until it supports section-specific settings.
  const section = descendants(main, 'sectPr').at(-1)
  const reference = (name: string, type = 'default'): Element | undefined => {
    const refs = descendants(section, name)
    const ref =
      type === 'default'
        ? (refs.find((item) => wordAttr(item, 'type') === 'default') ??
          refs.find((item) => wordAttr(item, 'type') !== 'first'))
        : refs.find((item) => wordAttr(item, 'type') === type)
    const id = ref?.getAttributeNS(OFFICE_REL, 'id')
    return relationships.find((entry) => entry.getAttribute('Id') === id)
  }
  const [headerPart, footerPart, firstHeaderPart, firstFooterPart, numbering] = await Promise.all([
    readRelation(reference('headerReference')),
    readRelation(reference('footerReference')),
    readRelation(reference('headerReference', 'first')),
    readRelation(reference('footerReference', 'first')),
    readRelation(
      relationships.find((entry) => entry.getAttribute('Type') === OFFICE_REL + '/numbering')
    )
  ])
  const pageSize = child(section, 'pgSz')
  const width = Number(wordAttr(pageSize, 'w'))
  const height = Number(wordAttr(pageSize, 'h'))
  const orientation =
    wordAttr(pageSize, 'orient') === 'landscape' || width > height ? 'landscape' : 'portrait'
  const paperSize = (Object.keys(papers) as DocxPaperSize[]).find((name) => {
    const [w, h] = papers[name]
    return (
      Math.abs(w - Math.min(width, height)) <= 20 && Math.abs(h - Math.max(width, height)) <= 20
    )
  })
  const header = readHeaderFooter(headerPart)
  const footer = readHeaderFooter(footerPart)
  const firstHeader = readHeaderFooter(firstHeaderPart)
  const firstFooter = readHeaderFooter(firstFooterPart)
  const pgMar = child(section, 'pgMar')
  const toInches = (name: string): number | undefined => {
    const twips = Number(wordAttr(pgMar, name))
    return Number.isFinite(twips) && twips > 0 ? Math.round((twips / 1440) * 100) / 100 : undefined
  }
  const margins = pgMar
    ? {
        ...(toInches('top') !== undefined ? { top: toInches('top') } : {}),
        ...(toInches('right') !== undefined ? { right: toInches('right') } : {}),
        ...(toInches('bottom') !== undefined ? { bottom: toInches('bottom') } : {}),
        ...(toInches('left') !== undefined ? { left: toInches('left') } : {})
      }
    : undefined
  const colNum = Number(wordAttr(child(section, 'cols'), 'num'))
  const columns: 2 | 3 | undefined = colNum >= 3 ? 3 : colNum === 2 ? 2 : undefined
  const pgBorders = child(section, 'pgBorders')
  const pageBorder =
    !!pgBorders &&
    ['top', 'right', 'bottom', 'left'].some((side) => {
      const val = wordAttr(child(pgBorders, side), 'val')
      return !!val && val !== 'none' && val !== 'nil'
    })
  const titlePg = child(section, 'titlePg')
  const titlePgVal = wordAttr(titlePg, 'val')
  const differentFirstPage = !!titlePg && titlePgVal !== '0' && titlePgVal !== 'false'
  const showPageNumbers =
    header.hasPages || footer.hasPages || firstHeader.hasPages || firstFooter.hasPages
  const numFmt = wordAttr(child(section, 'pgNumType'), 'fmt')
  const pageNumberStyle: DocxPageSetup['pageNumberStyle'] =
    numFmt === 'lowerRoman' || numFmt === 'upperRoman'
      ? 'roman'
      : showPageNumbers
        ? header.hasTotal || footer.hasTotal || firstHeader.hasTotal || firstFooter.hasTotal
          ? 'page-of-total'
          : 'plain'
        : undefined
  const watermark = header.watermark ?? firstHeader.watermark
  const pageSetup: DocxPageSetup | undefined = section
    ? {
        orientation,
        paperSize,
        headerText: header.text,
        footerText: footer.text,
        showPageNumbers,
        ...(margins && Object.keys(margins).length ? { margins } : {}),
        ...(columns ? { columns } : {}),
        ...(watermark ? { watermark } : {}),
        ...(pageBorder ? { pageBorder: true } : {}),
        ...(differentFirstPage
          ? {
              differentFirstPage: true,
              ...(firstHeader.text ? { firstPageHeaderText: firstHeader.text } : {}),
              ...(firstFooter.text ? { firstPageFooterText: firstFooter.text } : {})
            }
          : {}),
        ...(pageNumberStyle ? { pageNumberStyle } : {})
      }
    : undefined

  const images = descendants(main, '*', DRAWING)
    .filter((node) => ['inline', 'anchor'].includes(node.localName))
    .flatMap((node) => {
      const extent = descendants(node, 'extent', DRAWING)[0]
      const properties = descendants(node, 'docPr', DRAWING)[0]
      const width = Math.round(Number(extent?.getAttribute('cx')) / 9525)
      const height = Math.round(Number(extent?.getAttribute('cy')) / 9525)
      const alt =
        properties?.getAttribute('descr')?.trim() || properties?.getAttribute('title') || ''
      return descendants(node, 'blip', GRAPHIC).map(() =>
        width > 0 && height > 0 ? { alt, width, height } : undefined
      )
    })

  const abstractLists = new Map(
    descendants(numbering, 'abstractNum').map((node) => [wordAttr(node, 'abstractNumId'), node])
  )
  const lists = new Map(
    descendants(numbering, 'num').map((node) => [wordAttr(node, 'numId'), node])
  )
  const listItems = descendants(main, 'p').flatMap((paragraph) => {
    const properties = child(child(paragraph, 'pPr'), 'numPr')
    const id = wordAttr(child(properties, 'numId'), 'val')
    const level = wordAttr(child(properties, 'ilvl'), 'val') ?? '0'
    const list = lists.get(id)
    if (!id || !list) return []
    const definition = abstractLists.get(wordAttr(child(list, 'abstractNumId'), 'val'))
    const override = descendants(list, 'lvlOverride').find(
      (node) => wordAttr(node, 'ilvl') === level
    )
    const style =
      child(override, 'lvl') ??
      descendants(definition, 'lvl').find((node) => (wordAttr(node, 'ilvl') ?? '0') === level)
    if (!style) return []
    const start = Number(
      wordAttr(child(override, 'startOverride'), 'val') ??
        wordAttr(child(style, 'start'), 'val') ??
        '1'
    )
    return [
      {
        id: id + ':' + level,
        start: Number.isSafeInteger(start) ? start : 1,
        ordered: wordAttr(child(style, 'numFmt'), 'val') !== 'bullet'
      }
    ]
  })
  return { pageSetup, images, listItems }
}

export function restoreListStarts(html: string, metadata: WordListItem[]): string {
  if (!metadata.length) return html
  const root = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').documentElement
  const items = Array.from(root.getElementsByTagName('li'))
  if (
    items.length !== metadata.length ||
    items.some(
      (item, index) =>
        (item.parentNode as Element).tagName === (metadata[index].ordered ? 'ul' : 'ol')
    )
  )
    return html

  const previousItems = new Map<Element, string>()
  for (const [index, item] of items.entries()) {
    let list = item.parentNode as Element
    const { id, ordered, start } = metadata[index]
    const previous = previousItems.get(list)
    if (previous && previous !== id) {
      const next = list.cloneNode(false) as Element
      next.removeAttribute('start')
      list.parentNode?.insertBefore(next, list.nextSibling)
      for (let sibling: Node | null = item; sibling;) {
        const following: Node | null = sibling.nextSibling
        next.appendChild(sibling)
        sibling = following
      }
      list = next
    }
    if (!previousItems.has(list) && ordered && start !== 1)
      list.setAttribute('start', String(start))
    previousItems.set(list, id)
  }
  return root.toString().replace(/^<body[^>]*>|<\/body>$/g, '')
}
