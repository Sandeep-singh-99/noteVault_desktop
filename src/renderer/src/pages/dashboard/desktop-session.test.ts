import assert from 'node:assert/strict'
import { test } from 'node:test'

const { restoreSession } = await import(new URL('./desktop-session.ts', import.meta.url).href)

test('session restoration keeps pinned tabs first and drops stale or trashed documents', () => {
  const notes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd', trashed: true }]
  const raw = JSON.stringify({
    tabs: ['a', 'b', 'a', 'd'],
    active: 'd',
    pins: ['b', 'missing'],
    closed: ['d', 'a', 'c', 'missing'],
    folders: ['f', 'old'],
    icons: { f: '💡', old: '⭐' }
  })
  assert.deepEqual(restoreSession(raw, notes, [{ id: 'f' }]), {
    tabs: ['b', 'a'],
    active: 'home',
    pins: ['b'],
    closed: ['c'],
    folders: ['f'],
    icons: { f: '💡' }
  })
  assert.equal(restoreSession('{', notes, []).active, 'home')
  assert.equal(restoreSession('{"tabs":["a"],"active":"a"}', notes, []).active, 'a')
})

test('desktop colors preserve legacy choices and validate custom themes', async () => {
  const { readColors, readSavedThemes, defaultColors } = await import(
    new URL('../../lib/desktop-colors.ts', import.meta.url).href
  )
  assert.deepEqual(readColors({ palette: 'Ocean', accent: '#005577' }), {
    ...defaultColors,
    palette: 'Ocean',
    accent: '#005577'
  })
  assert.deepEqual(readColors({ palette: 'missing', tint: 'invalid', strength: -1 }), defaultColors)
  const custom = { name: 'Lake', tint: '#334455', strength: 0, palette: 'Mint', accent: '#6699AA' }
  assert.deepEqual(readSavedThemes([null, {}, custom]), [{ ...defaultColors, ...custom }])
  const effects = {
    workspaceEffect: 'Frosted',
    accentEffect: 'Glow',
    workspaceAmount: 75,
    accentAmount: 12
  }
  assert.deepEqual(readSavedThemes([{ ...custom, ...effects }]), [{ ...custom, ...effects }])
  assert.deepEqual(
    readColors({
      workspaceEffect: 'Glow',
      accentEffect: 'Frosted',
      workspaceAmount: -1,
      accentAmount: 101
    }),
    defaultColors
  )
})
