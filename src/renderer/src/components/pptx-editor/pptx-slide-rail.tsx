import { useEffect, useRef, useState, type CSSProperties, type JSX } from 'react'
import { SlideLayer } from './slide-layer'
import { surface } from './slide-style'
import type { SlideMaster } from './pptx-deck'
import { ArrowDown, ArrowUp, Copy, EyeOff, Trash2 } from 'lucide-react'
import {
  defaultChartData,
  defaultTableData,
  slideLayoutLabels,
  slideThemes,
  type PptxSlide,
  type SlideTheme
} from './pptx-deck'
import { PptxChartSvg, PptxShapesLayer } from './pptx-elements'

function thumbStyle(theme: SlideTheme, bgOverride?: string): CSSProperties {
  const palette = slideThemes[theme]
  return {
    '--slide-bg': bgOverride || palette.bg,
    '--slide-fg': palette.fg,
    '--slide-muted': palette.muted,
    '--slide-accent': palette.accent,
    '--slide-card': palette.cardBg,
    '--slide-border': palette.border
  } as CSSProperties
}

export function SlideThumbCanvas({
  slide,
  index,
  theme,
  showNumbers,
  master,
  footerText
}: {
  slide: PptxSlide
  index: number
  theme: SlideTheme
  showNumbers?: boolean
  master?: SlideMaster
  footerText?: string
}): JSX.Element {
  const hostRef = useRef<HTMLSpanElement>(null)
  const [scale, setScale] = useState(0.18)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const update = (): void => {
      if (el.clientWidth > 0) setScale(el.clientWidth / 960)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const bodySizeClass =
    slide.fontSize === 'sm'
      ? 'vault-pptx-size-sm'
      : slide.fontSize === 'lg'
        ? 'vault-pptx-size-lg'
        : 'vault-pptx-size-md'

  const bodyTextStyle: CSSProperties = {
    color: slide.textColor || undefined,
    fontFamily: slide.fontFamily || undefined,
    fontSize: slide.fontSizePt ? `${slide.fontSizePt}px` : undefined,
    fontWeight: slide.bold ? 650 : undefined,
    fontStyle: slide.italic ? 'italic' : undefined,
    textDecoration: slide.underline ? 'underline' : undefined
  }

  return (
    <span
      ref={hostRef}
      style={{ aspectRatio: String((master?.width || 13.333333) / (master?.height || 7.5)) }}
      className="vault-pptx-thumb-stage-host"
      aria-hidden="true"
    >
      <span
        className={`vault-pptx-thumb-canvas ${bodySizeClass}`}
        style={{
          ...thumbStyle(slide.theme ?? theme, slide.bgColor),
          fontFamily: slide.fontFamily || undefined,
          textAlign: slide.align ?? 'left',
          ...surface(slide, master),
          height: (960 * (master?.height || 7.5)) / (master?.width || 13.333333),
          transform: `scale(${scale})`
        }}
        data-layout={slide.layout}
      >
        {slide.freeform ? null : slide.layout === 'title' || slide.layout === 'section' ? (
          <span
            className="vault-pptx-title-layout"
            style={{
              alignItems:
                slide.align === 'center'
                  ? 'center'
                  : slide.align === 'right'
                    ? 'flex-end'
                    : 'flex-start'
            }}
          >
            <span className="vault-pptx-accent-bar" />
            <span className="vault-pptx-input-hero" style={{ textAlign: slide.align ?? 'left' }}>
              {slide.title.trim() || 'Untitled Slide'}
            </span>
            {slide.subtitle?.trim() && (
              <span
                className="vault-pptx-input-subtitle"
                style={{ textAlign: slide.align ?? 'left' }}
              >
                {slide.subtitle}
              </span>
            )}
          </span>
        ) : (
          <span className="vault-pptx-content-layout">
            <span className="vault-pptx-input-heading" style={{ textAlign: slide.align ?? 'left' }}>
              {slide.title.trim() || 'Untitled Slide'}
            </span>
            <span className="vault-pptx-divider" />
            {slide.layout === 'two-column' ? (
              <span className="vault-pptx-columns">
                <span className="vault-pptx-col-pane">
                  {slide.leftHeading?.trim() && (
                    <span className="vault-pptx-col-heading">{slide.leftHeading}</span>
                  )}
                  <span className="vault-pptx-present-body" style={bodyTextStyle}>
                    {slide.body}
                  </span>
                </span>
                <span className="vault-pptx-col-pane">
                  {slide.rightHeading?.trim() && (
                    <span className="vault-pptx-col-heading">{slide.rightHeading}</span>
                  )}
                  <span className="vault-pptx-present-body" style={bodyTextStyle}>
                    {slide.rightBody}
                  </span>
                </span>
              </span>
            ) : slide.layout === 'image' ? (
              <span className="vault-pptx-columns">
                <span className="vault-pptx-present-body" style={bodyTextStyle}>
                  {slide.body}
                </span>
                {slide.imageUrl && (
                  <span className="vault-pptx-image-box">
                    <img
                      src={slide.imageUrl}
                      alt=""
                      style={{
                        objectFit: slide.imageSizing ?? 'contain',
                        borderRadius: slide.imageRounding ? '9999px' : undefined,
                        transform:
                          slide.imageFlipH || slide.imageFlipV
                            ? `scale(${slide.imageFlipH ? -1 : 1}, ${slide.imageFlipV ? -1 : 1})`
                            : undefined
                      }}
                    />
                  </span>
                )}
              </span>
            ) : slide.layout === 'table' ? (
              <span className="vault-pptx-table-wrap">
                <table className="vault-pptx-table">
                  <tbody>
                    {(slide.tableData ?? defaultTableData()).map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {row.map((cell, colIdx) =>
                          rowIdx === 0 ? <th key={colIdx}>{cell}</th> : <td key={colIdx}>{cell}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </span>
            ) : slide.layout === 'chart' ? (
              <span className="vault-pptx-chart-stage">
                <PptxChartSvg chart={slide.chart ?? defaultChartData()} />
              </span>
            ) : slide.layout === 'media' ? (
              <span className="vault-pptx-media-empty">{slide.media?.name || 'Media'}</span>
            ) : slide.layout === 'shapes' ? null : (
              <span className="vault-pptx-present-body" style={bodyTextStyle}>
                {slide.body}
              </span>
            )}
          </span>
        )}
        <SlideLayer slide={slide} master={master} />
        <PptxShapesLayer shapes={slide.shapes} readOnly />
        {footerText?.trim() && <span className="vault-pptx-slide-footer">{footerText.trim()}</span>}
        {showNumbers && <span className="vault-pptx-slide-number">{index + 1}</span>}
      </span>
    </span>
  )
}

interface PptxSlideRailProps {
  slides: PptxSlide[]
  theme: SlideTheme
  activeSlideId: string
  gridView: boolean
  readOnly?: boolean
  showNumbers?: boolean
  master?: SlideMaster
  footerText?: string
  onSelectSlide: (slideId: string) => void
  onMoveSlide: (index: number, delta: -1 | 1) => void
  onReorderSlide: (fromIndex: number, toIndex: number) => void
  onDuplicateSlide: (index: number) => void
  onDeleteSlide: (index: number) => void
}

export function PptxSlideRail({
  slides,
  theme,
  activeSlideId,
  gridView,
  readOnly,
  showNumbers,
  master,
  footerText,
  onSelectSlide,
  onMoveSlide,
  onReorderSlide,
  onDuplicateSlide,
  onDeleteSlide
}: PptxSlideRailProps): JSX.Element {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  return (
    <div
      className={gridView ? 'vault-pptx-grid' : 'vault-pptx-rail'}
      role={gridView ? 'region' : 'navigation'}
      aria-label={gridView ? 'Slide sorter' : 'Slides'}
    >
      {slides.map((slide, index) => {
        const isActive = slide.id === activeSlideId
        return (
          <div
            key={slide.id}
            className="vault-pptx-thumb-wrap"
            data-active={isActive || undefined}
            data-hidden={slide.hidden || undefined}
            data-dragging={dragIndex === index || undefined}
            data-drop-target={
              dropIndex === index && dragIndex !== null && dragIndex !== index ? true : undefined
            }
            draggable={!readOnly}
            onDragStart={(e) => {
              setDragIndex(index)
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', String(index))
            }}
            onDragOver={(e) => {
              if (readOnly || dragIndex === null) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (dropIndex !== index) setDropIndex(index)
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (dragIndex !== null) onReorderSlide(dragIndex, index)
              setDragIndex(null)
              setDropIndex(null)
            }}
            onDragEnd={() => {
              setDragIndex(null)
              setDropIndex(null)
            }}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="vault-pptx-thumb-num flex items-center gap-1">
                {gridView ? `Slide ${index + 1} · ${slideLayoutLabels[slide.layout]}` : index + 1}
                {slide.hidden && <EyeOff size={11} aria-label="Hidden slide" />}
              </span>
              {!readOnly && (
                <div className="vault-pptx-thumb-tools">
                  {!gridView && (
                    <>
                      <button
                        type="button"
                        title="Move up"
                        aria-label={`Move slide ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => onMoveSlide(index, -1)}
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        title="Move down"
                        aria-label={`Move slide ${index + 1} down`}
                        disabled={index === slides.length - 1}
                        onClick={() => onMoveSlide(index, 1)}
                      >
                        <ArrowDown size={11} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    title="Duplicate slide"
                    aria-label={`Duplicate slide ${index + 1}`}
                    onClick={() => onDuplicateSlide(index)}
                  >
                    <Copy size={11} />
                  </button>
                  <button
                    type="button"
                    title="Delete slide"
                    aria-label={`Delete slide ${index + 1}`}
                    disabled={slides.length <= 1}
                    onClick={() => onDeleteSlide(index)}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              className="vault-pptx-thumb"
              style={{
                aspectRatio: String((master?.width || 13.333333) / (master?.height || 7.5))
              }}
              aria-label={`Slide ${index + 1}: ${slide.title.trim() || 'Untitled Slide'}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelectSlide(slide.id)}
            >
              <SlideThumbCanvas
                slide={slide}
                index={index}
                theme={theme}
                showNumbers={showNumbers}
                master={master}
                footerText={footerText}
              />
            </button>
          </div>
        )
      })}
    </div>
  )
}
