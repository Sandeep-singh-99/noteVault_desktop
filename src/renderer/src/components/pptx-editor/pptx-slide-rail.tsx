import { useState, type CSSProperties, type JSX } from 'react'
import { ArrowDown, ArrowUp, Copy, EyeOff, Trash2 } from 'lucide-react'
import { slideLayoutLabels, slideThemes, type PptxSlide, type SlideTheme } from './pptx-deck'

function thumbStyle(theme: SlideTheme): CSSProperties {
  const palette = slideThemes[theme]
  return {
    '--slide-bg': palette.bg,
    '--slide-fg': palette.fg,
    '--slide-muted': palette.muted,
    '--slide-accent': palette.accent,
    '--slide-card': palette.cardBg,
    '--slide-border': palette.border
  } as CSSProperties
}

interface PptxSlideRailProps {
  slides: PptxSlide[]
  theme: SlideTheme
  activeSlideId: string
  gridView: boolean
  readOnly?: boolean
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
  onSelectSlide,
  onMoveSlide,
  onReorderSlide,
  onDuplicateSlide,
  onDeleteSlide
}: PptxSlideRailProps): JSX.Element {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const style = thumbStyle(theme)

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
              style={
                slide.theme || slide.bgColor
                  ? {
                      ...thumbStyle(slide.theme ?? theme),
                      ...(slide.bgColor ? ({ '--slide-bg': slide.bgColor } as CSSProperties) : {})
                    }
                  : style
              }
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelectSlide(slide.id)}
            >
              <span className="vault-pptx-thumb-title">
                {slide.title.trim() || 'Untitled Slide'}
              </span>
              <span className="vault-pptx-thumb-sub">
                {slide.layout === 'title' || slide.layout === 'section'
                  ? slide.subtitle || ''
                  : slide.body || ''}
              </span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
