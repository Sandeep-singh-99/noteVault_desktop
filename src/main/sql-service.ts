import { createRequire } from 'module'
import { dirname, join } from 'path'
import { Worker } from 'worker_threads'

const require = createRequire(import.meta.url)

const DEFAULT_TIMEOUT_MS = 5000
const MAX_ROWS_PER_RESULT = 1000

export interface SqlResultSet {
  columns: string[]
  values: unknown[][]
  totalRows?: number
  truncated?: boolean
}

export interface SqlExecutionResult {
  ok: boolean
  results?: SqlResultSet[]
  rowsModified?: number
  durationMs: number
  error?: string
}

const WORKER_SCRIPT = `
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const initSqlJs = require(workerData.sqlJsPath);

(async () => {
  let db = null;
  try {
    const wasmBinary = fs.readFileSync(workerData.wasmPath);
    const SQL = await initSqlJs({ wasmBinary });
    db = new SQL.Database();
    const maxRows = workerData.maxRows;
    const results = [];
    for (const statement of db.iterateStatements(workerData.query)) {
      const columns = statement.getColumnNames();
      const values = [];
      let truncated = false;
      while (statement.step()) {
        if (values.length === maxRows) {
          truncated = true;
          break;
        }
        values.push(statement.get());
      }
      if (columns.length) {
        results.push({ columns, values, totalRows: truncated ? undefined : values.length, truncated });
      }
    }
    const rowsModified = db.getRowsModified();
    parentPort.postMessage({ ok: true, results, rowsModified });
  } catch (err) {
    parentPort.postMessage({
      ok: false,
      error: err && err.message ? String(err.message) : 'SQL execution failed'
    });
  } finally {
    if (db) {
      try { db.close(); } catch {}
    }
  }
})();
`

export async function executeSqlQuery(
  query: string,
  options?: { timeoutMs?: number; maxRows?: number }
): Promise<SqlExecutionResult> {
  const start = performance.now()
  const trimmed = typeof query === 'string' ? query.trim() : ''
  if (!trimmed) {
    return {
      ok: false,
      durationMs: 0,
      error: 'No SQL statements to execute.'
    }
  }

  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const maxRows = Math.max(
    1,
    Math.min(MAX_ROWS_PER_RESULT, Math.floor(options?.maxRows || MAX_ROWS_PER_RESULT))
  )
  const sqlJsPath = require.resolve('sql.js')
  const wasmPath = join(dirname(sqlJsPath), 'sql-wasm.wasm')

  return new Promise<SqlExecutionResult>((resolve) => {
    let settled = false
    const worker = new Worker(WORKER_SCRIPT, {
      eval: true,
      workerData: { query: trimmed, sqlJsPath, wasmPath, maxRows },
      resourceLimits: { maxOldGenerationSizeMb: 256 }
    })

    const finish = (res: SqlExecutionResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(res)
    }

    const timer = setTimeout(() => {
      void worker.terminate()
      finish({
        ok: false,
        durationMs: Math.round((performance.now() - start) * 100) / 100,
        error: `Query timed out after ${timeoutMs}ms (possible infinite loop or heavy join).`
      })
    }, timeoutMs)

    worker.on(
      'message',
      (msg: { ok: boolean; results?: SqlResultSet[]; rowsModified?: number; error?: string }) => {
        finish({
          ...msg,
          durationMs: Math.round((performance.now() - start) * 100) / 100
        })
      }
    )

    worker.on('error', (err) => {
      finish({
        ok: false,
        durationMs: Math.round((performance.now() - start) * 100) / 100,
        error: err.message || 'SQL worker error'
      })
    })

    worker.on('exit', (code) => {
      if (!settled && code !== 0) {
        finish({
          ok: false,
          durationMs: Math.round((performance.now() - start) * 100) / 100,
          error: `SQL worker exited unexpectedly (code ${code}).`
        })
      }
    })
  })
}
