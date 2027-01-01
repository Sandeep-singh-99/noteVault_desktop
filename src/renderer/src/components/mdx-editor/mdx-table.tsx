import { useState, type JSX, type RefCallback } from 'react'
import { Columns3, Plus, Rows3, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MarkdownTable } from './markdown-table'

export function MdxTable({
  table,
  readOnly,
  firstCell,
  onChange
}: {
  table: MarkdownTable
  readOnly?: boolean
  firstCell: RefCallback<HTMLInputElement>
  onChange: (table: MarkdownTable) => void
}): JSX.Element {
  const [draft, setDraft] = useState<{ row: number; column: number; text: string } | null>(null)
  const canRemoveColumn = !readOnly && table.header.length > 1
  const canRemoveRow = !readOnly && table.rows.length > 0

  function removeColumn(index: number): void {
    if (table.header.length <= 1) return
    onChange({
      header: table.header.filter((_, i) => i !== index),
      alignment: table.alignment.filter((_, i) => i !== index),
      rows: table.rows.map((row) => row.filter((_, i) => i !== index))
    })
  }

  function removeRow(index: number): void {
    onChange({
      ...table,
      rows: table.rows.filter((_, i) => i !== index)
    })
  }

  function renderCell(text: string, row: number, column: number): JSX.Element {
    const shown =
      row === draft?.row && column === draft.column ? draft.text : text.replace(/\\\|/g, '|')
    return (
      <input
        ref={row === 0 && column === 0 ? firstCell : undefined}
        aria-label={row === 0 ? `Column ${column + 1} heading` : `Row ${row}, column ${column + 1}`}
        placeholder={row === 0 ? `Column ${column + 1}` : ''}
        value={shown}
        readOnly={readOnly}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          const value = event.target.value
          setDraft({ row, column, text: value })
          const updated = value.replace(/(?<!\\)\|/g, '\\|')
          const replace = (cells: string[]): string[] =>
            cells.map((cell, index) => (index === column ? updated : cell))
          onChange(
            row === 0
              ? { ...table, header: replace(table.header) }
              : {
                  ...table,
                  rows: table.rows.map((cells, index) =>
                    index === row - 1 ? replace(cells) : cells
                  )
                }
          )
        }}
      />
    )
  }

  return (
    <div className="vault-mdx-table">
      <div className="vault-mdx-table-scroll">
        <table aria-label="Markdown table">
          <thead>
            <tr>
              {table.header.map((text, index) => (
                <th key={index}>
                  <div className="vault-mdx-th-inner">
                    {renderCell(text, 0, index)}
                    {canRemoveColumn && (
                      <button
                        type="button"
                        className="vault-mdx-table-del"
                        aria-label={`Remove column ${index + 1}`}
                        title="Remove column"
                        onClick={() => removeColumn(index)}
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              {canRemoveRow && <th className="vault-mdx-table-row-col" aria-label="Row actions" />}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                {row.map((text, column) => (
                  <td key={column}>{renderCell(text, index + 1, column)}</td>
                ))}
                {canRemoveRow && (
                  <td className="vault-mdx-table-row-col">
                    <button
                      type="button"
                      className="vault-mdx-table-del"
                      aria-label={`Remove row ${index + 1}`}
                      title="Remove row"
                      onClick={() => removeRow(index)}
                    >
                      <Trash2 size={12} aria-hidden="true" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly && (
        <div className="vault-mdx-table-actions">
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onChange({ ...table, rows: [...table.rows, table.header.map(() => '')] })
              }
            >
              <Rows3 size={13} aria-hidden="true" />
              <Plus size={12} aria-hidden="true" />
              Add row
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onChange({
                  header: [...table.header, `Column ${table.header.length + 1}`],
                  alignment: [...table.alignment, '---'],
                  rows: table.rows.map((row) => [...row, ''])
                })
              }
            >
              <Columns3 size={13} aria-hidden="true" />
              <Plus size={12} aria-hidden="true" />
              Add column
            </Button>
          </div>
          <span className="vault-mdx-table-meta">
            {table.rows.length} {table.rows.length === 1 ? 'row' : 'rows'} × {table.header.length}{' '}
            {table.header.length === 1 ? 'col' : 'cols'}
          </span>
        </div>
      )}
    </div>
  )
}
