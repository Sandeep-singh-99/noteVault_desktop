import { useRef, useState, type JSX, type ReactNode } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BarChart3,
  Bold,
  ChevronDown,
  Download,
  EyeOff,
  FileText,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Hash,
  ImagePlus,
  Italic,
  LayoutGrid,
  LayoutTemplate,
  List,
  ListOrdered,
  Play,
  Plus,
  Printer,
  Redo2,
  Palette,
  Shapes,
  Blocks,
  StickyNote,
  Table2,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload
} from 'lucide-react'
import { toast } from 'sonner'
import { exportSlides } from './slide-export'
import { slideTemplates, template } from './studio-model'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  defaultChartData,
  slideChartTypeLabels,
  slideFontFamilies,
  slideFontSizes,
  slideLayoutLabels,
  slideShapeLabels,
  slideThemes,
  type PptxDeck,
  type PptxSlide,
  type SlideAlign,
  type SlideChartType,
  type SlideLayout,
  type SlideShapeKind,
  type SlideTheme
} from './pptx-deck'

type RibbonTab = 'home' | 'insert' | 'design' | 'view'

interface PptxRibbonProps {
  fileName: string
  deck: PptxDeck
  activeSlide: PptxSlide | undefined
  activeIndex: number
  readOnly?: boolean
  gridView: boolean
  showNotes: boolean
  canUndo: boolean
  canRedo: boolean
  canvasZoom: number
  onUndo: () => void
  onRedo: () => void
  onCanvasZoomChange: (zoom: number) => void
  onToggleGrid: () => void
  onToggleNotes: () => void
  onAddSlide: (layout: SlideLayout) => void
  onImportSlides?: (file: File) => void
  onApplyPreset?: (kind: 'cards3' | 'layers' | 'steps5' | 'thankyou') => void
  tools?: ReactNode
  inspector?: string
  objectPropertiesOpen: boolean
  onInspector: (panel: 'Design' | 'Objects') => void
  onText: () => void
  onBlank: () => void
  onImage: () => void
  onShape: (shape: SlideShapeKind) => void
  onSwitchLayout: (layout: SlideLayout) => void
  onUpdateSlide: (patch: Partial<PptxSlide>) => void
  onUpdateDeck: (patch: Partial<PptxDeck>) => void
  onInsertListItem: (kind: 'bullet' | 'number') => void
  onTableAction: (action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col') => void
  onStartPresent: () => void
}

const ribbonTabs: { id: RibbonTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'design', label: 'Design' },
  { id: 'view', label: 'View' }
]

export function PptxRibbon({
  fileName,
  deck,
  activeSlide,
  activeIndex,
  readOnly,
  gridView,
  showNotes,
  canUndo,
  canRedo,
  canvasZoom,
  onUndo,
  onRedo,
  onCanvasZoomChange,
  onToggleGrid,
  onToggleNotes,
  onAddSlide,
  onImportSlides,
  onApplyPreset,
  tools,
  inspector,
  objectPropertiesOpen,
  onInspector,
  onText,
  onBlank,
  onImage,
  onShape,
  onSwitchLayout,
  onUpdateSlide,
  onUpdateDeck,
  onInsertListItem,
  onTableAction,
  onStartPresent
}: PptxRibbonProps): JSX.Element {
  const [tab, setTab] = useState<RibbonTab>('home')
  const importInputRef = useRef<HTMLInputElement>(null)
  const showNumbers = deck.showSlideNumbers ?? true
  const allSlideIds = deck.slides.map((_, i) => i)

  function handleExport(format: 'pptx' | 'pdf' | 'png' | 'jpeg'): void {
    void exportSlides(deck, allSlideIds, format, fileName)
      .then(() => toast.success(`Exported ${format.toUpperCase()}`))
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Export failed'))
  }

  return (
    <div className="vault-pptx-ribbon-shell">
      <input
        ref={importInputRef}
        type="file"
        accept=".pptx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f && onImportSlides) onImportSlides(f)
          e.target.value = ''
        }}
      />
      <div className="vault-pptx-ribbon-tabs">
        <div className="vault-pptx-ribbon-group pb-1">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs font-medium" />
              }
            >
              <FileText size={13} />
              <span>File</span>
              <ChevronDown size={11} className="opacity-65" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60 p-1">
              {!readOnly && onImportSlides && (
                <DropdownMenuItem className="cursor-pointer" onClick={() => importInputRef.current?.click()}>
                  <Upload size={14} className="text-muted-foreground" />
                  <span>Import .pptx slides…</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="cursor-pointer" onClick={() => handleExport('pptx')}>
                <Download size={14} className="text-muted-foreground" />
                <span>Export .pptx…</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => handleExport('pdf')}>
                <Printer size={14} className="text-muted-foreground" />
                <span>Export PDF…</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => handleExport('png')}>
                <Download size={14} className="text-muted-foreground" />
                <span>Export PNG slides…</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => handleExport('jpeg')}>
                <Download size={14} className="text-muted-foreground" />
                <span>Export JPEG slides…</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => window.print()}>
                <Printer size={14} className="text-muted-foreground" />
                <span>Print / Save PDF…</span>
              </DropdownMenuItem>
              {!readOnly && (
                <>
                  {slideTemplates.findIndex((t) => t.id === 'executive-navy') >= 0 && (
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => {
                        const idx = slideTemplates.findIndex((t) => t.id === 'executive-navy')
                        if (idx >= 0) onUpdateSlide(template(idx, activeSlide?.title || 'Presentation'))
                      }}
                    >
                      <FileText size={14} className="text-muted-foreground" />
                      <span>Template: Executive Navy</span>
                    </DropdownMenuItem>
                  )}
                  {onApplyPreset &&
                    (
                      [
                        ['cards3', 'Template: 3-Card Icon Grid'],
                        ['layers', 'Template: Architecture Stack'],
                        ['steps5', 'Template: 5-Step Process Flow'],
                        ['thankyou', 'Template: Thank You Slide']
                      ] as const
                    ).map(([kind, label]) => (
                      <DropdownMenuItem
                        key={kind}
                        className="cursor-pointer"
                        onClick={() => onApplyPreset(kind)}
                      >
                        <FileText size={14} className="text-muted-foreground" />
                        <span>{label}</span>
                      </DropdownMenuItem>
                    ))}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="nv-tabs" role="tablist" aria-label="Presentation ribbon">
          {ribbonTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className="vault-pptx-ribbon-tab"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {tools}
        <span className="vault-pptx-ribbon-meta">
          Slide {activeIndex + 1} of {deck.slides.length}
        </span>
      </div>

      <div
        className="vault-pptx-ribbon-panel"
        role="toolbar"
        aria-label={`${ribbonTabs.find((t) => t.id === tab)?.label ?? 'Slide'} tools`}
        {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
      >
        {tab === 'home' && (
          <>
            {!readOnly && (
              <>
                <div className="vault-pptx-ribbon-group">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo"
                    disabled={!canUndo}
                    onClick={onUndo}
                  >
                    <Undo2 size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Redo (Ctrl+Y)"
                    aria-label="Redo"
                    disabled={!canRedo}
                    onClick={onRedo}
                  >
                    <Redo2 size={14} />
                  </Button>
                </div>

                <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

                <div className="vault-pptx-ribbon-group">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1 px-2.5 text-xs"
                        />
                      }
                    >
                      <Plus size={13} aria-hidden="true" />
                      New slide
                      <ChevronDown size={12} aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={onBlank}>Blank</DropdownMenuItem>
                      {(Object.keys(slideLayoutLabels) as SlideLayout[]).map((layoutKey) => (
                        <DropdownMenuItem key={layoutKey} onClick={() => onAddSlide(layoutKey)}>
                          {slideLayoutLabels[layoutKey]}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                        />
                      }
                    >
                      <LayoutTemplate size={13} aria-hidden="true" />
                      {activeSlide?.freeform
                        ? 'Freeform'
                        : activeSlide
                          ? slideLayoutLabels[activeSlide.layout]
                          : 'Layout'}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {(Object.keys(slideLayoutLabels) as SlideLayout[]).map((layoutKey) => (
                        <DropdownMenuItem key={layoutKey} onClick={() => onSwitchLayout(layoutKey)}>
                          {slideLayoutLabels[layoutKey]}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title={activeSlide?.hidden ? 'Show slide in slideshow' : 'Hide slide'}
                    aria-label="Hide slide"
                    aria-pressed={!!activeSlide?.hidden}
                    onClick={() => onUpdateSlide({ hidden: !activeSlide?.hidden })}
                  >
                    <EyeOff size={14} />
                  </Button>
                </div>
              </>
            )}

            {!readOnly && activeSlide && !objectPropertiesOpen && (
              <>
                <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
                <div className="vault-pptx-ribbon-group">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 min-w-24 justify-between gap-1 px-2 text-xs"
                          title="Font family"
                        />
                      }
                    >
                      <span className="flex items-center gap-1 truncate">
                        <Type size={12} aria-hidden="true" />
                        {activeSlide.fontFamily || 'Segoe UI'}
                      </span>
                      <ChevronDown size={11} aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {slideFontFamilies.map((font) => (
                        <DropdownMenuItem
                          key={font}
                          style={{ fontFamily: font }}
                          onClick={() => onUpdateSlide({ fontFamily: font })}
                        >
                          {font}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 w-15 justify-between gap-1 px-2 text-xs tabular-nums"
                          title="Font size"
                        />
                      }
                    >
                      <span>
                        {activeSlide.fontSizePt ??
                          (activeSlide.fontSize === 'sm'
                            ? 14
                            : activeSlide.fontSize === 'lg'
                              ? 24
                              : 18)}
                      </span>
                      <ChevronDown size={11} aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-h-60 overflow-y-auto">
                      {slideFontSizes.map((pt) => (
                        <DropdownMenuItem
                          key={pt}
                          onClick={() => onUpdateSlide({ fontSizePt: pt })}
                        >
                          {pt} pt
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
                <div className="vault-pptx-ribbon-group">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Bold"
                    aria-pressed={!!activeSlide.bold}
                    title="Bold"
                    onClick={() => onUpdateSlide({ bold: !activeSlide.bold })}
                  >
                    <Bold size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Italic"
                    aria-pressed={!!activeSlide.italic}
                    title="Italic"
                    onClick={() => onUpdateSlide({ italic: !activeSlide.italic })}
                  >
                    <Italic size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Underline"
                    aria-pressed={!!activeSlide.underline}
                    title="Underline"
                    onClick={() => onUpdateSlide({ underline: !activeSlide.underline })}
                  >
                    <Underline size={14} />
                  </Button>
                  <label
                    className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground"
                    title="Text color"
                  >
                    <input
                      type="color"
                      aria-label="Text color"
                      value={
                        activeSlide.textColor || slideThemes[activeSlide.theme ?? deck.theme].fg
                      }
                      onChange={(e) => onUpdateSlide({ textColor: e.target.value })}
                      className="h-5 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
                    />
                  </label>
                </div>

                <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
                <div className="vault-pptx-ribbon-group">
                  {(
                    [
                      { align: 'left', icon: AlignLeft, label: 'Align left' },
                      { align: 'center', icon: AlignCenter, label: 'Align center' },
                      { align: 'right', icon: AlignRight, label: 'Align right' }
                    ] as const
                  ).map(({ align, icon: Icon, label }) => (
                    <Button
                      key={align}
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={label}
                      aria-pressed={(activeSlide.align ?? 'left') === align}
                      title={label}
                      onClick={() => onUpdateSlide({ align: align as SlideAlign })}
                    >
                      <Icon size={14} />
                    </Button>
                  ))}
                </div>

                {activeSlide.layout !== 'title' &&
                  activeSlide.layout !== 'section' &&
                  activeSlide.layout !== 'table' && (
                    <>
                      <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
                      <div className="vault-pptx-ribbon-group">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => onInsertListItem('bullet')}
                        >
                          <List size={13} aria-hidden="true" />
                          Bullet
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => onInsertListItem('number')}
                        >
                          <ListOrdered size={13} aria-hidden="true" />
                          Numbered
                        </Button>
                      </div>
                    </>
                  )}
              </>
            )}
          </>
        )}

        {tab === 'insert' && !readOnly && (
          <div className="vault-pptx-ribbon-group" role="group" aria-label="Insert elements">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={onText}
            >
              <Type size={13} />
              Text box
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={onImage}
            >
              <ImagePlus size={13} aria-hidden="true" />
              Image
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => onSwitchLayout('table')}
            >
              <Table2 size={13} aria-hidden="true" />
              Table
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 px-2.5 text-xs"
                  />
                }
              >
                <BarChart3 size={13} aria-hidden="true" />
                Chart
                <ChevronDown size={11} aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(Object.keys(slideChartTypeLabels) as SlideChartType[]).map((chartType) => (
                  <DropdownMenuItem
                    key={chartType}
                    onClick={() =>
                      onUpdateSlide({
                        layout: 'chart',
                        chart: activeSlide?.chart
                          ? { ...activeSlide.chart, type: chartType }
                          : defaultChartData(chartType)
                      })
                    }
                  >
                    {slideChartTypeLabels[chartType]} Chart
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 px-2.5 text-xs"
                  />
                }
              >
                <Shapes size={13} aria-hidden="true" />
                Shape
                <ChevronDown size={11} aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(Object.keys(slideShapeLabels) as SlideShapeKind[]).map((kind) => (
                  <DropdownMenuItem key={kind} onClick={() => onShape(kind)}>
                    {slideShapeLabels[kind]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => onSwitchLayout('media')}
            >
              <Film size={13} aria-hidden="true" />
              Media
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              aria-pressed={inspector === 'Objects'}
              onClick={() => onInspector('Objects')}
            >
              <Blocks size={13} />
              More objects
            </Button>

            {activeSlide?.layout === 'image' && (
              <>
                <span
                  className="vault-pptx-ribbon-sep"
                  role="separator"
                  aria-orientation="vertical"
                />
                {activeSlide.imageUrl && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      aria-pressed={activeSlide.imageSizing === 'cover'}
                      onClick={() =>
                        onUpdateSlide({
                          imageSizing: activeSlide.imageSizing === 'cover' ? 'contain' : 'cover'
                        })
                      }
                    >
                      {activeSlide.imageSizing === 'cover' ? 'Cover' : 'Contain'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      aria-pressed={Boolean(activeSlide.imageRounding)}
                      onClick={() => onUpdateSlide({ imageRounding: !activeSlide.imageRounding })}
                    >
                      Round
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Flip horizontal"
                      aria-label="Flip image horizontally"
                      aria-pressed={Boolean(activeSlide.imageFlipH)}
                      onClick={() => onUpdateSlide({ imageFlipH: !activeSlide.imageFlipH })}
                    >
                      <FlipHorizontal2 size={13} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Flip vertical"
                      aria-label="Flip image vertically"
                      aria-pressed={Boolean(activeSlide.imageFlipV)}
                      onClick={() => onUpdateSlide({ imageFlipV: !activeSlide.imageFlipV })}
                    >
                      <FlipVertical2 size={13} />
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-destructive"
                  onClick={() => onUpdateSlide({ imageUrl: undefined, layout: 'content' })}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Remove image layout
                </Button>
              </>
            )}

            {activeSlide?.layout === 'table' && (
              <>
                <span
                  className="vault-pptx-ribbon-sep"
                  role="separator"
                  aria-orientation="vertical"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => onTableAction('add-row')}
                >
                  + Row
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => onTableAction('remove-row')}
                >
                  - Row
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => onTableAction('add-col')}
                >
                  + Col
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => onTableAction('remove-col')}
                >
                  - Col
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-destructive"
                  onClick={() => onUpdateSlide({ tableData: undefined, layout: 'content' })}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Remove Table
                </Button>
              </>
            )}

            {activeSlide?.layout === 'chart' && (
              <>
                <span
                  className="vault-pptx-ribbon-sep"
                  role="separator"
                  aria-orientation="vertical"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-destructive"
                  onClick={() => onUpdateSlide({ chart: undefined, layout: 'content' })}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Remove Chart
                </Button>
              </>
            )}

            {activeSlide?.layout === 'media' && (
              <>
                <span
                  className="vault-pptx-ribbon-sep"
                  role="separator"
                  aria-orientation="vertical"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-destructive"
                  onClick={() => onUpdateSlide({ media: undefined, layout: 'content' })}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Remove Media
                </Button>
              </>
            )}

            {(activeSlide?.shapes?.length ?? 0) > 0 && (
              <>
                <span
                  className="vault-pptx-ribbon-sep"
                  role="separator"
                  aria-orientation="vertical"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-destructive"
                  onClick={() =>
                    onUpdateSlide({
                      shapes: undefined,
                      layout: activeSlide?.layout === 'shapes' ? 'content' : activeSlide?.layout
                    })
                  }
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Clear Shapes
                </Button>
              </>
            )}
          </div>
        )}

        {tab === 'design' && (
          <>
            <div
              className="vault-pptx-theme-strip"
              title="Slide themes"
              role="group"
              aria-label="Slide themes"
            >
              {(Object.keys(slideThemes) as SlideTheme[]).map((key) => {
                const theme = slideThemes[key]
                const activeTheme = activeSlide?.theme ?? deck.theme
                const selected = activeTheme === key
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={readOnly}
                    aria-pressed={selected}
                    className="vault-pptx-theme-swatch"
                    style={{
                      background: theme.bg,
                      color: theme.fg,
                      borderColor: selected ? theme.accent : theme.border
                    }}
                    onClick={() => onUpdateSlide({ theme: key, bgColor: undefined })}
                  >
                    <span
                      className="vault-pptx-theme-dot"
                      style={{ background: theme.accent }}
                      aria-hidden="true"
                    />
                    <span>{theme.label}</span>
                  </button>
                )
              })}
            </div>

            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

            {!readOnly && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                aria-pressed={inspector === 'Design'}
                onClick={() => onInspector('Design')}
              >
                <Palette size={13} />
                Customize design
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={showNumbers}
              onClick={() => onUpdateDeck({ showSlideNumbers: !showNumbers })}
            >
              <Hash size={13} aria-hidden="true" />
              Slide #
            </Button>
          </>
        )}

        {tab === 'view' && (
          <div className="vault-pptx-ribbon-group">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              aria-pressed={!gridView}
              onClick={() => {
                if (gridView) onToggleGrid()
              }}
            >
              Normal View
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              aria-pressed={gridView}
              onClick={() => {
                if (!gridView) onToggleGrid()
              }}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              Slide Sorter
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              aria-pressed={showNotes}
              onClick={onToggleNotes}
            >
              <StickyNote size={13} aria-hidden="true" />
              Speaker Notes
            </Button>

            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

            {[0.75, 1, 1.25].map((scale) => (
              <Button
                key={scale}
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                aria-pressed={canvasZoom === scale}
                onClick={() => onCanvasZoomChange(scale)}
              >
                {Math.round(scale * 100)}%
              </Button>
            ))}

            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={onStartPresent}
            >
              <Play size={13} aria-hidden="true" />
              From Beginning
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
