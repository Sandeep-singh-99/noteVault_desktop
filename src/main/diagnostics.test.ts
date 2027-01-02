import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const { computeVaultStats, summarizeGpuInfo } = (await import(
  new URL('./diagnostics.ts', import.meta.url).href
)) as typeof import('./diagnostics')

test('summarizeGpuInfo detects active hardware GPU and software fallback', () => {
  const hw = summarizeGpuInfo(
    {
      gpuDevice: [
        { active: false, description: 'Intel Iris Xe' },
        { active: true, description: 'NVIDIA GeForce RTX 4060' }
      ]
    },
    { gpu_compositing: 'enabled' }
  )
  assert.deepEqual(hw, {
    name: 'NVIDIA GeForce RTX 4060',
    active: true,
    hardwareAcceleration: 'Enabled'
  })

  const sw = summarizeGpuInfo({}, { gpu_compositing: 'unavailable_software' })
  assert.deepEqual(sw, {
    name: 'Software renderer',
    active: false,
    hardwareAcceleration: 'Software only'
  })

  const disabled = summarizeGpuInfo(
    { auxAttributes: { glRenderer: 'ANGLE (Basic)' } },
    { gpu_compositing: 'disabled_off' }
  )
  assert.deepEqual(disabled, {
    name: 'ANGLE (Basic)',
    active: false,
    hardwareAcceleration: 'Disabled'
  })
})

test('computeVaultStats counts nested files and total bytes safely', async () => {
  const root = await mkdtemp(join(tmpdir(), 'notevault-diag-'))
  try {
    await mkdir(join(root, 'notes'), { recursive: true })
    await writeFile(join(root, 'a.md'), 'hello')
    await writeFile(join(root, 'notes', 'b.md'), 'world!')
    const stats = await computeVaultStats(root)
    assert.equal(stats.fileCount, 2)
    assert.equal(stats.totalBytes, 11)
    assert.equal(stats.path, root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
