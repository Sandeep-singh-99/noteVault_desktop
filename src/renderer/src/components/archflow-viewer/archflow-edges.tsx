import { memo, type JSX } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  getSmoothStepPath,
  type EdgeProps
} from '@xyflow/react'
import {
  parseCardinality,
  resolveEdgeKind,
  type ArchFlowEdgeKind,
  type CardinalityEnd
} from './archflow-viewer-helpers'

interface ViewerEdgeMeta {
  __rawType?: string
  __edgeIndex?: number
  __highlighted?: boolean
  __dimmed?: boolean
}

const EDGE_PALETTE: Record<
  ArchFlowEdgeKind,
  { stroke: string; badgeBg: string; badgeText: string; badgeBorder: string }
> = {
  relationship: {
    stroke: 'light-dark(#059669, #10b981)',
    badgeBg: 'light-dark(#ecfdf5, #0b261e)',
    badgeText: 'light-dark(#047857, #34d399)',
    badgeBorder: 'light-dark(#a7f3d0, rgba(16, 185, 129, 0.45))'
  },
  type: {
    stroke: 'light-dark(#d97706, #f59e0b)',
    badgeBg: 'light-dark(#fffbeb, #2a1d08)',
    badgeText: 'light-dark(#b45309, #fbbf24)',
    badgeBorder: 'light-dark(#fde68a, rgba(245, 158, 11, 0.45))'
  },
  index: {
    stroke: 'light-dark(#7c3aed, #8b5cf6)',
    badgeBg: 'light-dark(#f5f3ff, #1f1638)',
    badgeText: 'light-dark(#6d28d9, #a78bfa)',
    badgeBorder: 'light-dark(#ddd6fe, rgba(139, 92, 246, 0.45))'
  },
  view: {
    stroke: 'light-dark(#2563eb, #3b82f6)',
    badgeBg: 'light-dark(#eff6ff, #11213a)',
    badgeText: 'light-dark(#1d4ed8, #60a5fa)',
    badgeBorder: 'light-dark(#bfdbfe, rgba(59, 130, 246, 0.45))'
  }
}

function directionVector(pos: Position): { dx: number; dy: number } {
  switch (pos) {
    case Position.Left:
      return { dx: -1, dy: 0 }
    case Position.Right:
      return { dx: 1, dy: 0 }
    case Position.Top:
      return { dx: 0, dy: -1 }
    case Position.Bottom:
      return { dx: 0, dy: 1 }
  }
}

function CardinalityGlyph({
  x,
  y,
  position,
  kind,
  stroke
}: {
  x: number
  y: number
  position: Position
  kind: CardinalityEnd
  stroke: string
}): JSX.Element | null {
  if (kind === 'none') return null
  const { dx, dy } = directionVector(position)
  const px = -dy
  const py = dx
  const pt = (along: number, perp = 0) => `${x + dx * along + px * perp} ${y + dy * along + py * perp}`

  const hasMany = kind === 'many' || kind === 'zero-or-many' || kind === 'one-or-many'
  const hasOneBar = kind === 'one' || kind === 'zero-or-one' || kind === 'one-or-many'
  const hasZeroCircle = kind === 'zero-or-one' || kind === 'zero-or-many'

  const barDist = hasMany ? 17 : 10
  const circleDist = hasMany ? 18 : 16

  return (
    <g stroke={stroke} strokeWidth={1.6} strokeLinecap="round" fill="none">
      {hasMany && (
        <path
          d={`M ${pt(15, 0)} L ${pt(5, 5)} M ${pt(15, 0)} L ${pt(5, 0)} M ${pt(15, 0)} L ${pt(5, -5)}`}
        />
      )}
      {hasOneBar && <path d={`M ${pt(barDist, -4.5)} L ${pt(barDist, 4.5)}`} />}
      {hasZeroCircle && (
        <circle
          cx={x + dx * circleDist}
          cy={y + dy * circleDist}
          r={3}
          fill="var(--archflow-canvas-bg, var(--paper, #ffffff))"
        />
      )}
    </g>
  )
}

export const CrowsFootEdge = memo(function CrowsFootEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  style,
  data
}: EdgeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerEdgeMeta
  const labelStr = typeof label === 'string' ? label : undefined
  const edgeKind = resolveEdgeKind(rec.__rawType, labelStr, rec)
  const palette = EDGE_PALETTE[edgeKind]
  const routing =
    typeof rec.routing === 'string'
      ? rec.routing
      : typeof rec.pathType === 'string'
        ? rec.pathType
        : 'smoothstep'

  const stepOffset = 20 + ((typeof rec.__edgeIndex === 'number' ? rec.__edgeIndex : 0) % 5) * 7
  const [edgePath, labelX, labelY] =
    routing === 'bezier'
      ? getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })
      : getSmoothStepPath({
          sourceX,
          sourceY,
          sourcePosition,
          targetX,
          targetY,
          targetPosition,
          borderRadius: 10,
          offset: stepOffset
        })

  const { sourceEnd, targetEnd, label: cardinalityLabel } = parseCardinality({
    label: labelStr,
    data: rec
  })
  const badgeText =
    cardinalityLabel ??
    (edgeKind === 'index' ? 'INDEX' : edgeKind === 'type' ? 'TYPE' : edgeKind === 'view' ? 'VIEW' : undefined)

  const stroke = typeof style?.stroke === 'string' ? style.stroke : palette.stroke

  return (
    <g className={rec.__dimmed ? 'opacity-20 transition-opacity' : 'transition-opacity'}>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke,
          strokeWidth: rec.__highlighted ? 2.2 : 1.5,
          strokeDasharray: (style?.strokeDasharray as string | undefined) ?? '4 4'
        }}
      />
      <circle
        cx={sourceX}
        cy={sourceY}
        r={3.2}
        fill={stroke}
        stroke="var(--archflow-canvas-bg, var(--paper, #ffffff))"
        strokeWidth={1.2}
      />
      <circle
        cx={targetX}
        cy={targetY}
        r={3.2}
        fill={stroke}
        stroke="var(--archflow-canvas-bg, var(--paper, #ffffff))"
        strokeWidth={1.2}
      />
      {edgeKind === 'relationship' && (
        <>
          <CardinalityGlyph
            x={sourceX}
            y={sourceY}
            position={sourcePosition}
            kind={sourceEnd}
            stroke={stroke}
          />
          <CardinalityGlyph
            x={targetX}
            y={targetY}
            position={targetPosition}
            kind={targetEnd}
            stroke={stroke}
          />
        </>
      )}
      {badgeText && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
              backgroundColor: palette.badgeBg,
              borderColor: palette.badgeBorder,
              color: palette.badgeText
            }}
            className={`rounded-full border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold backdrop-blur-xs ${
              rec.__dimmed ? 'opacity-20' : 'opacity-100'
            }`}
          >
            {badgeText}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  )
})

export const FallbackEdge = memo(function FallbackEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  style,
  data
}: EdgeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerEdgeMeta
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8
  })
  const textLabel =
    typeof label === 'string' && label.trim()
      ? label.trim()
      : typeof rec.label === 'string' && rec.label.trim()
        ? rec.label.trim()
        : undefined

  return (
    <g className={rec.__dimmed ? 'opacity-20 transition-opacity' : 'transition-opacity'}>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke: rec.__highlighted ? 'light-dark(#059669, #10b981)' : style?.stroke ?? '#64748b',
          strokeWidth: rec.__highlighted ? 2 : 1.4
        }}
      />
      {textLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none'
            }}
            className="rounded-full border border-border bg-card/95 px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground"
          >
            {textLabel}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  )
})
