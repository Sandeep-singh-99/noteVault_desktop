import { useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import {
  ArrowDownZA,
  ArrowUpAZ,
  ChevronDown,
  Code2,
  Columns3,
  Copy,
  Download,
  Expand,
  ExternalLink,
  Plus,
  Search,
  Shrink,
  Table2,
  TableProperties,
  Trash2,
  Upload
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { HintTooltip } from '@/components/ui/tooltip'
import {
  detectCsvDelimiter,
  parseCsv,
  serializeCsv,
  workbookJsonToCsv,
  type CsvDelimiter
} from './csv-helpers'

const DELIMITER_OPTIONS: Array<{ value: ',' | ';' | '\t' | '|'; label: string }> = [
  { value: ',', label: 'Comma (,)' },
  { value: ';', label: 'Semicolon (;)' },
  { value: '\t', label: 'Tab (\\t)' },
  { value: '|', label: 'Pipe (|)' }
]

interface CsvDocumentProps {
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

export function createDefaultCsvBody(): string {
  return 'Name,Role,Department,Status\nAlice,Engineer,Platform,Active\nBob,Designer,Product,Active\nCarol,PM,Growth,Pending\n'
}

export function CsvDocument({
  noteId,
  fileName,
  heading,
  value,
  readOnly,
  onChange
}: CsvDocumentProps): JSX.Element {
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(() =>
    detectCsvDelimiter(workbookJsonToCsv(value) ?? value)
  )
  const [mode, setMode] = useState<'table' | 'raw'>('table')
  const [search, setSearch] = useState('')
  const [sortCol, setSortCol] = useState<{ idx: number; dir: 'asc' | 'desc' } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement
      setIsFullscreen(!!fsEl && fsEl === containerRef.current)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFullscreen])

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

  const effectiveValue = useMemo(() => workbookJsonToCsv(value) ?? value, [value])
  const rows = useMemo(() => parseCsv(effectiveValue, delimiter), [effectiveValue, delimiter])
  const headers = rows[0] ?? ['Column 1']
  const dataRows = useMemo(() => {
    const body = rows.slice(1).map((r, originalIdx) => ({ cells: r, originalIdx: originalIdx + 1 }))
    const term = search.trim().toLowerCase()
    const filtered = term
      ? body.filter((item) => item.cells.some((c) => c.toLowerCase().includes(term)))
      : body
    if (!sortCol) return filtered
    return [...filtered].sort((a, b) => {
      const av = a.cells[sortCol.idx] ?? ''
      const bv = b.cells[sortCol.idx] ?? ''
      const an = Number(av)
      const bn = Number(bv)
      const cmp =
        av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)
          ? an - bn
          : av.localeCompare(bv)
      return sortCol.dir === 'asc' ? cmp : -cmp
    })
  }, [rows, search, sortCol])

  function updateCell(rowIdx: number, colIdx: number, nextVal: string): void {
    if (readOnly) return
    const next = rows.map((r, rI) =>
      rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? nextVal : c)) : r
    )
    onChange(serializeCsv(next, delimiter))
  }

  function addRow(): void {
    if (readOnly) return
    const emptyRow = Array.from({ length: headers.length }, () => '')
    onChange(serializeCsv([...rows, emptyRow], delimiter))
  }

  function deleteRow(rowIdx: number): void {
    if (readOnly || rows.length <= 1) return
    onChange(serializeCsv(rows.filter((_, idx) => idx !== rowIdx), delimiter))
  }

  function addColumn(): void {
    if (readOnly) return
    const next = rows.map((r, idx) => [...r, idx === 0 ? `Column ${headers.length + 1}` : ''])
    onChange(serializeCsv(next, delimiter))
  }

  function copyAsMarkdown(): void {
    if (rows.length === 0) return
    const mdHeader = `| ${headers.join(' | ')} |`
    const mdSep = `| ${headers.map(() => '---').join(' | ')} |`
    const mdBody = rows.slice(1).map((r) => `| ${r.join(' | ')} |`)
    void navigator.clipboard.writeText([mdHeader, mdSep, ...mdBody].join('\n'))
    toast.success('Copied as Markdown table')
  }

  function handleExport(): void {
    const blob = new Blob([effectiveValue], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName || 'data.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <article
      ref={containerRef}
      className="vault-code-data-document"
      data-fullscreen={isFullscreen || undefined}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) {
            void f.text().then((text) => {
              onChange(text)
              toast.success(`Imported ${f.name}`)
            })
          }
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon" data-ext="csv">
            <TableProperties size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex items-center gap-1.5">
          {window.api?.vault?.openNoteFile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => void window.api.vault.openNoteFile(noteId)}
            >
              <ExternalLink size={13} aria-hidden="true" />
              Open
            </Button>
          )}
        </div>
      </header>

      <div className="vault-xlsx-ribbon" role="toolbar" aria-label="CSV table actions">
        <div className="vault-pptx-ribbon-group">
          <Button
            type="button"
            variant={mode === 'table' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 cursor-pointer gap-1 px-2 text-xs"
            onClick={() => setMode('table')}
          >
            <Table2 size={13} /> Table
          </Button>
          <Button
            type="button"
            variant={mode === 'raw' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 cursor-pointer gap-1 px-2 text-xs"
            onClick={() => setMode('raw')}
          >
            <Code2 size={13} /> Raw
          </Button>
        </div>

        <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

        <div className="vault-pptx-ribbon-group">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Delim</span>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="CSV delimiter"
                    className="h-7 min-w-[106px] cursor-pointer justify-between gap-1.5 px-2 text-xs font-normal text-foreground"
                  />
                }
              >
                <span className="truncate">
                  {DELIMITER_OPTIONS.find((opt) => opt.value === delimiter)?.label ?? 'Comma (,)'}
                </span>
                <ChevronDown size={12} className="shrink-0 opacity-70" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={6} className="w-40">
                <DropdownMenuRadioGroup
                  value={delimiter}
                  onValueChange={(next) => setDelimiter(next as typeof delimiter)}
                >
                  {DELIMITER_OPTIONS.map((opt) => (
                    <DropdownMenuRadioItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {!readOnly && (
          <>
            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
            <div className="vault-pptx-ribbon-group">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={addRow}
              >
                <Plus size={13} /> Row
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={addColumn}
              >
                <Columns3 size={13} /> Col
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} /> Import
              </Button>
            </div>
          </>
        )}

        <div className="vault-pptx-ribbon-group ml-auto">
          <div className="vault-xlsx-find">
            <Search size={12} aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter CSV rows"
              placeholder="Filter…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <HintTooltip label="Copy as Markdown table">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={copyAsMarkdown}
            >
              <Copy size={13} /> MD
            </Button>
          </HintTooltip>
          <HintTooltip label="Export .csv file">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={handleExport}
            >
              <Download size={13} /> .csv
            </Button>
          </HintTooltip>
          <HintTooltip label={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}>
            <Button
              type="button"
              variant={isFullscreen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              aria-pressed={isFullscreen}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? <Shrink size={13} /> : <Expand size={13} />}
              <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </Button>
          </HintTooltip>
        </div>
      </div>

      <div className="vault-code-data-body">
        {mode === 'raw' ? (
          <textarea
            className="h-full w-full resize-none bg-transparent p-3 font-mono text-[13px] text-foreground outline-none"
            value={effectiveValue}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <div className="h-full overflow-auto">
            <table className="vault-xlsx-grid w-full">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  {headers.map((h, colIdx) => (
                    <th key={colIdx} className="min-w-[120px] px-1">
                      <div className="flex min-h-[28px] items-center gap-1">
                        <input
                          type="text"
                          value={h}
                          readOnly={readOnly}
                          aria-label={`Header ${colIdx + 1}`}
                          onChange={(e) => updateCell(0, colIdx, e.target.value)}
                          className="h-[26px] w-full bg-transparent px-1 font-semibold text-foreground outline-none"
                        />
                        <button
                          type="button"
                          className="cursor-pointer opacity-60 hover:opacity-100"
                          title="Sort column"
                          onClick={() =>
                            setSortCol((prev) =>
                              prev?.idx === colIdx
                                ? { idx: colIdx, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                                : { idx: colIdx, dir: 'asc' }
                            )
                          }
                        >
                          {sortCol?.idx === colIdx && sortCol.dir === 'desc' ? (
                            <ArrowDownZA size={12} />
                          ) : (
                            <ArrowUpAZ size={12} />
                          )}
                        </button>
                      </div>
                    </th>
                  ))}
                  {!readOnly && <th className="w-8" aria-label="Row actions" />}
                </tr>
              </thead>
              <tbody>
                {dataRows.map(({ cells, originalIdx }) => (
                  <tr key={originalIdx}>
                    <th scope="row">{originalIdx}</th>
                    {cells.map((cellVal, colIdx) => (
                      <td key={colIdx}>
                        <input
                          type="text"
                          value={cellVal}
                          readOnly={readOnly}
                          aria-label={`Row ${originalIdx} Column ${colIdx + 1}`}
                          className="h-[28px] w-full bg-transparent px-2 text-foreground outline-none"
                          onChange={(e) => updateCell(originalIdx, colIdx, e.target.value)}
                        />
                      </td>
                    ))}
                    {!readOnly && (
                      <td className="text-center">
                        <button
                          type="button"
                          className="cursor-pointer p-1 text-muted-foreground hover:text-destructive"
                          title="Delete row"
                          aria-label={`Delete row ${originalIdx}`}
                          onClick={() => deleteRow(originalIdx)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="vault-xlsx-footer-bar text-xs text-muted-foreground">
        <span>
          {Math.max(0, rows.length - 1)} rows × {headers.length} columns
        </span>
        {search.trim() && <span>Showing {dataRows.length} matching rows</span>}
      </div>
    </article>
  )
}
