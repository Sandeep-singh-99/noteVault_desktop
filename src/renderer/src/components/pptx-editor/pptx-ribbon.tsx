import { useRef, useState, type JSX } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BarChart3,
  Bold,
  ChevronDown,
  Copy,
  EyeOff,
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
  Redo2,
  RotateCcw,
  Shapes,
  Sparkles,
  StickyNote,
  Table2,
  Trash2,
  Type,
  Underline,
  Undo2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  createShape,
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
  type SlideTheme,
  type SlideTransition
} from './pptx-deck'

type RibbonTab = 'home' | 'insert' | 'design' | 'view'

interface PptxRibbonProps {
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
  onSwitchLayout: (layout: SlideLayout) => void
  onDuplicateSlide: (index: number) => void
  onDeleteSlide: (index: number) => void
  onUpdateSlide: (patch: Partial<PptxSlide>) => void
  onUpdateDeck: (patch: Partial<PptxDeck>) => void
  onInsertListItem: (kind: 'bullet' | 'number') => void
  onTableAction: (action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col') => void
  onStartPresent: (fromStart: boolean) => void
}

const ribbonTabs: { id: RibbonTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'design', label: 'Design' },
  { id: 'view', label: 'View' }
]

const transitionLabels: Record<SlideTransition, string> = {
  none: 'None',
  fade: 'Fade',
  slide: 'Slide'
}

export function PptxRibbon({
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
  onSwitchLayout,
  onDuplicateSlide,
  onDeleteSlide,
  onUpdateSlide,
  onUpdateDeck,
  onInsertListItem,
  onTableAction,
  onStartPresent
}: PptxRibbonProps): JSX.Element {
  const [tab, setTab] = useState<RibbonTab>('home')
  const imageFileInput = useRef<HTMLInputElement>(null)
  const showNumbers = deck.showSlideNumbers ?? true
  const transition = deck.transition ?? 'fade'

  function handleImagePicked(file: File | undefined): void {
    if (!file || readOnly) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSlide({ layout: 'image', imageUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="vault-pptx-ribbon-shell">
      <div className="vault-pptx-ribbon-tabs" role="tablist" aria-label="Presentation ribbon">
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
                      {activeSlide ? slideLayoutLabels[activeSlide.layout] : 'Layout'}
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
                    title="Duplicate slide"
                    aria-label="Duplicate slide"
                    onClick={() => onDuplicateSlide(activeIndex)}
                  >
                    <Copy size={14} />
                  </Button>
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
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Delete slide"
                    aria-label="Delete slide"
                    disabled={deck.slides.length <= 1}
                    onClick={() => onDeleteSlide(activeIndex)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </>
            )}

            {!readOnly && activeSlide && (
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
                  <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground" title="Text color">
                    <input
                      type="color"
                      aria-label="Text color"
                      value={activeSlide.textColor || slideThemes[activeSlide.theme ?? deck.theme].fg}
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
            <input
              ref={imageFileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => handleImagePicked(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => imageFileInput.current?.click()}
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
                  <DropdownMenuItem
                    key={kind}
                    onClick={() => {
                      const existing = activeSlide?.shapes ?? []
                      onUpdateSlide({
                        shapes: [...existing, createShape(kind, existing.length)]
                      })
                    }}
                  >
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
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => onSwitchLayout('two-column')}
            >
              <LayoutTemplate size={13} aria-hidden="true" />
              Two Columns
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
                  Remove Image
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
            <div className="vault-pptx-theme-strip" role="group" aria-label="Slide themes">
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

            {!readOnly && activeSlide && (
              <div className="vault-pptx-ribbon-group">
                <label className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
                  <span>Slide bg</span>
                  <input
                    type="color"
                    aria-label="Slide background color"
                    value={activeSlide.bgColor || slideThemes[activeSlide.theme ?? deck.theme].bg}
                    onChange={(e) => onUpdateSlide({ bgColor: e.target.value })}
                    className="h-6 w-7 cursor-pointer rounded border border-border bg-transparent p-0"
                  />
                </label>
                {activeSlide.bgColor && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Reset slide background"
                    aria-label="Reset slide background"
                    onClick={() => onUpdateSlide({ bgColor: undefined })}
                  >
                    <RotateCcw size={13} />
                  </Button>
                )}
              </div>
            )}

            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 px-2 text-xs"
                  />
                }
              >
                <Sparkles size={13} aria-hidden="true" />
                Transition: {transitionLabels[transition]}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(Object.keys(transitionLabels) as SlideTransition[]).map((key) => (
                  <DropdownMenuItem key={key} onClick={() => onUpdateDeck({ transition: key })}>
                    {transitionLabels[key]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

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

            {!readOnly && (
              <input
                type="text"
                aria-label="Slide footer text"
                placeholder="Footer text…"
                value={deck.footerText ?? ''}
                onChange={(e) => onUpdateDeck({ footerText: e.target.value })}
                className="h-7 w-36 rounded-md border border-border bg-background px-2 text-xs"
              />
            )}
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
              onClick={() => onStartPresent(true)}
            >
              <Play size={13} aria-hidden="true" />
              From Beginning
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => onStartPresent(false)}
            >
              <Play size={13} aria-hidden="true" />
              From Current Slide
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
