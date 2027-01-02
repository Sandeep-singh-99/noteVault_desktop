export type DocumentValidation =
  | { ok: true }
  | { ok: false; format: string; error: string }

const JSON_FORMATS: Record<string, string> = {
  excalidraw: 'Excalidraw drawing',
  archflow: 'ArchFlow diagram',
  json: 'JSON file'
}

export function validateDocumentBody(
  fileName: string | undefined,
  body: string
): DocumentValidation {
  if (!fileName) return { ok: true }
  const dot = fileName.lastIndexOf('.')
  if (dot < 0) return { ok: true }
  const ext = fileName.slice(dot + 1).toLowerCase()
  const format = JSON_FORMATS[ext]
  if (!format) return { ok: true }

  const trimmed = body.trim()
  // Empty newly created files are valid; editors initialize defaults cleanly.
  if (!trimmed) return { ok: true }

  try {
    const parsed = JSON.parse(trimmed)
    if (ext !== 'json' && (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))) {
      return {
        ok: false,
        format,
        error: `Expected a JSON object for this ${format}.`
      }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      format,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.'
    }
  }
}
