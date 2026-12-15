export type CodeDataKind = 'json' | 'yaml' | 'sql' | 'env'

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
