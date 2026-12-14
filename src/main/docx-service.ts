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
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  uniqueId,
  WidthType,
  type IContext
} from 'docx'
import mammoth from 'mammoth'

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

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ''))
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
    const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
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

function parseInlineRuns(
  html: string,
  inherited: {
    bold?: boolean
    italics?: boolean
    underline?: boolean
    strike?: boolean
    code?: boolean
  } = {}
): Array<TextRun | ExternalHyperlink | ImageRun> {
  const runs: Array<TextRun | ExternalHyperlink | ImageRun> = []
  const tokenRegex =
    /(<\/?(?:strong|b|em|i|u|s|strike|del|code|mark|sub|sup|a)\b[^>]*>|<br\s*\/?>|<img\b[^>]*>)/gi
  let lastIndex = 0
  const stack: Array<{ tag: string; href?: string }> = []

  const currentStyle = () => {
    const active = new Set(stack.map((s) => s.tag))
    return {
      bold: inherited.bold || active.has('strong') || active.has('b'),
      italics: inherited.italics || active.has('em') || active.has('i'),
      underline: inherited.underline || active.has('u'),
      strike: inherited.strike || active.has('s') || active.has('strike') || active.has('del'),
      code: inherited.code || active.has('code'),
      subScript: active.has('sub'),
      superScript: active.has('sup'),
      highlight: active.has('mark') ? ('yellow' as const) : undefined,
      href: [...stack].reverse().find((s) => s.tag === 'a')?.href
    }
  }

  let match: RegExpExecArray | null
  while ((match = tokenRegex.exec(html)) !== null) {
    if (match.index > lastIndex) {
      const text = stripTags(html.slice(lastIndex, match.index))
      if (text) {
        const st = currentStyle()
        const run = new TextRun({
          text,
          bold: st.bold || undefined,
          italics: st.italics || undefined,
          underline: st.underline ? { type: UnderlineType.SINGLE } : undefined,
          strike: st.strike || undefined,
          subScript: st.subScript || undefined,
          superScript: st.superScript || undefined,
          font: st.code ? 'Consolas' : undefined,
          highlight: st.highlight,
          style: st.href ? 'Hyperlink' : undefined
        })
        if (st.href) {
          runs.push(new ExternalHyperlink({ children: [run], link: st.href }))
        } else {
          runs.push(run)
        }
      }
    }

    const token = match[0]
    if (/^<br/i.test(token)) {
      runs.push(new TextRun({ break: 1 }))
    } else if (/^<img/i.test(token)) {
      const src = decodeEntities(/\ssrc=(["'])(.*?)\1/i.exec(token)?.[2] ?? '')
      const alt = decodeEntities(/\salt=(["'])(.*?)\1/i.exec(token)?.[2] ?? '')
      const pctMatch = /width:\s*(\d+)%/i.exec(token)
      const pct = pctMatch ? Math.min(100, Math.max(10, Number(pctMatch[1]))) : 100
      const width = Math.round((520 * pct) / 100)
      const height = Math.round((320 * pct) / 100)
      const url = webImageUrl(src)
      const embedded = /^data:image\/(png|jpe?g|gif|bmp);base64,([a-z0-9+/=]+)$/i.exec(src)
      if (url) {
        runs.push(new LinkedImageRun(url, alt, width, height))
      } else if (embedded) {
        const imageType = embedded[1].toLowerCase() as 'png' | 'jpg' | 'jpeg' | 'gif' | 'bmp'
        runs.push(
          new ImageRun({
            data: Buffer.from(embedded[2], 'base64'),
            type: imageType === 'jpeg' ? 'jpg' : imageType,
            altText: { name: 'Image', description: alt },
            transformation: { width, height }
          })
        )
      }
    } else if (token.startsWith('</')) {
      const tag = token.slice(2, -1).trim().toLowerCase()
      const idx = stack.map((s) => s.tag).lastIndexOf(tag)
      if (idx >= 0) stack.splice(idx, 1)
    } else {
      const tagMatch = /^<([a-z0-9]+)/i.exec(token)
      const tag = tagMatch?.[1].toLowerCase() ?? ''
      const hrefMatch = /href=["']([^"']+)["']/i.exec(token)
      stack.push({ tag, href: hrefMatch?.[1] })
    }
    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < html.length) {
    const tail = stripTags(html.slice(lastIndex))
    if (tail) {
      const st = currentStyle()
      runs.push(
        new TextRun({
          text: tail,
          bold: st.bold || undefined,
          italics: st.italics || undefined,
          underline: st.underline ? { type: UnderlineType.SINGLE } : undefined,
          strike: st.strike || undefined,
          subScript: st.subScript || undefined,
          superScript: st.superScript || undefined,
          font: st.code ? 'Consolas' : undefined
        })
      )
    }
  }

  return runs.length ? runs : [new TextRun('')]
}

function getAlignment(attrs: string): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  if (/text-align:\s*center/i.test(attrs)) return AlignmentType.CENTER
  if (/text-align:\s*right/i.test(attrs)) return AlignmentType.RIGHT
  if (/text-align:\s*justify/i.test(attrs)) return AlignmentType.JUSTIFIED
  return undefined
}

function htmlToDocxChildren(html: string): Array<Paragraph | Table> {
  const children: Array<Paragraph | Table> = []
  const blockRegex =
    /<(h[1-6]|p|blockquote|pre|ul|ol|table)\b([^>]*)>([\s\S]*?)<\/\1>|<hr\s*\/?>|<img\b[^>]*>/gi
  let match: RegExpExecArray | null

  while ((match = blockRegex.exec(html)) !== null) {
    if (/^<img/i.test(match[0])) {
      children.push(new Paragraph({ children: parseInlineRuns(match[0]) }))
      continue
    }
    if (/^<hr/i.test(match[0])) {
      children.push(
        new Paragraph({
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' }
          },
          children: [new TextRun('')]
        })
      )
      continue
    }

    const tag = match[1].toLowerCase()
    const attrs = match[2] ?? ''
    const inner = match[3] ?? ''
    const alignment = getAlignment(attrs)

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const heading =
        tag === 'h1'
          ? HeadingLevel.HEADING_1
          : tag === 'h2'
            ? HeadingLevel.HEADING_2
            : HeadingLevel.HEADING_3
      children.push(
        new Paragraph({
          heading,
          alignment,
          children: parseInlineRuns(inner)
        })
      )
    } else if (tag === 'p') {
      children.push(new Paragraph({ alignment, children: parseInlineRuns(inner) }))
    } else if (tag === 'blockquote') {
      children.push(
        new Paragraph({
          indent: { left: 720 },
          children: parseInlineRuns(inner, { italics: true })
        })
      )
    } else if (tag === 'pre') {
      const lines = stripTags(inner).split('\n')
      for (const line of lines) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line, font: 'Consolas', size: 20 })]
          })
        )
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const isTaskList = /data-type=["']taskList["']/i.test(attrs)
      const liRegex = /<li\b([^>]*)>([\s\S]*?)<\/li>/gi
      let liMatch: RegExpExecArray | null
      let idx = 1
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const liAttrs = liMatch[1] ?? ''
        const prefix = isTaskList
          ? /data-checked=["']true["']/i.test(liAttrs)
            ? '☑ '
            : '☐ '
          : tag === 'ol'
            ? `${idx++}. `
            : '• '
        children.push(
          new Paragraph({
            indent: { left: 360 },
            children: [new TextRun(prefix), ...parseInlineRuns(liMatch[2])]
          })
        )
      }
    } else if (tag === 'table') {
      const rows: TableRow[] = []
      const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi
      let trMatch: RegExpExecArray | null
      while ((trMatch = trRegex.exec(inner)) !== null) {
        const cells: TableCell[] = []
        const tdRegex = /<(t[hd])\b[^>]*>([\s\S]*?)<\/\1>/gi
        let tdMatch: RegExpExecArray | null
        while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
          const isHeader = tdMatch[1].toLowerCase() === 'th'
          cells.push(
            new TableCell({
              children: [
                new Paragraph({
                  children: parseInlineRuns(tdMatch[2], { bold: isHeader })
                })
              ]
            })
          )
        }
        if (cells.length) rows.push(new TableRow({ children: cells }))
      }
      if (rows.length) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows
          })
        )
      }
    }
  }

  if (children.length === 0) {
    const plain = stripTags(html).trim()
    if (plain) {
      for (const line of plain.split(/\r?\n/)) {
        children.push(new Paragraph({ children: [new TextRun(line)] }))
      }
    } else {
      children.push(new Paragraph({ children: [new TextRun('')] }))
    }
  }

  return children
}

export async function buildDocxBuffer(rawBody: string, fallbackTitle = 'Document'): Promise<Buffer> {
  const { html, pageSetup } = extractDocxData(rawBody)
  const children = htmlToDocxChildren(html)

  const paperKey = pageSetup?.paperSize && pageSetup.paperSize in PAPER_TWIPS ? pageSetup.paperSize : 'A4'
  const isLandscape = pageSetup?.orientation === 'landscape'
  const [pageW, pageH] = PAPER_TWIPS[paperKey]

  const headerFooterRuns: TextRun[] = []
  if (pageSetup?.footerText?.trim()) {
    headerFooterRuns.push(new TextRun({ text: `${pageSetup.footerText.trim()}   `, size: 18, color: '666666' }))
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
    sections: [
      {
        properties: {
          page: {
            size: {
              width: isLandscape ? pageH : pageW,
              height: isLandscape ? pageW : pageH,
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
                      children: [new TextRun({ text: pageSetup.headerText.trim(), size: 18, color: '666666' })]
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
}

function preserveParagraphAlignment(element: ImportedWordElement): ImportedWordElement {
  const alignment = element.alignment && WORD_PARAGRAPH_ALIGNMENTS[element.alignment]
  if (element.type === 'paragraph' && alignment && !element.numbering) {
    if (!element.styleId || /^(Normal|BodyText)$/i.test(element.styleId)) {
      return { ...element, styleName: `NoteVault alignment ${alignment}` }
    }
  }
  if (element.children) {
    return { ...element, children: element.children.map(preserveParagraphAlignment) }
  }
  return element
}

export async function importDocxFromBuffer(buffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml({ buffer }, {
    ignoreEmptyParagraphs: false,
    externalFileAccess: false,
    styleMap: [
      'u => u',
      ...Object.values(WORD_PARAGRAPH_ALIGNMENTS).map(
        (alignment) => `p[style-name='NoteVault alignment ${alignment}'] => p[style='text-align: ${alignment}']:fresh`
      )
    ],
    transformDocument: preserveParagraphAlignment,
    convertImage: mammoth.images.imgElement(async (image) => {
      try {
        return { src: `data:${image.contentType};base64,${await image.readAsBase64String()}` }
      } catch (error) {
        // Mammoth reports the URL here instead of exposing it on the image object.
        const target = error instanceof Error
          ? /^could not read external image '([^\r\n]+)', external file access is disabled$/.exec(error.message)?.[1]
          : undefined
        const src = target && webImageUrl(target)
        if (!src) throw error
        return { src }
      }
    })
  })
  const payload: StoredDocxBody = {
    version: 1,
    html: result.value || '<p></p>'
  }
  return JSON.stringify(payload)
}
