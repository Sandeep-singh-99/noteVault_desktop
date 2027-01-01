import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { filterEmojis, getEmojiQuery } = (await import(
  new URL('./emoji-shortcodes.ts', import.meta.url).href
)) as typeof import('./emoji-shortcodes')

describe('emoji shortcodes', () => {
  it('triggers on bare : or :shortcode at line start or after whitespace', () => {
    assert.deepEqual(getEmojiQuery(':'), { start: 0, query: '' })
    assert.deepEqual(getEmojiQuery('hello :'), { start: 6, query: '' })
    assert.deepEqual(getEmojiQuery(':fi'), { start: 0, query: 'fi' })
    assert.deepEqual(getEmojiQuery('hello :rock'), { start: 6, query: 'rock' })
  })

  it('ignores URLs and times', () => {
    assert.equal(getEmojiQuery('https:'), null)
    assert.equal(getEmojiQuery('12:30'), null)
    assert.equal(getEmojiQuery('note:'), null)
  })

  it('ranks prefix matches before substring matches', () => {
    const results = filterEmojis('rock')
    assert.equal(results[0]?.name, 'rocket')
    assert.equal(results[0]?.icon, '🚀')
  })
})
