import {
  Component,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type FormEvent,
  type JSX,
  type ReactNode
} from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  getNodesBounds,
  getViewportForBounds,
  useReactFlow,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  AlertCircle,
  Download,
  Expand,
  ExternalLink,
  Focus,
  Image as ImageIcon,
  Link2,
  Lock,
  RefreshCw,
  Shrink,
  Upload,
  Workflow,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import {
  parseArchFlowDocument,
  safeParseArchFlowDocument,
  serializeArchFlowDocument,
  validateHttpUrl,
  type ArchFlowDocument as ArchFlowDocumentData
} from '../../../../shared/archflow'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { HintTooltip } from '@/components/ui/tooltip'
import { CrowsFootEdge, FallbackEdge } from './archflow-edges'
import { DomainNode, EnumNode, FallbackNode, IndexNode, TableNode, ViewNode } from './archflow-nodes'
import {
  collectNodeHandleMap,
  extractColumns,
  extractEnumValues,
  getConnectedRelationshipSummary,
  getNodeTitle,
  normalizeEdgeType,
  normalizeNodeType,
  resolveEdgeHandles
} from './archflow-viewer-helpers'

interface ArchFlowDocumentProps {
  appTheme: 'light' | 'dark'
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

const nodeTypes: NodeTypes = {
  table: TableNode,
  enum: EnumNode,
  index: IndexNode,
  view: ViewNode,
  domain: DomainNode,
  fallback: FallbackNode
}

const edgeTypes: EdgeTypes = {
  crowsfoot: CrowsFootEdge,
  fallback: FallbackEdge
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

function formatSyncTime(raw?: string | number): string | null {
  if (raw === undefined || raw === null || raw === '') return null
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
}

function ArchFlowViewerInner({
  appTheme,
  noteId,
  fileName,
  heading,
  value,
  readOnly,
  onChange
}: ArchFlowDocumentProps): JSX.Element {
  const { fitView, getNodes } = useReactFlow()
  const containerRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const urlInputId = useId()
  const urlErrorId = useId()

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [syncDialogOpen, setSyncDialogOpen] = useState(false)
  const [shareUrlInput, setShareUrlInput] = useState('')
  const [syncError, setSyncError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [exporting, setExporting] = useState<'png' | 'svg' | null>(null)
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null)

  const parsed = useMemo(() => safeParseArchFlowDocument(value), [value])
  const doc: ArchFlowDocumentData | null = parsed.ok ? parsed.document : null
  const baseName = fileName.replace(/\.archflow$/i, '') || 'schema'

  useEffect(() => {
    const onFsChange = (): void => {
      const fsEl = document.fullscreenElement
      setIsFullscreen(!!fsEl && fsEl === containerRef.current)
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        if (isFullscreen && !document.fullscreenElement) setIsFullscreen(false)
        else if (inspectedNodeId) setInspectedNodeId(null)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFullscreen, inspectedNodeId])

  async function toggleFullscreen(): Promise<void> {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement === el) {
      await document.exitFullscreen().catch(() => setIsFullscreen(false))
      return
    }
    if (isFullscreen) {
      setIsFullscreen(false)
      return
    }
    try {
      await el.requestFullscreen()
      setIsFullscreen(true)
    } catch {
      setIsFullscreen(true)
    }
  }

  const connectedSets = useMemo(() => {
    if (!doc || !inspectedNodeId) return null
    const nodeIds = new Set<string>([inspectedNodeId])
    const edgeIds = new Set<string>()
    for (const edge of doc.edges) {
      if (edge.source === inspectedNodeId || edge.target === inspectedNodeId) {
        edgeIds.add(edge.id)
        nodeIds.add(edge.source)
        nodeIds.add(edge.target)
      }
    }
    return { nodeIds, edgeIds }
  }, [doc, inspectedNodeId])

  const flowNodes: Node[] = useMemo(() => {
    if (!doc) return []
    const nodeById = new Map(doc.nodes.map((n) => [n.id, n]))
    const handleMap = collectNodeHandleMap(doc.edges, nodeById)
    return doc.nodes.map((node) => {
      const mappedType = normalizeNodeType(node.type, node.data)
      const handles = handleMap.get(node.id)
      const highlighted = connectedSets ? node.id === inspectedNodeId : false
      const dimmed = connectedSets ? !connectedSets.nodeIds.has(node.id) : false
      return {
        id: node.id,
        type: mappedType,
        position: node.position,
        ...(typeof node.width === 'number' ? { width: node.width } : {}),
        ...(typeof node.height === 'number' ? { height: node.height } : {}),
        ...(node.style ? { style: node.style } : {}),
        ...(node.parentId ? { parentId: node.parentId } : {}),
        ...(node.extent ? { extent: node.extent } : {}),
        ...(typeof node.zIndex === 'number' ? { zIndex: node.zIndex } : {}),
        ...(typeof node.hidden === 'boolean' ? { hidden: node.hidden } : {}),
        draggable: false,
        selectable: false,
        connectable: false,
        data: {
          ...node.data,
          __rawType: node.type,
          __docSchemaType: doc.schemaType,
          __highlighted: highlighted,
          __dimmed: dimmed,
          __extraSourceHandles: handles?.sources ?? [],
          __extraTargetHandles: handles?.targets ?? []
        }
      }
    })
  }, [doc, connectedSets, inspectedNodeId])

  const flowEdges: Edge[] = useMemo(() => {
    if (!doc) return []
    const nodeById = new Map(doc.nodes.map((n) => [n.id, n]))
    return doc.edges.map((edge, index) => {
      const mappedType = normalizeEdgeType(edge.type, edge.data)
      const resolvedHandles = resolveEdgeHandles(edge, nodeById)
      const highlighted = connectedSets ? connectedSets.edgeIds.has(edge.id) : false
      const dimmed = connectedSets ? !connectedSets.edgeIds.has(edge.id) : false
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: resolvedHandles.sourceHandle,
        targetHandle: resolvedHandles.targetHandle,
        type: mappedType,
        ...(edge.label !== undefined ? { label: edge.label } : {}),
        ...(typeof edge.animated === 'boolean' ? { animated: edge.animated } : {}),
        ...(edge.style ? { style: edge.style } : {}),
        selectable: false,
        focusable: false,
        reconnectable: false,
        data: {
          ...(edge.data ?? {}),
          __rawType: edge.type,
          __edgeIndex: index,
          __highlighted: highlighted,
          __dimmed: dimmed
        }
      }
    })
  }, [doc, connectedSets])

  const inspectedNode = useMemo(() => {
    if (!doc || !inspectedNodeId) return null
    return doc.nodes.find((n) => n.id === inspectedNodeId) ?? null
  }, [doc, inspectedNodeId])

  const inspectedRelationships = useMemo(() => {
    if (!doc || !inspectedNodeId) return []
    return getConnectedRelationshipSummary(inspectedNodeId, doc.nodes, doc.edges)
  }, [doc, inspectedNodeId])

  const openSyncDialog = useCallback((): void => {
    setShareUrlInput(doc?.shareUrl ?? '')
    setSyncError('')
    setSyncDialogOpen(true)
  }, [doc?.shareUrl])

  const syncFromShareUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      if (readOnly) return false
      let validated: string
      try {
        validated = validateHttpUrl(rawUrl)
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Enter a valid http:// or https:// URL.'
        setSyncError(msg)
        toast.error(msg)
        return false
      }

      const fetchShare = window.api?.archflow?.fetchArchFlowShare
      if (!fetchShare) {
        const msg = 'ArchFlow URL sync requires the NoteVault desktop app.'
        setSyncError(msg)
        toast.error(msg)
        return false
      }

      setSyncing(true)
      setSyncError('')
      try {
        const result = await fetchShare(validated)
        if (!result.ok) {
          setSyncError(result.error)
          toast.error(result.error)
          return false
        }
        onChange(serializeArchFlowDocument(result.document))
        setInspectedNodeId(null)
        toast.success(`Synced "${result.document.projectName}" from ArchFlow`)
        window.requestAnimationFrame(() => {
          void fitView({ padding: 0.16, duration: 220 })
        })
        return true
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to sync ArchFlow share URL.'
        setSyncError(msg)
        toast.error(msg)
        return false
      } finally {
        setSyncing(false)
      }
    },
    [fitView, onChange, readOnly]
  )

  async function handleSyncDialogSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    const ok = await syncFromShareUrl(shareUrlInput)
    if (ok) setSyncDialogOpen(false)
  }

  async function handleImportFile(file: File): Promise<void> {
    if (readOnly) return
    try {
      const text = await file.text()
      const imported = parseArchFlowDocument(text)
      onChange(serializeArchFlowDocument(imported))
      setInspectedNodeId(null)
      toast.success(`Imported ${file.name}`)
      window.requestAnimationFrame(() => {
        void fitView({ padding: 0.16, duration: 220 })
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import .archflow file.')
    }
  }

  async function handleOpenStudio(): Promise<void> {
    if (!doc?.studioUrl) return
    const openExternal = window.api?.archflow?.openExternalUrl
    if (openExternal) {
      const result = await openExternal(doc.studioUrl)
      if (!result.ok) {
        toast.error(result.error ?? 'Could not open ArchFlow Studio URL.')
      }
      return
    }
    try {
      const validated = validateHttpUrl(doc.studioUrl)
      window.open(validated, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Invalid ArchFlow Studio URL.')
    }
  }

  async function handleExport(format: 'png' | 'svg'): Promise<void> {
    const viewportEl = canvasRef.current?.querySelector<HTMLElement>('.react-flow__viewport')
    const currentNodes = getNodes()
    if (!viewportEl || currentNodes.length === 0) {
      toast.info('Schema canvas is empty')
      return
    }
    setExporting(format)
    try {
      const bounds = getNodesBounds(currentNodes)
      const width = Math.min(4096, Math.max(900, Math.ceil(bounds.width + 120)))
      const height = Math.min(4096, Math.max(600, Math.ceil(bounds.height + 120)))
      const viewport = getViewportForBounds(bounds, width, height, 0.2, 2, 0.1)
      const bgColor = appTheme === 'dark' ? '#09090b' : '#f8fafc'
      const { toPng, toSvg } = await import('html-to-image')
      const options = {
        backgroundColor: bgColor,
        width,
        height,
        skipFonts: true,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
        }
      }
      if (format === 'png') {
        const dataUrl = await toPng(viewportEl, { ...options, pixelRatio: 2 })
        downloadDataUrl(dataUrl, `${baseName}.png`)
        toast.success('Exported PNG')
      } else {
        const svgUrl = await toSvg(viewportEl, options)
        const res = await fetch(svgUrl)
        const blob = await res.blob()
        downloadBlob(blob, `${baseName}.svg`)
        toast.success('Exported SVG')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Failed to export ${format.toUpperCase()}`)
    } finally {
      setExporting(null)
    }
  }

  const syncedLabel = formatSyncTime(doc?.syncedAt ?? doc?.exportedAt)

  return (
    <article
      ref={containerRef}
      className="vault-archflow-document"
      data-fullscreen={isFullscreen || undefined}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".archflow,.json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleImportFile(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon" data-ext="archflow">
            <Workflow size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2 py-1 text-[11px] font-medium text-muted-foreground">
            <Lock size={11} aria-hidden="true" />
            <span>View only · Edit in ArchFlow</span>
          </span>

          {doc && (
            <span className="hidden items-center gap-1.5 rounded-md border border-border/70 bg-background/60 px-2 py-1 font-mono text-[11px] text-muted-foreground sm:inline-flex">
              {doc.schemaType && <span className="uppercase">{doc.schemaType}</span>}
              {doc.schemaType && <span aria-hidden="true">·</span>}
              <span>
                {doc.nodes.length} {doc.nodes.length === 1 ? 'node' : 'nodes'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {doc.edges.length} {doc.edges.length === 1 ? 'edge' : 'edges'}
              </span>
              {syncedLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span title="Last synced">Synced {syncedLabel}</span>
                </>
              )}
            </span>
          )}

          {!readOnly && doc?.shareUrl && (
            <HintTooltip label="Re-fetch latest schema from share URL">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                disabled={syncing}
                onClick={() => void syncFromShareUrl(doc.shareUrl!)}
              >
                <RefreshCw
                  size={13}
                  className={syncing ? 'animate-spin' : undefined}
                  aria-hidden="true"
                />
                <span>{syncing ? 'Syncing…' : 'Sync'}</span>
              </Button>
            </HintTooltip>
          )}

          {!readOnly && (
            <HintTooltip label={doc?.shareUrl ? 'Change or paste ArchFlow Share URL' : 'Paste ArchFlow Share URL & Sync'}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                disabled={syncing}
                onClick={openSyncDialog}
              >
                <Link2 size={13} aria-hidden="true" />
                <span>{doc?.shareUrl ? 'Share URL' : 'Sync URL'}</span>
              </Button>
            </HintTooltip>
          )}

          {!readOnly && (
            <HintTooltip label="Import .archflow file from disk">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} aria-hidden="true" />
                <span>Import</span>
              </Button>
            </HintTooltip>
          )}

          {doc?.studioUrl && (
            <HintTooltip label="Open schema in ArchFlow Studio to edit">
              <Button
                type="button"
                variant="default"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2.5 text-xs"
                onClick={() => void handleOpenStudio()}
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>Edit in ArchFlow</span>
              </Button>
            </HintTooltip>
          )}

          {doc && (
            <>
              <HintTooltip label="Fit schema to view">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Fit view"
                  onClick={() => void fitView({ padding: 0.16, duration: 220 })}
                >
                  <Focus size={14} aria-hidden="true" />
                </Button>
              </HintTooltip>
              <HintTooltip label="Export schema as PNG">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  disabled={exporting !== null}
                  onClick={() => void handleExport('png')}
                >
                  <ImageIcon size={13} aria-hidden="true" />
                  <span>PNG</span>
                </Button>
              </HintTooltip>
              <HintTooltip label="Export schema as SVG">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  disabled={exporting !== null}
                  onClick={() => void handleExport('svg')}
                >
                  <Download size={13} aria-hidden="true" />
                  <span>SVG</span>
                </Button>
              </HintTooltip>
            </>
          )}

          <HintTooltip label={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}>
            <Button
              type="button"
              variant={isFullscreen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-pressed={isFullscreen}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? (
                <Shrink size={13} aria-hidden="true" />
              ) : (
                <Expand size={13} aria-hidden="true" />
              )}
              <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </Button>
          </HintTooltip>
        </div>
      </header>

      <div ref={canvasRef} className="vault-archflow-canvas">
        {!parsed.ok ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle size={20} aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1">
              <h2 className="text-sm font-semibold text-foreground">
                Could not load ArchFlow schema
              </h2>
              <p className="text-xs text-muted-foreground">{parsed.error}</p>
            </div>
            {!readOnly && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Button type="button" size="sm" onClick={openSyncDialog}>
                  <Link2 size={13} aria-hidden="true" />
                  Paste Share URL
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} aria-hidden="true" />
                  Import .archflow file
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            <ReactFlow
              key={`${noteId}:${doc?.syncedAt ?? ''}:${doc?.nodes.length ?? 0}`}
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              forceColorMode={appTheme}
              nodesDraggable={false}
              nodesConnectable={false}
              edgesReconnectable={false}
              elementsSelectable={false}
              nodesFocusable={false}
              edgesFocusable={false}
              deleteKeyCode={null}
              selectionOnDrag={false}
              panOnDrag={true}
              zoomOnScroll={true}
              zoomOnPinch={true}
              minZoom={0.1}
              maxZoom={2.5}
              fitView={!doc?.viewport}
              fitViewOptions={{ padding: 0.16 }}
              defaultViewport={doc?.viewport}
              onNodeClick={(_event, node) =>
                setInspectedNodeId((prev) => (prev === node.id ? null : node.id))
              }
              onPaneClick={() => setInspectedNodeId(null)}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1}
                color={appTheme === 'dark' ? '#27272a' : '#cbd5e1'}
              />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable />
            </ReactFlow>

            {doc && doc.nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                <div className="pointer-events-auto max-w-sm rounded-xl border border-border bg-card/95 p-5 text-center shadow-sm backdrop-blur-xs">
                  <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Workflow size={18} aria-hidden="true" />
                  </div>
                  <h2 className="text-sm font-semibold text-foreground">{doc.projectName}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    This schema has no tables or nodes yet. Sync from an ArchFlow share URL or
                    import an <code>.archflow</code> snapshot file.
                  </p>
                  {!readOnly && (
                    <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                      <Button type="button" size="sm" onClick={openSyncDialog}>
                        <Link2 size={13} aria-hidden="true" />
                        Paste Share URL
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload size={13} aria-hidden="true" />
                        Import file
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {inspectedNode && (
              <aside
                aria-label="Schema item details"
                className="absolute top-3 right-3 z-20 flex max-h-[calc(100%-24px)] w-72 flex-col overflow-hidden rounded-xl border border-border bg-card/95 shadow-lg backdrop-blur-xs"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {getNodeTitle(inspectedNode.id, inspectedNode.data)}
                    </div>
                    <div className="font-mono text-[10px] uppercase text-muted-foreground">
                      {inspectedNode.type ?? normalizeNodeType(inspectedNode.type, inspectedNode.data)}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Close inspector"
                    onClick={() => setInspectedNodeId(null)}
                  >
                    <X size={13} aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
                  {extractColumns(inspectedNode.data).length > 0 && (
                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                        Columns / Fields
                      </div>
                      <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-background/50">
                        {extractColumns(inspectedNode.data).map((col, idx) => (
                          <li key={col.id ?? `${col.name}-${idx}`} className="px-2.5 py-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-mono font-medium text-foreground">
                                {col.name}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                                {col.type}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap gap-1 text-[10px] text-muted-foreground">
                              {col.isPrimaryKey && (
                                <span className="rounded bg-amber-500/15 px-1 text-amber-600 dark:text-amber-400">
                                  PK
                                </span>
                              )}
                              {col.isForeignKey && (
                                <span className="rounded bg-sky-500/15 px-1 text-sky-600 dark:text-sky-400">
                                  FK
                                </span>
                              )}
                              {col.isUnique && <span className="rounded bg-muted px-1">UNIQUE</span>}
                              {!col.isNullable && (
                                <span className="rounded bg-rose-500/10 px-1 text-rose-600 dark:text-rose-400">
                                  NOT NULL
                                </span>
                              )}
                              {col.defaultValue !== undefined && (
                                <span className="font-mono">={col.defaultValue}</span>
                              )}
                              {col.references && (
                                <span className="font-mono">→ {col.references}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {extractEnumValues(inspectedNode.data).length > 0 && (
                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                        Values
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {extractEnumValues(inspectedNode.data).map((val, idx) => (
                          <span
                            key={`${val}-${idx}`}
                            className="rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                          >
                            {val}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {inspectedRelationships.length > 0 && (
                    <div>
                      <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                        Relationships ({inspectedRelationships.length})
                      </div>
                      <ul className="space-y-1">
                        {inspectedRelationships.map((rel) => (
                          <li
                            key={rel.edgeId}
                            className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-background/50 px-2 py-1"
                          >
                            <span className="truncate text-foreground">
                              {rel.direction === 'outgoing' ? '→ ' : '← '}
                              {rel.peerTitle}
                            </span>
                            {rel.label && (
                              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                {rel.label}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </aside>
            )}
          </>
        )}
      </div>

      <Dialog open={syncDialogOpen} onOpenChange={setSyncDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sync from ArchFlow Share URL</DialogTitle>
            <DialogDescription>
              Paste an ArchFlow share link to download and save a local offline snapshot in this
              vault file.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSyncDialogSubmit(e)} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={urlInputId}>ArchFlow Share URL</Label>
              <Input
                id={urlInputId}
                type="url"
                autoFocus
                placeholder="https://archflow.app/share/..."
                value={shareUrlInput}
                onChange={(e) => {
                  setShareUrlInput(e.target.value)
                  if (syncError) setSyncError('')
                }}
                aria-invalid={!!syncError}
                aria-describedby={syncError ? urlErrorId : undefined}
              />
              {syncError && (
                <p id={urlErrorId} role="alert" className="text-xs text-destructive">
                  {syncError}
                </p>
              )}
            </div>

            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" disabled={syncing || !shareUrlInput.trim()}>
                <RefreshCw
                  size={13}
                  className={syncing ? 'animate-spin' : undefined}
                  aria-hidden="true"
                />
                <span>{syncing ? 'Syncing…' : 'Sync snapshot'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </article>
  )
}

class ArchFlowErrorBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error }
  }

  componentDidUpdate(prevProps: { resetKey: string }): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ArchFlow viewer error:', error, info)
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-[24rem] flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-6 text-center"
        >
          <AlertCircle size={22} className="text-destructive" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">
            ArchFlow viewer encountered an error
          </h2>
          <p className="max-w-md text-xs text-muted-foreground">{this.state.error.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}

export function ArchFlowDocument(props: ArchFlowDocumentProps): JSX.Element {
  return (
    <ArchFlowErrorBoundary resetKey={props.noteId}>
      <ReactFlowProvider>
        <ArchFlowViewerInner key={props.noteId} {...props} />
      </ReactFlowProvider>
    </ArchFlowErrorBoundary>
  )
}
