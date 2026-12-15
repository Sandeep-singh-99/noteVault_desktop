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
export async function exportSlides(
  deck: PptxDeck,
  ids: number[],
  format: string,
  name: string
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
  const pdf = format === 'pdf' ? await (await import('pdf-lib')).PDFDocument.create() : null
  const archive = !pdf && ids.length > 1 ? new (await import('jszip')).default() : null
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;top:0;left:-20000px;width:960px;pointer-events:none'
  document.body.append(host)
  const root = createRoot(host)
  try {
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
      const filename = base + ' - ' + (index + 1) + '.' + format
      if (pdf) {
        const img = await pdf.embedJpg(await blob.arrayBuffer())
        const width = (deck.master?.width || 13.333333) * 72,
          height = (deck.master?.height || 7.5) * 72
        pdf.addPage([width, height]).drawImage(img, { x: 0, y: 0, width, height })
      } else if (archive) archive.file(filename, blob)
      else download(blob, filename)
    }
    if (pdf)
      download(
        new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
        base + '.pdf'
      )
    if (archive) download(await archive.generateAsync({ type: 'blob' }), base + '.zip')
  } finally {
    root.unmount()
    host.remove()
  }
}
