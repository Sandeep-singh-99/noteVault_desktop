import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react'
import {
  Check,
  Code2,
  Copy,
  Download,
  Expand,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Workflow,
  type LucideIcon
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MdxCodeFrame } from './mdx-code-frame'

export interface MermaidDiagram {
  src: string
  svg?: string
  width?: number
  height?: number
  alt: string
}

const minZoom = 0.2
const maxZoom = 4
const zoomStep = 1.25

function GraphAction({
  label,
  icon: Icon,
  pressed,
  disabled,
  onClick
}: {
  label: string
  icon: LucideIcon
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
}): JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
          />
        }
      >
        <Icon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function MdxMermaidViewer({
  diagram,
  source,
  onChange
}: {
  diagram: MermaidDiagram | null | undefined
  source: string
  onChange?: (value: string) => void
}): JSX.Element {
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; panX: number; panY: number }>(null)
  const userInteracted = useRef(false)
  const [viewState, setViewState] = useState({ zoom: 1, pan: { x: 0, y: 0 } })
  const [dragging, setDragging] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [showSource, setShowSource] = useState(false)
  const [copied, setCopied] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const { zoom, pan } = viewState

  const computeFitZoom = useCallback((): number => {
    const view = viewport.current?.getBoundingClientRect()
    if (!view || view.width <= 0 || view.height <= 0 || !diagram?.width || !diagram?.height) {
      return 1
    }
    const paddingX = expanded ? 80 : 64
    const paddingY = expanded ? 96 : 88
    const availW = Math.max(80, view.width - paddingX)
    const availH = Math.max(80, view.height - paddingY)
    const fit = Math.min(availW / diagram.width, availH / diagram.height, 1)
    return Math.min(maxZoom, Math.max(minZoom, Number(fit.toFixed(3))))
  }, [diagram, expanded])

  const fitToView = useCallback(() => {
    userInteracted.current = false
    setViewState({ zoom: computeFitZoom(), pan: { x: 0, y: 0 } })
  }, [computeFitZoom])

  const resetView = useCallback(() => {
    userInteracted.current = true
    setViewState({ zoom: 1, pan: { x: 0, y: 0 } })
  }, [])

  // Auto-fit diagram on initial render, resize (if not manually zoomed/panned), or expanded toggle
  useEffect(() => {
    if (!diagram || showSource) return
    userInteracted.current = false
    const canvas = viewport.current
    if (!canvas) return

    const applyInitialFit = (): void => {
      if (userInteracted.current) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      setViewState({ zoom: computeFitZoom(), pan: { x: 0, y: 0 } })
    }

    applyInitialFit()
    const observer = new ResizeObserver(applyInitialFit)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [diagram, expanded, showSource, computeFitZoom])

  useEffect(() => {
    if (!expanded) return
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setExpanded(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [expanded])

  const zoomBy = useCallback(
    (factor: number, clientPoint?: { clientX: number; clientY: number }) => {
      userInteracted.current = true
      const view = viewport.current?.getBoundingClientRect()
      setViewState((prev) => {
        const nextZoom = Math.min(
          maxZoom,
          Math.max(minZoom, Number((prev.zoom * factor).toFixed(4)))
        )
        if (nextZoom === prev.zoom) return prev
        const ratio = nextZoom / prev.zoom
        if (view && clientPoint) {
          const cx = clientPoint.clientX - (view.left + view.width / 2)
          const cy = clientPoint.clientY - (view.top + view.height / 2)
          return {
            zoom: nextZoom,
            pan: {
              x: cx - (cx - prev.pan.x) * ratio,
              y: cy - (cy - prev.pan.y) * ratio
            }
          }
        }
        return {
          zoom: nextZoom,
          pan: {
            x: prev.pan.x * ratio,
            y: prev.pan.y * ratio
          }
        }
      })
    },
    []
  )

  useEffect(() => {
    const canvas = viewport.current
    if (!canvas || !diagram || showSource) return
    function onWheel(event: WheelEvent): void {
      const isCanvasFocused = document.activeElement === canvas
      if (
        (!event.ctrlKey && !event.metaKey && !event.altKey && !expanded && !isCanvasFocused) ||
        !event.deltaY
      )
        return
      event.preventDefault()
      // Smoothly scale trackpad pinch (small deltaY) while keeping discrete mouse wheel responsive
      const factor =
        event.ctrlKey && Math.abs(event.deltaY) < 40
          ? Math.exp(-event.deltaY * 0.01)
          : event.deltaY < 0
            ? zoomStep
            : 1 / zoomStep
      zoomBy(factor, event)
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [diagram, expanded, showSource, zoomBy])

  function startPan(event: PointerEvent<HTMLDivElement>): void {
    if (!diagram || showSource || (event.button !== 0 && event.button !== 1) || drag.current) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, [role="toolbar"], .vault-mdx-mermaid-overlay')) return
    const canvas = event.currentTarget
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y
    }
    setDragging(true)
  }

  function movePan(event: PointerEvent<HTMLDivElement>): void {
    const start = drag.current
    if (start?.id !== event.pointerId) return
    userInteracted.current = true
    setViewState((prev) => ({
      ...prev,
      pan: {
        x: start.panX + (event.clientX - start.x),
        y: start.panY + (event.clientY - start.y)
      }
    }))
  }

  function finishPan(event: PointerEvent<HTMLDivElement>): void {
    if (drag.current?.id !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  async function copyText(text: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setStatusMessage(`${label} copied`)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setStatusMessage(`Couldn’t copy ${label.toLowerCase()}`)
    }
  }

  function downloadSvg(): void {
    if (!diagram?.svg) return
    const blob = new Blob([diagram.svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mermaid-diagram.svg'
    link.click()
    URL.revokeObjectURL(url)
    setStatusMessage('SVG downloaded')
  }

  return (
    <>
      {expanded && (
        <div
          className="vault-mdx-mermaid-backdrop"
          aria-hidden="true"
          onClick={() => setExpanded(false)}
        />
      )}
      <section
        className="vault-mdx-code-frame vault-mdx-mermaid"
        data-expanded={expanded || undefined}
        aria-label="Mermaid graph viewer"
      >
        <span className="sr-only" role="status">
          {statusMessage}
        </span>

        {showSource ? (
          <div className="vault-mdx-mermaid-source-view">
            <div className="vault-mdx-mermaid-top-bar">
              <span className="vault-mdx-mermaid-badge">
                <Workflow size={14} aria-hidden="true" />
                Mermaid
              </span>
              <TooltipProvider delay={250}>
                <div className="vault-mdx-mermaid-overlay">
                  <GraphAction
                    label="Show diagram"
                    icon={Workflow}
                    pressed={true}
                    onClick={() => setShowSource(false)}
                  />
                  <GraphAction
                    label={copied ? 'Copied' : 'Copy source'}
                    icon={copied ? Check : Copy}
                    onClick={() => void copyText(source, 'Diagram source')}
                  />
                  <GraphAction
                    label={expanded ? 'Exit fullscreen' : 'Fullscreen'}
                    icon={expanded ? Minimize2 : Expand}
                    onClick={() => setExpanded((v) => !v)}
                  />
                </div>
              </TooltipProvider>
            </div>
            <MdxCodeFrame value={source} language="mermaid" readOnly={!onChange}>
              {onChange ? (
                <textarea
                  aria-label="Mermaid code"
                  rows={1}
                  spellCheck={false}
                  wrap="off"
                  placeholder={'flowchart LR\n  A[Start] --> B[Finish]'}
                  value={source}
                  onChange={(event) => onChange(event.target.value)}
                />
              ) : undefined}
            </MdxCodeFrame>
          </div>
        ) : (
          <ContextMenu>
            <ContextMenuTrigger
              ref={viewport}
              className="vault-mdx-mermaid-canvas"
              role="region"
              aria-label="Diagram canvas"
              tabIndex={diagram ? 0 : undefined}
              data-dragging={dragging || undefined}
              onPointerDown={startPan}
              onPointerMove={movePan}
              onPointerUp={finishPan}
              onLostPointerCapture={finishPan}
              onDoubleClick={(event) => {
                const target = event.target as HTMLElement | null
                if (target?.closest('button, [role="toolbar"], .vault-mdx-mermaid-overlay')) return
                fitToView()
              }}
              onKeyDown={(event) => {
                if (event.key === '+' || event.key === '=') {
                  event.preventDefault()
                  zoomBy(zoomStep)
                } else if (event.key === '-' || event.key === '_') {
                  event.preventDefault()
                  zoomBy(1 / zoomStep)
                } else if (event.key === '0') {
                  event.preventDefault()
                  resetView()
                }
              }}
            >
              <div className="vault-mdx-mermaid-top-bar">
                <span className="vault-mdx-mermaid-badge">
                  <Workflow size={14} aria-hidden="true" />
                  Mermaid
                </span>
                {(diagram || onChange) && (
                  <TooltipProvider delay={250}>
                    <div
                      className="vault-mdx-mermaid-overlay"
                      role="toolbar"
                      aria-label="Graph actions"
                    >
                      <GraphAction
                        label={onChange ? 'Edit source' : 'View source'}
                        icon={Code2}
                        onClick={() => setShowSource(true)}
                      />
                      <GraphAction
                        label={copied ? 'Copied' : 'Copy source'}
                        icon={copied ? Check : Copy}
                        onClick={() => void copyText(source, 'Diagram source')}
                      />
                      {diagram?.svg && (
                        <GraphAction label="Download SVG" icon={Download} onClick={downloadSvg} />
                      )}
                      <GraphAction
                        label={expanded ? 'Exit fullscreen' : 'Fullscreen'}
                        icon={expanded ? Minimize2 : Expand}
                        onClick={() => setExpanded((v) => !v)}
                      />
                    </div>
                  </TooltipProvider>
                )}
              </div>

              {diagram ? (
                <div
                  className="vault-mdx-mermaid-stage"
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`
                  }}
                >
                  <img
                    src={diagram.src}
                    alt={diagram.alt}
                    width={diagram.width}
                    height={diagram.height}
                    draggable={false}
                  />
                </div>
              ) : (
                <p role="status">
                  {diagram === null
                    ? 'Unable to render this Mermaid diagram.'
                    : 'Rendering diagram…'}
                </p>
              )}

              {diagram && (
                <TooltipProvider delay={250}>
                  <div
                    className="vault-mdx-mermaid-toolbar"
                    role="toolbar"
                    aria-label="Zoom and pan controls"
                  >
                    <GraphAction
                      label="Zoom out"
                      icon={Minus}
                      disabled={zoom <= minZoom}
                      onClick={() => zoomBy(1 / zoomStep)}
                    />
                    <button
                      type="button"
                      className="vault-mdx-mermaid-zoom-readout"
                      title="Reset zoom to 100%"
                      onClick={resetView}
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <GraphAction
                      label="Zoom in"
                      icon={Plus}
                      disabled={zoom >= maxZoom}
                      onClick={() => zoomBy(zoomStep)}
                    />
                    <span className="vault-mdx-mermaid-divider" aria-hidden="true" />
                    <GraphAction label="Fit to view" icon={Maximize2} onClick={fitToView} />
                    <GraphAction label="Reset view" icon={RotateCcw} onClick={resetView} />
                  </div>
                </TooltipProvider>
              )}
            </ContextMenuTrigger>

            {diagram && (
              <ContextMenuContent>
                <ContextMenuItem onClick={fitToView}>
                  <Maximize2 aria-hidden="true" />
                  Fit to view
                </ContextMenuItem>
                <ContextMenuItem onClick={resetView}>
                  <RotateCcw aria-hidden="true" />
                  Reset pan &amp; zoom
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => void copyText(source, 'Diagram source')}>
                  <Copy aria-hidden="true" />
                  Copy diagram source
                </ContextMenuItem>
                {diagram.svg && (
                  <>
                    <ContextMenuItem onClick={() => void copyText(diagram.svg ?? '', 'SVG markup')}>
                      <Code2 aria-hidden="true" />
                      Copy SVG
                    </ContextMenuItem>
                    <ContextMenuItem onClick={downloadSvg}>
                      <Download aria-hidden="true" />
                      Download SVG
                    </ContextMenuItem>
                  </>
                )}
              </ContextMenuContent>
            )}
          </ContextMenu>
        )}
      </section>
    </>
  )
}
