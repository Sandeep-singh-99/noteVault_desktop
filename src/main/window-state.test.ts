import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { DisplayInfo } from './window-state'

const { clampWindowBounds, isWindowOffScreen, parseWindowState } = (await import(
  new URL('./window-state.ts', import.meta.url).href
)) as typeof import('./window-state')

const primary: DisplayInfo = {
  id: 1,
  workArea: { x: 0, y: 0, width: 1920, height: 1040 }
}

const secondary: DisplayInfo = {
  id: 2,
  workArea: { x: 1920, y: 0, width: 1440, height: 900 }
}

test('clampWindowBounds preserves valid bounds on matching display', () => {
  const result = clampWindowBounds(
    { x: 2100, y: 100, width: 1000, height: 700, isMaximized: true, displayId: 2 },
    [primary, secondary],
    primary,
    { width: 860, height: 560 }
  )
  assert.deepEqual(result, {
    x: 2100,
    y: 100,
    width: 1000,
    height: 700,
    isMaximized: true,
    displayId: 2
  })
})

test('clampWindowBounds pulls window back onto primary display when monitor disconnects', () => {
  const result = clampWindowBounds(
    { x: 2400, y: 120, width: 1200, height: 800, isMaximized: false, displayId: 2 },
    [primary],
    primary,
    { width: 860, height: 560 }
  )
  assert.equal(result.displayId, 1)
  assert.equal(result.width, 1200)
  assert.equal(result.height, 800)
  assert.equal(result.x, 720) // 1920 - 1200
  assert.equal(result.y, 120)
})

test('clampWindowBounds clamps oversized window and enforces minimum size', () => {
  const smallDisplay: DisplayInfo = {
    id: 3,
    workArea: { x: 0, y: 0, width: 1024, height: 600 }
  }
  const oversized = clampWindowBounds(
    { x: -50, y: -30, width: 1600, height: 900, isMaximized: false },
    [smallDisplay],
    smallDisplay,
    { width: 860, height: 560 }
  )
  assert.deepEqual(oversized, {
    x: 0,
    y: 0,
    width: 1024,
    height: 600,
    isMaximized: false,
    displayId: 3
  })

  const tooSmall = clampWindowBounds(
    { x: 10, y: 10, width: 400, height: 300, isMaximized: false },
    [smallDisplay],
    smallDisplay,
    { width: 860, height: 560 }
  )
  assert.equal(tooSmall.width, 860)
  assert.equal(tooSmall.height, 560)
})

test('clampWindowBounds centers when position is missing', () => {
  const result = clampWindowBounds(
    { width: 1000, height: 600, isMaximized: false },
    [primary],
    primary,
    { width: 860, height: 560 }
  )
  assert.equal(result.x, 460)
  assert.equal(result.y, 220)
})

test('isWindowOffScreen detects disconnected monitor coordinates', () => {
  assert.equal(
    isWindowOffScreen({ x: 2400, y: 100, width: 800, height: 600 }, [primary]),
    true
  )
  assert.equal(
    isWindowOffScreen({ x: 100, y: 100, width: 800, height: 600 }, [primary]),
    false
  )
  assert.equal(
    isWindowOffScreen({ x: 1890, y: 100, width: 800, height: 600 }, [primary]),
    true
  )
})

test('parseWindowState recovers from invalid JSON and deduplicates detached windows', () => {
  const corrupted = parseWindowState('{bad json')
  assert.equal(corrupted.main.width, 1280)
  assert.equal(corrupted.main.height, 820)
  assert.deepEqual(corrupted.detached, [])

  const parsed = parseWindowState(
    JSON.stringify({
      main: { x: 100.4, y: 200.6, width: 1100, height: 700, isMaximized: true, displayId: 2 },
      detached: [
        { noteId: 'n1', x: 50, y: 60, width: 900, height: 650, isMaximized: false, displayId: 1 },
        { noteId: 'n1', x: 999, y: 999, width: 900, height: 650, isMaximized: false },
        { noteId: '', width: 500, height: 500 },
        null
      ]
    })
  )
  assert.deepEqual(parsed.main, {
    x: 100,
    y: 201,
    width: 1100,
    height: 700,
    isMaximized: true,
    displayId: 2
  })
  assert.equal(parsed.detached.length, 1)
  assert.equal(parsed.detached[0].noteId, 'n1')
})
