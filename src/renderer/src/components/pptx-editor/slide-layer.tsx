import type { PointerEvent, JSX } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { icons, timeline } from './slide-style'
import { highlightCode } from '../mdx-editor/code-highlighting'
import { PptxChartSvg, PptxMediaView } from './pptx-elements'
import type { CanvasItem, PptxSlide, SlideMaster } from './pptx-deck'
import './studio.css'

function Content({ o, thumbnail }: { o: CanvasItem; thumbnail: boolean }): JSX.Element {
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
  return <span style={{ width: '100%' }}>{text}</span>
}
export interface EditLayer {
  selected: string[]
  start: (event: PointerEvent, o: CanvasItem, mode: 'move' | 'resize' | 'rotate') => void
  edit: (o: CanvasItem) => void
  guides: number[]
}
export function SlideLayer({
  slide,
  master,
  edit,
  step
}: {
  slide: PptxSlide
  master?: SlideMaster
  edit?: EditLayer
  step?: number
}): JSX.Element {
  const items = slide.objects || []
  const { steps } = timeline(items)
  return (
    <span className="nv-layer">
      {items.map((o) => {
        const selected = edit?.selected.includes(o.id)
        const cue = steps.get(o.id)
        const motion = step !== undefined && cue !== undefined && o.effect
        return (
          <span
            key={o.id}
            className="nv-object"
            data-selected={selected || undefined}
            data-locked={o.locked || undefined}
            style={{
              left: o.x + '%',
              top: o.y + '%',
              width: o.w + '%',
              height: o.h + '%',
              transform: 'rotate(' + (o.rotation || 0) + 'deg)',
              pointerEvents: edit
                ? 'auto'
                : o.kind === 'media' && step !== undefined
                  ? 'auto'
                  : 'none',
              visibility:
                step !== undefined && cue !== undefined && cue > step ? 'hidden' : undefined
            }}
            onPointerDown={(e) => edit?.start(e, o, 'move')}
            onDoubleClick={() => edit?.edit(o)}
          >
            <span
              className="nv-object-face"
              data-shape={o.shape}
              data-kind={o.kind}
              style={{
                animation: motion
                  ? 'nv-' + motion + ' ' + (o.duration ?? 0.6) + 's ' + (o.delay || 0) + 's both'
                  : undefined,
                opacity: (o.opacity ?? 100) / 100,
                background: o.fill || 'transparent',
                color: o.color || 'var(--slide-fg)',
                fontFamily: o.font || master?.font,
                fontSize: ((o.size || 18) * 100) / ((master?.width || 13.333333) * 72) + 'cqw',
                fontWeight: o.bold ? 700 : 400,
                fontStyle: o.italic ? 'italic' : undefined,
                textDecoration: o.underline ? 'underline' : undefined,
                textAlign: o.align || 'left',
                border: o.border ? '1.5px solid ' + o.border : undefined,
                borderRadius:
                  o.shape === 'ellipse'
                    ? '50%'
                    : o.radius
                      ? o.radius + 'px'
                      : o.shape === 'roundRect'
                        ? '12px'
                        : undefined,
                boxShadow: o.shadow ? '0 5px 12px #0003' : undefined
              }}
            >
              <Content o={o} thumbnail={!edit && step === undefined} />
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
    </span>
  )
}
