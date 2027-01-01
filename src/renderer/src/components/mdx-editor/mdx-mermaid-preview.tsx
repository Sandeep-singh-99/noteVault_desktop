import { useEffect, useState, type JSX } from 'react'
import { MdxCodeFrame } from './mdx-code-frame'
import { MdxMermaidViewer, type MermaidDiagram } from './mdx-mermaid-viewer'

let nextDiagramId = 0
let renderer: Promise<typeof import('mermaid').default> | undefined

function loadMermaid(): Promise<typeof import('mermaid').default> {
  renderer ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      htmlLabels: false,
      theme: 'dark',
      themeVariables: {
        darkMode: true,
        background: '#1e1e24',
        fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
        fontSize: '13px',
        primaryColor: '#2a2d3d',
        primaryTextColor: '#e4e6eb',
        primaryBorderColor: '#4b5263',
        lineColor: '#8b949e',
        secondaryColor: '#252836',
        tertiaryColor: '#1f222e',
        nodeBkg: '#2a2d3d',
        nodeBorder: '#525b70',
        clusterBkg: '#232634',
        clusterBorder: '#434a5c',
        edgeLabelBackground: '#1e1e24',
        actorBkg: '#2a2d3d',
        actorBorder: '#525b70',
        actorTextColor: '#e4e6eb',
        signalColor: '#8b949e',
        signalTextColor: '#e4e6eb'
      }
    })
    return mermaid
  })
  return renderer
}

export function MdxMermaidPreview({
  value,
  hideFallback,
  onChange
}: {
  value: string
  hideFallback?: boolean
  onChange?: (value: string) => void
}): JSX.Element {
  const [diagram, setDiagram] = useState<MermaidDiagram | null>()

  useEffect(() => {
    let current = true
    const id = `notevault-diagram-${++nextDiagramId}`

    async function renderDiagram(): Promise<void> {
      try {
        const mermaid = await loadMermaid()
        if (!current) return
        const { svg } = await mermaid.render(id, value)
        if (!current) return
        const image = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
        const viewBox = image.getAttribute('viewBox')?.trim().split(/\s+/).map(Number)
        const width =
          viewBox && viewBox.length === 4 ? viewBox[2] : Number(image.getAttribute('width'))
        const height =
          viewBox && viewBox.length === 4 ? viewBox[3] : Number(image.getAttribute('height'))
        setDiagram({
          src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
          svg,
          width: Number.isFinite(width) && width > 0 ? Math.ceil(width) : undefined,
          height: Number.isFinite(height) && height > 0 ? Math.ceil(height) : undefined,
          alt: image.querySelector('title')?.textContent || 'Mermaid diagram'
        })
      } catch {
        if (current) setDiagram(null)
      }
    }

    void renderDiagram()
    return () => {
      current = false
    }
  }, [value])

  return (
    <>
      <MdxMermaidViewer diagram={diagram} source={value} onChange={onChange} />
      {!hideFallback && diagram === null && <MdxCodeFrame value={value} language="mermaid" />}
    </>
  )
}
