import { useEffectEvent, useEffect, useRef, useState, type CSSProperties, type JSX } from 'react'
import { SlideLayer } from './slide-layer'
import { surface, timeline } from './slide-style'
import type { SlideMaster } from './pptx-deck'
import { ArrowLeft, ArrowRight, Crosshair, Eraser, Grid2X2, Pause, PenTool, Play, RotateCcw, StickyNote, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  defaultChartData,
  slideThemes,
  type PptxSlide,
  type SlideTheme,
  type SlideTransition
} from './pptx-deck'
import { PptxChartSvg, PptxMediaView, PptxShapesLayer } from './pptx-elements'

interface PptxPresenterProps {
  master?: SlideMaster
  slides: PptxSlide[]
  activeIndex: number
  theme: SlideTheme
  transition: SlideTransition
  showNumbers: boolean
  footerText?: string
  onChangeIndex: (index: number) => void
  onClose: () => void
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function PptxPresenter({
  master,
  slides,
  activeIndex,
  theme,
  transition,
  showNumbers,
  footerText,
  onChangeIndex,
  onClose
}: PptxPresenterProps): JSX.Element {
  const [step, setStep] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const [notesFontSize, setNotesFontSize] = useState(14)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [timerPaused, setTimerPaused] = useState(false)
  const [screenMode, setScreenMode] = useState<'normal' | 'black' | 'white'>('normal')
  const [gridOpen, setGridOpen] = useState(false)
  const [jumpBuffer, setJumpBuffer] = useState('')
  const [pointerMode, setPointerMode] = useState<'none' | 'laser' | 'pen'>('none')
  const [penColor, setPenColor] = useState('#ef4444')
  const [strokes, setStrokes] = useState<Array<{ color: string; points: string }>>([])
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null)
  const drawingRef = useRef<number | null>(null)

  const visibleIndices = slides
    .map((slide, idx) => (!slide.hidden ? idx : -1))
    .filter((idx) => idx !== -1)
  const playableIndices = visibleIndices.length > 0 ? visibleIndices : slides.map((_, i) => i)
  const currentPos = Math.max(0, playableIndices.indexOf(activeIndex))
  const resolvedIndex = playableIndices[currentPos] ?? activeIndex
  const activeSlide = slides[resolvedIndex] ?? slides[0]
  const palette = slideThemes[activeSlide?.theme ?? theme]

  const cues = timeline(activeSlide.objects || []).count
  const next = (): void => {
    if (step < cues) {
      setStep(step + 1)
      return
    }
    const index = playableIndices[currentPos + 1]
    if (index !== undefined) {
      setStep(0)
      onChangeIndex(index)
    }
  }
  const back = (): void => {
    if (step > 0) setStep(step - 1)
    else if (currentPos > 0) onChangeIndex(playableIndices[currentPos - 1])
  }
  const autoNext = useEffectEvent(next)
  useEffect(() => {
    if (!activeSlide.advance) return
    const timer = setTimeout(() => autoNext(), activeSlide.advance * 1000)
    return () => clearTimeout(timer)
  }, [activeSlide.id, activeSlide.advance, step])
  useEffect(() => {
    if (timerPaused) return
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [timerPaused])
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        if (gridOpen) { setGridOpen(false); return }
        if (screenMode !== 'normal') { setScreenMode('normal'); return }
        onClose()
      } else if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault()
        setScreenMode('normal')
        next()
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        setScreenMode('normal')
        back()
      } else if (event.key.toLowerCase() === 'b') {
        setScreenMode((m) => (m === 'black' ? 'normal' : 'black'))
      } else if (event.key.toLowerCase() === 'w') {
        setScreenMode((m) => (m === 'white' ? 'normal' : 'white'))
      } else if (event.key.toLowerCase() === 'g') {
        setGridOpen((v) => !v)
      } else if (event.key.toLowerCase() === 'l') {
        setPointerMode((m) => (m === 'laser' ? 'none' : 'laser'))
      } else if (event.key.toLowerCase() === 'p') {
        setPointerMode((m) => (m === 'pen' ? 'none' : 'pen'))
      } else if (event.key.toLowerCase() === 'c') {
        setStrokes([])
      } else if (/^\d$/.test(event.key)) {
        setJumpBuffer((b) => (b + event.key).slice(-3))
      } else if (event.key === 'Enter' && jumpBuffer) {
        const num = Number(jumpBuffer)
        setJumpBuffer('')
        if (num >= 1 && num <= slides.length) {
          setStep(0)
          onChangeIndex(num - 1)
          setGridOpen(false)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  if (!activeSlide) return <></>

  const bodySizeClass =
    activeSlide.fontSize === 'sm'
      ? 'vault-pptx-size-sm'
      : activeSlide.fontSize === 'lg'
        ? 'vault-pptx-size-lg'
        : 'vault-pptx-size-md'

  const themeVars = {
    '--slide-bg': activeSlide.bgColor || palette.bg,
    '--slide-fg': palette.fg,
    '--slide-muted': palette.muted,
    '--slide-accent': palette.accent,
    '--slide-card': palette.cardBg,
    '--slide-border': palette.border,
    fontFamily: activeSlide.fontFamily || undefined,
    textAlign: activeSlide.align ?? 'left'
  } as CSSProperties

  const bodyTextStyle: CSSProperties = {
    color: activeSlide.textColor || undefined,
    fontFamily: activeSlide.fontFamily || undefined,
    fontSize: activeSlide.fontSizePt ? `${Math.round(activeSlide.fontSizePt * 1.15)}px` : undefined,
    fontWeight: activeSlide.bold ? 650 : undefined,
    fontStyle: activeSlide.italic ? 'italic' : undefined,
    textDecoration: activeSlide.underline ? 'underline' : undefined
  }

  return (
    <div
      className="vault-pptx-presenter"
      role="dialog"
      aria-modal="true"
      aria-label="Slideshow presenter"
    >
      <div
        key={activeSlide.id}
        className={`vault-pptx-presenter-slide ${bodySizeClass}`}
        style={{
          ...themeVars,
          ...surface(activeSlide, master),
          width:
            'min(100%, ' + (75 * (master?.width || 13.333333)) / (master?.height || 7.5) + 'vh)',
          animationDuration: (activeSlide.speed || 0.55) + 's'
        }}
        onClick={(event) => {
          if (pointerMode !== 'none') return
          if (!(event.target as Element).closest('video,audio,.vault-pptx-media-box,a')) next()
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const x = ((e.clientX - rect.left) * 100) / rect.width
          const y = ((e.clientY - rect.top) * 100) / rect.height
          if (pointerMode === 'laser') setLaserPos({ x, y })
          if (pointerMode === 'pen' && drawingRef.current !== null) {
            setStrokes((prev) =>
              prev.map((st, idx) =>
                idx === drawingRef.current ? { ...st, points: `${st.points} ${x.toFixed(2)},${y.toFixed(2)}` } : st
              )
            )
          }
        }}
        onPointerDown={(e) => {
          if (pointerMode !== 'pen') return
          e.stopPropagation()
          const rect = e.currentTarget.getBoundingClientRect()
          const x = ((e.clientX - rect.left) * 100) / rect.width
          const y = ((e.clientY - rect.top) * 100) / rect.height
          setStrokes((prev) => {
            drawingRef.current = prev.length
            return [...prev, { color: penColor, points: `${x.toFixed(2)},${y.toFixed(2)}` }]
          })
        }}
        onPointerUp={() => { drawingRef.current = null }}
        onPointerLeave={() => { setLaserPos(null); drawingRef.current = null }}
        data-layout={activeSlide.layout}
        data-transition={activeSlide.motion ?? transition}
      >
        {activeSlide.freeform ? null : activeSlide.layout === 'title' ||
          activeSlide.layout === 'section' ? (
          <div
            className="vault-pptx-title-layout"
            style={{
              alignItems:
                activeSlide.align === 'center'
                  ? 'center'
                  : activeSlide.align === 'right'
                    ? 'flex-end'
                    : 'flex-start'
            }}
          >
            <span className="vault-pptx-accent-bar" aria-hidden="true" />
            <h1>{activeSlide.title.trim() || 'Untitled Slide'}</h1>
            {activeSlide.subtitle?.trim() && <p>{activeSlide.subtitle}</p>}
          </div>
        ) : (
          <div className="vault-pptx-content-layout">
            <h2>{activeSlide.title.trim() || 'Untitled Slide'}</h2>
            <div className="vault-pptx-divider" aria-hidden="true" />
            {activeSlide.layout === 'two-column' ? (
              <div className="vault-pptx-columns">
                <div className="vault-pptx-col-pane">
                  {activeSlide.leftHeading?.trim() && (
                    <strong className="vault-pptx-col-heading">{activeSlide.leftHeading}</strong>
                  )}
                  <div className="vault-pptx-present-body" style={bodyTextStyle}>
                    {activeSlide.body}
                  </div>
                </div>
                <div className="vault-pptx-col-pane">
                  {activeSlide.rightHeading?.trim() && (
                    <strong className="vault-pptx-col-heading">{activeSlide.rightHeading}</strong>
                  )}
                  <div className="vault-pptx-present-body" style={bodyTextStyle}>
                    {activeSlide.rightBody}
                  </div>
                </div>
              </div>
            ) : activeSlide.layout === 'image' ? (
              <div className="vault-pptx-columns">
                <div className="vault-pptx-present-body" style={bodyTextStyle}>
                  {activeSlide.body}
                </div>
                {activeSlide.imageUrl && (
                  <div className="vault-pptx-image-box">
                    <img
                      src={activeSlide.imageUrl}
                      alt={activeSlide.title || 'Slide visual'}
                      style={{
                        objectFit: activeSlide.imageSizing ?? 'contain',
                        borderRadius: activeSlide.imageRounding ? '9999px' : undefined,
                        transform:
                          activeSlide.imageFlipH || activeSlide.imageFlipV
                            ? `scale(${activeSlide.imageFlipH ? -1 : 1}, ${activeSlide.imageFlipV ? -1 : 1})`
                            : undefined
                      }}
                    />
                  </div>
                )}
              </div>
            ) : activeSlide.layout === 'table' ? (
              <div className="vault-pptx-table-wrap">
                <table className="vault-pptx-table">
                  <tbody>
                    {(activeSlide.tableData ?? []).map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {row.map((cell, colIdx) =>
                          rowIdx === 0 ? <th key={colIdx}>{cell}</th> : <td key={colIdx}>{cell}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : activeSlide.layout === 'chart' ? (
              <div className="vault-pptx-chart-stage">
                <PptxChartSvg chart={activeSlide.chart ?? defaultChartData()} />
              </div>
            ) : activeSlide.layout === 'media' ? (
              <PptxMediaView media={activeSlide.media} readOnly onChange={() => {}} />
            ) : activeSlide.layout === 'shapes' ? null : (
              <div className="vault-pptx-present-body" style={bodyTextStyle}>
                {activeSlide.body}
              </div>
            )}
          </div>
        )}
        <SlideLayer
          slide={activeSlide}
          master={master}
          step={step}
          onNavigateSlide={(n) => {
            if (n >= 1 && n <= slides.length) {
              setStep(0)
              onChangeIndex(n - 1)
            }
          }}
        />
        <PptxShapesLayer shapes={activeSlide.shapes} readOnly />
        {strokes.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="nv-presenter-pen-svg"
            aria-hidden="true"
          >
            {strokes.map((st, idx) => (
              <polyline
                key={idx}
                points={st.points}
                fill="none"
                stroke={st.color}
                strokeWidth={0.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        )}
        {pointerMode === 'laser' && laserPos && (
          <span
            className="nv-presenter-laser"
            aria-hidden="true"
            style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
          />
        )}
        {footerText?.trim() && (
          <span
            className="vault-pptx-slide-footer"
            style={{ textAlign: master?.footerAlign || 'left', width: 'calc(100% - 48px)' }}
          >
            {footerText.trim()}
          </span>
        )}
        {showNumbers && (
          <span className="vault-pptx-slide-number" aria-hidden="true">
            {resolvedIndex + 1}
          </span>
        )}
      </div>

      {screenMode !== 'normal' && (
        <div
          className="nv-presenter-blackout"
          style={{ background: screenMode === 'white' ? '#ffffff' : '#000000' }}
          onClick={() => setScreenMode('normal')}
          aria-label={screenMode === 'white' ? 'White screen' : 'Black screen'}
        />
      )}

      {gridOpen && (
        <div className="nv-presenter-grid" role="dialog" aria-label="Jump to slide">
          <div className="nv-presenter-grid-inner">
            {playableIndices.map((sIdx, pos) => (
              <button
                key={slides[sIdx].id}
                type="button"
                className="nv-presenter-grid-card"
                data-active={sIdx === resolvedIndex || undefined}
                onClick={() => {
                  setStep(0)
                  onChangeIndex(sIdx)
                  setGridOpen(false)
                }}
              >
                <span className="text-[11px] opacity-60">Slide {pos + 1}</span>
                <span className="truncate font-medium">{slides[sIdx].title || 'Untitled'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showNotes && (
        <div className="nv-presenter-speaker">
          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-1.5 text-xs">
            <span>
              Speaker Notes · Next:{' '}
              <strong>
                {playableIndices[currentPos + 1] !== undefined
                  ? slides[playableIndices[currentPos + 1]].title || `Slide ${currentPos + 2}`
                  : 'End of deck'}
              </strong>
            </span>
            <div className="flex items-center gap-1">
              <button type="button" className="px-1.5 py-0.5 rounded bg-white/10" onClick={() => setNotesFontSize((s) => Math.max(11, s - 2))}>A-</button>
              <button type="button" className="px-1.5 py-0.5 rounded bg-white/10" onClick={() => setNotesFontSize((s) => Math.min(28, s + 2))}>A+</button>
            </div>
          </div>
          <div className="mt-1.5 max-h-28 overflow-auto whitespace-pre-wrap" style={{ fontSize: `${notesFontSize}px` }}>
            {activeSlide.notes?.trim() || 'No speaker notes for this slide.'}
          </div>
        </div>
      )}

      <div className="vault-pptx-presenter-bar">
        <span className="vault-pptx-presenter-timer">{formatTimer(elapsedSeconds)}</span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={timerPaused ? 'Resume timer' : 'Pause timer'} onClick={() => setTimerPaused((v) => !v)}>
          {timerPaused ? <Play size={13} /> : <Pause size={13} />}
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Reset timer" onClick={() => setElapsedSeconds(0)}>
          <RotateCcw size={13} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Previous slide"
          disabled={currentPos === 0 && step === 0}
          onClick={() => back()}
        >
          <ArrowLeft size={16} />
        </Button>
        <span>
          {currentPos + 1} / {playableIndices.length}
          {cues > 0 ? ` · ${step}/${cues}` : ''}
          {jumpBuffer ? ` · →${jumpBuffer}` : ''}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Next slide"
          disabled={currentPos === playableIndices.length - 1 && step >= cues}
          onClick={() => next()}
        >
          <ArrowRight size={16} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Laser pointer (L)"
          aria-pressed={pointerMode === 'laser'}
          title="Laser pointer (L)"
          onClick={() => setPointerMode((m) => (m === 'laser' ? 'none' : 'laser'))}
        >
          <Crosshair size={14} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Pen draw (P)"
          aria-pressed={pointerMode === 'pen'}
          title="Pen draw (P)"
          onClick={() => setPointerMode((m) => (m === 'pen' ? 'none' : 'pen'))}
        >
          <PenTool size={14} />
        </Button>
        {pointerMode === 'pen' && (
          <input
            type="color"
            aria-label="Pen color"
            value={penColor}
            onChange={(e) => setPenColor(e.target.value)}
            className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        )}
        {strokes.length > 0 && (
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Clear ink (C)" title="Clear ink (C)" onClick={() => setStrokes([])}>
            <Eraser size={14} />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Slide grid (G)"
          aria-pressed={gridOpen}
          title="Slide grid (G)"
          onClick={() => setGridOpen((v) => !v)}
        >
          <Grid2X2 size={14} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Toggle speaker notes"
          aria-pressed={showNotes}
          title="Toggle speaker notes"
          onClick={() => setShowNotes((v) => !v)}
        >
          <StickyNote size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Exit slideshow"
          onClick={onClose}
        >
          <X size={16} />
        </Button>
      </div>
    </div>
  )
}
