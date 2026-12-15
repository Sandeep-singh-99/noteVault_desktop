import { useEffectEvent, useEffect, useState, type CSSProperties, type JSX } from 'react'
import { SlideLayer } from './slide-layer'
import { surface, timeline } from './slide-style'
import type { SlideMaster } from './pptx-deck'
import { ArrowLeft, ArrowRight, StickyNote, X } from 'lucide-react'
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
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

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
    const start = Date.now()
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - start) / 1000))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault()
        next()
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        back()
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
          if (!(event.target as Element).closest('video,audio,.vault-pptx-media-box')) next()
        }}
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
        <SlideLayer slide={activeSlide} master={master} step={step} />
        <PptxShapesLayer shapes={activeSlide.shapes} readOnly />
        {footerText?.trim() && <span className="vault-pptx-slide-footer">{footerText.trim()}</span>}
        {showNumbers && (
          <span className="vault-pptx-slide-number" aria-hidden="true">
            {resolvedIndex + 1}
          </span>
        )}
      </div>

      {showNotes && activeSlide.notes?.trim() && (
        <div className="vault-pptx-presenter-notes">{activeSlide.notes}</div>
      )}

      <div className="vault-pptx-presenter-bar">
        <span className="vault-pptx-presenter-timer">{formatTimer(elapsedSeconds)}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Previous slide"
          disabled={currentPos === 0 && step === 0}
          onClick={() => {
            back()
          }}
        >
          <ArrowLeft size={16} />
        </Button>
        <span>
          {currentPos + 1} / {playableIndices.length}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Next slide"
          disabled={currentPos === playableIndices.length - 1 && step >= cues}
          onClick={() => {
            next()
          }}
        >
          <ArrowRight size={16} />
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
