import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const { appendCrashLog, formatCrashLogEntry, safeExecuteIpc } = (await import(
  new URL('./crash-guard.ts', import.meta.url).href
)) as typeof import('./crash-guard')

test('formatCrashLogEntry formats Error, string, and circular objects safely', () => {
  const ts = new Date('2027-01-02T00:00:00.000Z')
  const errEntry = formatCrashLogEntry('main:test', new Error('boom'), ts)
  assert.match(errEntry, /\[2027-01-02T00:00:00\.000Z\] \[main:test\] Error: boom/)

  const strEntry = formatCrashLogEntry('ipc:save', 'disk full', ts)
  assert.equal(strEntry, '[2027-01-02T00:00:00.000Z] [ipc:save] disk full\n')

  const circular: Record<string, unknown> = {}
  circular.self = circular
  const circEntry = formatCrashLogEntry('circular', circular, ts)
  assert.ok(circEntry.includes('[object Object]'))
})

test('appendCrashLog writes crash.log and safeExecuteIpc catches throws', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'notevault-crash-'))
  try {
    await appendCrashLog(dir, 'test:entry', new Error('sample failure'))
    const okResult = await safeExecuteIpc('test:ok', dir, () => 42)
    assert.equal(okResult, 42)

    const errResult = await safeExecuteIpc('test:fail', dir, () => {
      throw new Error('handler exploded')
    })
    assert.deepEqual(errResult, { ok: false, error: 'handler exploded' })

    const log = await readFile(join(dir, 'crash.log'), 'utf8')
    assert.ok(log.includes('sample failure'))
    assert.ok(log.includes('[ipc:test:fail]'))
    assert.ok(log.includes('handler exploded'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
