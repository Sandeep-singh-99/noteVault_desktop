import { useState, type JSX } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  buildPivotSummary,
  parseRangeRef,
  type ConditionalFormatting,
  type DataValidation,
  type DefinedName,
  type RichTextRun,
  type SheetChart,
  type SheetTable,
  type WorkbookProperties,
  type WorkbookView,
  type XlsxCell,
  type XlsxSheet,
  type XlsxWorkbook
} from './xlsx-workbook'

export type XlsxDialogType =
  | null
  | 'workbook-props'
  | 'page-setup'
  | 'sheet-props'
  | 'sheet-protection'
  | 'defined-names'
  | 'data-validation'
  | 'conditional-formatting'
  | 'table'
  | 'comment'
  | 'hyperlink'
  | 'rich-text'
  | 'find-replace'
  | 'chart'
  | 'pivot'

interface XlsxDialogsProps {
  dialog: XlsxDialogType
  workbook: XlsxWorkbook
  activeSheet: XlsxSheet
  activeRef: string
  selectionLabel: string
  activeCell?: XlsxCell
  onClose: () => void
  onUpdateWorkbook: (updater: (wb: XlsxWorkbook) => XlsxWorkbook) => void
  onUpdateSheet: (updater: (sheet: XlsxSheet) => XlsxSheet) => void
  onUpdateCell: (ref: string, updater: (prev?: XlsxCell) => XlsxCell | undefined) => void
}

export function XlsxDialogs({
  dialog,
  workbook,
  activeSheet,
  activeRef,
  selectionLabel,
  activeCell,
  onClose,
  onUpdateWorkbook,
  onUpdateSheet,
  onUpdateCell
}: XlsxDialogsProps): JSX.Element {
  if (!dialog) return <></>

  return (
    <Dialog open={!!dialog} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        {dialog === 'workbook-props' && (
          <WorkbookPropsDialog
            workbook={workbook}
            onSave={(properties, views, fullCalcOnLoad) => {
              onUpdateWorkbook((wb) => ({
                ...wb,
                properties,
                views,
                calcProperties: { fullCalcOnLoad }
              }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'page-setup' && (
          <PageSetupDialog
            sheet={activeSheet}
            onSave={(pageSetup, headerFooter) => {
              onUpdateSheet((s) => ({ ...s, pageSetup, headerFooter }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'sheet-props' && (
          <SheetPropsDialog
            sheet={activeSheet}
            onSave={(patch) => {
              onUpdateSheet((s) => ({ ...s, ...patch }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'sheet-protection' && (
          <SheetProtectionDialog
            sheet={activeSheet}
            onSave={(protection) => {
              onUpdateSheet((s) => ({ ...s, protection }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'defined-names' && (
          <DefinedNamesDialog
            definedNames={workbook.definedNames ?? []}
            defaultRange={`${activeSheet.name}!${selectionLabel}`}
            onSave={(definedNames) => {
              onUpdateWorkbook((wb) => ({ ...wb, definedNames }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'data-validation' && (
          <DataValidationDialog
            selectionLabel={selectionLabel}
            initial={activeCell?.dataValidation}
            onSave={(dv) => {
              onUpdateCell(activeRef, (prev) => ({
                ...(prev ?? { v: '' }),
                dataValidation: dv
              }))
              onClose()
            }}
            onClear={() => {
              onUpdateCell(activeRef, (prev) => {
                if (!prev) return undefined
                const next = { ...prev }
                delete next.dataValidation
                return next
              })
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'conditional-formatting' && (
          <ConditionalFormattingDialog
            selectionLabel={selectionLabel}
            items={activeSheet.conditionalFormattings ?? []}
            onSave={(conditionalFormattings) => {
              onUpdateSheet((s) => ({ ...s, conditionalFormattings }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'table' && (
          <TableDialog
            selectionLabel={selectionLabel}
            existingCount={(activeSheet.tables ?? []).length}
            onSave={(table) => {
              onUpdateSheet((s) => ({ ...s, tables: [...(s.tables ?? []), table] }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'comment' && (
          <CommentDialog
            activeRef={activeRef}
            initial={activeCell?.note}
            onSave={(note) => {
              onUpdateCell(activeRef, (prev) => ({
                ...(prev ?? { v: '' }),
                note: note.trim() || undefined
              }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'hyperlink' && (
          <HyperlinkDialog
            activeRef={activeRef}
            initial={activeCell?.hyperlink ?? { text: activeCell?.v ?? '', hyperlink: '' }}
            onSave={(hyperlink) => {
              onUpdateCell(activeRef, (prev) => ({
                ...(prev ?? { v: '' }),
                t: 'hyperlink',
                v: hyperlink.text || hyperlink.hyperlink,
                hyperlink
              }))
              onClose()
            }}
            onClear={() => {
              onUpdateCell(activeRef, (prev) => {
                if (!prev) return undefined
                const next = { ...prev, t: 'string' as const }
                delete next.hyperlink
                return next
              })
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'rich-text' && (
          <RichTextDialog
            activeRef={activeRef}
            initial={
              activeCell?.richText?.length
                ? activeCell.richText
                : [{ text: activeCell?.v ?? '', font: {} }]
            }
            onSave={(richText) => {
              onUpdateCell(activeRef, (prev) => ({
                ...(prev ?? { v: '' }),
                t: 'richText',
                v: richText.map((r) => r.text).join(''),
                richText
              }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'find-replace' && (
          <FindReplaceDialog
            sheet={activeSheet}
            onReplace={(updater) => onUpdateSheet(updater)}
            onClose={onClose}
          />
        )}
        {dialog === 'chart' && (
          <ChartDialog
            selectionLabel={selectionLabel}
            charts={activeSheet.charts ?? []}
            onSave={(charts) => {
              onUpdateSheet((s) => ({ ...s, charts }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
        {dialog === 'pivot' && (
          <PivotDialog
            workbook={workbook}
            sheet={activeSheet}
            selectionLabel={selectionLabel}
            onCreateSheet={(pivotSheet) => {
              onUpdateWorkbook((wb) => ({ ...wb, sheets: [...wb.sheets, pivotSheet] }))
              onClose()
            }}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function WorkbookPropsDialog({
  workbook,
  onSave,
  onClose
}: {
  workbook: XlsxWorkbook
  onSave: (props: WorkbookProperties, views: WorkbookView[], fullCalcOnLoad: boolean) => void
  onClose: () => void
}): JSX.Element {
  const [props, setProps] = useState<WorkbookProperties>(workbook.properties ?? {})
  const [view, setView] = useState<WorkbookView>(
    workbook.views?.[0] ?? { x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, activeTab: 0, visibility: 'visible' }
  )
  const [fullCalc, setFullCalc] = useState(workbook.calcProperties?.fullCalcOnLoad ?? true)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Workbook Properties & Views</DialogTitle>
        <DialogDescription>Metadata, calculation config, and Excel window views.</DialogDescription>
      </DialogHeader>
      <Tabs defaultValue="props" className="mt-2">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="props">Properties</TabsTrigger>
          <TabsTrigger value="views">Workbook Views</TabsTrigger>
        </TabsList>
        <TabsContent value="props" className="grid grid-cols-2 gap-3 pt-2">
          {(
            [
              ['title', 'Title'],
              ['creator', 'Creator'],
              ['subject', 'Subject'],
              ['company', 'Company'],
              ['manager', 'Manager'],
              ['category', 'Category'],
              ['keywords', 'Keywords'],
              ['lastModifiedBy', 'Last Modified By']
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1">
              <Label className="text-xs">{label}</Label>
              <Input
                value={props[key] ?? ''}
                onChange={(e) => setProps({ ...props, [key]: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
          ))}
          <div className="col-span-2 space-y-1">
            <Label className="text-xs">Description</Label>
            <Input
              value={props.description ?? ''}
              onChange={(e) => setProps({ ...props, description: e.target.value })}
              className="h-8 text-xs"
            />
          </div>
          <label className="col-span-2 flex items-center gap-2 text-xs">
            <Checkbox checked={fullCalc} onCheckedChange={(v) => setFullCalc(Boolean(v))} />
            Force full formula recalculation on load
          </label>
        </TabsContent>
        <TabsContent value="views" className="grid grid-cols-2 gap-3 pt-2">
          <div className="space-y-1">
            <Label className="text-xs">Active Tab Index</Label>
            <Input
              type="number"
              min={0}
              value={view.activeTab ?? 0}
              onChange={(e) => setView({ ...view, activeTab: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">First Sheet Index</Label>
            <Input
              type="number"
              min={0}
              value={view.firstSheet ?? 0}
              onChange={(e) => setView({ ...view, firstSheet: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Window Width (twips)</Label>
            <Input
              type="number"
              value={view.width ?? 10000}
              onChange={(e) => setView({ ...view, width: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Window Height (twips)</Label>
            <Input
              type="number"
              value={view.height ?? 20000}
              onChange={(e) => setView({ ...view, height: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </div>
        </TabsContent>
      </Tabs>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(props, [view], fullCalc)}>
          Save
        </Button>
      </DialogFooter>
    </>
  )
}

function PageSetupDialog({
  sheet,
  onSave,
  onClose
}: {
  sheet: XlsxSheet
  onSave: (pageSetup: XlsxSheet['pageSetup'], headerFooter: XlsxSheet['headerFooter']) => void
  onClose: () => void
}): JSX.Element {
  const [ps, setPs] = useState(sheet.pageSetup ?? { orientation: 'portrait' as const, paperSize: 9 })
  const [hf, setHf] = useState(sheet.headerFooter ?? {})

  return (
    <>
      <DialogHeader>
        <DialogTitle>Page Setup & Headers/Footers</DialogTitle>
        <DialogDescription>Configure print layout, margins, and headers/footers for {sheet.name}.</DialogDescription>
      </DialogHeader>
      <Tabs defaultValue="page" className="mt-2">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="page">Page Setup</TabsTrigger>
          <TabsTrigger value="hf">Headers & Footers</TabsTrigger>
        </TabsList>
        <TabsContent value="page" className="grid grid-cols-2 gap-3 pt-2">
          <div className="space-y-1">
            <Label className="text-xs">Orientation</Label>
            <select
              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              value={ps.orientation ?? 'portrait'}
              onChange={(e) => setPs({ ...ps, orientation: e.target.value as 'portrait' | 'landscape' })}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Paper Size</Label>
            <select
              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              value={ps.paperSize ?? 9}
              onChange={(e) => setPs({ ...ps, paperSize: Number(e.target.value) })}
            >
              <option value={9}>A4 (9)</option>
              <option value={1}>Letter (1)</option>
              <option value={5}>Legal (5)</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Print Area (e.g. A1:G20)</Label>
            <Input
              value={ps.printArea ?? ''}
              onChange={(e) => setPs({ ...ps, printArea: e.target.value || undefined })}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Fit Width × Height</Label>
            <div className="flex gap-1.5">
              <Input
                type="number"
                min={0}
                placeholder="W"
                value={ps.fitToWidth ?? ''}
                onChange={(e) =>
                  setPs({ ...ps, fitToPage: true, fitToWidth: e.target.value ? Number(e.target.value) : undefined })
                }
                className="h-8 text-xs"
              />
              <Input
                type="number"
                min={0}
                placeholder="H"
                value={ps.fitToHeight ?? ''}
                onChange={(e) =>
                  setPs({ ...ps, fitToPage: true, fitToHeight: e.target.value ? Number(e.target.value) : undefined })
                }
                className="h-8 text-xs"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={!!ps.horizontalCentered}
              onCheckedChange={(v) => setPs({ ...ps, horizontalCentered: Boolean(v) })}
            />
            Center Horizontally
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={!!ps.showGridLines}
              onCheckedChange={(v) => setPs({ ...ps, showGridLines: Boolean(v) })}
            />
            Print Gridlines
          </label>
        </TabsContent>
        <TabsContent value="hf" className="space-y-2.5 pt-2">
          <div className="space-y-1">
            <Label className="text-xs">Header (Odd / Default)</Label>
            <Input
              placeholder="&CPage &P of &N"
              value={hf.oddHeader ?? ''}
              onChange={(e) => setHf({ ...hf, oddHeader: e.target.value })}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Footer (Odd / Default)</Label>
            <Input
              placeholder="&LNoteVault&R&D"
              value={hf.oddFooter ?? ''}
              onChange={(e) => setHf({ ...hf, oddFooter: e.target.value })}
              className="h-8 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!hf.differentFirst}
                onCheckedChange={(v) => setHf({ ...hf, differentFirst: Boolean(v) })}
              />
              Different First Page
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!hf.differentOddEven}
                onCheckedChange={(v) => setHf({ ...hf, differentOddEven: Boolean(v) })}
              />
              Different Odd/Even
            </label>
          </div>
          {hf.differentFirst && (
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="First Header"
                value={hf.firstHeader ?? ''}
                onChange={(e) => setHf({ ...hf, firstHeader: e.target.value })}
                className="h-8 text-xs"
              />
              <Input
                placeholder="First Footer"
                value={hf.firstFooter ?? ''}
                onChange={(e) => setHf({ ...hf, firstFooter: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(ps, hf)}>
          Apply
        </Button>
      </DialogFooter>
    </>
  )
}

function SheetPropsDialog({
  sheet,
  onSave,
  onClose
}: {
  sheet: XlsxSheet
  onSave: (patch: Partial<XlsxSheet>) => void
  onClose: () => void
}): JSX.Element {
  const [tabColor, setTabColor] = useState(sheet.properties?.tabColor ?? '#0d9488')
  const [useTabColor, setUseTabColor] = useState(!!sheet.properties?.tabColor)
  const [state, setState] = useState(sheet.state ?? 'visible')
  const [showGridLines, setShowGridLines] = useState(sheet.properties?.showGridLines ?? true)
  const [rightToLeft, setRightToLeft] = useState(sheet.views?.[0]?.rightToLeft ?? false)
  const [defaultRowHeight, setDefaultRowHeight] = useState(sheet.properties?.defaultRowHeight ?? 28)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Worksheet Properties: {sheet.name}</DialogTitle>
        <DialogDescription>Configure tab color, visibility state, gridlines, and layout.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs">
            <Checkbox checked={useTabColor} onCheckedChange={(v) => setUseTabColor(Boolean(v))} />
            Tab Color
          </label>
          {useTabColor && (
            <input
              type="color"
              value={tabColor}
              onChange={(e) => setTabColor(e.target.value)}
              className="h-7 w-10 cursor-pointer rounded border border-border"
            />
          )}
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Worksheet State</Label>
          <select
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
            value={state}
            onChange={(e) => setState(e.target.value as 'visible' | 'hidden' | 'veryHidden')}
          >
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
            <option value="veryHidden">Very Hidden</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Default Row Height (px)</Label>
          <Input
            type="number"
            min={18}
            max={120}
            value={defaultRowHeight}
            onChange={(e) => setDefaultRowHeight(Number(e.target.value))}
            className="h-8 text-xs"
          />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={showGridLines} onCheckedChange={(v) => setShowGridLines(Boolean(v))} />
          Show Gridlines
        </label>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={rightToLeft} onCheckedChange={(v) => setRightToLeft(Boolean(v))} />
          Right-to-Left (RTL)
        </label>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const currentView = sheet.views?.[0] ?? { state: 'normal' as const }
            onSave({
              state,
              properties: {
                ...sheet.properties,
                tabColor: useTabColor ? tabColor : undefined,
                showGridLines,
                defaultRowHeight
              },
              views: [{ ...currentView, showGridLines, rightToLeft }]
            })
          }}
        >
          Save
        </Button>
      </DialogFooter>
    </>
  )
}

function SheetProtectionDialog({
  sheet,
  onSave,
  onClose
}: {
  sheet: XlsxSheet
  onSave: (protection: XlsxSheet['protection']) => void
  onClose: () => void
}): JSX.Element {
  const [prot, setProt] = useState(
    sheet.protection ?? {
      protected: false,
      password: '',
      selectLockedCells: true,
      selectUnlockedCells: true,
      formatCells: false,
      insertRows: false,
      deleteRows: false,
      sort: false,
      autoFilter: false
    }
  )

  return (
    <>
      <DialogHeader>
        <DialogTitle>Sheet Protection</DialogTitle>
        <DialogDescription>Lock worksheet edits and configure allowed actions.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <label className="flex items-center gap-2 text-xs font-medium">
          <Checkbox
            checked={prot.protected}
            onCheckedChange={(v) => setProt({ ...prot, protected: Boolean(v) })}
          />
          Protect Worksheet ({sheet.name})
        </label>
        <div className="space-y-1">
          <Label className="text-xs">Password (optional)</Label>
          <Input
            type="password"
            value={prot.password ?? ''}
            onChange={(e) => setProt({ ...prot, password: e.target.value })}
            className="h-8 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          {(
            [
              ['selectLockedCells', 'Select locked cells'],
              ['selectUnlockedCells', 'Select unlocked cells'],
              ['formatCells', 'Format cells'],
              ['insertRows', 'Insert rows'],
              ['deleteRows', 'Delete rows'],
              ['sort', 'Sort'],
              ['autoFilter', 'Use AutoFilter']
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!prot[key]}
                onCheckedChange={(v) => setProt({ ...prot, [key]: Boolean(v) })}
              />
              {label}
            </label>
          ))}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(prot)}>
          Apply
        </Button>
      </DialogFooter>
    </>
  )
}

function DefinedNamesDialog({
  definedNames,
  defaultRange,
  onSave,
  onClose
}: {
  definedNames: DefinedName[]
  defaultRange: string
  onSave: (items: DefinedName[]) => void
  onClose: () => void
}): JSX.Element {
  const [items, setItems] = useState<DefinedName[]>(definedNames)
  const [name, setName] = useState('')
  const [range, setRange] = useState(defaultRange)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Defined Names</DialogTitle>
        <DialogDescription>Create named ranges usable inside formulas (e.g. =SUM(TaxRate)).</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="flex gap-2">
          <Input
            placeholder="Name (e.g. SalesQ1)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-8 text-xs"
          />
          <Input
            placeholder="Range (e.g. Sheet1!B2:B10)"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="h-8 text-xs"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const clean = name.trim().replace(/\s+/g, '_')
              if (!clean || !range.trim()) return
              setItems([...items, { name: clean, ranges: [range.trim()] }])
              setName('')
            }}
          >
            <Plus size={14} />
          </Button>
        </div>
        <div className="max-h-48 space-y-1.5 overflow-y-auto">
          {items.length === 0 && (
            <p className="text-xs text-muted-foreground">No defined names yet.</p>
          )}
          {items.map((dn, idx) => (
            <div
              key={`${dn.name}-${idx}`}
              className="flex items-center justify-between rounded border border-border px-2.5 py-1.5 text-xs"
            >
              <div>
                <span className="font-semibold">{dn.name}</span>
                <span className="ml-2 text-muted-foreground">{dn.ranges.join(', ')}</span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setItems(items.filter((_, i) => i !== idx))}
              >
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(items)}>
          Save
        </Button>
      </DialogFooter>
    </>
  )
}

function DataValidationDialog({
  selectionLabel,
  initial,
  onSave,
  onClear,
  onClose
}: {
  selectionLabel: string
  initial?: DataValidation
  onSave: (dv: DataValidation) => void
  onClear: () => void
  onClose: () => void
}): JSX.Element {
  const [type, setType] = useState<DataValidation['type']>(initial?.type ?? 'list')
  const [operator, setOperator] = useState<DataValidation['operator']>(initial?.operator ?? 'between')
  const [f1, setF1] = useState(initial?.formulae[0] ?? '"Yes,No,Pending"')
  const [f2, setF2] = useState(initial?.formulae[1] ?? '')
  const [errorMsg, setErrorMsg] = useState(initial?.error ?? '')

  return (
    <>
      <DialogHeader>
        <DialogTitle>Data Validation ({selectionLabel})</DialogTitle>
        <DialogDescription>Restrict allowed values or provide an in-cell dropdown list.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="space-y-1">
          <Label className="text-xs">Allow</Label>
          <select
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
            value={type}
            onChange={(e) => setType(e.target.value as DataValidation['type'])}
          >
            <option value="list">List (Dropdown)</option>
            <option value="whole">Whole number</option>
            <option value="decimal">Decimal</option>
            <option value="textLength">Text length</option>
            <option value="date">Date</option>
            <option value="custom">Custom formula</option>
          </select>
        </div>
        {type !== 'list' && type !== 'custom' && (
          <div className="space-y-1">
            <Label className="text-xs">Operator</Label>
            <select
              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              value={operator}
              onChange={(e) => setOperator(e.target.value as DataValidation['operator'])}
            >
              <option value="between">Between</option>
              <option value="equal">Equal to</option>
              <option value="greaterThan">Greater than</option>
              <option value="lessThan">Less than</option>
              <option value="greaterThanOrEqual">Greater or equal</option>
              <option value="lessThanOrEqual">Less or equal</option>
            </select>
          </div>
        )}
        <div className="space-y-1">
          <Label className="text-xs">
            {type === 'list' ? 'Source (comma-separated, e.g. "Open,Closed")' : 'Minimum / Value'}
          </Label>
          <Input value={f1} onChange={(e) => setF1(e.target.value)} className="h-8 text-xs" />
        </div>
        {(operator === 'between' || operator === 'notBetween') && type !== 'list' && (
          <div className="space-y-1">
            <Label className="text-xs">Maximum</Label>
            <Input value={f2} onChange={(e) => setF2(e.target.value)} className="h-8 text-xs" />
          </div>
        )}
        <div className="space-y-1">
          <Label className="text-xs">Error Alert Message</Label>
          <Input
            placeholder="Invalid value"
            value={errorMsg}
            onChange={(e) => setErrorMsg(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <DialogFooter>
        {initial && (
          <Button variant="destructive" size="sm" onClick={onClear} className="mr-auto">
            Clear Validation
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onSave({
              type,
              operator: type === 'list' ? undefined : operator,
              formulae: f2 ? [f1, f2] : [f1],
              allowBlank: true,
              showErrorMessage: true,
              error: errorMsg || undefined
            })
          }
        >
          Apply
        </Button>
      </DialogFooter>
    </>
  )
}

function ConditionalFormattingDialog({
  selectionLabel,
  items,
  onSave,
  onClose
}: {
  selectionLabel: string
  items: ConditionalFormatting[]
  onSave: (items: ConditionalFormatting[]) => void
  onClose: () => void
}): JSX.Element {
  const [rulesList, setRulesList] = useState<ConditionalFormatting[]>(items)
  const [ref, setRef] = useState(selectionLabel)
  const [ruleType, setRuleType] = useState<'cellIs' | 'containsText' | 'dataBar' | 'aboveAverage'>('cellIs')
  const [operator, setOperator] = useState<'greaterThan' | 'lessThan' | 'equal'>('greaterThan')
  const [val, setVal] = useState('1000')
  const [bg, setBg] = useState('#fef08a')
  const [color, setColor] = useState('#854d0e')

  return (
    <>
      <DialogHeader>
        <DialogTitle>Conditional Formatting</DialogTitle>
        <DialogDescription>Highlight cells dynamically based on values or data bars.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs">Range</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Rule Type</Label>
            <select
              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as typeof ruleType)}
            >
              <option value="cellIs">Cell Value Is</option>
              <option value="containsText">Contains Text</option>
              <option value="dataBar">Data Bar</option>
              <option value="aboveAverage">Above Average</option>
            </select>
          </div>
          {ruleType === 'cellIs' && (
            <>
              <select
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={operator}
                onChange={(e) => setOperator(e.target.value as typeof operator)}
              >
                <option value="greaterThan">Greater than</option>
                <option value="lessThan">Less than</option>
                <option value="equal">Equal to</option>
              </select>
              <Input value={val} onChange={(e) => setVal(e.target.value)} className="h-8 text-xs" />
            </>
          )}
          {ruleType === 'containsText' && (
            <Input
              className="col-span-2 h-8 text-xs"
              placeholder="Text to match"
              value={val}
              onChange={(e) => setVal(e.target.value)}
            />
          )}
          <div className="col-span-2 flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs">
              Fill
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-6 w-8 rounded border" />
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              Text
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-6 w-8 rounded border" />
            </label>
            <Button
              size="sm"
              variant="outline"
              className="ml-auto"
              onClick={() => {
                setRulesList([
                  ...rulesList,
                  {
                    id: crypto.randomUUID(),
                    ref: ref.toUpperCase(),
                    rules: [
                      {
                        type: ruleType,
                        operator: ruleType === 'cellIs' ? operator : undefined,
                        formulae: ruleType === 'cellIs' ? [val] : undefined,
                        text: ruleType === 'containsText' ? val : undefined,
                        color: bg,
                        style: { bg, color, bold: true }
                      }
                    ]
                  }
                ])
              }}
            >
              Add Rule
            </Button>
          </div>
        </div>
        <div className="max-h-36 space-y-1 overflow-y-auto">
          {rulesList.map((cf) => (
            <div key={cf.id} className="flex items-center justify-between rounded border px-2 py-1 text-xs">
              <span>
                <strong>{cf.ref}</strong> — {cf.rules[0]?.type}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setRulesList(rulesList.filter((item) => item.id !== cf.id))}
              >
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(rulesList)}>
          Save Rules
        </Button>
      </DialogFooter>
    </>
  )
}

function TableDialog({
  selectionLabel,
  existingCount,
  onSave,
  onClose
}: {
  selectionLabel: string
  existingCount: number
  onSave: (table: SheetTable) => void
  onClose: () => void
}): JSX.Element {
  const [name, setName] = useState(`Table${existingCount + 1}`)
  const [ref, setRef] = useState(selectionLabel.includes(':') ? selectionLabel : 'A1:D4')
  const [headerRow, setHeaderRow] = useState(true)
  const [showRowStripes, setShowRowStripes] = useState(true)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Insert Excel Table</DialogTitle>
        <DialogDescription>Format a range as a structured ExcelJS table.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="space-y-1">
          <Label className="text-xs">Table Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Range (e.g. A1:D4)</Label>
          <Input value={ref} onChange={(e) => setRef(e.target.value)} className="h-8 text-xs" />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={headerRow} onCheckedChange={(v) => setHeaderRow(Boolean(v))} />
          My table has headers
        </label>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={showRowStripes} onCheckedChange={(v) => setShowRowStripes(Boolean(v))} />
          Banded rows
        </label>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onSave({
              id: crypto.randomUUID(),
              name: name.trim() || `Table${existingCount + 1}`,
              ref: ref.toUpperCase(),
              headerRow,
              style: { theme: 'TableStyleMedium2', showRowStripes },
              columns: [{ name: 'Column1', filterButton: true }]
            })
          }
        >
          Insert Table
        </Button>
      </DialogFooter>
    </>
  )
}

function CommentDialog({
  activeRef,
  initial,
  onSave,
  onClose
}: {
  activeRef: string
  initial?: XlsxCell['note']
  onSave: (note: string) => void
  onClose: () => void
}): JSX.Element {
  const initialText = typeof initial === 'string' ? initial : initial?.text ?? ''
  const [text, setText] = useState(initialText)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cell Comment ({activeRef})</DialogTitle>
        <DialogDescription>Attach or edit an Excel note on this cell.</DialogDescription>
      </DialogHeader>
      <div className="py-2">
        <textarea
          rows={4}
          className="w-full rounded-md border border-input bg-background p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
          placeholder="Write a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <DialogFooter>
        {initialText && (
          <Button variant="destructive" size="sm" onClick={() => onSave('')} className="mr-auto">
            Delete Comment
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(text)}>
          Save
        </Button>
      </DialogFooter>
    </>
  )
}

function HyperlinkDialog({
  activeRef,
  initial,
  onSave,
  onClear,
  onClose
}: {
  activeRef: string
  initial: { text: string; hyperlink: string; tooltip?: string }
  onSave: (h: { text: string; hyperlink: string; tooltip?: string }) => void
  onClear: () => void
  onClose: () => void
}): JSX.Element {
  const [text, setText] = useState(initial.text)
  const [url, setUrl] = useState(initial.hyperlink)
  const [tooltip, setTooltip] = useState(initial.tooltip ?? '')

  return (
    <>
      <DialogHeader>
        <DialogTitle>Insert Hyperlink ({activeRef})</DialogTitle>
        <DialogDescription>Link this cell to a web URL or email address.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2">
        <div className="space-y-1">
          <Label className="text-xs">Display Text</Label>
          <Input value={text} onChange={(e) => setText(e.target.value)} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">URL</Label>
          <Input placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Tooltip (optional)</Label>
          <Input value={tooltip} onChange={(e) => setTooltip(e.target.value)} className="h-8 text-xs" />
        </div>
      </div>
      <DialogFooter>
        {initial.hyperlink && (
          <Button variant="destructive" size="sm" onClick={onClear} className="mr-auto">
            Remove Link
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave({ text: text || url, hyperlink: url, tooltip: tooltip || undefined })}>
          Apply
        </Button>
      </DialogFooter>
    </>
  )
}

function RichTextDialog({
  activeRef,
  initial,
  onSave,
  onClose
}: {
  activeRef: string
  initial: RichTextRun[]
  onSave: (runs: RichTextRun[]) => void
  onClose: () => void
}): JSX.Element {
  const [runs, setRuns] = useState<RichTextRun[]>(initial)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Rich Text Editor ({activeRef})</DialogTitle>
        <DialogDescription>Style individual text segments within a single cell.</DialogDescription>
      </DialogHeader>
      <div className="space-y-2 py-2 max-h-60 overflow-y-auto">
        {runs.map((run, idx) => (
          <div key={idx} className="flex items-center gap-1.5 rounded border border-border p-1.5">
            <Input
              value={run.text}
              onChange={(e) => {
                const next = [...runs]
                next[idx] = { ...run, text: e.target.value }
                setRuns(next)
              }}
              className="h-7 text-xs flex-1"
            />
            <Button
              type="button"
              size="icon-sm"
              variant={run.font?.bold ? 'secondary' : 'ghost'}
              onClick={() => {
                const next = [...runs]
                next[idx] = { ...run, font: { ...run.font, bold: !run.font?.bold } }
                setRuns(next)
              }}
            >
              <strong>B</strong>
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant={run.font?.italic ? 'secondary' : 'ghost'}
              onClick={() => {
                const next = [...runs]
                next[idx] = { ...run, font: { ...run.font, italic: !run.font?.italic } }
                setRuns(next)
              }}
            >
              <em>I</em>
            </Button>
            <input
              type="color"
              value={run.font?.color || '#2d2830'}
              onChange={(e) => {
                const next = [...runs]
                next[idx] = { ...run, font: { ...run.font, color: e.target.value } }
                setRuns(next)
              }}
              className="h-7 w-7 cursor-pointer rounded border"
            />
            {runs.length > 1 && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={() => setRuns(runs.filter((_, i) => i !== idx))}
              >
                <Trash2 size={12} />
              </Button>
            )}
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-full text-xs"
          onClick={() => setRuns([...runs, { text: ' text', font: {} }])}
        >
          <Plus size={12} className="mr-1" /> Add Text Segment
        </Button>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(runs)}>
          Apply Rich Text
        </Button>
      </DialogFooter>
    </>
  )
}

function FindReplaceDialog({
  sheet,
  onReplace,
  onClose
}: {
  sheet: XlsxSheet
  onReplace: (updater: (s: XlsxSheet) => XlsxSheet) => void
  onClose: () => void
}): JSX.Element {
  const [findText, setFindText] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [status, setStatus] = useState('')

  function runReplace(all: boolean): void {
    if (!findText) return
    let count = 0
    onReplace((s) => {
      const nextCells = { ...s.cells }
      for (const [ref, cell] of Object.entries(nextCells)) {
        const raw = cell.v ?? ''
        const hit = matchCase
          ? raw.includes(findText)
          : raw.toLowerCase().includes(findText.toLowerCase())
        if (!hit) continue
        const updated = matchCase
          ? raw.split(findText).join(replaceText)
          : raw.replace(new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), replaceText)
        nextCells[ref] = { ...cell, v: updated }
        count++
        if (!all) break
      }
      return { ...s, cells: nextCells }
    })
    setStatus(count > 0 ? `Replaced ${count} cell(s)` : 'No matches found')
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Find & Replace</DialogTitle>
        <DialogDescription>Search and replace values or formulas in {sheet.name}.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2 text-xs">
        <div className="space-y-1">
          <Label>Find</Label>
          <Input value={findText} onChange={(e) => setFindText(e.target.value)} placeholder="Search text…" />
        </div>
        <div className="space-y-1">
          <Label>Replace with</Label>
          <Input value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replacement…" />
        </div>
        <label className="flex items-center gap-2">
          <Checkbox checked={matchCase} onCheckedChange={(v) => setMatchCase(Boolean(v))} />
          <span>Match case</span>
        </label>
        {status && <p className="text-muted-foreground">{status}</p>}
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
        <Button variant="outline" size="sm" onClick={() => runReplace(false)}>Replace Next</Button>
        <Button size="sm" onClick={() => runReplace(true)}>Replace All</Button>
      </DialogFooter>
    </>
  )
}

function ChartDialog({
  selectionLabel,
  charts,
  onSave,
  onClose
}: {
  selectionLabel: string
  charts: SheetChart[]
  onSave: (charts: SheetChart[]) => void
  onClose: () => void
}): JSX.Element {
  const [type, setType] = useState<'bar' | 'line' | 'pie'>('bar')
  const [title, setTitle] = useState('Chart')
  const [range, setRange] = useState(selectionLabel.includes(':') ? selectionLabel : 'A1:B4')

  return (
    <>
      <DialogHeader>
        <DialogTitle>Charts</DialogTitle>
        <DialogDescription>Create a chart from a label + value range (e.g. A1:B4).</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label>Chart Type</Label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'bar' | 'line' | 'pie')}
              className="h-8 w-full rounded border border-border bg-transparent px-2"
            >
              <option value="bar">Bar Chart</option>
              <option value="line">Line Chart</option>
              <option value="pie">Pie Chart</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label>Data Range</Label>
            <Input value={range} onChange={(e) => setRange(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        {charts.length > 0 && (
          <div className="space-y-1 border-t pt-2">
            <Label className="text-muted-foreground">Existing Charts</Label>
            {charts.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded border px-2 py-1">
                <span>{c.title} ({c.type} · {c.range})</span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => onSave(charts.filter((x) => x.id !== c.id))}
                >
                  <Trash2 size={12} />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          size="sm"
          onClick={() =>
            onSave([
              ...charts,
              { id: crypto.randomUUID(), type, title: title.trim() || 'Chart', range: range.trim(), row: 1, col: 5 }
            ])
          }
        >
          Insert Chart
        </Button>
      </DialogFooter>
    </>
  )
}

function PivotDialog({
  workbook,
  sheet,
  selectionLabel,
  onCreateSheet,
  onClose
}: {
  workbook: XlsxWorkbook
  sheet: XlsxSheet
  selectionLabel: string
  onCreateSheet: (pivotSheet: XlsxSheet) => void
  onClose: () => void
}): JSX.Element {
  const [range, setRange] = useState(selectionLabel.includes(':') ? selectionLabel : 'A1:D4')
  const [groupCol, setGroupCol] = useState(0)
  const [valCol, setValCol] = useState(1)
  const [agg, setAgg] = useState<'SUM' | 'COUNT' | 'AVERAGE'>('SUM')

  return (
    <>
      <DialogHeader>
        <DialogTitle>Pivot Summary Sheet</DialogTitle>
        <DialogDescription>Group rows by a column and aggregate values into a new sheet.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 py-2 text-xs">
        <div className="space-y-1">
          <Label>Source Range (with headers)</Label>
          <Input value={range} onChange={(e) => setRange(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <Label>Group Col (0-based)</Label>
            <Input type="number" min={0} value={groupCol} onChange={(e) => setGroupCol(Number(e.target.value))} />
          </div>
          <div className="space-y-1">
            <Label>Value Col (0-based)</Label>
            <Input type="number" min={0} value={valCol} onChange={(e) => setValCol(Number(e.target.value))} />
          </div>
          <div className="space-y-1">
            <Label>Aggregation</Label>
            <select
              value={agg}
              onChange={(e) => setAgg(e.target.value as 'SUM' | 'COUNT' | 'AVERAGE')}
              className="h-8 w-full rounded border border-border bg-transparent px-2"
            >
              <option value="SUM">SUM</option>
              <option value="COUNT">COUNT</option>
              <option value="AVERAGE">AVERAGE</option>
            </select>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          size="sm"
          onClick={() => {
            const b = parseRangeRef(range)
            if (!b) return
            onCreateSheet(
              buildPivotSummary(sheet, b, groupCol, valCol, agg, workbook.definedNames, workbook.sheets)
            )
          }}
        >
          Create Pivot Sheet
        </Button>
      </DialogFooter>
    </>
  )
}
