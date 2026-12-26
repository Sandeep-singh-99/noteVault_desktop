import type { PointerEvent, JSX } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { icons, timeline } from './slide-style'
import { highlightCode } from '../mdx-editor/code-highlighting'
import { PptxChartSvg, PptxMediaView } from './pptx-elements'
import type { CanvasItem, PptxSlide, SlideMaster } from './pptx-deck'
import './studio.css'

function ptToCqw(pt: number, masterWidth?: number): string {
  return (pt * 100) / ((masterWidth || 13.333333) * 72) + 'cqw'
}

function applyFillOpacity(fill: string | undefined, fillOpacity?: number): string {
  if (!fill || fill === 'transparent') return 'transparent'
  if (fillOpacity === undefined || fillOpacity >= 100) return fill
  if (fillOpacity <= 0) return 'transparent'
  const hex = /^#([0-9a-f]{6})$/i.exec(fill)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${fillOpacity / 100})`
  }
  return fill
}

function Content({
  o,
  thumbnail,
  master
}: {
  o: CanvasItem
  thumbnail: boolean
  master?: SlideMaster
}): JSX.Element {
  const text = o.text || ''
  if (o.kind === 'icon') {
    const Icon = Object.hasOwn(icons, text) ? icons[text as keyof typeof icons] : icons.Star
    return <Icon width="100%" height="100%" strokeWidth={1.6} />
  }
  if (o.kind === 'image')
    return (
      <img
        alt=""
        draggable={false}
        src={o.src}
        style={{
          objectFit: o.crop && o.crop > 100 ? 'cover' : 'contain',
          objectPosition: (o.panX ?? 50) + '% ' + (o.panY ?? 50) + '%',
          transform: 'scale(' + (o.crop || 100) / 100 + ')',
          transformOrigin: (o.panX ?? 50) + '% ' + (o.panY ?? 50) + '%'
        }}
      />
    )
  if (o.kind === 'code') {
    const html = highlightCode(text, o.language || 'javascript')
    return html ? (
      <code className="vault-mdx-code-highlight" dangerouslySetInnerHTML={{ __html: html }} />
    ) : (
      <code>{text}</code>
    )
  }
  if (o.kind === 'math')
    return (
      <span
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(text, {
            trust: false,
            throwOnError: false,
            maxSize: 15,
            maxExpand: 500
          })
        }}
      />
    )
  if (o.kind === 'chart' && o.chart) return <PptxChartSvg chart={o.chart} />
  if (o.kind === 'media')
    return thumbnail ? (
      <span>{o.media?.name || 'Media'}</span>
    ) : (
      <PptxMediaView readOnly media={o.media} onChange={() => {}} />
    )
  if (o.kind === 'shape' && o.shape === 'line') {
    const stroke = o.border || o.fill || 'var(--slide-accent)'
    const borderStyle = o.strokeStyle || 'solid'
    const strokeSize = ptToCqw(o.strokeWidth ?? 1, master?.width)
    const hasArrows = !!o.arrowStart || !!o.arrowEnd
    if (!hasArrows && o.h <= 0.15) {
      return (
        <span
          style={{
            display: 'block',
            width: '100%',
            height: 0,
            borderTop: `${strokeSize} ${borderStyle} ${stroke}`
          }}
        />
      )
    }
    if (!hasArrows && o.w <= 0.15) {
      return (
        <span
          style={{
            display: 'block',
            width: 0,
            height: '100%',
            borderLeft: `${strokeSize} ${borderStyle} ${stroke}`
          }}
        />
      )
    }
    const dash =
      o.strokeStyle === 'dashed' ? '8 5' : o.strokeStyle === 'dotted' ? '2 4' : undefined
    const mid = 'nv-arr-' + o.id
    return (
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        width="100%"
        height="100%"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <marker
            id={mid}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill={stroke} />
          </marker>
        </defs>
        <line
          x1="0"
          y1="5"
          x2="100"
          y2="5"
          stroke={stroke}
          strokeWidth={o.strokeWidth ? Math.max(1, o.strokeWidth * 1.35) : 2}
          strokeDasharray={dash}
          markerStart={o.arrowStart ? `url(#${mid})` : undefined}
          markerEnd={o.arrowEnd ? `url(#${mid})` : undefined}
        />
      </svg>
    )
  }
  if (o.kind === 'table')
    return (
      <span className="nv-table">
        {text.split('\n').map((r, i) => (
          <span key={i}>
            {r.split('\t').map((c, j) => (
              <span key={j}>{c}</span>
            ))}
          </span>
        ))}
      </span>
    )
  if (o.paragraphs?.length) {
    return (
      <>
        {o.paragraphs.map((p, pi) => (
          <span
            key={pi}
            style={{
              display: 'block',
              width: '100%',
              textAlign: p.align || o.align || 'left',
              marginTop: p.spaceBefore ? ptToCqw(p.spaceBefore, master?.width) : undefined,
              marginBottom: p.spaceAfter ? ptToCqw(p.spaceAfter, master?.width) : undefined,
              lineHeight: p.lineSpacing || o.lineHeight || 1.25
            }}
          >
            {p.runs.map((r, ri) => {
              const size = r.size || o.size || 18
              const color = r.color || o.color || 'var(--slide-fg)'
              if (r.icon) {
                const Icon = Object.hasOwn(icons, r.icon)
                  ? icons[r.icon as keyof typeof icons]
                  : icons.Star
                return (
                  <span
                    key={ri}
                    aria-hidden="true"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      verticalAlign: 'middle',
                      color,
                      width: ptToCqw(size, master?.width),
                      height: ptToCqw(size, master?.width)
                    }}
                  >
                    <Icon width="100%" height="100%" strokeWidth={1.85} />
                  </span>
                )
              }
              return (
                <span
                  key={ri}
                  style={{
                    fontFamily: r.font || o.font || master?.font,
                    fontSize: ptToCqw(size, master?.width),
                    fontWeight: r.weight ?? (r.bold ? 700 : 400),
                    fontStyle: r.italic ? 'italic' : undefined,
                    textDecoration: r.underline || o.href ? 'underline' : undefined,
                    color,
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {r.text}
                </span>
              )
            })}
          </span>
        ))}
      </>
    )
  }
  return (
    <span
      style={{
        width: '100%',
        lineHeight: o.lineHeight || undefined,
        whiteSpace: 'pre-wrap'
      }}
    >
      {text}
    </span>
  )
}
export interface EditLayer {
  selected: string[]
  start: (event: PointerEvent, o: CanvasItem, mode: 'move' | 'resize' | 'rotate') => void
  edit: (o: CanvasItem) => void
  guides: number[]
  spacingLabel?: string
  showGrid?: boolean
  marquee?: { x: number; y: number; w: number; h: number }
}
export function SlideLayer({
  slide,
  master,
  edit,
  step,
  onNavigateSlide
}: {
  slide: PptxSlide
  master?: SlideMaster
  edit?: EditLayer
  step?: number
  onNavigateSlide?: (slideNumber: number) => void
}): JSX.Element {
  const items = slide.objects || []
  const { steps } = timeline(items)
  const isPresenting = step !== undefined && !edit
  return (
    <span className="nv-layer">
      {edit?.showGrid && <span className="nv-grid-overlay" aria-hidden="true" />}
      {slide.backdrop && (slide.backdropBlur ?? 0) > 0 && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: `blur(${slide.backdropBlur}px)`,
            pointerEvents: 'none'
          }}
        />
      )}
      {items.map((o) => {
        const selected = edit?.selected.includes(o.id)
        const cue = steps.get(o.id)
        const motion = step !== undefined && cue !== undefined && o.effect
        const isLine = o.kind === 'shape' && o.shape === 'line'
        const isLink = isPresenting && !!o.href
        return (
          <span
            key={o.id}
            className="nv-object"
            data-selected={selected || undefined}
            data-locked={o.locked || undefined}
            style={{
              left: o.x + '%',
              top: o.y + '%',
              width: isLine && o.w <= 0.15 ? '2px' : o.w + '%',
              height: isLine && o.h <= 0.15 ? '2px' : o.h + '%',
              transform: 'rotate(' + (o.rotation || 0) + 'deg)',
              pointerEvents: edit
                ? 'auto'
                : (o.kind === 'media' || isLink) && step !== undefined
                  ? 'auto'
                  : 'none',
              cursor: isLink ? 'pointer' : undefined,
              visibility:
                step !== undefined && cue !== undefined && cue > step ? 'hidden' : undefined
            }}
            onPointerDown={(e) => edit?.start(e, o, 'move')}
            onDoubleClick={() => edit?.edit(o)}
            onClick={(e) => {
              if (!isLink || !o.href) return
              e.stopPropagation()
              const href = o.href.trim()
              const slideMatch = /^slide:(\d+)$/i.exec(href)
              if (slideMatch) {
                onNavigateSlide?.(Number(slideMatch[1]))
              } else if (/^https?:\/\//i.test(href)) {
                if (window.api?.archflow?.openExternalUrl) {
                  void window.api.archflow.openExternalUrl(href)
                } else {
                  window.open(href, '_blank', 'noopener,noreferrer')
                }
              }
            }}
          >
            <span
              className="nv-object-face"
              data-shape={o.shape}
              data-kind={o.kind}
              data-rich={o.paragraphs?.length ? '' : undefined}
              style={{
                animation: motion
                  ? 'nv-' + motion + ' ' + (o.duration ?? 0.6) + 's ' + (o.delay || 0) + 's both'
                  : undefined,
                opacity: (o.opacity ?? 100) / 100,
                background: isLine ? 'transparent' : applyFillOpacity(o.fill, o.fillOpacity),
                color: o.color || 'var(--slide-fg)',
                fontFamily: o.font || master?.font,
                fontSize: ptToCqw(o.size || 18, master?.width),
                fontWeight: o.weight ?? (o.bold ? 700 : 400),
                fontStyle: o.italic ? 'italic' : undefined,
                textDecoration: o.underline || o.href ? 'underline' : undefined,
                textAlign: o.align || 'left',
                justifyContent: o.paragraphs?.length
                  ? o.valign === 'top'
                    ? 'flex-start'
                    : o.valign === 'bottom'
                      ? 'flex-end'
                      : 'center'
                  : undefined,
                alignItems: !o.paragraphs?.length && o.valign
                  ? o.valign === 'top'
                    ? 'flex-start'
                    : o.valign === 'bottom'
                      ? 'flex-end'
                      : 'center'
                  : undefined,
                padding: o.padding
                  ? o.padding.map((p) => ptToCqw(p, master?.width)).join(' ')
                  : undefined,
                border:
                  isLine || !o.border
                    ? undefined
                    : `${o.strokeWidth ? ptToCqw(o.strokeWidth, master?.width) : '1.5px'} ${o.strokeStyle || 'solid'} ${o.border}`,
                borderRadius:
                  o.shape === 'ellipse'
                    ? '50%'
                    : o.radius
                      ? o.radius + 'px'
                      : o.shape === 'roundRect'
                        ? '12px'
                        : undefined,
                boxShadow: o.shadow && !isLine ? '0 5px 12px #0003' : undefined
              }}
            >
              <Content o={o} thumbnail={!edit && step === undefined} master={master} />
            </span>
            {selected && !o.locked && (
              <>
                <button
                  type="button"
                  aria-label="Resize object"
                  className="nv-resize"
                  onPointerDown={(e) => edit?.start(e, o, 'resize')}
                />
                <button
                  type="button"
                  className="nv-rotate"
                  aria-label="Rotate object"
                  onPointerDown={(e) => edit?.start(e, o, 'rotate')}
                >
                  ↻
                </button>
              </>
            )}
          </span>
        )
      })}
      {master?.logo && <img className="nv-logo" alt="" src={master.logo} />}
      {master?.showDate && (
        <span className="nv-slide-date" aria-hidden="true">
          {new Date().toLocaleDateString()}
        </span>
      )}
      {edit?.marquee && (
        <span
          className="nv-marquee"
          style={{
            left: edit.marquee.x + '%',
            top: edit.marquee.y + '%',
            width: edit.marquee.w + '%',
            height: edit.marquee.h + '%'
          }}
        />
      )}
      {edit?.guides.map(
        (v, i) =>
          Number.isFinite(v) && (
            <span
              key={i}
              className="nv-guide"
              style={
                i
                  ? { top: v + '%', width: '100%', height: 1 }
                  : { left: v + '%', height: '100%', width: 1 }
              }
            />
          )
      )}
      {edit?.spacingLabel && (
        <span className="nv-spacing-badge" aria-hidden="true">
          {edit.spacingLabel}
        </span>
      )}
    </span>
  )
}
