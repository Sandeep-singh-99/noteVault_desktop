import type { JSX } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownZA,
  ArrowUpAZ,
  Bold,
  ChevronDown,
  Columns3,
  DollarSign,
  Download,
  Eraser,
  Italic,
  PanelTop,
  Percent,
  Redo2,
  Rows3,
  Search,
  Sigma,
  Undo2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { CellAlign, CellFormat, CellNumFmt } from './xlsx-workbook'

export type FormulaPreset = 'SUM' | 'AVERAGE' | 'MIN' | 'MAX' | 'COUNT' | 'IF' | 'ROUND' | 'UPPER'

interface XlsxRibbonProps {
  readOnly?: boolean
  canUndo: boolean
  canRedo: boolean
  freezeHeader: boolean
  findQuery: string
  activeFormat: CellFormat
  onUndo: () => void
  onRedo: () => void
  onFormatChange: (patch: Partial<CellFormat>) => void
  onClearFormat: () => void
  onInsertFormula: (formulaName: FormulaPreset) => void
  onSortColumn: (dir: 'asc' | 'desc') => void
  onToggleFreeze: () => void
  onFindChange: (query: string) => void
  onExportCsv: () => void
  onAddRow: () => void
  onAddCol: () => void
}

export function XlsxRibbon({
  readOnly,
  canUndo,
  canRedo,
  freezeHeader,
  findQuery,
  activeFormat,
  onUndo,
  onRedo,
  onFormatChange,
  onClearFormat,
  onInsertFormula,
  onSortColumn,
  onToggleFreeze,
  onFindChange,
  onExportCsv,
  onAddRow,
  onAddCol
}: XlsxRibbonProps): JSX.Element {
  return (
    <div className="vault-xlsx-ribbon" role="toolbar" aria-label="Spreadsheet formatting">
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
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Bold"
              aria-label="Bold"
              aria-pressed={!!activeFormat.bold}
              onClick={() => onFormatChange({ bold: !activeFormat.bold })}
            >
              <Bold size={14} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Italic"
              aria-label="Italic"
              aria-pressed={!!activeFormat.italic}
              onClick={() => onFormatChange({ italic: !activeFormat.italic })}
            >
              <Italic size={14} />
            </Button>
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
                title={label}
                aria-label={label}
                aria-pressed={(activeFormat.align ?? 'left') === align}
                onClick={() => onFormatChange({ align: align as CellAlign })}
              >
                <Icon size={14} />
              </Button>
            ))}
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Currency ($)"
              aria-label="Currency format"
              aria-pressed={activeFormat.numFmt === 'currency'}
              onClick={() =>
                onFormatChange({
                  numFmt: (activeFormat.numFmt === 'currency'
                    ? 'general'
                    : 'currency') as CellNumFmt
                })
              }
            >
              <DollarSign size={14} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Percent (%)"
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
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <label
              className="flex items-center gap-1 px-1 text-xs text-muted-foreground"
              title="Fill color"
            >
              <span>Fill</span>
              <input
                type="color"
                aria-label="Cell fill color"
                value={activeFormat.bg || '#ffffff'}
                onChange={(e) => onFormatChange({ bg: e.target.value })}
                className="h-6 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </label>
            <label
              className="flex items-center gap-1 px-1 text-xs text-muted-foreground"
              title="Text color"
            >
              <span>Text</span>
              <input
                type="color"
                aria-label="Cell text color"
                value={activeFormat.color || '#2d2830'}
                onChange={(e) => onFormatChange({ color: e.target.value })}
                className="h-6 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Clear cell formatting"
              aria-label="Clear cell formatting"
              onClick={onClearFormat}
            >
              <Eraser size={14} />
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
                    className="h-7 gap-1 px-2 text-xs"
                  />
                }
              >
                <Sigma size={13} aria-hidden="true" />
                Functions
                <ChevronDown size={11} aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'IF', 'ROUND', 'UPPER'] as const).map(
                  (fn) => (
                    <DropdownMenuItem key={fn} onClick={() => onInsertFormula(fn)}>
                      ={fn}(...)
                    </DropdownMenuItem>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Sort column A to Z"
              aria-label="Sort ascending"
              onClick={() => onSortColumn('asc')}
            >
              <ArrowUpAZ size={14} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Sort column Z to A"
              aria-label="Sort descending"
              onClick={() => onSortColumn('desc')}
            >
              <ArrowDownZA size={14} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              title="Freeze top header row"
              aria-pressed={freezeHeader}
              onClick={onToggleFreeze}
            >
              <PanelTop size={13} aria-hidden="true" />
              Freeze
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={onAddRow}
            >
              <Rows3 size={13} aria-hidden="true" />+ Row
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={onAddCol}
            >
              <Columns3 size={13} aria-hidden="true" />+ Col
            </Button>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
        </>
      )}

      <div className="vault-pptx-ribbon-group ml-auto">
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1 px-2 text-xs"
          title="Download active sheet as CSV"
          onClick={onExportCsv}
        >
          <Download size={13} aria-hidden="true" />
          .csv
        </Button>
      </div>
    </div>
  )
}
