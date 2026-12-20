import { memo, type JSX } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import {
  Braces,
  Database,
  Eye,
  FolderKanban,
  KeyRound,
  Link2,
  ListChecks,
  Table2,
  Zap
} from 'lucide-react'
import {
  extractColumns,
  extractEnumValues,
  extractIndexColumns,
  getNodeTitle,
  inferHandleSideFromId,
  isNoSqlNode,
  type HandleSide,
  type NormalizedColumn
} from './archflow-viewer-helpers'

interface ViewerNodeMeta {
  __rawType?: string
  __docSchemaType?: string
  __highlighted?: boolean
  __dimmed?: boolean
  __extraSourceHandles?: string[]
  __extraTargetHandles?: string[]
}

const HIDDEN_HANDLE_CLASS =
  '!pointer-events-none !h-1.5 !w-1.5 !min-h-0 !min-w-0 !border-0 !bg-transparent !opacity-0'

function toPosition(side: HandleSide): Position {
  switch (side) {
    case 'left':
      return Position.Left
    case 'right':
      return Position.Right
    case 'top':
      return Position.Top
    case 'bottom':
      return Position.Bottom
  }
}

function ExtraHandles({
  sources,
  targets,
  renderedIds
}: {
  sources?: string[]
  targets?: string[]
  renderedIds?: Set<string>
}): JSX.Element {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        className={HIDDEN_HANDLE_CLASS}
      />
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className={HIDDEN_HANDLE_CLASS}
      />
      {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
        <Handle
          key={`node-t-${side}`}
          id={`__node-target-${side}`}
          type="target"
          position={toPosition(side)}
          isConnectable={false}
          className={HIDDEN_HANDLE_CLASS}
        />
      ))}
      {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
        <Handle
          key={`node-s-${side}`}
          id={`__node-source-${side}`}
          type="source"
          position={toPosition(side)}
          isConnectable={false}
          className={HIDDEN_HANDLE_CLASS}
        />
      ))}
      {(targets ?? [])
        .filter((id) => !id.startsWith('__node-target-') && !renderedIds?.has(`t:${id}`))
        .map((id) => (
          <Handle
            key={`t:${id}`}
            id={id}
            type="target"
            position={toPosition(inferHandleSideFromId(id, 'left'))}
            isConnectable={false}
            className={HIDDEN_HANDLE_CLASS}
          />
        ))}
      {(sources ?? [])
        .filter((id) => !id.startsWith('__node-source-') && !renderedIds?.has(`s:${id}`))
        .map((id) => (
          <Handle
            key={`s:${id}`}
            id={id}
            type="source"
            position={toPosition(inferHandleSideFromId(id, 'right'))}
            isConnectable={false}
            className={HIDDEN_HANDLE_CLASS}
          />
        ))}
    </>
  )
}

function resolveAccentColor(data: Record<string, unknown>, fallback: string): string {
  const raw = data.color ?? data.headerColor ?? data.accentColor
  return typeof raw === 'string' && /^#[0-9a-f]{3,8}$/i.test(raw.trim()) ? raw.trim() : fallback
}

function ColumnRow({
  col,
  depth = 0,
  renderedHandles
}: {
  col: NormalizedColumn
  depth?: number
  renderedHandles: Set<string>
}): JSX.Element {
  const colHandleId = col.id ?? col.name
  const canAttachRowHandles = depth === 0 && !!colHandleId
  if (canAttachRowHandles) {
    renderedHandles.add(`t:${colHandleId}`)
    renderedHandles.add(`s:${colHandleId}`)
    renderedHandles.add(`t:${colHandleId}::target-left`)
    renderedHandles.add(`t:${colHandleId}::target-right`)
    renderedHandles.add(`s:${colHandleId}::source-left`)
    renderedHandles.add(`s:${colHandleId}::source-right`)
  }

  return (
    <>
      <div
        className="relative flex items-center justify-between gap-3 border-t border-border/50 px-2.5 py-1.5 text-xs hover:bg-muted/30"
        style={depth > 0 ? { paddingLeft: `${10 + depth * 12}px` } : undefined}
        title={
          col.comment || col.references
            ? `${col.references ? `Ref: ${col.references}` : ''} ${col.comment ?? ''}`.trim()
            : undefined
        }
      >
        {canAttachRowHandles && (
          <>
            <Handle
              id={`${colHandleId}::target-left`}
              type="target"
              position={Position.Left}
              isConnectable={false}
              className={HIDDEN_HANDLE_CLASS}
            />
            <Handle
              id={`${colHandleId}::source-left`}
              type="source"
              position={Position.Left}
              isConnectable={false}
              className={HIDDEN_HANDLE_CLASS}
            />
            <Handle
              id={`${colHandleId}::target-right`}
              type="target"
              position={Position.Right}
              isConnectable={false}
              className={HIDDEN_HANDLE_CLASS}
            />
            <Handle
              id={`${colHandleId}::source-right`}
              type="source"
              position={Position.Right}
              isConnectable={false}
              className={HIDDEN_HANDLE_CLASS}
            />
          </>
        )}
        <div className="flex min-w-0 items-center gap-1.5">
          {col.isPrimaryKey ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-500/35 bg-amber-500/15 px-1 py-0.2 font-mono text-[9.5px] font-semibold text-amber-600 dark:text-amber-400">
              <KeyRound size={9} aria-hidden="true" />
              PK
            </span>
          ) : col.isForeignKey ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-sky-500/35 bg-sky-500/15 px-1 py-0.2 font-mono text-[9.5px] font-semibold text-sky-600 dark:text-sky-400">
              <Link2 size={9} aria-hidden="true" />
              FK
            </span>
          ) : (
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/45" />
          )}
          <span className="truncate font-mono text-[11.5px] font-medium text-foreground">
            {col.name}
          </span>
          {!col.isNullable && (
            <span className="text-[10px] font-semibold text-rose-500" title="Not null / required">
              *
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {col.isUnique && !col.isPrimaryKey && (
            <span className="rounded border border-border bg-muted/70 px-1 py-0.2 font-mono text-[9.5px] text-muted-foreground">
              UQ
            </span>
          )}
          {col.isIndexed && !col.isPrimaryKey && !col.isUnique && (
            <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1 py-0.2 font-mono text-[9.5px] text-violet-600 dark:text-violet-400">
              IX
            </span>
          )}
          <span className="max-w-[115px] truncate font-mono text-[10.5px] uppercase text-muted-foreground">
            {col.type}
          </span>
        </div>
      </div>
      {col.nestedFields.map((child, idx) => (
        <ColumnRow
          key={`${col.name}-${child.name}-${idx}`}
          col={child}
          depth={depth + 1}
          renderedHandles={renderedHandles}
        />
      ))}
    </>
  )
}

export const TableNode = memo(function TableNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const nosql = isNoSqlNode(rec.__rawType, rec, rec.__docSchemaType)
  const schemaLabel =
    typeof rec.schema === 'string' && rec.schema.trim() ? rec.schema.trim().toUpperCase() : 'PUBLIC'
  const columns = extractColumns(rec)
  const footerNote =
    typeof rec.description === 'string' && rec.description.trim()
      ? rec.description.trim()
      : typeof rec.comment === 'string' && rec.comment.trim()
        ? rec.comment.trim()
        : undefined
  const customAccent = resolveAccentColor(rec, '')
  const borderAccent = customAccent || (nosql ? 'light-dark(#0d9488, #14b8a6)' : 'light-dark(#059669, #10b981)')
  const badgeTextColor = customAccent || (nosql ? 'light-dark(#0f766e, #2dd4bf)' : 'light-dark(#047857, #34d399)')
  const renderedHandles = new Set<string>()

  return (
    <div
      className={`min-w-[245px] max-w-[330px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm dark:shadow-md transition-opacity ${
        rec.__highlighted ? 'border-emerald-500 ring-2 ring-emerald-500/30' : 'border-border'
      } ${rec.__dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div
        className="flex items-center justify-between gap-2 bg-muted/35 dark:bg-muted/25 px-3 py-2"
        style={{ borderTop: `2.5px solid ${borderAccent}` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          {nosql ? (
            <Braces size={14} className="shrink-0" style={{ color: badgeTextColor }} aria-hidden="true" />
          ) : (
            <Table2 size={14} className="shrink-0" style={{ color: badgeTextColor }} aria-hidden="true" />
          )}
          <div className="min-w-0">
            <div className="truncate font-mono text-[9.5px] leading-tight tracking-wider text-muted-foreground">
              {schemaLabel}
            </div>
            <div className="truncate text-xs font-semibold text-foreground">{title}</div>
          </div>
        </div>
        <span
          className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase"
          style={
            customAccent
              ? {
                  borderColor: `${customAccent}55`,
                  backgroundColor: `${customAccent}18`,
                  color: customAccent
                }
              : {
                  borderColor: nosql
                    ? 'light-dark(#99f6e4, rgba(20, 184, 166, 0.4))'
                    : 'light-dark(#a7f3d0, rgba(16, 185, 129, 0.4))',
                  backgroundColor: nosql
                    ? 'light-dark(#f0fdfa, rgba(20, 184, 166, 0.14))'
                    : 'light-dark(#ecfdf5, rgba(16, 185, 129, 0.14))',
                  color: badgeTextColor
                }
          }
        >
          {nosql ? 'Collection' : 'Table'}
        </span>
      </div>

      {columns.length > 0 ? (
        <div className="bg-card">
          {columns.map((col, idx) => (
            <ColumnRow
              key={col.id ?? `${col.name}-${idx}`}
              col={col}
              renderedHandles={renderedHandles}
            />
          ))}
        </div>
      ) : (
        <div className="border-t border-border/50 px-3 py-2 text-[11px] italic text-muted-foreground">
          No fields defined
        </div>
      )}

      {footerNote && (
        <div className="border-t border-border/50 bg-muted/20 px-3 py-1.5 text-[10.5px] text-muted-foreground">
          {footerNote}
        </div>
      )}

      <ExtraHandles
        sources={rec.__extraSourceHandles}
        targets={rec.__extraTargetHandles}
        renderedIds={renderedHandles}
      />
    </div>
  )
})

export const EnumNode = memo(function EnumNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const values = extractEnumValues(rec)
  const accent = resolveAccentColor(rec, '#f59e0b')

  return (
    <div
      className={`min-w-[205px] max-w-[285px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm dark:shadow-md transition-opacity ${
        rec.__highlighted
          ? 'border-amber-500 ring-2 ring-amber-500/30'
          : 'border-amber-300/80 dark:border-amber-500/35'
      } ${rec.__dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div
        className="flex items-center justify-between gap-2 bg-amber-50/80 dark:bg-amber-500/8 px-3 py-2"
        style={{ borderTop: `2.5px solid ${accent}` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <ListChecks size={14} className="shrink-0 text-amber-600 dark:text-amber-500" aria-hidden="true" />
          <div className="min-w-0">
            <div className="font-mono text-[9.5px] leading-tight tracking-wider text-amber-700/85 dark:text-amber-400/80">
              TYPE / ENUM
            </div>
            <div className="truncate text-xs font-semibold text-foreground">{title}</div>
          </div>
        </div>
        <span className="shrink-0 rounded border border-amber-300 dark:border-amber-500/40 bg-amber-100/80 dark:bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-amber-800 dark:text-amber-400">
          Enum
        </span>
      </div>
      <div className="border-t border-border/50 px-3 py-2">
        <div className="mb-1.5 text-[10px] text-muted-foreground">Allowed values:</div>
        {values.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {values.map((val, idx) => (
              <span
                key={`${val}-${idx}`}
                className="rounded border border-amber-300/90 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10.5px] text-amber-900 dark:text-amber-300"
              >
                &apos;{val}&apos;
              </span>
            ))}
          </div>
        ) : (
          <div className="text-[11px] italic text-muted-foreground">Empty enum</div>
        )}
      </div>
      <ExtraHandles sources={rec.__extraSourceHandles} targets={rec.__extraTargetHandles} />
    </div>
  )
})

export const IndexNode = memo(function IndexNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const columns = extractIndexColumns(rec)
  const tableName =
    typeof rec.table === 'string'
      ? rec.table
      : typeof rec.tableName === 'string'
        ? rec.tableName
        : typeof rec.onTable === 'string'
          ? rec.onTable
          : undefined
  const isUnique = Boolean(rec.isUnique ?? rec.unique)
  const accent = resolveAccentColor(rec, '#8b5cf6')

  return (
    <div
      className={`min-w-[215px] max-w-[300px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm dark:shadow-md transition-opacity ${
        rec.__highlighted
          ? 'border-violet-500 ring-2 ring-violet-500/30'
          : 'border-violet-300/80 dark:border-violet-500/35'
      } ${rec.__dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div
        className="flex items-center justify-between gap-2 bg-violet-50/80 dark:bg-violet-500/8 px-3 py-2"
        style={{ borderTop: `2.5px solid ${accent}` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Zap size={14} className="shrink-0 text-violet-600 dark:text-violet-500" aria-hidden="true" />
          <div className="min-w-0">
            <div className="truncate font-mono text-[9.5px] leading-tight tracking-wider text-violet-700/85 dark:text-violet-400/80">
              {tableName ? `INDEX ON ${tableName.toUpperCase()}` : 'DATABASE INDEX'}
            </div>
            <div className="truncate text-xs font-semibold text-foreground">{title}</div>
          </div>
        </div>
        <span className="shrink-0 rounded border border-violet-300 dark:border-violet-500/40 bg-violet-100/80 dark:bg-violet-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-violet-700 dark:text-violet-400">
          {isUnique ? 'Unique' : 'Index'}
        </span>
      </div>
      <div className="border-t border-border/50 px-3 py-2">
        <div className="mb-1.5 text-[10px] text-muted-foreground">Indexed Columns</div>
        {columns.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {columns.map((col, idx) => (
              <span
                key={`${col}-${idx}`}
                className="rounded border border-violet-200 dark:border-violet-500/25 bg-violet-50 dark:bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10.5px] text-foreground"
              >
                {col}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-[11px] italic text-muted-foreground">No columns listed</div>
        )}
      </div>
      <ExtraHandles sources={rec.__extraSourceHandles} targets={rec.__extraTargetHandles} />
    </div>
  )
})

export const ViewNode = memo(function ViewNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const columns = extractColumns(rec)
  const query =
    typeof rec.query === 'string'
      ? rec.query
      : typeof rec.sql === 'string'
        ? rec.sql
        : typeof rec.definition === 'string'
          ? rec.definition
          : undefined
  const outputs = Array.isArray(rec.outputs)
    ? rec.outputs.filter((v): v is string => typeof v === 'string' && !!v.trim())
    : columns.map((c) => c.name)
  const isMaterialized = Boolean(
    rec.isMaterialized ??
      rec.materialized ??
      rec.__rawType?.toLowerCase().includes('materialized')
  )
  const accent = resolveAccentColor(rec, '#3b82f6')
  const renderedHandles = new Set<string>()

  return (
    <div
      className={`min-w-[245px] max-w-[340px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm dark:shadow-md transition-opacity ${
        rec.__highlighted
          ? 'border-blue-500 ring-2 ring-blue-500/30'
          : 'border-blue-300/80 dark:border-blue-500/35'
      } ${rec.__dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div
        className="flex items-center justify-between gap-2 bg-blue-50/80 dark:bg-blue-500/8 px-3 py-2"
        style={{ borderTop: `2.5px solid ${accent}` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Eye size={14} className="shrink-0 text-blue-600 dark:text-blue-500" aria-hidden="true" />
          <div className="min-w-0">
            <div className="font-mono text-[9.5px] leading-tight tracking-wider text-blue-700/85 dark:text-blue-400/80">
              {isMaterialized ? 'MATERIALIZED VIEW' : 'VIRTUAL VIEW'}
            </div>
            <div className="truncate text-xs font-semibold text-foreground">{title}</div>
          </div>
        </div>
        <span className="shrink-0 rounded border border-blue-300 dark:border-blue-500/40 bg-blue-100/80 dark:bg-blue-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-blue-700 dark:text-blue-400">
          View
        </span>
      </div>
      {query && (
        <div className="border-t border-border/50 px-3 py-2">
          <div className="mb-1 font-mono text-[10px] text-muted-foreground">
            &lt;&gt; Definition Query
          </div>
          <pre className="max-h-28 overflow-hidden rounded-md border border-border/60 bg-muted/35 p-2 font-mono text-[10px] leading-snug whitespace-pre-wrap text-muted-foreground">
            {query.trim().slice(0, 260)}
          </pre>
        </div>
      )}
      {!query && columns.length > 0 && (
        <div className="bg-card">
          {columns.map((col, idx) => (
            <ColumnRow
              key={col.id ?? `${col.name}-${idx}`}
              col={col}
              renderedHandles={renderedHandles}
            />
          ))}
        </div>
      )}
      {outputs.length > 0 && (
        <div className="border-t border-border/50 bg-muted/20 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="font-semibold">Outputs:</span>{' '}
          <span className="font-mono">{outputs.join(', ')}</span>
        </div>
      )}
      <ExtraHandles
        sources={rec.__extraSourceHandles}
        targets={rec.__extraTargetHandles}
        renderedIds={renderedHandles}
      />
    </div>
  )
})

export const DomainNode = memo(function DomainNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const description = typeof rec.description === 'string' ? rec.description.trim() : undefined
  const accent = resolveAccentColor(rec, '#64748b')

  return (
    <div
      className={`h-full w-full min-w-[260px] min-h-[160px] rounded-xl border-2 border-dashed p-3 transition-opacity ${
        rec.__highlighted ? 'ring-2 ring-primary/30' : ''
      } ${rec.__dimmed ? 'opacity-40' : 'opacity-100'}`}
      style={{
        borderColor: `${accent}66`,
        backgroundColor: `${accent}10`
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-card/90 px-2 py-1 text-xs font-semibold text-foreground shadow-2xs ring-1 ring-border">
          <FolderKanban size={12} style={{ color: accent }} aria-hidden="true" />
          <span>{title}</span>
        </div>
        <span className="rounded bg-card/80 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-muted-foreground ring-1 ring-border">
          Domain
        </span>
      </div>
      {description && (
        <p className="mt-1.5 max-w-xs text-[11px] text-muted-foreground">{description}</p>
      )}
      <ExtraHandles sources={rec.__extraSourceHandles} targets={rec.__extraTargetHandles} />
    </div>
  )
})

export const FallbackNode = memo(function FallbackNode({ id, data }: NodeProps): JSX.Element {
  const rec = (data ?? {}) as Record<string, unknown> & ViewerNodeMeta
  const title = getNodeTitle(id, rec)
  const rawType = rec.__rawType
  const summary =
    typeof rec.description === 'string'
      ? rec.description
      : typeof rec.text === 'string'
        ? rec.text
        : typeof rec.content === 'string'
          ? rec.content
          : undefined

  return (
    <div
      className={`min-w-[180px] max-w-[280px] rounded-xl border bg-card px-3 py-2 text-card-foreground shadow-md transition-opacity ${
        rec.__highlighted ? 'border-primary ring-2 ring-primary/30' : 'border-border'
      } ${rec.__dimmed ? 'opacity-35' : 'opacity-100'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Database size={12} className="shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate text-xs font-semibold text-foreground">{title}</span>
        </div>
        {rawType && (
          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
            {rawType}
          </span>
        )}
      </div>
      {summary && (
        <p className="mt-1.5 line-clamp-3 text-[11px] leading-snug text-muted-foreground">
          {summary}
        </p>
      )}
      <ExtraHandles sources={rec.__extraSourceHandles} targets={rec.__extraTargetHandles} />
    </div>
  )
})
