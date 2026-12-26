export function formatSqlBasic(raw: string): string {
  const keywords = new Set([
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
  ])
  const clauses = new Set([
    'FROM',
    'WHERE',
    'GROUP BY',
    'HAVING',
    'ORDER BY',
    'LIMIT',
    'LEFT JOIN',
    'RIGHT JOIN',
    'INNER JOIN',
    'JOIN',
    'VALUES',
    'SET'
  ])
  const tokenPattern =
    /'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\r\n]*(?:\r?\n)?|\/\*[\s\S]*?\*\/|\b(?:GROUP\s+BY|ORDER\s+BY|INSERT\s+INTO|DELETE\s+FROM|LEFT\s+JOIN|RIGHT\s+JOIN|INNER\s+JOIN|CREATE\s+TABLE|SELECT|FROM|WHERE|HAVING|LIMIT|VALUES|UPDATE|SET|JOIN|ON|AND|OR)\b|\s+/gi
  const formatted = raw.trim().replace(tokenPattern, (token) => {
    if (
      token.startsWith("'") ||
      token.startsWith('"') ||
      token.startsWith('--') ||
      token.startsWith('/*')
    ) {
      return token
    }
    if (/^\s+$/.test(token)) return ' '
    const normalized = token.replace(/\s+/g, ' ').toUpperCase()
    if (!keywords.has(normalized)) return token
    return clauses.has(normalized) ? `\n${normalized}` : normalized
  })
  return `${formatted.replace(/ \n/g, '\n')}\n`
}
