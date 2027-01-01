import { useState, type JSX } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Copy,
  File,
  FilePlus2,
  Folder,
  FolderPlus,
  FolderTree,
  IndentDecrease,
  IndentIncrease,
  Plus,
  X
} from 'lucide-react'
import {
  addPathToTree,
  insertChildAt,
  parseTreeNodes,
  serializeTreeNodes,
  type TreeNode
} from './mdx-filetree-data'

export function FileTreeBlock({
  value,
  onChange
}: {
  value: string
  onChange?: (value: string) => void
}): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [mode, setMode] = useState<'builder' | 'raw'>('builder')
  const [quickPath, setQuickPath] = useState('')
  const [copy, setCopy] = useState('')
  const nodes = parseTreeNodes(value)

  function commit(next: TreeNode[]): void {
    onChange?.(serializeTreeNodes(next))
  }

  function updateNode(index: number, patch: Partial<TreeNode>): void {
    const next = nodes.map((node, i) => (i === index ? { ...node, ...patch } : node))
    commit(next)
  }

  function adjustDepth(index: number, delta: number): void {
    const current = nodes[index]
    if (!current) return
    const maxDepth = index > 0 ? nodes[index - 1].depth + 1 : 0
    const nextDepth = Math.max(0, Math.min(maxDepth, current.depth + delta))
    if (nextDepth === current.depth) return
    updateNode(index, { depth: nextDepth })
  }

  function moveNode(index: number, delta: number): void {
    const target = index + delta
    if (target < 0 || target >= nodes.length) return
    const next = [...nodes]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    commit(next)
  }

  function removeNode(index: number): void {
    commit(nodes.filter((_, i) => i !== index))
  }

  function addQuickPath(): void {
    const trimmed = quickPath.trim()
    if (!trimmed) return
    commit(addPathToTree(nodes, trimmed))
    setQuickPath('')
  }

  async function copyText(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
      setCopy('Copied')
      window.setTimeout(() => setCopy(''), 1600)
    } catch {
      setCopy('Copy failed')
    }
  }

  const fileCount = nodes.filter((n) => !n.folder).length
  const folderCount = nodes.filter((n) => n.folder).length

  return (
    <section className="nv-dev nv-filetree-card">
      <header>
        <FolderTree size={16} aria-hidden="true" />
        <strong>File tree</strong>
        <span className="nv-filetree-stats">
          {nodes.length === 0
            ? 'Empty'
            : `${folderCount} ${folderCount === 1 ? 'folder' : 'folders'} · ${fileCount} ${fileCount === 1 ? 'file' : 'files'}`}
        </span>
        {onChange && editing && (
          <button
            type="button"
            className="nv-filetree-mode"
            onClick={() => setMode(mode === 'builder' ? 'raw' : 'builder')}
          >
            <Code2 size={13} aria-hidden="true" />
            {mode === 'builder' ? 'Raw text' : 'Builder'}
          </button>
        )}
        {onChange && (
          <button
            type="button"
            onClick={() => {
              setEditing(!editing)
              setCopy('')
            }}
          >
            {editing ? 'Done' : 'Edit'}
          </button>
        )}
        <button type="button" onClick={() => void copyText()}>
          <Copy size={13} aria-hidden="true" />
          {copy || 'Copy'}
        </button>
      </header>

      {editing && onChange ? (
        mode === 'raw' ? (
          <>
            <textarea
              autoFocus
              rows={4}
              spellCheck={false}
              aria-label="File tree content"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false)
                if (e.key === 'Tab' && !e.shiftKey) {
                  e.preventDefault()
                  const input = e.currentTarget
                  const offset = input.selectionStart
                  onChange(value.slice(0, offset) + '  ' + value.slice(input.selectionEnd))
                  requestAnimationFrame(() => input.setSelectionRange(offset + 2, offset + 2))
                }
              }}
            />
            <small>Indent two spaces per level. End folder names with /.</small>
          </>
        ) : (
          <div className="nv-filetree-builder">
            {nodes.length > 0 ? (
              <div className="nv-filetree-rows">
                {nodes.map((node, i) => {
                  const maxDepth = i > 0 ? nodes[i - 1].depth + 1 : 0
                  return (
                    <div
                      key={i}
                      className="nv-filetree-row"
                      style={{ paddingLeft: 10 + node.depth * 18 }}
                    >
                      {node.depth > 0 && (
                        <span
                          className="nv-filetree-guides"
                          aria-hidden="true"
                          style={{ width: node.depth * 18 }}
                        >
                          {Array.from({ length: node.depth }).map((_, d) => (
                            <span key={d} style={{ left: 10 + d * 18 + 6 }} />
                          ))}
                        </span>
                      )}
                      <button
                        type="button"
                        className="nv-filetree-kind"
                        aria-label={`Change ${node.name || 'item'} to ${node.folder ? 'file' : 'folder'}`}
                        title={node.folder ? 'Folder (click for file)' : 'File (click for folder)'}
                        onClick={() => updateNode(i, { folder: !node.folder })}
                      >
                        {node.folder ? <Folder size={14} /> : <File size={13} />}
                      </button>
                      <input
                        className="nv-filetree-name"
                        aria-label={`Item ${i + 1} name`}
                        spellCheck={false}
                        value={node.name}
                        onChange={(e) => {
                          const raw = e.target.value
                          if (raw.endsWith('/')) {
                            updateNode(i, { name: raw.replace(/\/+$/, ''), folder: true })
                          } else {
                            updateNode(i, { name: raw })
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Tab') {
                            e.preventDefault()
                            adjustDepth(i, e.shiftKey ? -1 : 1)
                          } else if (e.key === 'Enter') {
                            e.preventDefault()
                            const next = [...nodes]
                            next.splice(i + 1, 0, {
                              depth: node.depth,
                              name: 'new-file.ts',
                              folder: false
                            })
                            commit(next)
                          }
                        }}
                      />
                      <div className="nv-filetree-row-actions">
                        {node.folder && (
                          <>
                            <button
                              type="button"
                              aria-label={`Add file inside ${node.name}`}
                              title="Add file inside folder"
                              onClick={() =>
                                commit(
                                  insertChildAt(nodes, i, {
                                    depth: node.depth + 1,
                                    name: 'index.ts',
                                    folder: false
                                  })
                                )
                              }
                            >
                              <FilePlus2 size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Add folder inside ${node.name}`}
                              title="Add subfolder"
                              onClick={() =>
                                commit(
                                  insertChildAt(nodes, i, {
                                    depth: node.depth + 1,
                                    name: 'subfolder',
                                    folder: true
                                  })
                                )
                              }
                            >
                              <FolderPlus size={13} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={node.depth === 0}
                          aria-label={`Outdent ${node.name}`}
                          title="Outdent (Shift+Tab)"
                          onClick={() => adjustDepth(i, -1)}
                        >
                          <IndentDecrease size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={node.depth >= maxDepth}
                          aria-label={`Indent ${node.name}`}
                          title="Indent (Tab)"
                          onClick={() => adjustDepth(i, 1)}
                        >
                          <IndentIncrease size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={i === 0}
                          aria-label={`Move ${node.name} up`}
                          title="Move up"
                          onClick={() => moveNode(i, -1)}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={i === nodes.length - 1}
                          aria-label={`Move ${node.name} down`}
                          title="Move down"
                          onClick={() => moveNode(i, 1)}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${node.name}`}
                          title="Remove"
                          onClick={() => removeNode(i)}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="nv-filetree-empty">
                Add a path like <code>src/components/Button.tsx</code> or use the buttons below.
              </p>
            )}

            <div className="nv-filetree-addbar">
              <input
                className="nv-filetree-path-input"
                aria-label="Add path"
                placeholder="Type a path (e.g. src/components/Button.tsx)"
                spellCheck={false}
                value={quickPath}
                onChange={(e) => setQuickPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addQuickPath()
                  }
                }}
              />
              <button
                type="button"
                className="nv-filetree-addbtn"
                disabled={!quickPath.trim()}
                onClick={addQuickPath}
              >
                <Plus size={13} aria-hidden="true" />
                Add
              </button>
              <button
                type="button"
                className="nv-filetree-addbtn"
                onClick={() =>
                  commit([...nodes, { depth: 0, name: 'new-file.ts', folder: false }])
                }
              >
                <FilePlus2 size={13} aria-hidden="true" />
                File
              </button>
              <button
                type="button"
                className="nv-filetree-addbtn"
                onClick={() =>
                  commit([...nodes, { depth: 0, name: 'new-folder', folder: true }])
                }
              >
                <FolderPlus size={13} aria-hidden="true" />
                Folder
              </button>
            </div>
          </div>
        )
      ) : (
        <div
          className="nv-dev-body nv-filetree-preview"
          onDoubleClick={() => {
            if (onChange) setEditing(true)
          }}
        >
          {nodes.length === 0 ? (
            <div className="nv-filetree-empty">
              {onChange ? 'Click Edit to add files and folders.' : 'Empty file tree'}
            </div>
          ) : (
            nodes.map((node, i) => (
              <div
                key={i}
                className="nv-tree-line nv-filetree-preview-line"
                style={{ paddingLeft: 12 + node.depth * 18 }}
              >
                {node.depth > 0 && (
                  <span
                    className="nv-filetree-guides"
                    aria-hidden="true"
                    style={{ width: node.depth * 18 }}
                  >
                    {Array.from({ length: node.depth }).map((_, d) => (
                      <span key={d} style={{ left: 12 + d * 18 + 6 }} />
                    ))}
                  </span>
                )}
                {node.folder ? <Folder size={15} /> : <File size={14} />}
                <span>{node.folder ? `${node.name}/` : node.name}</span>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  )
}
