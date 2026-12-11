import { useState, type JSX, type RefCallback } from 'react'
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

  function renderCell(text: string, row: number, column: number): JSX.Element {
    const shown =
      row === draft?.row && column === draft.column ? draft.text : text.replace(/\\\|/g, '|')
    return (
      <input
        ref={row === 0 && column === 0 ? firstCell : undefined}
        aria-label={row === 0 ? `Column ${column + 1} heading` : `Row ${row}, column ${column + 1}`}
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
      <table aria-label="Markdown table">
        <thead>
          <tr>
            {table.header.map((text, index) => (
              <th key={index}>{renderCell(text, 0, index)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index}>
              {row.map((text, column) => (
                <td key={column}>{renderCell(text, index + 1, column)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <div className="vault-mdx-table-actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              onChange({ ...table, rows: [...table.rows, table.header.map(() => '')] })
            }
          >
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
            Add column
          </Button>
        </div>
      )}
    </div>
  )
}
