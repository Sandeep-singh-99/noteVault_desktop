import assert from 'node:assert/strict'
import test from 'node:test'

const {
  DEFAULT_FONT_FAMILY,
  SYSTEM_DESIGN_BLOCKS,
  SYSTEM_DESIGN_CATEGORIES,
  buildBlockSkeletons
} = (await import(
  new URL('./system-design-kits.ts', import.meta.url).href
)) as typeof import('./system-design-kits')

test('all categories are populated with unique block IDs', () => {
  const seen = new Set<string>()
  for (const block of SYSTEM_DESIGN_BLOCKS) {
    assert.ok(!seen.has(block.id), `duplicate block id ${block.id}`)
    seen.add(block.id)
  }
  for (const cat of SYSTEM_DESIGN_CATEGORIES) {
    assert.ok(
      SYSTEM_DESIGN_BLOCKS.some((b) => b.category === cat.id),
      `category ${cat.id} should contain at least one block`
    )
  }
})

test('all Eraser-style system design blocks generate valid grouped skeletons', () => {
  for (const block of SYSTEM_DESIGN_BLOCKS) {
    const items = buildBlockSkeletons(block.id, { x: 200, y: 150 }, 'n1', 3)
    assert.ok(items.length >= 1, `expected skeletons for ${block.id}`)

    const ids = new Set<string>()
    for (const item of items) {
      assert.ok(!ids.has(item.id), `duplicate id ${item.id} in ${block.id}`)
      ids.add(item.id)
      assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y))
      if (item.type === 'text') {
        assert.equal(item.fontFamily, DEFAULT_FONT_FAMILY)
      } else {
        assert.equal(item.roughness, 0)
      }
    }

    if (block.kind === 'card') {
      assert.ok(items.length >= 4, `${block.id} card should include tile, glyph, and title`)
      const card = items[0]
      assert.equal(card.type, 'rectangle')
      assert.ok(card.type === 'rectangle' && card.backgroundColor === '#ffffff')
      assert.ok(card.groupIds && card.groupIds.length === 1)
      const groupId = card.groupIds[0]
      for (const item of items) {
        assert.ok(item.groupIds?.includes(groupId))
      }
    }

    if (block.id === 'step-badge') {
      const badge = items[0]
      assert.equal(badge.type, 'ellipse')
      assert.equal(badge.label?.text, '3')
    }
  }
})
