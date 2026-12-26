export type CodeDataKind = 'json' | 'yaml' | 'sql' | 'env'

export function createDefaultCodeDataBody(_kind: CodeDataKind, _fileName: string): string {
  return ''
}
