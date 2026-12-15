import { useLayoutEffect, useEffect, useRef, useState, type JSX } from 'react'
import { Film, Music, Plus, Trash2, Video, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  slideChartTypeLabels,
  slideShapeLabels,
  type SlideChart,
  type SlideChartType,
  type SlideMedia,
  type SlideShape,
  type SlideShapeKind
} from './pptx-deck'

const CHART_COLORS = ['#694476', '#2563eb', '#059669', '#d97706', '#dc2626', '#0891b2']
const SLIDE_W = 13.333
const SLIDE_H = 7.5

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

function chartColor(index: number, custom?: string): string {
  return custom?.trim() || CHART_COLORS[index % CHART_COLORS.length]
}

function normalizeOnlineVideoUrl(raw: string): string {
  const url = raw.trim()
  const shortMatch = url.match(/^https?:\/\/youtu\.be\/([a-zA-Z0-9_-]+)/)
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/)
  if (watchMatch && /youtube\.com/i.test(url)) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`
  }
  return url
}

function polarPoint(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
}

function pieSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  innerR = 0
): string {
  const sweep = endAngle - startAngle
  if (sweep >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
  }
  const [x1, y1] = polarPoint(cx, cy, r, startAngle)
  const [x2, y2] = polarPoint(cx, cy, r, endAngle)
  const large = sweep > 180 ? 1 : 0
  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`
  }
  const [ix1, iy1] = polarPoint(cx, cy, innerR, endAngle)
  const [ix2, iy2] = polarPoint(cx, cy, innerR, startAngle)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2} Z`
}

export function PptxChartSvg({ chart }: { chart: SlideChart }): JSX.Element {
  const categories = chart.categories.length > 0 ? chart.categories : ['A']
  const series = chart.series.length > 0 ? chart.series : [{ name: 'Series 1', values: [0] }]
  const maxVal = Math.max(
    1,
    ...series.flatMap((s) => categories.map((_, i) => Math.max(0, Number(s.values[i]) || 0)))
  )

  const w = 440
  const h = 230
  const padL = 38
  const padR = 16
  const padT = chart.title?.trim() ? 28 : 14
  const padB = 30
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  if (chart.type === 'pie' || chart.type === 'doughnut') {
    const first = series[0]
    const vals = categories.map((_, i) => Math.max(0, Number(first.values[i]) || 0))
    const total = vals.reduce((a, b) => a + b, 0) || 1
    const cx = 140
    const cy = padT + plotH / 2
    const r = Math.min(plotH / 2 - 6, 86)
    const innerR = chart.type === 'doughnut' ? r * 0.52 : 0
    let angle = 0

    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="vault-pptx-chart-svg"
        role="img"
        aria-label={chart.title || 'Chart'}
      >
        {chart.title?.trim() && (
          <text x={w / 2} y={16} textAnchor="middle" className="vault-pptx-chart-title">
            {chart.title}
          </text>
        )}
        {vals.map((val, i) => {
          const sweep = (val / total) * 360
          const d = pieSlicePath(cx, cy, r, angle, angle + sweep, innerR)
          const mid = angle + sweep / 2
          const [lx, ly] = polarPoint(cx, cy, innerR ? (r + innerR) / 2 : r * 0.65, mid)
          angle += sweep
          return (
            <g key={i}>
              <path d={d} fill={chartColor(i)} stroke="var(--slide-bg)" strokeWidth="1.5" />
              {chart.showValue && sweep > 18 && (
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="vault-pptx-chart-val-light"
                >
                  {val}
                </text>
              )}
            </g>
          )
        })}
        {chart.showLegend !== false && (
          <g transform={`translate(260, ${padT + 14})`}>
            {categories.map((cat, i) => (
              <g key={i} transform={`translate(0, ${i * 20})`}>
                <rect width="10" height="10" rx="2" fill={chartColor(i)} />
                <text x="16" y="9" className="vault-pptx-chart-axis">
                  {cat} ({vals[i]})
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    )
  }

  if (chart.type === 'radar') {
    const cx = w / 2
    const cy = padT + plotH / 2 + 4
    const r = Math.min(plotW, plotH) / 2 - 18
    const count = Math.max(3, categories.length)
    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="vault-pptx-chart-svg"
        role="img"
        aria-label={chart.title || 'Radar chart'}
      >
        {chart.title?.trim() && (
          <text x={w / 2} y={16} textAnchor="middle" className="vault-pptx-chart-title">
            {chart.title}
          </text>
        )}
        {[0.33, 0.66, 1].map((ring) => (
          <polygon
            key={ring}
            points={Array.from({ length: count }, (_, i) =>
              polarPoint(cx, cy, r * ring, (i * 360) / count).join(',')
            ).join(' ')}
            fill="none"
            stroke="var(--slide-border)"
            strokeWidth="1"
          />
        ))}
        {categories.map((cat, i) => {
          const [lx, ly] = polarPoint(cx, cy, r + 13, (i * 360) / count)
          return (
            <text
              key={i}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              className="vault-pptx-chart-axis"
            >
              {cat}
            </text>
          )
        })}
        {series.map((s, sIdx) => {
          const color = chartColor(sIdx, s.color)
          const pts = categories
            .map((_, i) => {
              const ratio = Math.max(0, Number(s.values[i]) || 0) / maxVal
              return polarPoint(cx, cy, r * ratio, (i * 360) / count).join(',')
            })
            .join(' ')
          return (
            <polygon
              key={sIdx}
              points={pts}
              fill={color}
              fillOpacity={0.22}
              stroke={color}
              strokeWidth="2"
            />
          )
        })}
      </svg>
    )
  }

  const stepX = plotW / Math.max(1, categories.length)

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="vault-pptx-chart-svg"
      role="img"
      aria-label={chart.title || 'Chart'}
    >
      {chart.title?.trim() && (
        <text x={w / 2} y={16} textAnchor="middle" className="vault-pptx-chart-title">
          {chart.title}
        </text>
      )}
      {[0, 0.5, 1].map((t) => {
        const y = padT + plotH * (1 - t)
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="var(--slide-border)"
              strokeDasharray="3 3"
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" className="vault-pptx-chart-axis">
              {Math.round(maxVal * t)}
            </text>
          </g>
        )
      })}
      {categories.map((cat, i) => (
        <text
          key={i}
          x={padL + stepX * i + stepX / 2}
          y={h - 10}
          textAnchor="middle"
          className="vault-pptx-chart-axis"
        >
          {cat}
        </text>
      ))}
      {chart.type === 'bar'
        ? categories.map((_, cIdx) => {
            const groupW = Math.min(stepX * 0.72, 68)
            const barW = Math.max(6, groupW / series.length - 3)
            const startX = padL + stepX * cIdx + (stepX - groupW) / 2
            return series.map((s, sIdx) => {
              const val = Math.max(0, Number(s.values[cIdx]) || 0)
              const barH = (val / maxVal) * plotH
              const x = startX + sIdx * (barW + 3)
              const y = padT + plotH - barH
              return (
                <g key={`${cIdx}-${sIdx}`}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="2"
                    fill={chartColor(sIdx, s.color)}
                  />
                  {chart.showValue && (
                    <text
                      x={x + barW / 2}
                      y={y - 4}
                      textAnchor="middle"
                      className="vault-pptx-chart-axis"
                    >
                      {val}
                    </text>
                  )}
                </g>
              )
            })
          })
        : series.map((s, sIdx) => {
            const color = chartColor(sIdx, s.color)
            const pts = categories.map((_, cIdx) => {
              const val = Math.max(0, Number(s.values[cIdx]) || 0)
              return [
                padL + stepX * cIdx + stepX / 2,
                padT + plotH - (val / maxVal) * plotH
              ] as const
            })
            const poly = pts.map(([x, y]) => `${x},${y}`).join(' ')
            const areaPts = `${pts[0]?.[0] ?? padL},${padT + plotH} ${poly} ${pts[pts.length - 1]?.[0] ?? padL},${padT + plotH}`
            return (
              <g key={sIdx}>
                {chart.type === 'area' && (
                  <polygon points={areaPts} fill={color} fillOpacity={0.22} />
                )}
                <polyline fill="none" stroke={color} strokeWidth="2.5" points={poly} />
                {pts.map(([x, y], cIdx) => (
                  <g key={cIdx}>
                    <circle cx={x} cy={y} r="3.5" fill={color} />
                    {chart.showValue && (
                      <text x={x} y={y - 7} textAnchor="middle" className="vault-pptx-chart-axis">
                        {s.values[cIdx] ?? 0}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            )
          })}
      {chart.showLegend !== false && (
        <g transform={`translate(${padL}, ${padT - 12})`}>
          {series.map((s, i) => (
            <g key={i} transform={`translate(${i * 92}, 0)`}>
              <rect width="8" height="8" rx="2" fill={chartColor(i, s.color)} />
              <text x="12" y="8" className="vault-pptx-chart-axis">
                {s.name}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  )
}

export function PptxChartView({
  chart,
  readOnly,
  onChange
}: {
  chart: SlideChart
  readOnly?: boolean
  onChange: (next: SlideChart) => void
}): JSX.Element {
  return (
    <div className="vault-pptx-chart-wrap">
      <div className="vault-pptx-chart-stage">
        <PptxChartSvg chart={chart} />
      </div>
      {!readOnly && (
        <div className="vault-pptx-chart-editor">
          <div className="vault-pptx-chart-controls">
            <select
              aria-label="Chart type"
              value={chart.type}
              onChange={(e) => onChange({ ...chart, type: e.target.value as SlideChartType })}
            >
              {(Object.keys(slideChartTypeLabels) as SlideChartType[]).map((t) => (
                <option key={t} value={t}>
                  {slideChartTypeLabels[t]}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Chart title"
              placeholder="Chart title…"
              value={chart.title ?? ''}
              onChange={(e) => onChange({ ...chart, title: e.target.value })}
            />
            <label>
              <input
                type="checkbox"
                checked={chart.showLegend !== false}
                onChange={(e) => onChange({ ...chart, showLegend: e.target.checked })}
              />
              Legend
            </label>
            <label>
              <input
                type="checkbox"
                checked={Boolean(chart.showValue)}
                onChange={(e) => onChange({ ...chart, showValue: e.target.checked })}
              />
              Values
            </label>
          </div>
          <div className="vault-pptx-chart-grid">
            <table>
              <thead>
                <tr>
                  <th>Series</th>
                  {chart.categories.map((cat, idx) => (
                    <th key={idx}>
                      <input
                        type="text"
                        aria-label={`Category ${idx + 1}`}
                        value={cat}
                        onChange={(e) => {
                          const categories = [...chart.categories]
                          categories[idx] = e.target.value
                          onChange({ ...chart, categories })
                        }}
                      />
                    </th>
                  ))}
                  <th>
                    <button
                      type="button"
                      title="Add category"
                      aria-label="Add category"
                      onClick={() =>
                        onChange({
                          ...chart,
                          categories: [...chart.categories, `Q${chart.categories.length + 1}`],
                          series: chart.series.map((s) => ({ ...s, values: [...s.values, 50] }))
                        })
                      }
                    >
                      <Plus size={12} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {chart.series.map((s, sIdx) => (
                  <tr key={sIdx}>
                    <td>
                      <input
                        type="text"
                        aria-label={`Series ${sIdx + 1} name`}
                        value={s.name}
                        onChange={(e) => {
                          const series = chart.series.map((item, idx) =>
                            idx === sIdx ? { ...item, name: e.target.value } : item
                          )
                          onChange({ ...chart, series })
                        }}
                      />
                    </td>
                    {chart.categories.map((_, cIdx) => (
                      <td key={cIdx}>
                        <input
                          type="number"
                          aria-label={`${s.name} ${chart.categories[cIdx]}`}
                          value={s.values[cIdx] ?? 0}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            const series = chart.series.map((item, idx) => {
                              if (idx !== sIdx) return item
                              const values = [...item.values]
                              values[cIdx] = val
                              return { ...item, values }
                            })
                            onChange({ ...chart, series })
                          }}
                        />
                      </td>
                    ))}
                    <td>
                      {chart.series.length > 1 && (
                        <button
                          type="button"
                          title="Remove series"
                          aria-label={`Remove ${s.name}`}
                          onClick={() =>
                            onChange({
                              ...chart,
                              series: chart.series.filter((_, idx) => idx !== sIdx)
                            })
                          }
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-[11px]"
              onClick={() =>
                onChange({
                  ...chart,
                  series: [
                    ...chart.series,
                    {
                      name: `Series ${chart.series.length + 1}`,
                      values: chart.categories.map(() => 40)
                    }
                  ]
                })
              }
            >
              <Plus size={11} /> Add Series
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function PptxMediaView({
  media,
  readOnly,
  onChange
}: {
  media?: SlideMedia
  readOnly?: boolean
  onChange: (next: SlideMedia | undefined) => void
}): JSX.Element {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failedSrc, setFailedSrc] = useState<string>()
  const currentChange = useRef<typeof onChange | null>(null)
  useLayoutEffect(() => {
    currentChange.current = readOnly || media ? null : onChange
    return () => {
      currentChange.current = null
    }
  }, [onChange, readOnly, media])
  const [urlDraft, setUrlDraft] = useState('')

  async function pickMedia(): Promise<void> {
    if (readOnly || loading) return
    setLoading(true)
    setError('')
    try {
      if (!window.api?.vault?.pickSlideMedia)
        throw Error('Open the updated desktop app to insert local media.')
      const clip = await window.api.vault.pickSlideMedia()
      if (clip) currentChange.current?.(clip)
    } catch (e) {
      if (currentChange.current)
        setError(e instanceof Error ? e.message : 'Could not insert media.')
    } finally {
      if (currentChange.current) setLoading(false)
    }
  }

  if (!media) {
    return (
      <div className="vault-pptx-media-empty">
        <Film size={28} aria-hidden="true" />
        <p>{loading ? 'Copying media to the vault…' : 'Add a video, an audio clip, or a link'}</p>
        {error && <p role="alert">{error}</p>}
        {!readOnly && (
          <div className="vault-pptx-media-actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void pickMedia()}
            >
              <Video size={13} className="mr-1.5" /> Pick Video / Audio
            </Button>
            <input
              type="url"
              disabled={loading}
              aria-label="YouTube or media URL"
              placeholder="Paste YouTube or media URL…"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && urlDraft.trim()) {
                  const src = normalizeOnlineVideoUrl(urlDraft)
                  onChange({ type: 'online', src, name: 'Online Video' })
                }
              }}
            />
            <Button
              type="button"
              size="sm"
              disabled={loading || !urlDraft.trim()}
              onClick={() => {
                if (!urlDraft.trim()) return
                onChange({
                  type: 'online',
                  src: normalizeOnlineVideoUrl(urlDraft),
                  name: 'Online Video'
                })
              }}
            >
              Embed URL
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="vault-pptx-media-box">
      {!readOnly && (
        <button
          type="button"
          className="vault-pptx-image-clear"
          aria-label="Remove media"
          onClick={() => onChange(undefined)}
        >
          <X size={13} />
        </button>
      )}
      {failedSrc === media.src && (
        <span role="alert">This clip is unavailable or its format cannot be played.</span>
      )}
      {media.type === 'audio' ? (
        <div className="vault-pptx-audio-card">
          <Music size={28} aria-hidden="true" />
          <span>{media.name || 'Audio Clip'}</span>
          <audio controls preload="none" src={media.src} onError={() => setFailedSrc(media.src)} />
        </div>
      ) : media.type === 'online' ? (
        <iframe
          src={normalizeOnlineVideoUrl(media.src)}
          title={media.name || 'Embedded video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="vault-pptx-media-frame"
        />
      ) : (
        <video
          controls
          preload="none"
          src={media.src}
          onError={() => setFailedSrc(media.src)}
          className="vault-pptx-media-frame"
        />
      )}
    </div>
  )
}

function ShapeGraphic({ shape }: { shape: SlideShape }): JSX.Element {
  const fill = shape.fill || 'var(--slide-card)'
  const stroke = shape.line || 'var(--slide-accent)'
  if (shape.kind === 'line') {
    return (
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-full w-full">
        <line x1="0" y1="5" x2="100" y2="5" stroke={stroke} strokeWidth="4" />
      </svg>
    )
  }
  const paths: Record<Exclude<SlideShapeKind, 'line'>, JSX.Element> = {
    rect: <rect x="2" y="2" width="96" height="96" fill={fill} stroke={stroke} strokeWidth="3" />,
    roundRect: (
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="14"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
      />
    ),
    ellipse: (
      <ellipse cx="50" cy="50" rx="48" ry="48" fill={fill} stroke={stroke} strokeWidth="3" />
    ),
    triangle: <polygon points="50,4 96,95 4,95" fill={fill} stroke={stroke} strokeWidth="3" />,
    diamond: <polygon points="50,3 97,50 50,97 3,50" fill={fill} stroke={stroke} strokeWidth="3" />,
    rightArrow: (
      <polygon
        points="4,28 60,28 60,8 96,50 60,92 60,72 4,72"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
      />
    ),
    leftArrow: (
      <polygon
        points="96,28 40,28 40,8 4,50 40,92 40,72 96,72"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
      />
    ),
    star5: (
      <polygon
        points="50,4 63,35 96,38 70,60 78,94 50,76 22,94 30,60 4,38 37,35"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
      />
    )
  }
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
      {paths[shape.kind]}
    </svg>
  )
}

export function PptxShapesLayer({
  shapes,
  readOnly,
  onChange
}: {
  shapes?: SlideShape[]
  readOnly?: boolean
  onChange?: (next: SlideShape[] | undefined) => void
}): JSX.Element | null {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectedId) return
    const onPointerDown = (ev: PointerEvent): void => {
      const target = ev.target as Element | null
      if (target?.closest('.vault-pptx-shape-item, .vault-pptx-shape-bar')) return
      setSelectedId(null)
    }
    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') {
        setSelectedId(null)
      } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && onChange && shapes) {
        const tag = (ev.target as Element | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA') return
        ev.preventDefault()
        const next = shapes.filter((s) => s.id !== selectedId)
        onChange(next.length > 0 ? next : undefined)
        setSelectedId(null)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [selectedId])

  if (!shapes || shapes.length === 0) return null

  const selected = shapes.find((s) => s.id === selectedId) ?? null

  function updateShape(id: string, patch: Partial<SlideShape>): void {
    if (!onChange || !shapes) return
    onChange(shapes.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function startDrag(shape: SlideShape, startX: number, startY: number): void {
    if (readOnly || !onChange || !layerRef.current) return
    const rect = layerRef.current.getBoundingClientRect()
    const origX = shape.x
    const origY = shape.y
    const onMove = (ev: PointerEvent): void => {
      const dx = ((ev.clientX - startX) / rect.width) * SLIDE_W
      const dy = ((ev.clientY - startY) / rect.height) * SLIDE_H
      updateShape(shape.id, {
        x: Number(Math.max(0, Math.min(SLIDE_W - shape.w, origX + dx)).toFixed(2)),
        y: Number(Math.max(0, Math.min(SLIDE_H - shape.h, origY + dy)).toFixed(2))
      })
    }
    const onUp = (): void => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  function startResize(
    shape: SlideShape,
    handle: ResizeHandle,
    startX: number,
    startY: number
  ): void {
    if (readOnly || !onChange || !layerRef.current) return
    const rect = layerRef.current.getBoundingClientRect()
    const orig = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
    const minW = 0.4
    const minH = shape.kind === 'line' ? 0.08 : 0.35

    const onMove = (ev: PointerEvent): void => {
      const dx = ((ev.clientX - startX) / rect.width) * SLIDE_W
      const dy = ((ev.clientY - startY) / rect.height) * SLIDE_H
      let { x, y, w, h } = orig

      if (handle.includes('e')) {
        w = Math.max(minW, Math.min(SLIDE_W - orig.x, orig.w + dx))
      }
      if (handle.includes('s')) {
        h = Math.max(minH, Math.min(SLIDE_H - orig.y, orig.h + dy))
      }
      if (handle.includes('w')) {
        const nextX = Math.max(0, Math.min(orig.x + orig.w - minW, orig.x + dx))
        w = orig.x + orig.w - nextX
        x = nextX
      }
      if (handle.includes('n')) {
        const nextY = Math.max(0, Math.min(orig.y + orig.h - minH, orig.y + dy))
        h = orig.y + orig.h - nextY
        y = nextY
      }

      updateShape(shape.id, {
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        w: Number(w.toFixed(2)),
        h: Number(h.toFixed(2))
      })
    }

    const onUp = (): void => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const resizeHandles: ResizeHandle[] =
    selected?.kind === 'line' ? ['w', 'e'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

  return (
    <div
      ref={layerRef}
      className="vault-pptx-shapes-layer"
      onClick={(e) => {
        if (e.target === layerRef.current) setSelectedId(null)
      }}
    >
      {shapes.map((shape) => {
        const isSelected = !readOnly && selectedId === shape.id
        return (
          <div
            key={shape.id}
            className="vault-pptx-shape-item"
            data-selected={isSelected || undefined}
            style={{
              left: `${(shape.x / SLIDE_W) * 100}%`,
              top: `${(shape.y / SLIDE_H) * 100}%`,
              width: `${(shape.w / SLIDE_W) * 100}%`,
              height: `${(shape.h / SLIDE_H) * 100}%`
            }}
            onPointerDown={(e) => {
              if (readOnly) return
              e.stopPropagation()
              setSelectedId(shape.id)
              startDrag(shape, e.clientX, e.clientY)
            }}
          >
            <ShapeGraphic shape={shape} />
            {shape.kind !== 'line' && (
              <span
                className="vault-pptx-shape-label"
                style={{ color: shape.textColor || 'var(--slide-fg)' }}
              >
                {shape.text}
              </span>
            )}
            {isSelected &&
              resizeHandles.map((handle) => (
                <span
                  key={handle}
                  className="vault-pptx-shape-handle"
                  data-handle={handle}
                  role="presentation"
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    startResize(shape, handle, e.clientX, e.clientY)
                  }}
                />
              ))}
          </div>
        )
      })}

      {!readOnly && selected && onChange && (
        <div className="vault-pptx-shape-bar" role="toolbar" aria-label="Selected shape options">
          <span className="text-[11px] font-medium">{slideShapeLabels[selected.kind]}</span>
          {selected.kind !== 'line' && (
            <input
              type="text"
              aria-label="Shape text"
              placeholder="Shape text…"
              value={selected.text ?? ''}
              onChange={(e) => updateShape(selected.id, { text: e.target.value })}
            />
          )}
          <label title="Fill color">
            Fill
            <input
              type="color"
              aria-label="Shape fill color"
              value={selected.fill || '#f6f5f0'}
              onChange={(e) => updateShape(selected.id, { fill: e.target.value })}
            />
          </label>
          <label title="Border color">
            Line
            <input
              type="color"
              aria-label="Shape border color"
              value={selected.line || '#694476'}
              onChange={(e) => updateShape(selected.id, { line: e.target.value })}
            />
          </label>
          <button
            type="button"
            aria-label="Delete shape"
            title="Delete shape"
            onClick={() => {
              const next = shapes.filter((s) => s.id !== selected.id)
              onChange(next.length > 0 ? next : undefined)
              setSelectedId(null)
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      )}
    </div>
  )
}
