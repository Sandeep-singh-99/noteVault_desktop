import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType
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
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ''))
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
      const srcMatch = /src=["']data:image\/(png|jpe?g|gif);base64,([^"']+)["']/i.exec(token)
      if (srcMatch) {
        const imgType = srcMatch[1].toLowerCase() === 'jpg' ? 'jpg' : (srcMatch[1].toLowerCase() as 'png' | 'jpeg' | 'gif')
        const data = Buffer.from(srcMatch[2], 'base64')
        const pctMatch = /width:\s*(\d+)%/i.exec(token)
        const pct = pctMatch ? Math.min(100, Math.max(10, Number(pctMatch[1]))) : 100
        runs.push(
          new ImageRun({
            data,
            type: imgType === 'jpeg' ? 'jpg' : imgType,
            transformation: {
              width: Math.round((520 * pct) / 100),
              height: Math.round((320 * pct) / 100)
            }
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
    /<(h[1-6]|p|blockquote|pre|ul|ol|table)\b([^>]*)>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi
  let match: RegExpExecArray | null

  while ((match = blockRegex.exec(html)) !== null) {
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

async function inlineRemoteImages(html: string): Promise<string> {
  const urls = Array.from(
    new Set(
      Array.from(html.matchAll(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi), (m) => m[1])
    )
  )
  if (urls.length === 0) return html

  let nextHtml = html
  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
        if (!res.ok) return
        const contentType = res.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''
        const imgType =
          contentType === 'image/png'
            ? 'png'
            : contentType === 'image/jpeg' || contentType === 'image/jpg'
              ? 'jpeg'
              : contentType === 'image/gif'
                ? 'gif'
                : null
        if (!imgType) return
        const buf = Buffer.from(await res.arrayBuffer())
        if (buf.length === 0 || buf.length > 5 * 1024 * 1024) return
        const dataUri = `data:image/${imgType};base64,${buf.toString('base64')}`
        nextHtml = nextHtml.split(url).join(dataUri)
      } catch {
        // Skip unreachable remote images during .docx export
      }
    })
  )
  return nextHtml
}

export async function buildDocxBuffer(rawBody: string, fallbackTitle = 'Document'): Promise<Buffer> {
  const { html: rawHtml, pageSetup } = extractDocxData(rawBody)
  const html = await inlineRemoteImages(rawHtml)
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

export async function importDocxFromBuffer(buffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml({ buffer })
  const payload: StoredDocxBody = {
    version: 1,
    html: result.value || '<p></p>'
  }
  return JSON.stringify(payload)
}
