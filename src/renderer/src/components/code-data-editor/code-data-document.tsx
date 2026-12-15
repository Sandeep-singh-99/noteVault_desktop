import { useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json } from '@codemirror/lang-json'
import { sql } from '@codemirror/lang-sql'
import { yaml as yamlLang } from '@codemirror/lang-yaml'
import { dump as dumpYaml, load as loadYaml } from 'js-yaml'
import {
  AlertCircle,
  ArrowDownAZ,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Database,
  Download,
  Expand,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  KeyRound,
  ListTree,
  Minimize2,
  Play,
  Plus,
  Shrink,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { HintTooltip } from '@/components/ui/tooltip'
import { envToJson, maskEnvValues, parseEnv, serializeEnvEntries, sortEnvEntries } from './env-helpers'

export type CodeDataKind = 'json' | 'yaml' | 'sql' | 'env'

interface CodeDataDocumentProps {
  appTheme: 'light' | 'dark'
  noteId: string
  fileName: string
  kind: CodeDataKind
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

export function createDefaultCodeDataBody(kind: CodeDataKind, fileName: string): string {
  if (kind === 'json') {
    return JSON.stringify(
      {
        name: fileName.replace(/\.json$/i, ''),
        version: '1.0.0',
        items: [
          { id: 1, title: 'Alpha', status: 'active', score: 94 },
          { id: 2, title: 'Beta', status: 'pending', score: 82 }
        ]
      },
      null,
      2
    )
  }
  if (kind === 'yaml') {
    return `name: ${fileName.replace(/\.(yaml|yml)$/i, '')}\nversion: 1.0.0\nservices:\n  api:\n    port: 8080\n    enabled: true\n  worker:\n    concurrency: 4\n`
  }
  if (kind === 'env') {
    return `# ${fileName}\nPORT=3000\nNODE_ENV=development\nAPI_KEY=change-me\n`
  }
  return `-- ${fileName}\nCREATE TABLE IF NOT EXISTS tasks (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  status TEXT NOT NULL,\n  points INTEGER DEFAULT 0\n);\n\nINSERT INTO tasks (title, status, points) VALUES\n  ('Design schema', 'done', 5),\n  ('Build SQL runner', 'active', 8),\n  ('Write tests', 'pending', 3);\n\nSELECT id, title, status, points\nFROM tasks\nORDER BY points DESC;\n`
}

function sortJsonKeys(input: unknown): unknown {
  if (Array.isArray(input)) return input.map(sortJsonKeys)
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(input as Record<string, unknown>).sort()) {
      out[key] = sortJsonKeys((input as Record<string, unknown>)[key])
    }
    return out
  }
  return input
}

function formatSqlBasic(raw: string): string {
  const keywords = [
    'SELECT',
    'FROM',
    'WHERE',
    'GROUP BY',
    'HAVING',
    'ORDER BY',
    'LIMIT',
    'INSERT INTO',
    'VALUES',
    'UPDATE',
    'SET',
    'DELETE FROM',
    'LEFT JOIN',
    'RIGHT JOIN',
    'INNER JOIN',
    'JOIN',
    'ON',
    'CREATE TABLE',
    'AND',
    'OR'
  ]
  let formatted = raw.trim().replace(/\s+/g, ' ')
  for (const kw of keywords) {
    const regex = new RegExp(`\\b${kw}\\b`, 'gi')
    formatted = formatted.replace(regex, kw)
  }
  for (const kw of ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'VALUES', 'SET']) {
    formatted = formatted.replace(new RegExp(`\\s+(${kw})\\b`, 'g'), `\n$1`)
  }
  return `${formatted}\n`
}

export function CodeDataDocument({
  appTheme,
  noteId,
  fileName,
  kind,
  heading,
  value,
  readOnly,
  onChange
}: CodeDataDocumentProps): JSX.Element {
  const [viewMode, setViewMode] = useState<'code' | 'tree' | 'table' | 'outline'>('code')
  const [copied, setCopied] = useState(false)
  const [maskSecrets, setMaskSecrets] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [runningSql, setRunningSql] = useState(false)
  const [sqlOutput, setSqlOutput] = useState<{
    ok: boolean
    results?: Array<{
      columns: string[]
      values: unknown[][]
      totalRows?: number
      truncated?: boolean
    }>
    rowsModified?: number
    durationMs: number
    error?: string
  } | null>(null)
  const containerRef = useRef<HTMLElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setViewMode('code')
    setSqlOutput(null)
  }, [noteId, kind])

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

  const extensions = useMemo(() => {
    if (kind === 'json') return [json()]
    if (kind === 'yaml') return [yamlLang()]
    return [sql()]
  }, [kind])

  const parsedState = useMemo<{
    valid: boolean
    error?: string
    data?: unknown
  }>(() => {
    const trimmed = value.trim()
    if (!trimmed) return { valid: true, data: null }
    try {
      if (kind === 'json') {
        return { valid: true, data: JSON.parse(trimmed) }
      }
      if (kind === 'yaml') {
        return { valid: true, data: loadYaml(trimmed) }
      }
      if (kind === 'env') {
        const res = parseEnv(trimmed)
        if (!res.valid) return { valid: false, error: res.error }
        const entries: Record<string, string> = {}
        for (const e of res.entries) {
          entries[e.key] = maskSecrets ? '••••••••' : e.value
        }
        return { valid: true, data: entries }
      }
      return { valid: true, data: trimmed }
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Syntax error'
      }
    }
  }, [value, kind, maskSecrets])

  const parsedEnv = useMemo(() => (kind === 'env' ? parseEnv(value) : null), [kind, value])
  const [newEnvKey, setNewEnvKey] = useState('')
  const [newEnvVal, setNewEnvVal] = useState('')

  const sqlStatements = useMemo(() => {
    if (kind !== 'sql') return []
    const lines = value.split('\n')
    const out: Array<{ line: number; kind: string; preview: string }> = []
    lines.forEach((lineText, idx) => {
      const m = /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH)\b/i.exec(lineText)
      if (m) {
        out.push({
          line: idx + 1,
          kind: m[1].toUpperCase(),
          preview: lineText.trim().slice(0, 80)
        })
      }
    })
    return out
  }, [kind, value])

  const tableData = useMemo<{ columns: string[]; rows: Array<Record<string, unknown>> } | null>(() => {
    if (!parsedState.valid || parsedState.data === undefined || parsedState.data === null) return null
    const d = parsedState.data
    let arr: Array<Record<string, unknown>> | null = null
    if (Array.isArray(d) && d.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
      arr = d as Array<Record<string, unknown>>
    } else if (!Array.isArray(d) && typeof d === 'object') {
      const obj = d as Record<string, unknown>
      const firstArrayVal = Object.values(obj).find(
        (v) => Array.isArray(v) && v.length > 0 && v.every((x) => x && typeof x === 'object' && !Array.isArray(x))
      )
      if (firstArrayVal) {
        arr = firstArrayVal as Array<Record<string, unknown>>
      } else {
        arr = Object.entries(obj).map(([key, val]) => ({ key, value: val }))
      }
    }
    if (!arr || arr.length === 0) return null
    const colSet = new Set<string>()
    arr.forEach((row) => Object.keys(row).forEach((k) => colSet.add(k)))
    return { columns: Array.from(colSet), rows: arr }
  }, [parsedState])

  function handleFormat(): void {
    if (readOnly) return
    try {
      if (kind === 'json') {
        const obj = JSON.parse(value)
        onChange(JSON.stringify(obj, null, 2))
        toast.success('Formatted JSON')
      } else if (kind === 'yaml') {
        const obj = loadYaml(value)
        onChange(dumpYaml(obj, { indent: 2, lineWidth: 100 }))
        toast.success('Formatted YAML')
      } else if (kind === 'env') {
        const cleaned = value
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
          .join('\n')
        onChange(cleaned ? `${cleaned}\n` : '')
        toast.success('Cleaned .env')
      } else {
        onChange(formatSqlBasic(value))
        toast.success('Formatted SQL')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot format invalid syntax')
    }
  }

  function handleMinifyJson(): void {
    if (readOnly || kind !== 'json') return
    try {
      onChange(JSON.stringify(JSON.parse(value)))
      toast.success('Minified JSON')
    } catch {
      toast.error('Invalid JSON')
    }
  }

  function handleSortKeys(): void {
    if (readOnly || kind !== 'json') return
    try {
      onChange(JSON.stringify(sortJsonKeys(JSON.parse(value)), null, 2))
      toast.success('Sorted JSON keys')
    } catch {
      toast.error('Invalid JSON')
    }
  }

  function handleCopy(): void {
    void navigator.clipboard.writeText(value)
    setCopied(true)
    toast.success('Copied to clipboard')
    window.setTimeout(() => setCopied(false), 1400)
  }

  function handleExport(): void {
    const ext = kind === 'yaml' ? 'yaml' : kind
    const mime =
      kind === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/plain;charset=utf-8'
    const blob = new Blob([value], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName || `data.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(file: File): void {
    void file.text().then((text) => {
      onChange(text)
      toast.success(`Imported ${file.name}`)
    })
  }

  async function runSql(): Promise<void> {
    if (kind !== 'sql' || runningSql) return
    if (!window.api?.sql?.execute) {
      setSqlOutput({
        ok: false,
        durationMs: 0,
        error: 'SQL execution requires the desktop Electron runtime.'
      })
      return
    }
    setRunningSql(true)
    try {
      const res = await window.api.sql.execute(value)
      setSqlOutput(res)
    } finally {
      setRunningSql(false)
    }
  }

  function exportSqlResultCsv(result: { columns: string[]; values: unknown[][] }, index: number): void {
    const escape = (v: unknown) => {
      const s = v === null || v === undefined ? '' : String(v)
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const lines = [
      result.columns.map(escape).join(','),
      ...result.values.map((row) => row.map(escape).join(','))
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileName.replace(/\.sql$/i, '')}-result-${index + 1}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const Icon = kind === 'env' ? KeyRound : kind === 'sql' ? Database : FileJson

  return (
    <article
      ref={containerRef}
      className="vault-code-data-document"
      data-fullscreen={isFullscreen || undefined}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.yaml,.yml,.sql,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleImport(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <Icon size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex flex-wrap items-center gap-1.5">
          {kind !== 'sql' && (
            <span
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
                parsedState.valid
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-destructive/15 text-destructive'
              }`}
              title={parsedState.error || 'Syntax valid'}
            >
              {parsedState.valid ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
              {parsedState.valid ? 'Valid' : 'Invalid'}
            </span>
          )}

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

      <div className="vault-xlsx-ribbon" role="toolbar" aria-label="Code and data actions">
        <div className="vault-pptx-ribbon-group">
          <Button
            type="button"
            variant={viewMode === 'code' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 cursor-pointer gap-1 px-2 text-xs"
            onClick={() => setViewMode('code')}
          >
            <Code2 size={13} /> Code
          </Button>
          {(kind === 'json' || kind === 'yaml') && (
            <Button
              type="button"
              variant={viewMode === 'tree' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => setViewMode('tree')}
            >
              <ListTree size={13} /> Tree
            </Button>
          )}
          {(kind === 'json' || kind === 'env') && (
            <Button
              type="button"
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => setViewMode('table')}
            >
              <Table2 size={13} /> Table
            </Button>
          )}
          {kind === 'sql' && (
            <Button
              type="button"
              variant={viewMode === 'outline' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => setViewMode('outline')}
            >
              <ListTree size={13} /> Outline ({sqlStatements.length})
            </Button>
          )}
        </div>

        <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

        {!readOnly && (
          <div className="vault-pptx-ribbon-group">
            {kind === 'sql' && (
              <HintTooltip label="Run SQL (Ctrl+Enter)">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={runningSql}
                  className="h-7 cursor-pointer gap-1 px-2.5 text-xs"
                  onClick={() => void runSql()}
                >
                  <Play size={12} className="fill-current" />
                  {runningSql ? 'Running…' : 'Run'}
                </Button>
              </HintTooltip>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={handleFormat}
            >
              <Sparkles size={13} /> Format
            </Button>
            {kind === 'json' && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={handleMinifyJson}
                >
                  <Minimize2 size={13} /> Minify
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={handleSortKeys}
                >
                  <ArrowDownAZ size={13} /> Sort Keys
                </Button>
              </>
            )}
            {kind === 'env' && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={() => setMaskSecrets((v) => !v)}
                >
                  {maskSecrets ? <Eye size={13} /> : <EyeOff size={13} />}
                  {maskSecrets ? 'Reveal' : 'Mask'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={() => {
                    onChange(sortEnvEntries(value))
                    toast.success('Sorted .env keys')
                  }}
                >
                  <ArrowDownAZ size={13} /> Sort Keys
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={() => {
                    void navigator.clipboard.writeText(envToJson(value))
                    toast.success('Copied .env as JSON')
                  }}
                >
                  <Copy size={13} /> JSON
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer gap-1 px-2 text-xs"
                  onClick={() => {
                    const example = value
                      .split(/\r?\n/)
                      .map((l) => {
                        const eq = l.indexOf('=')
                        return eq > 0 && !l.trim().startsWith('#') ? `${l.slice(0, eq + 1)}` : l
                      })
                      .join('\n')
                    void navigator.clipboard.writeText(example)
                    toast.success('Copied .env.example')
                  }}
                >
                  <Copy size={13} /> .env.example
                </Button>
              </>
            )}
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
        )}

        <div className="vault-pptx-ribbon-group ml-auto">
          <HintTooltip label="Copy contents to clipboard">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={handleCopy}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </HintTooltip>
          <HintTooltip label={`Export as .${kind}`}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={handleExport}
            >
              <Download size={13} /> Export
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

      {!parsedState.valid && parsedState.error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
          {parsedState.error}
        </div>
      )}
      {parsedEnv?.valid && parsedEnv.duplicates.length > 0 && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300">
          Duplicate key(s): {parsedEnv.duplicates.join(', ')}
        </div>
      )}

      <div
        className="vault-code-data-body"
        onKeyDown={(e) => {
          if (kind === 'sql' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            void runSql()
          }
        }}
      >
        {viewMode === 'code' && (
          <CodeMirror
            theme={appTheme}
            value={kind === 'env' && maskSecrets ? maskEnvValues(value) : value}
            height="100%"
            editable={!readOnly && !(kind === 'env' && maskSecrets)}
            extensions={extensions}
            onChange={(val) => {
              if (kind === 'env' && maskSecrets) return
              onChange(val)
            }}
            basicSetup={{
              lineNumbers: true,
              foldGutter: true,
              highlightActiveLine: true,
              autocompletion: true
            }}
            className="h-full text-[13px]"
          />
        )}

        {viewMode === 'tree' && (
          <div className="h-full overflow-auto p-3 font-mono text-xs">
            {parsedState.valid ? (
              <JsonTreeNode name="root" value={parsedState.data} defaultOpen />
            ) : (
              <p className="text-muted-foreground">Fix syntax errors to view tree.</p>
            )}
          </div>
        )}

        {viewMode === 'table' && (
          <div className="h-full overflow-auto">
            {kind === 'env' && parsedEnv ? (
              <div className="space-y-2 p-2">
                <table className="vault-xlsx-grid w-full">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th className="px-2 text-left">Key</th>
                      <th className="px-2 text-left">Value</th>
                      <th className="w-20 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedEnv.entries.map((entry, idx) => (
                      <tr key={`${entry.key}-${idx}`}>
                        <th scope="row">{idx + 1}</th>
                        <td className="px-2 py-1 font-mono text-xs font-medium">{entry.key}</td>
                        <td className="px-2 py-1 font-mono text-xs">
                          <input
                            type={maskSecrets ? 'password' : 'text'}
                            readOnly={readOnly}
                            value={entry.value}
                            onChange={(e) => {
                              const next = parsedEnv.entries.map((item, i) =>
                                i === idx ? { ...item, value: e.target.value } : item
                              )
                              onChange(serializeEnvEntries(next))
                            }}
                            className="w-full bg-transparent outline-none"
                          />
                        </td>
                        <td className="px-1 py-1 text-right">
                          <div className="inline-flex items-center gap-0.5">
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="h-6 w-6"
                              aria-label={`Copy ${entry.key}`}
                              onClick={() => {
                                void navigator.clipboard.writeText(entry.value)
                                toast.success(`Copied ${entry.key}`)
                              }}
                            >
                              <Copy size={12} />
                            </Button>
                            {!readOnly && (
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                className="h-6 w-6 text-destructive"
                                aria-label={`Delete ${entry.key}`}
                                onClick={() =>
                                  onChange(serializeEnvEntries(parsedEnv.entries.filter((_, i) => i !== idx)))
                                }
                              >
                                <Trash2 size={12} />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!readOnly && (
                  <form
                    className="flex items-center gap-2 pt-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const k = newEnvKey.trim()
                      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) {
                        toast.error('Invalid variable name')
                        return
                      }
                      onChange(serializeEnvEntries([...parsedEnv.entries, { line: 0, key: k, value: newEnvVal }]))
                      setNewEnvKey('')
                      setNewEnvVal('')
                    }}
                  >
                    <input
                      placeholder="NEW_KEY"
                      value={newEnvKey}
                      onChange={(e) => setNewEnvKey(e.target.value)}
                      className="h-7 w-44 rounded border border-border bg-transparent px-2 font-mono text-xs outline-none"
                    />
                    <input
                      placeholder="value"
                      value={newEnvVal}
                      onChange={(e) => setNewEnvVal(e.target.value)}
                      className="h-7 flex-1 rounded border border-border bg-transparent px-2 font-mono text-xs outline-none"
                    />
                    <Button type="submit" size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs">
                      <Plus size={12} /> Add
                    </Button>
                  </form>
                )}
              </div>
            ) : tableData ? (
              <table className="vault-xlsx-grid w-full">
                <thead>
                  <tr>
                    <th className="w-10">#</th>
                    {tableData.columns.map((col) => (
                      <th key={col} className="px-2 text-left">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableData.rows.map((row, idx) => (
                    <tr key={idx}>
                      <th scope="row">{idx + 1}</th>
                      {tableData.columns.map((col) => {
                        const cell = row[col]
                        const text =
                          cell === null || cell === undefined
                            ? ''
                            : typeof cell === 'object'
                              ? JSON.stringify(cell)
                              : String(cell)
                        return (
                          <td key={col} className="max-w-xs truncate px-2 py-1 text-xs">
                            {text}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-4 text-xs text-muted-foreground">
                Table view is available for JSON objects or arrays of objects.
              </p>
            )}
          </div>
        )}

        {viewMode === 'outline' && (
          <div className="h-full overflow-auto p-3 space-y-1.5">
            {sqlStatements.length === 0 ? (
              <p className="text-xs text-muted-foreground">No SQL statements detected.</p>
            ) : (
              sqlStatements.map((stmt, idx) => (
                <div
                  key={`${stmt.line}-${idx}`}
                  className="flex items-center gap-2 rounded border border-border px-2.5 py-1.5 text-xs"
                >
                  <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                    {stmt.kind}
                  </span>
                  <span className="text-muted-foreground">L{stmt.line}</span>
                  <span className="truncate font-mono">{stmt.preview}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {kind === 'sql' && sqlOutput && (
        <section
          aria-label="SQL execution output"
          className="flex max-h-64 flex-none flex-col overflow-hidden rounded-lg border border-border bg-card"
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-2">
              {sqlOutput.ok ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={13} /> Query succeeded
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-destructive">
                  <AlertCircle size={13} /> SQL Error
                </span>
              )}
              <span className="text-muted-foreground">{sqlOutput.durationMs} ms</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="h-6 w-6 cursor-pointer"
              aria-label="Close SQL output"
              onClick={() => setSqlOutput(null)}
            >
              <X size={13} />
            </Button>
          </div>

          <div className="flex-1 overflow-auto p-2">
            {!sqlOutput.ok ? (
              <pre className="whitespace-pre-wrap rounded bg-destructive/10 p-2.5 font-mono text-xs text-destructive">
                {sqlOutput.error}
              </pre>
            ) : !sqlOutput.results || sqlOutput.results.length === 0 ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                Statement executed successfully ({sqlOutput.rowsModified ?? 0} rows affected).
              </p>
            ) : (
              <div className="space-y-3">
                {sqlOutput.results.map((res, rIdx) => (
                  <div key={rIdx} className="overflow-hidden rounded border border-border">
                    <div className="flex items-center justify-between border-b border-border bg-muted/30 px-2.5 py-1 text-[11px] text-muted-foreground">
                      <span>
                        Result {sqlOutput.results!.length > 1 ? `#${rIdx + 1} · ` : ''}
                        {res.values.length} rows × {res.columns.length} cols
                        {res.truncated
                          ? ` (showing first ${res.values.length})`
                          : ''}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 cursor-pointer gap-1 px-2 text-[11px]"
                        onClick={() => exportSqlResultCsv(res, rIdx)}
                      >
                        <Download size={11} /> .csv
                      </Button>
                    </div>
                    <div className="max-h-44 overflow-auto">
                      <table className="vault-xlsx-grid w-full">
                        <thead>
                          <tr>
                            <th className="w-10">#</th>
                            {res.columns.map((col, cIdx) => (
                              <th key={`${col}-${cIdx}`} className="px-2 text-left">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {res.values.map((row, rowIdx) => (
                            <tr key={rowIdx}>
                              <th scope="row">{rowIdx + 1}</th>
                              {row.map((val, colIdx) => (
                                <td key={colIdx} className="max-w-xs truncate px-2 py-1 text-xs">
                                  {val === null ? (
                                    <span className="italic text-muted-foreground">NULL</span>
                                  ) : (
                                    String(val)
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </article>
  )
}

function JsonTreeNode({
  name,
  value,
  defaultOpen = false
}: {
  name: string
  value: unknown
  defaultOpen?: boolean
}): JSX.Element {
  const [open, setOpen] = useState(defaultOpen)
  const isObject = value !== null && typeof value === 'object'
  const isArray = Array.isArray(value)

  if (!isObject) {
    const colorClass =
      typeof value === 'string'
        ? 'text-emerald-700 dark:text-emerald-300'
        : typeof value === 'number'
          ? 'text-blue-700 dark:text-blue-300'
          : typeof value === 'boolean'
            ? 'text-purple-700 dark:text-purple-300'
            : 'text-muted-foreground'
    return (
      <div className="flex items-center gap-1.5 py-0.5 pl-4">
        <span className="font-semibold text-foreground">{name}:</span>
        <span className={colorClass}>{JSON.stringify(value)}</span>
      </div>
    )
  }

  const entries = isArray
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>)

  return (
    <div className="py-0.5">
      <button
        type="button"
        className="flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 hover:bg-accent"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <span className="font-semibold">{name}</span>
        <span className="text-muted-foreground">
          {isArray ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="ml-3 border-l border-border pl-2">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} name={k} value={v} />
          ))}
        </div>
      )}
    </div>
  )
}
