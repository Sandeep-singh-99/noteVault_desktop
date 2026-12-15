import { DOMParser } from '@xmldom/xmldom'
import { imageSize } from 'image-size'
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  ImportedXmlComponent,
  InternalHyperlink,
  LevelFormat,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  Tab,
  TextRun,
  UnderlineType,
  uniqueId,
  WidthType,
  type IContext,
  type INumberingOptions,
  type IParagraphOptions,
  type IRunOptions,
  type ParagraphChild
} from 'docx'
import mammoth from 'mammoth'
import { readDocxMetadata, restoreListStarts, type DocxImageExtent } from './docx-metadata'

export type DocxPaperSize = 'A4' | 'A3' | 'A5' | 'B5' | 'Letter' | 'Legal' | 'Executive' | 'Tabloid'

export interface DocxPageSetup {
  orientation?: 'portrait' | 'landscape'
  paperSize?: DocxPaperSize
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
}

const PAPER_TWIPS: Record<DocxPaperSize, [number, number]> = {
  A4: [11906, 16838],
  A3: [16838, 23811],
  A5: [8391, 11906],
  B5: [9978, 14173],
  Letter: [12240, 15840],
  Legal: [12240, 20160],
  Executive: [10440, 15120],
  Tabloid: [15840, 24480]
}

interface StoredDocxBody {
  version: 1
  html: string
  pageSetup?: DocxPageSetup
}

export function extractDocxData(rawBody: string): { html: string; pageSetup?: DocxPageSetup } {
  const trimmed = typeof rawBody === 'string' ? rawBody.trim() : ''
  if (!trimmed) return { html: '' }
  try {
    const parsed = JSON.parse(trimmed) as Partial<StoredDocxBody>
    if (parsed && typeof parsed.html === 'string') {
      return { html: parsed.html, pageSetup: parsed.pageSetup }
    }
  } catch {
    // Fallback to raw HTML/text
  }
  return { html: trimmed }
}

function webImageUrl(value: string): string | undefined {
  if (!/^https?:\/\//i.test(value)) return undefined
  const url = URL.parse(value)
  return url && !url.username && !url.password ? url.href : undefined
}

class LinkedImageRun extends TextRun {
  private readonly relationshipId: string
  private readonly url: string

  constructor(url: string, alt: string, width: number, height: number) {
    const id = uniqueId()
    const escapes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;'
    }
    const description = alt
      .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
      .replace(/[&<>"]/g, (character) => escapes[character])
    const extent = `cx="${width * 9525}" cy="${height * 9525}"`
    super({
      children: [
        ImportedXmlComponent.fromXmlString(`<w:drawing><wp:inline>
          <wp:extent ${extent}/>
          <wp:docPr id="0" name="Linked image" descr="${description}"/>
          <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
            <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:nvPicPr><pic:cNvPr id="0" name="Linked image"/><pic:cNvPicPr/></pic:nvPicPr>
                <pic:blipFill><a:blip r:link="rId${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${extent}/></a:xfrm>
                  <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                </pic:spPr>
              </pic:pic>
            </a:graphicData>
          </a:graphic>
        </wp:inline></w:drawing>`)
      ]
    })
    this.relationshipId = id
    this.url = url
  }

  prepForXml(context: IContext) {
    context.viewWrapper.Relationships.addRelationship(
      this.relationshipId,
      'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
      this.url,
      'External'
    )
    return super.prepForXml(context)
  }
}

const headingLevels = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6
]

function css(element: Element, property: string): string | undefined {
  const style = element.getAttribute('style')
  return style
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(property + ':'))
    ?.slice(property.length + 1)
    .trim()
}

function positiveNumber(value: string | null | undefined): number | undefined {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : undefined
}

function imageRun(element: Element, availableWidth: number): ImageRun | TextRun | undefined {
  const src = element.getAttribute('src') ?? ''
  const alt = element.getAttribute('alt') ?? ''
  const url = webImageUrl(src)
  const embedded = /^data:image\/(png|jpe?g|gif|bmp);base64,([a-z0-9+/=]+)$/i.exec(src)
  if (!url && !embedded) return
  const data = embedded && Buffer.from(embedded[2], 'base64')
  // A linked image's dimensions can be unavailable when its host is offline.
  let size: { width?: number; height?: number } = {}
  if (data) {
    try {
      size = imageSize(data)
    } catch {
      /* Keep the image using its stored dimensions. */
    }
  }
  const originalWidth =
    positiveNumber(element.getAttribute('data-image-width')) ?? size.width ?? 520
  const originalHeight =
    positiveNumber(element.getAttribute('data-image-height')) ?? size.height ?? originalWidth
  const widthStyle = css(element, 'width') ?? element.getAttribute('width') ?? ''
  const cssWidth = positiveNumber(widthStyle.replace(/(?:px|%)$/, ''))
  const requestedWidth =
    widthStyle.endsWith('%') && cssWidth
      ? (availableWidth * cssWidth) / 100
      : (cssWidth ?? originalWidth)
  const width = Math.max(1, Math.round(Math.min(requestedWidth, availableWidth)))
  const height = Math.max(1, Math.round((width * originalHeight) / originalWidth))

  if (url) return new LinkedImageRun(url, alt, width, height)
  if (!embedded || !data) return
  const type = embedded[1].toLowerCase().replace('jpeg', 'jpg') as 'png' | 'jpg' | 'gif' | 'bmp'
  return new ImageRun({
    data,
    type,
    altText: { name: 'Image', description: alt },
    transformation: { width, height }
  })
}

function alignment(value?: string | null): IParagraphOptions['alignment'] {
  if (value === 'center') return AlignmentType.CENTER
  if (value === 'right') return AlignmentType.RIGHT
  if (value === 'justify') return AlignmentType.JUSTIFIED
  return undefined
}

function htmlToDocx(
  html: string,
  availableWidth: number
): {
  children: Array<Paragraph | Table>
  numbering: INumberingOptions['config']
} {
  const numbering: Array<INumberingOptions['config'][number]> = []
  const root = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').documentElement

  function inline(node: Node, style: IRunOptions = {}): ParagraphChild[] {
    if (node.nodeType === 3)
      return node.nodeValue ? [new TextRun({ ...style, text: node.nodeValue })] : []
    if (node.nodeType !== 1) return []
    const element = node as Element
    const tag = element.tagName.toLowerCase()
    if (tag === 'br') return [new TextRun({ break: 1 })]
    if (tag === 'img') {
      const image = imageRun(element, availableWidth)
      return image ? [image] : []
    }
    if (['script', 'style', 'input'].includes(tag)) return []
    const color = css(element, 'color')
    const fontSize = css(element, 'font-size')
    const children = Array.from(element.childNodes).flatMap((child) =>
      inline(child, {
        ...style,
        bold: ['strong', 'b'].includes(tag) ? true : style.bold,
        italics: ['em', 'i'].includes(tag) ? true : style.italics,
        underline: tag === 'u' || tag === 'ins' ? { type: UnderlineType.SINGLE } : style.underline,
        strike: ['s', 'strike', 'del'].includes(tag) ? true : style.strike,
        subScript: tag === 'sub' ? true : style.subScript,
        superScript: tag === 'sup' ? true : style.superScript,
        font:
          tag === 'code'
            ? 'Consolas'
            : (css(element, 'font-family')?.split(',')[0].replace(/['"]/g, '') ?? style.font),
        color:
          tag === 'ins' && element.getAttribute('data-track-change') === 'true'
            ? '047857'
            : tag === 'del' && element.getAttribute('data-track-change') === 'true'
              ? 'BE123C'
              : color && /^#[0-9a-f]{6}$/i.test(color)
                ? color.slice(1)
                : style.color,
        size:
          fontSize && /^\d+(?:\.\d+)?pt$/.test(fontSize)
            ? Math.round(parseFloat(fontSize) * 2)
            : style.size,
        highlight: tag === 'mark' ? 'yellow' : style.highlight,
        style: tag === 'a' ? 'Hyperlink' : tag === 'code' ? 'InlineCode' : style.style
      })
    )
    const href = tag === 'a' && element.getAttribute('href')
    if (!href || !children.length) return children
    if (href.startsWith('#')) return [new InternalHyperlink({ anchor: href.slice(1), children })]
    const url = URL.parse(href)
    return url && ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
      ? [new ExternalHyperlink({ link: href, children })]
      : children
  }

  function list(element: Element, depth: number): Array<Paragraph | Table> {
    const level = Math.min(depth, 8)
    const ordered = element.tagName.toLowerCase() === 'ol'
    const tasks = element.getAttribute('data-type') === 'taskList'
    const start = Number(element.getAttribute('start') || 1)
    const reference = `list-${numbering.length}`
    const indent = { left: 720 + level * 360, hanging: 360 }
    if (!tasks) {
      numbering.push({
        reference,
        levels: [
          {
            level,
            format: ordered ? LevelFormat.DECIMAL : LevelFormat.BULLET,
            text: ordered ? `%${level + 1}.` : '•',
            start: Number.isSafeInteger(start) ? start : 1,
            style: { paragraph: { indent } }
          }
        ]
      })
    }
    return Array.from(element.childNodes).flatMap((child) => {
      if (child.nodeType !== 1 || (child as Element).tagName.toLowerCase() !== 'li') return []
      const item = child as Element
      const content = Array.from(item.childNodes)
      while (content[0]?.nodeType === 3 && !content[0].nodeValue?.trim()) content.shift()
      const tag = (node: Node | undefined): string =>
        node?.nodeType === 1 ? (node as Element).tagName.toLowerCase() : ''
      const first = content[0]
      const firstTag = tag(first)
      const nextBlock = content.findIndex((node) =>
        /^(p|h[1-6]|ol|ul|table|pre|div|blockquote)$/.test(tag(node))
      )
      const main = content.splice(
        0,
        firstTag === 'p' ? 1 : nextBlock < 0 ? content.length : nextBlock
      )
      const paragraph = new Paragraph({
        ...(tasks ? { indent } : { numbering: { reference, level } }),
        alignment: firstTag === 'p' ? alignment(css(first as Element, 'text-align')) : undefined,
        children: [
          ...(tasks
            ? [new TextRun(item.getAttribute('data-checked') === 'true' ? '☑ ' : '☐ ')]
            : []),
          ...main.flatMap((node) => inline(node))
        ]
      })
      return [paragraph, ...blocks(content, depth + 1, { indent: { left: indent.left } })]
    })
  }

  function table(element: Element, depth: number): Table | undefined {
    const rowNodes = Array.from(element.getElementsByTagName('tr')).filter(
      (row) => row.parentNode === element || row.parentNode?.parentNode === element
    )
    const rows = rowNodes.map((row, index) => {
      const cells = Array.from(row.childNodes).flatMap((node) => {
        if (node.nodeType !== 1) return []
        const cell = node as Element
        const tag = cell.tagName.toLowerCase()
        if (tag !== 'td' && tag !== 'th') return []
        const span = (name: string, limit: number): number =>
          Math.min(limit, Math.max(1, Math.floor(positiveNumber(cell.getAttribute(name)) ?? 1)))
        const children = blocks(Array.from(cell.childNodes), depth)
        const bg = css(cell, 'background-color')
        const fill = bg && /^#[0-9a-f]{6}$/i.test(bg) ? bg.slice(1) : undefined
        return [
          new TableCell({
            columnSpan: span('colspan', 63),
            rowSpan: span('rowspan', rowNodes.length - index),
            ...(fill ? { shading: { fill } } : {}),
            children: children.length ? children : [new Paragraph('')]
          })
        ]
      })
      const isHeader =
        cells.length > 0 &&
        Array.from(row.childNodes)
          .filter((node) => node.nodeType === 1)
          .every((node) => (node as Element).tagName.toLowerCase() === 'th')
      return new TableRow({ children: cells, tableHeader: isHeader || undefined })
    })
    return rows.length
      ? new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows })
      : undefined
  }

  function blocks(
    nodes: Node[],
    depth = 0,
    inherited: IParagraphOptions = {}
  ): Array<Paragraph | Table> {
    const result: Array<Paragraph | Table> = []
    let pending: ParagraphChild[] = []
    const flush = (): void => {
      if (pending.length) result.push(new Paragraph({ ...inherited, children: pending }))
      pending = []
    }
    for (const node of nodes) {
      const element = node as Element
      const tag = node.nodeType === 1 ? element.tagName.toLowerCase() : ''
      if (tag === 'ol' || tag === 'ul') {
        flush()
        result.push(...list(element, depth))
      } else if (tag === 'table') {
        flush()
        const wordTable = table(element, depth)
        if (wordTable) result.push(wordTable)
      } else if (tag === 'p' || /^h[1-6]$/.test(tag) || tag === 'img') {
        flush()
        const lh = parseFloat(css(element, 'line-height') ?? '')
        const mb = parseFloat(css(element, 'margin-bottom') ?? '')
        const spacing =
          Number.isFinite(lh) || Number.isFinite(mb)
            ? {
                ...(Number.isFinite(lh) ? { line: Math.round(lh * 240) } : {}),
                ...(Number.isFinite(mb) ? { after: Math.round(mb * 15) } : {})
              }
            : undefined
        result.push(
          new Paragraph({
            ...inherited,
            ...(spacing ? { spacing } : {}),
            heading:
              element.getAttribute('data-docx-style') === 'title'
                ? HeadingLevel.TITLE
                : headingLevels[Number(tag[1]) - 1],
            alignment: alignment(css(element, 'text-align') ?? element.getAttribute('data-align')),
            children: inline(node)
          })
        )
      } else if (tag === 'div' && element.getAttribute('data-docx-page-break') === 'true') {
        flush()
        result.push(new Paragraph({ pageBreakBefore: true }))
      } else if (tag === 'div' && element.getAttribute('data-docx-callout')) {
        flush()
        result.push(
          ...blocks(Array.from(node.childNodes), depth, {
            ...inherited,
            indent: { left: 360 },
            border: { left: { style: BorderStyle.SINGLE, size: 18, color: '6366F1' } }
          })
        )
      } else if (tag === 'blockquote' || tag === 'div' || tag === 'section') {
        flush()
        result.push(
          ...blocks(
            Array.from(node.childNodes),
            depth,
            tag === 'blockquote' ? { indent: { left: 720 } } : inherited
          )
        )
      } else if (tag === 'pre') {
        flush()
        result.push(
          new Paragraph({
            ...inherited,
            style: 'CodeBlock',
            children: (node.textContent ?? '').split('\n').map(
              (line, index) =>
                new TextRun({
                  break: index ? 1 : undefined,
                  children: line
                    .split('\t')
                    .flatMap((part, index) => (index ? [new Tab(), part] : [part]))
                })
            )
          })
        )
      } else if (tag === 'hr') {
        flush()
        result.push(
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' } }
          })
        )
      } else if (node.nodeType !== 3 || pending.length || node.nodeValue?.trim()) {
        pending.push(...inline(node))
      }
    }
    flush()
    return result
  }

  const children = blocks(Array.from(root.childNodes))
  return { children: children.length ? children : [new Paragraph('')], numbering }
}

export async function buildDocxBuffer(
  rawBody: string,
  fallbackTitle = 'Document'
): Promise<Buffer> {
  const { html, pageSetup } = extractDocxData(rawBody)

  const paperKey =
    pageSetup?.paperSize && pageSetup.paperSize in PAPER_TWIPS ? pageSetup.paperSize : 'A4'
  const isLandscape = pageSetup?.orientation === 'landscape'
  const [pageW, pageH] = PAPER_TWIPS[paperKey]
  const { children, numbering } = htmlToDocx(
    html,
    Math.round(((isLandscape ? pageH : pageW) - 2880) / 15)
  )

  const headerFooterRuns: TextRun[] = []
  if (pageSetup?.footerText?.trim()) {
    headerFooterRuns.push(
      new TextRun({ text: `${pageSetup.footerText.trim()}   `, size: 18, color: '666666' })
    )
  }
  if (pageSetup?.showPageNumbers) {
    headerFooterRuns.push(
      new TextRun({ text: 'Page ', size: 18, color: '666666' }),
      new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '666666' }),
      new TextRun({ text: ' of ', size: 18, color: '666666' }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: '666666' })
    )
  }

  const doc = new Document({
    title: fallbackTitle,
    creator: 'NoteVault',
    styles: {
      paragraphStyles: [
        {
          id: 'CodeBlock',
          name: 'Code Block',
          basedOn: 'Normal',
          next: 'Normal',
          paragraph: { spacing: { before: 120, after: 120 } },
          run: { font: 'Consolas', size: 20 }
        }
      ],
      characterStyles: [{ id: 'InlineCode', name: 'Inline Code', run: { font: 'Consolas' } }]
    },
    numbering: { config: numbering },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageW,
              height: pageH,
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT
            }
          }
        },
        ...(pageSetup?.headerText?.trim()
          ? {
              headers: {
                default: new Header({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [
                        new TextRun({
                          text: pageSetup.headerText.trim(),
                          size: 18,
                          color: '666666'
                        })
                      ]
                    })
                  ]
                })
              }
            }
          : {}),
        ...(headerFooterRuns.length
          ? {
              footers: {
                default: new Footer({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: headerFooterRuns
                    })
                  ]
                })
              }
            }
          : {}),
        children
      }
    ]
  })
  return Packer.toBuffer(doc)
}

const WORD_PARAGRAPH_ALIGNMENTS = { center: 'center', right: 'right', both: 'justify' } as const

interface ImportedWordElement {
  type: string
  children?: ImportedWordElement[]
  alignment?: keyof typeof WORD_PARAGRAPH_ALIGNMENTS
  numbering?: unknown
  styleId?: string
  styleName?: string
  font?: string
  value?: string
  breakType?: string
  altText?: string
}

const codeStyles = new Set([
  'code',
  'codeblock',
  'sourcecode',
  'inlinecode',
  'htmlcode',
  'preformattedtext',
  'htmlpreformatted'
])
const titleStyles = new Set(['title'])
const monospace =
  /^(?:aptos mono|cascadia (?:code|mono)|consolas|courier(?: new)?|dejavu sans mono|fira code|jetbrains mono|liberation mono|menlo|monaco)$/i

function hasWordStyle(element: ImportedWordElement, styles: Set<string>): boolean {
  return [element.styleId, element.styleName].some((name) =>
    styles.has(name?.toLowerCase().replace(/[\s_-]+/g, '') ?? '')
  )
}

function codeText(node: ImportedWordElement, styled: boolean): string | undefined {
  if (node.type === 'text') return styled || !node.value?.trim() ? (node.value ?? '') : undefined
  if (node.type === 'tab') return '\t'
  if (node.type === 'break' && node.breakType === 'line') return '\n'
  if (!['paragraph', 'run', 'hyperlink'].includes(node.type)) return undefined
  const code =
    styled ||
    (node.type === 'run' && (monospace.test(node.font ?? '') || hasWordStyle(node, codeStyles)))
  const parts = (node.children ?? []).map((child) => codeText(child, code))
  return parts.includes(undefined) ? undefined : parts.join('')
}

function preserveWordStyles(element: ImportedWordElement): ImportedWordElement {
  if (
    element.type === 'run' &&
    (monospace.test(element.font ?? '') || hasWordStyle(element, codeStyles))
  ) {
    return { ...element, styleName: 'NoteVault inline code' }
  }
  const alignment = element.alignment && WORD_PARAGRAPH_ALIGNMENTS[element.alignment]
  if (element.type === 'paragraph' && !element.numbering) {
    if (hasWordStyle(element, titleStyles)) {
      element = {
        ...element,
        styleName: alignment ? `NoteVault title ${alignment}` : 'NoteVault title'
      }
    } else if (alignment && (!element.styleId || /^(Normal|BodyText)$/i.test(element.styleId))) {
      element = { ...element, styleName: `NoteVault alignment ${alignment}` }
    }
  }
  if (!element.children) return element

  const children: ImportedWordElement[] = []
  for (const child of element.children) {
    if (child.type === 'paragraph' && !child.numbering) {
      const namedCode = hasWordStyle(child, codeStyles)
      const normal = !child.styleId || /^(normal|bodytext)$/i.test(child.styleId)
      const text = namedCode || normal ? codeText(child, namedCode) : undefined
      if (text !== undefined && (namedCode || text.trim())) {
        const last = children.at(-1)
        if (last?.styleName === 'NoteVault code block') {
          last.children?.push({ type: 'text', value: '\n' + text })
        } else {
          children.push({
            ...child,
            styleName: 'NoteVault code block',
            children: [{ type: 'text', value: text }]
          })
        }
        continue
      }
    }
    children.push(preserveWordStyles(child))
  }
  return { ...element, children }
}

export async function importDocxFromBuffer(buffer: Buffer): Promise<string> {
  const metadata = await readDocxMetadata(buffer, PAPER_TWIPS)
  const extents = new WeakMap<object, DocxImageExtent>()
  const result = await mammoth.convertToHtml(
    { buffer },
    {
      ignoreEmptyParagraphs: false,
      externalFileAccess: false,
      styleMap: [
        'u => u',
        "p[style-name='NoteVault title'] => p[data-docx-style='title']:fresh",
        "p[style-name='NoteVault code block'] => pre:fresh > code",
        "r[style-name='NoteVault inline code'] => code",
        ...[6, 7, 8, 9].flatMap((level) => [
          `p:ordered-list(${level}) => ${'ul|ol > li > '.repeat(level - 1)}ol > li:fresh`,
          `p:unordered-list(${level}) => ${'ul|ol > li > '.repeat(level - 1)}ul > li:fresh`
        ]),
        ...Object.values(WORD_PARAGRAPH_ALIGNMENTS).flatMap((alignment) => [
          `p[style-name='NoteVault alignment ${alignment}'] => p[style='text-align: ${alignment}']:fresh`,
          `p[style-name='NoteVault title ${alignment}'] => p[data-docx-style='title'][style='text-align: ${alignment}']:fresh`
        ])
      ],
      transformDocument: (document: ImportedWordElement) => {
        const images: ImportedWordElement[] = []
        const collectImages = (element: ImportedWordElement): void => {
          if (element.type === 'image') images.push(element)
          element.children?.forEach(collectImages)
        }
        collectImages(document)
        if (images.length === metadata.images.length) {
          images.forEach((image, index) => {
            const extent = metadata.images[index]
            if (extent && (image.altText ?? '').trim() === extent.alt.trim())
              extents.set(image, extent)
          })
        }
        return preserveWordStyles(document)
      },
      convertImage: mammoth.images.imgElement(async (image) => {
        const extent = extents.get(image)
        const dimensions = extent && {
          width: String(extent.width),
          height: String(extent.height),
          'data-image-width': String(extent.width),
          'data-image-height': String(extent.height)
        }
        try {
          return {
            src: `data:${image.contentType};base64,${await image.readAsBase64String()}`,
            ...dimensions
          }
        } catch (error) {
          // Mammoth reports the URL here instead of exposing it on the image object.
          const target =
            error instanceof Error
              ? /^could not read external image '([^\r\n]+)', external file access is disabled$/.exec(
                  error.message
                )?.[1]
              : undefined
          const src = target && webImageUrl(target)
          if (!src) throw error
          return { src, ...dimensions }
        }
      })
    }
  )
  const payload: StoredDocxBody = {
    version: 1,
    html: restoreListStarts(result.value, metadata.listItems) || '<p></p>',
    pageSetup: metadata.pageSetup
  }
  return JSON.stringify(payload)
}
