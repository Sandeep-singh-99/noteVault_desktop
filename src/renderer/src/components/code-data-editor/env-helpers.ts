export interface EnvEntry {
  line: number
  key: string
  value: string
  quoted?: '"' | "'"
}

export interface EnvParseResult {
  valid: boolean
  error?: string
  duplicates: string[]
  entries: EnvEntry[]
}

export function parseEnv(raw: string): EnvParseResult {
  const entries: EnvEntry[] = []
  const seen = new Set<string>()
  const duplicates: string[] = []
  const lines = raw.split(/\r?\n/)

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const clean = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed
    const eq = clean.indexOf('=')
    if (eq <= 0) {
      return { valid: false, error: `Line ${i + 1}: expected KEY=VALUE`, duplicates, entries }
    }
    const key = clean.slice(0, eq).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      return { valid: false, error: `Line ${i + 1}: invalid key "${key}"`, duplicates, entries }
    }
    if (seen.has(key)) duplicates.push(key)
    seen.add(key)

    let val = clean.slice(eq + 1).trim()
    let quoted: '"' | "'" | undefined
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      quoted = val[0] as '"' | "'"
      val = val.slice(1, -1)
    } else {
      const hashIdx = val.indexOf(' #')
      if (hashIdx >= 0) val = val.slice(0, hashIdx).trim()
    }
    entries.push({ line: i + 1, key, value: val, quoted })
  }

  return { valid: true, duplicates, entries }
}

export function serializeEnvEntries(entries: EnvEntry[]): string {
  return (
    entries
      .map((e) => {
        const needsQuotes = e.quoted || /\s|#/.test(e.value)
        const q = e.quoted ?? '"'
        return needsQuotes ? `${e.key}=${q}${e.value}${q}` : `${e.key}=${e.value}`
      })
      .join('\n') + (entries.length ? '\n' : '')
  )
}

export function sortEnvEntries(raw: string): string {
  const parsed = parseEnv(raw)
  if (!parsed.valid) return raw
  const comments = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.startsWith('#'))
  const sorted = [...parsed.entries].sort((a, b) => a.key.localeCompare(b.key))
  return [...comments, ...serializeEnvEntries(sorted).trimEnd().split('\n')].filter(Boolean).join('\n') + '\n'
}

export function envToJson(raw: string): string {
  const parsed = parseEnv(raw)
  const obj: Record<string, string> = {}
  for (const e of parsed.entries) obj[e.key] = e.value
  return JSON.stringify(obj, null, 2)
}

export function maskEnvValues(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) return line
      const eq = line.indexOf('=')
      if (eq <= 0) return line
      return `${line.slice(0, eq + 1)}••••••••`
    })
    .join('\n')
}
