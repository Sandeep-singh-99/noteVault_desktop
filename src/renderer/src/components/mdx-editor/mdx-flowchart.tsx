import { useState, type JSX } from 'react'
import { MdxMermaidPreview } from './mdx-mermaid-preview'

export function Flowchart({
  value,
  onChange
}: {
  value: string
  onChange?: (value: string) => void
}): JSX.Element {
  const [editing, setEditing] = useState(false)
  const direction = /^(\s*(?:flowchart|graph)\s+)(LR|RL|TD|TB|BT)\b/m.exec(value)
  const labels = direction ? [...value.matchAll(/\b([A-Za-z_]\w*)\[([^[\]\n]*)\]/g)] : []
  const last = labels.at(-1)
  return (
    <>
      <MdxMermaidPreview value={value} hideFallback onChange={onChange} />
      {onChange && direction && (
        <div className="nv-tools">
          <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            {editing ? 'Done' : 'Edit diagram'}
          </button>
          {editing && (
            <>
              <select
                aria-label="Diagram direction"
                value={direction[2]}
                onChange={(e) =>
                  onChange(value.replace(direction[0], direction[1] + e.target.value))
                }
              >
                <option value="LR">Left to right</option>
                <option value="RL">Right to left</option>
                <option value="TD">Top to bottom</option>
                <option value="TB">Top down</option>
                <option value="BT">Bottom to top</option>
              </select>
              {labels.map((match, i) => (
                <input
                  key={i}
                  aria-label={'Step ' + (i + 1)}
                  value={match[2]}
                  onChange={(e) => {
                    const start = match.index! + match[1].length + 1
                    onChange(
                      value.slice(0, start) +
                        e.target.value.replace(/[[\]]/g, '') +
                        value.slice(start + match[2].length)
                    )
                  }}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  let id = 'step' + (labels.length + 1)
                  while (value.includes(id)) id += 'x'
                  onChange(value + '\n  ' + (last ? last[1] + ' --> ' : '') + id + '[New step]')
                }}
              >
                + Step
              </button>
            </>
          )}
        </div>
      )}
    </>
  )
}
