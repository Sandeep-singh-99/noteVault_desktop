import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { SlideThumbCanvas } from './pptx-slide-rail'
import type { PptxDeck } from './pptx-deck'

export function selectedSlides(range: string, count: number, current: number): number[] {
  if (!range.trim()) return [current]
  if (range.trim() === 'all') return Array.from({ length: count }, (_, i) => i)
  const ids = new Set<number>()
  for (const part of range.split(',')) {
    const match = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part)
    if (!match) throw Error('Enter slide numbers such as 1, 3-5 or all.')
    const a = Number(match[1]),
      b = Number(match[2] || match[1])
    if (a < 1 || b < a || b > count) throw Error('Check the slide numbers.')
    for (let i = a; i <= b; i++) ids.add(i - 1)
  }
  return [...ids]
}
function download(data: Blob, name: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export interface ExportOptions {
  slidesPerPage?: 1 | 2 | 4 | 6
  includeNotes?: boolean
}

export async function exportSlides(
  deck: PptxDeck,
  ids: number[],
  format: string,
  name: string,
  options?: ExportOptions
): Promise<void> {
  const base = name.replace(/\.pptx$/i, '') + ' - export'
  if (format === 'pptx') {
    if (!window.api?.vault?.exportSlides) throw Error('PowerPoint export requires the desktop app.')
    await window.api.vault.exportSlides(
      JSON.stringify({ ...deck, versions: undefined, slides: ids.map((i) => deck.slides[i]) }),
      base
    )
    return
  }
  const { toCanvas } = await import('html-to-image')
  const pdfDoc = format === 'pdf' ? await (await import('pdf-lib')).PDFDocument.create() : null
  const perPage = options?.slidesPerPage ?? 1
  const includeNotes = !!options?.includeNotes
  const archive = !pdfDoc && ids.length > 1 ? new (await import('jszip')).default() : null
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;top:0;left:-20000px;width:960px;pointer-events:none'
  document.body.append(host)
  const root = createRoot(host)
  try {
    const rendered: Array<{ index: number; blob: Blob }> = []
    for (const index of ids) {
      flushSync(() =>
        root.render(
          <SlideThumbCanvas
            key={index}
            master={deck.master}
            slide={deck.slides[index]}
            index={index}
            theme={deck.theme}
            footerText={deck.footerText}
            showNumbers={deck.showSlideNumbers}
          />
        )
      )
      const node = host.querySelector<HTMLElement>('.vault-pptx-thumb-canvas')!
      await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.decode()))
      await document.fonts.ready
      const canvas = await toCanvas(node, {
        pixelRatio: 2,
        style: { transform: 'none' },
        skipFonts: false
      })
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (v) => (v ? resolve(v) : reject(Error('Image export failed'))),
          'image/' + (format === 'png' ? 'png' : 'jpeg'),
          0.94
        )
      )
      rendered.push({ index, blob })
      if (!pdfDoc) {
        const filename = base + ' - ' + (index + 1) + '.' + format
        if (archive) archive.file(filename, blob)
        else download(blob, filename)
      }
    }
    if (pdfDoc) {
      const slideW = (deck.master?.width || 13.333333) * 72
      const slideH = (deck.master?.height || 7.5) * 72
      const font = await pdfDoc.embedFont((await import('pdf-lib')).StandardFonts.Helvetica)
      if (perPage === 1 && !includeNotes) {
        for (const { blob } of rendered) {
          const img = await pdfDoc.embedJpg(await blob.arrayBuffer())
          pdfDoc.addPage([slideW, slideH]).drawImage(img, { x: 0, y: 0, width: slideW, height: slideH })
        }
      } else {
        // US Letter portrait for handout sheets
        const pageW = 612
        const pageH = 792
        const margin = 36
        const gap = 16
        const cols = perPage === 1 || perPage === 2 ? 1 : 2
        const rows = Math.ceil(perPage / cols)
        const cellW = (pageW - margin * 2 - gap * (cols - 1)) / cols
        const cellH = (pageH - margin * 2 - gap * (rows - 1)) / rows
        const aspect = slideW / slideH

        for (let start = 0; start < rendered.length; start += perPage) {
          const page = pdfDoc.addPage([pageW, pageH])
          const chunk = rendered.slice(start, start + perPage)
          for (let i = 0; i < chunk.length; i++) {
            const { index, blob } = chunk[i]
            const col = i % cols
            const row = Math.floor(i / cols)
            const x = margin + col * (cellW + gap)
            const yTop = pageH - margin - row * (cellH + gap)
            const notesSpace = includeNotes ? Math.min(48, cellH * 0.28) : 0
            const availH = cellH - notesSpace
            const drawW = Math.min(cellW, availH * aspect)
            const drawH = drawW / aspect
            const drawX = x + (cellW - drawW) / 2
            const drawY = yTop - drawH
            const img = await pdfDoc.embedJpg(await blob.arrayBuffer())
            page.drawImage(img, { x: drawX, y: drawY, width: drawW, height: drawH })
            if (includeNotes) {
              const noteText = (deck.slides[index].notes || '').replace(/\s+/g, ' ').trim()
              const label = `Slide ${index + 1}${noteText ? ': ' + noteText.slice(0, 140) : ''}`
              page.drawText(label, { x, y: drawY - 14, size: 8, font, maxWidth: cellW, lineHeight: 10 })
            }
          }
        }
      }
      download(
        new Blob([new Uint8Array(await pdfDoc.save())], { type: 'application/pdf' }),
        base + '.pdf'
      )
    }
    if (archive) download(await archive.generateAsync({ type: 'blob' }), base + '.zip')
  } finally {
    root.unmount()
    host.remove()
  }
}
