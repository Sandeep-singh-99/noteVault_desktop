import { useState, type JSX } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownZA,
  ArrowUpAZ,
  BarChart3,
  Bold,
  Check,
  ChevronDown,
  Columns3,
  Combine,
  CopyPlus,
  DollarSign,
  Download,
  Eraser,
  FileSpreadsheet,
  Filter,
  FolderTree,
  Grid2x2,
  Grid3x3,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  Lock,
  MessageSquarePlus,
  MinusSquare,
  Paintbrush,
  PanelLeft,
  PanelTop,
  Percent,
  PlusSquare,
  Printer,
  Redo2,
  Replace,
  Rows3,
  Search,
  Settings2,
  ShieldCheck,
  Sigma,
  Sparkles,
  SplitSquareVertical,
  Strikethrough,
  Table2,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlock,
  Upload,
  WrapText
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { HintTooltip } from '@/components/ui/tooltip'
import type { XlsxDialogType } from './xlsx-dialogs'
import type {
  BorderStyle,
  CellAlign,
  CellFormat,
  CellNumFmt,
  SheetTemplateKey
} from './xlsx-workbook'

export type FormulaPreset =
  | 'SUM'
  | 'AVERAGE'
  | 'MIN'
  | 'MAX'
  | 'COUNT'
  | 'SUMIF'
  | 'COUNTIF'
  | 'VLOOKUP'
  | 'XLOOKUP'
  | 'IF'
  | 'IFERROR'
  | 'ROUND'
  | 'UPPER'
  | 'LOWER'
  | 'LEN'
  | 'CONCAT'
  | 'TEXTJOIN'
  | 'TODAY'
  | 'ABS'

export type FreezeMode = 'top-row' | 'first-col' | 'selection' | 'unfreeze'
export type BorderPreset = 'all' | 'outer' | 'bottom' | 'top' | 'none'

interface XlsxRibbonProps {
  readOnly?: boolean
  canUndo: boolean
  canRedo: boolean
  isFrozen: boolean
  isSplit: boolean
  isAutoFiltered: boolean
  isProtected: boolean
  isMerged: boolean
  isFormatPainterActive: boolean
  zoomScale: number
  findQuery: string
  activeFormat: CellFormat
  onUndo: () => void
  onRedo: () => void
  onToggleFormatPainter: () => void
  onFormatChange: (patch: Partial<CellFormat>) => void
  onApplyBorder: (preset: BorderPreset, style?: BorderStyle) => void
  onClearFormat: () => void
  onInsertFormula: (formulaName: FormulaPreset) => void
  onSortColumn: (dir: 'asc' | 'desc') => void
  onFreezeMode: (mode: FreezeMode) => void
  onToggleSplit: () => void
  onToggleAutoFilter: () => void
  onToggleMerge: () => void
  onZoomChange: (zoom: number) => void
  onFindChange: (query: string) => void
  onAddRow: () => void
  onInsertRow: () => void
  onDeleteRow: () => void
  onDuplicateRow: () => void
  onAddCol: () => void
  onInsertCol: () => void
  onDeleteCol: () => void
  onGroupRow: (delta: 1 | -1) => void
  onGroupCol: (delta: 1 | -1) => void
  onInsertImage: () => void
  onOpenDialog: (dialog: XlsxDialogType) => void
  onImportXlsx: (streaming?: boolean) => void
  onExportXlsx: (streaming?: boolean) => void
  onImportCsv: () => void
  onExportCsv: () => void
  onRemoveDuplicates: () => void
  onTextToColumns: () => void
  onCopyMarkdown: () => void
  onPasteMarkdown: () => void
  onInsertTemplate: (key: SheetTemplateKey) => void
  onPrintSheet: () => void
}

type XlsxRibbonTab = 'home' | 'insert' | 'data' | 'view'

const ribbonTabs: { id: XlsxRibbonTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'data', label: 'Formulas & Data' },
  { id: 'view', label: 'View' }
]

export function XlsxRibbon({
  readOnly,
  canUndo,
  canRedo,
  isFrozen,
  isSplit,
  isAutoFiltered,
  isProtected,
  isMerged,
  isFormatPainterActive,
  zoomScale,
  findQuery,
  activeFormat,
  onUndo,
  onRedo,
  onToggleFormatPainter,
  onFormatChange,
  onApplyBorder,
  onClearFormat,
  onInsertFormula,
  onSortColumn,
  onFreezeMode,
  onToggleSplit,
  onToggleAutoFilter,
  onToggleMerge,
  onZoomChange,
  onFindChange,
  onAddRow,
  onInsertRow,
  onDeleteRow,
  onDuplicateRow,
  onAddCol,
  onInsertCol,
  onDeleteCol,
  onGroupRow,
  onGroupCol,
  onInsertImage,
  onOpenDialog,
  onImportXlsx,
  onExportXlsx,
  onImportCsv,
  onExportCsv,
  onRemoveDuplicates,
  onTextToColumns,
  onCopyMarkdown,
  onPasteMarkdown,
  onInsertTemplate,
  onPrintSheet
}: XlsxRibbonProps): JSX.Element {
  const [tab, setTab] = useState<XlsxRibbonTab>(readOnly ? 'view' : 'home')

  return (
    <div className="vault-pptx-ribbon-shell">
      <div className="vault-pptx-ribbon-tabs">
        {/* File I/O & Streaming */}
        <div className="vault-pptx-ribbon-group pb-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1.5 px-2.5 text-xs font-medium data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground"
              />
            }
          >
            <FileSpreadsheet size={13} aria-hidden="true" />
            <span>File</span>
            <ChevronDown size={11} className="opacity-65" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64 p-1.5">
            {!readOnly && (
              <>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Import
                  </DropdownMenuLabel>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => onImportXlsx(false)}>
                    <Upload size={14} className="text-muted-foreground" />
                    <span>Import Workbook</span>
                    <DropdownMenuShortcut>.xlsx</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => onImportXlsx(true)}>
                    <Layers size={14} className="text-muted-foreground" />
                    <span>Import Large Workbook</span>
                    <DropdownMenuShortcut>Stream</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={onImportCsv}>
                    <Upload size={14} className="text-muted-foreground" />
                    <span>Import Comma-Separated</span>
                    <DropdownMenuShortcut>.csv</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                Export
              </DropdownMenuLabel>
              <DropdownMenuItem className="cursor-pointer" onClick={() => onExportXlsx(false)}>
                <Download size={14} className="text-muted-foreground" />
                <span>Export Workbook</span>
                <DropdownMenuShortcut>.xlsx</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => onExportXlsx(true)}>
                <Layers size={14} className="text-muted-foreground" />
                <span>Export Large Workbook</span>
                <DropdownMenuShortcut>Stream</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={onExportCsv}>
                <Download size={14} className="text-muted-foreground" />
                <span>Export Active Sheet</span>
                <DropdownMenuShortcut>.csv</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={onCopyMarkdown}>
                <Table2 size={14} className="text-muted-foreground" />
                <span>Copy Selection as Markdown</span>
              </DropdownMenuItem>
              {!readOnly && (
                <DropdownMenuItem className="cursor-pointer" onClick={onPasteMarkdown}>
                  <Table2 size={14} className="text-muted-foreground" />
                  <span>Paste Markdown Table</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="cursor-pointer" onClick={onPrintSheet}>
                <Printer size={14} className="text-muted-foreground" />
                <span>Print / Save PDF…</span>
                <DropdownMenuShortcut>Ctrl+P</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            {!readOnly && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer">
                    <FileSpreadsheet size={14} className="text-muted-foreground" />
                    <span>New Sheet from Template</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-48 p-1.5">
                    {(
                      [
                        ['budget', 'Budget Tracker'],
                        ['habit', 'Habit Tracker'],
                        ['invoice', 'Invoice'],
                        ['timeline', 'Project Timeline']
                      ] as const
                    ).map(([key, label]) => (
                      <DropdownMenuItem
                        key={key}
                        className="cursor-pointer"
                        onClick={() => onInsertTemplate(key)}
                      >
                        <span>{label}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </>
            )}
            {!readOnly && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Document Setup
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onOpenDialog('workbook-props')}
                  >
                    <Settings2 size={14} className="text-muted-foreground" />
                    <span>Workbook Properties & Views</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onOpenDialog('page-setup')}
                  >
                    <Printer size={14} className="text-muted-foreground" />
                    <span>Page Setup & Headers</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        </div>

        <div className="nv-tabs" role="tablist" aria-label="Spreadsheet ribbon">
          {ribbonTabs
            .filter((item) => !readOnly || item.id === 'view')
            .map((item) => (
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

        {/* Search & Zoom */}
        <div className="vault-pptx-ribbon-group ml-auto pb-1">
          <select
            aria-label="Zoom scale"
            value={zoomScale}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="h-7 rounded border border-border bg-transparent px-1 text-xs"
          >
            {[75, 90, 100, 115, 125, 150].map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>
          <div className="vault-xlsx-find">
            <Search size={12} aria-hidden="true" />
            <input
              type="search"
              aria-label="Find in sheet"
              placeholder="Find…"
              value={findQuery}
              onChange={(e) => onFindChange(e.target.value)}
            />
          </div>
          {!readOnly && (
            <HintTooltip label="Find & Replace (Ctrl+H)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Find and Replace"
                onClick={() => onOpenDialog('find-replace')}
              >
                <Replace size={14} />
              </Button>
            </HintTooltip>
          )}
        </div>
      </div>

      <div
        className="vault-pptx-ribbon-panel"
        role="toolbar"
        aria-label={`${ribbonTabs.find((t) => t.id === tab)?.label ?? 'Spreadsheet'} tools`}
      >
        {!readOnly && tab === 'home' && (
          <>

          {/* History */}
          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Undo (Ctrl+Z)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Undo"
                disabled={!canUndo}
                onClick={onUndo}
              >
                <Undo2 size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Redo (Ctrl+Y)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Redo"
                disabled={!canRedo}
                onClick={onRedo}
              >
                <Redo2 size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Format Painter (copy cell style)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Format Painter"
                aria-pressed={isFormatPainterActive}
                onClick={onToggleFormatPainter}
              >
                <Paintbrush size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          {/* Font & Text Styles */}
          <div className="vault-pptx-ribbon-group">
            <select
              aria-label="Font family"
              value={activeFormat.fontName || 'Segoe UI'}
              onChange={(e) => onFormatChange({ fontName: e.target.value })}
              className="h-7 rounded border border-border bg-transparent px-1.5 text-xs"
            >
              <option value="Segoe UI">Segoe UI</option>
              <option value="Calibri">Calibri</option>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Consolas">Consolas</option>
            </select>
            <select
              aria-label="Font size"
              value={activeFormat.fontSize || 11}
              onChange={(e) => onFormatChange({ fontSize: Number(e.target.value) })}
              className="h-7 w-13 rounded border border-border bg-transparent px-1 text-xs"
            >
              {[9, 10, 11, 12, 14, 16, 18, 24].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
            <HintTooltip label="Bold">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Bold"
                aria-pressed={!!activeFormat.bold}
                onClick={() => onFormatChange({ bold: !activeFormat.bold })}
              >
                <Bold size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Italic">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Italic"
                aria-pressed={!!activeFormat.italic}
                onClick={() => onFormatChange({ italic: !activeFormat.italic })}
              >
                <Italic size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Underline">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Underline"
                aria-pressed={!!activeFormat.underline}
                onClick={() => onFormatChange({ underline: !activeFormat.underline })}
              >
                <Underline size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Strikethrough">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Strikethrough"
                aria-pressed={!!activeFormat.strike}
                onClick={() => onFormatChange({ strike: !activeFormat.strike })}
              >
                <Strikethrough size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          {/* Alignment & Wrap */}
          <div className="vault-pptx-ribbon-group">
            {(
              [
                { align: 'left', icon: AlignLeft, label: 'Align left' },
                { align: 'center', icon: AlignCenter, label: 'Align center' },
                { align: 'right', icon: AlignRight, label: 'Align right' }
              ] as const
            ).map(({ align, icon: Icon, label }) => (
              <HintTooltip key={align} label={label}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={label}
                  aria-pressed={(activeFormat.align ?? 'left') === align}
                  onClick={() => onFormatChange({ align: align as CellAlign })}
                >
                  <Icon size={14} />
                </Button>
              </HintTooltip>
            ))}
            <HintTooltip label="Wrap text">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Wrap text"
                aria-pressed={!!activeFormat.wrapText}
                onClick={() => onFormatChange({ wrapText: !activeFormat.wrapText })}
              >
                <WrapText size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label={isMerged ? 'Unmerge cells' : 'Merge selected cells'}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Merge cells"
                aria-pressed={isMerged}
                onClick={onToggleMerge}
              >
                <Combine size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          {/* Number Formats */}
          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Currency ($)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Currency format"
                aria-pressed={activeFormat.numFmt === 'currency'}
                onClick={() =>
                  onFormatChange({
                    numFmt: (activeFormat.numFmt === 'currency' ? 'general' : 'currency') as CellNumFmt
                  })
                }
              >
                <DollarSign size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Percent (%)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Percent format"
                aria-pressed={activeFormat.numFmt === 'percent'}
                onClick={() =>
                  onFormatChange({
                    numFmt: (activeFormat.numFmt === 'percent' ? 'general' : 'percent') as CellNumFmt
                  })
                }
              >
                <Percent size={14} />
              </Button>
            </HintTooltip>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 cursor-pointer gap-1 px-2 text-xs font-medium data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground"
                  />
                }
              >
                <span>Fmt</span>
                <ChevronDown size={11} className="opacity-65" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Numeric
                  </DropdownMenuLabel>
                  {(
                    [
                      ['general', 'General', 'Auto'],
                      ['number', 'Number', '1,234.00'],
                      ['currency', 'Currency', '$1,234.00'],
                      ['percent', 'Percent', '12.00%'],
                      ['fraction', 'Fraction', '# ?/?'],
                      ['scientific', 'Scientific', '1.23E+03']
                    ] as const
                  ).map(([fmt, label, sample]) => {
                    const active = (activeFormat.numFmt ?? 'general') === fmt
                    return (
                      <DropdownMenuItem
                        key={fmt}
                        className="cursor-pointer"
                        onClick={() => onFormatChange({ numFmt: fmt })}
                      >
                        <Check size={13} className={active ? 'opacity-100' : 'opacity-0'} />
                        <span>{label}</span>
                        <DropdownMenuShortcut>{sample}</DropdownMenuShortcut>
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Date & Text
                  </DropdownMenuLabel>
                  {(
                    [
                      ['date', 'Date', 'YYYY-MM-DD'],
                      ['time', 'Time', 'HH:MM:SS'],
                      ['text', 'Plain Text', '@']
                    ] as const
                  ).map(([fmt, label, sample]) => {
                    const active = activeFormat.numFmt === fmt
                    return (
                      <DropdownMenuItem
                        key={fmt}
                        className="cursor-pointer"
                        onClick={() => onFormatChange({ numFmt: fmt })}
                      >
                        <Check size={13} className={active ? 'opacity-100' : 'opacity-0'} />
                        <span>{label}</span>
                        <DropdownMenuShortcut>{sample}</DropdownMenuShortcut>
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          {/* Fill, Text Color, Borders */}
          <div className="vault-pptx-ribbon-group">
            <label className="flex items-center gap-1 px-1 text-xs text-muted-foreground" title="Fill color">
              <span>Fill</span>
              <input
                type="color"
                aria-label="Cell fill color"
                value={activeFormat.bg || '#ffffff'}
                onChange={(e) => onFormatChange({ bg: e.target.value, fillPattern: 'solid' })}
                className="h-6 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </label>
            <label className="flex items-center gap-1 px-1 text-xs text-muted-foreground" title="Text color">
              <span>Text</span>
              <input
                type="color"
                aria-label="Cell text color"
                value={activeFormat.color || '#2d2830'}
                onChange={(e) => onFormatChange({ color: e.target.value })}
                className="h-6 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Borders"
                    aria-label="Borders"
                    className="cursor-pointer data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground"
                  />
                }
              >
                <Grid3x3 size={14} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Borders
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onApplyBorder('all', 'thin')}
                  >
                    <Grid3x3 size={14} className="text-muted-foreground" />
                    <span>All Borders</span>
                    <DropdownMenuShortcut>Thin</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onApplyBorder('outer', 'medium')}
                  >
                    <Grid2x2 size={14} className="text-muted-foreground" />
                    <span>Outer Box</span>
                    <DropdownMenuShortcut>Medium</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onApplyBorder('bottom', 'double')}
                  >
                    <PanelTop size={14} className="rotate-180 text-muted-foreground" />
                    <span>Bottom Border</span>
                    <DropdownMenuShortcut>Double</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => onApplyBorder('top', 'thin')}
                  >
                    <PanelTop size={14} className="text-muted-foreground" />
                    <span>Top Border</span>
                    <DropdownMenuShortcut>Thin</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onClick={() => onApplyBorder('none')}>
                  <Eraser size={14} className="text-muted-foreground" />
                  <span>No Borders</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <HintTooltip label="Clear cell formatting">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Clear cell formatting"
                onClick={onClearFormat}
              >
                <Eraser size={14} />
              </Button>
            </HintTooltip>
          </div>
        </>
        )}

        {!readOnly && tab === 'data' && (
          <>
          {/* Formulas, Sort, Filter, Data Tools */}
          <div className="vault-pptx-ribbon-group">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 cursor-pointer gap-1 px-2 text-xs font-medium data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground"
                  />
                }
              >
                <Sigma size={13} aria-hidden="true" />
                <span>fx</span>
                <ChevronDown size={11} className="opacity-65" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Aggregation & Lookup
                  </DropdownMenuLabel>
                  {(['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'SUMIF', 'COUNTIF', 'VLOOKUP', 'XLOOKUP'] as const).map((fn) => (
                    <DropdownMenuItem
                      key={fn}
                      className="cursor-pointer"
                      onClick={() => onInsertFormula(fn)}
                    >
                      <Sigma size={13} className="text-muted-foreground" />
                      <span>={fn}(...)</span>
                      <DropdownMenuShortcut>range</DropdownMenuShortcut>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Logic, Date & Math
                  </DropdownMenuLabel>
                  {(['IF', 'IFERROR', 'ROUND', 'ABS', 'TODAY'] as const).map((fn) => (
                    <DropdownMenuItem
                      key={fn}
                      className="cursor-pointer"
                      onClick={() => onInsertFormula(fn)}
                    >
                      <Sigma size={13} className="text-muted-foreground" />
                      <span>={fn}(...)</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Text
                  </DropdownMenuLabel>
                  {(['UPPER', 'LOWER', 'LEN', 'CONCAT', 'TEXTJOIN'] as const).map((fn) => (
                    <DropdownMenuItem
                      key={fn}
                      className="cursor-pointer"
                      onClick={() => onInsertFormula(fn)}
                    >
                      <Type size={13} className="text-muted-foreground" />
                      <span>={fn}(...)</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <HintTooltip label="Sort column A to Z">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Sort ascending"
                onClick={() => onSortColumn('asc')}
              >
                <ArrowUpAZ size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Sort column Z to A">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Sort descending"
                onClick={() => onSortColumn('desc')}
              >
                <ArrowDownZA size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Toggle AutoFilter">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="AutoFilter"
                aria-pressed={isAutoFiltered}
                onClick={onToggleAutoFilter}
              >
                <Filter size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onRemoveDuplicates}>
              <Eraser size={13} /> Dedup
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onTextToColumns}>
              <Columns3 size={13} /> Split Cols
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('data-validation')}>
              <ShieldCheck size={13} /> Validation
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('conditional-formatting')}>
              <Sparkles size={13} /> Rules
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('defined-names')}>
              <Grid2x2 size={13} /> Names
            </Button>
          </div>
          </>
        )}

        {!readOnly && tab === 'insert' && (
          <>
          <div className="vault-pptx-ribbon-group">
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('table')}>
              <Table2 size={13} /> Table
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('chart')}>
              <BarChart3 size={13} /> Chart
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('pivot')}>
              <Grid3x3 size={13} /> Pivot
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('hyperlink')}>
              <Link2 size={13} /> Link
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('comment')}>
              <MessageSquarePlus size={13} /> Comment
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('rich-text')}>
              <Type size={13} /> Rich Text
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={onInsertImage}>
              <ImagePlus size={13} /> Image
            </Button>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            {/* Rows & Columns Structure */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 cursor-pointer gap-1.5 px-2 text-xs font-medium data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground"
                  />
                }
              >
                <Rows3 size={13} aria-hidden="true" />
                <span>Cells</span>
                <ChevronDown size={11} className="opacity-65" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Rows
                  </DropdownMenuLabel>
                  <DropdownMenuItem className="cursor-pointer" onClick={onInsertRow}>
                    <PlusSquare size={14} className="text-muted-foreground" />
                    <span>Insert Row Above</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={onDuplicateRow}>
                    <CopyPlus size={14} className="text-muted-foreground" />
                    <span>Duplicate Selected Row</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={onDeleteRow}
                  >
                    <Trash2 size={14} />
                    <span>Delete Selected Row</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={onAddRow}>
                    <Rows3 size={14} className="text-muted-foreground" />
                    <span>Append Rows</span>
                    <DropdownMenuShortcut>+5</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider">
                    Columns
                  </DropdownMenuLabel>
                  <DropdownMenuItem className="cursor-pointer" onClick={onInsertCol}>
                    <PlusSquare size={14} className="text-muted-foreground" />
                    <span>Insert Column Left</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={onDeleteCol}
                  >
                    <Trash2 size={14} />
                    <span>Delete Selected Column</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={onAddCol}>
                    <Columns3 size={14} className="text-muted-foreground" />
                    <span>Append Columns</span>
                    <DropdownMenuShortcut>+2</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer">
                    <FolderTree size={14} className="text-muted-foreground" />
                    <span>Outline Grouping</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-48 p-1.5">
                    <DropdownMenuItem className="cursor-pointer" onClick={() => onGroupRow(1)}>
                      <PlusSquare size={14} className="text-muted-foreground" />
                      <span>Group Row</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => onGroupRow(-1)}>
                      <MinusSquare size={14} className="text-muted-foreground" />
                      <span>Ungroup Row</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="cursor-pointer" onClick={() => onGroupCol(1)}>
                      <PlusSquare size={14} className="text-muted-foreground" />
                      <span>Group Column</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => onGroupCol(-1)}>
                      <MinusSquare size={14} className="text-muted-foreground" />
                      <span>Ungroup Column</span>
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          </>
        )}

        {tab === 'view' && (
          <div className="vault-pptx-ribbon-group">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={isFrozen}
              onClick={() => onFreezeMode(isFrozen ? 'unfreeze' : 'top-row')}
            >
              <PanelTop size={13} /> {isFrozen ? 'Unfreeze' : 'Freeze Top Row'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => onFreezeMode('first-col')}
            >
              <PanelLeft size={13} /> Freeze First Col
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={isSplit}
              onClick={onToggleSplit}
            >
              <SplitSquareVertical size={13} /> Split
            </Button>
            {!readOnly && (
              <>
                <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
                <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('sheet-props')}>
                  <Settings2 size={13} /> Sheet Props
                </Button>
                <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('sheet-protection')}>
                  {isProtected ? <Lock size={13} className="text-amber-600" /> : <Unlock size={13} />}
                  {isProtected ? 'Protected' : 'Protect'}
                </Button>
                <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => onOpenDialog('page-setup')}>
                  <Printer size={13} /> Page Setup
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
