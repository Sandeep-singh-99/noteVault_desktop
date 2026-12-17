import assert from 'node:assert/strict'
import { test } from 'node:test'
const { treeLines, progressValue, youtubeId } = (await import(
  new URL('./mdx-block-data.ts', import.meta.url).href
)) as typeof import('./mdx-block-data')

test('YouTube embeds use only a validated video ID from a supported URL', () => {
  const id = 'aBcD-12_345'
  for (const url of [
    id,
    'https://www.youtube.com/watch?x=2&v=' + id,
    'https://youtu.be/' + id + '?t=10',
    'https://m.youtube.com/shorts/' + id,
    'https://www.youtube-nocookie.com/embed/' + id
  ]) {
    assert.equal(youtubeId(url), id)
  }
  for (const url of [
    'https://www.youtube.com.example/watch?v=' + id,
    'https://youtube.com@invalid.example/watch?v=' + id,
    'javascript:alert(1)',
    'https://youtube.com/watch?v=short',
    'file:///watch?v=' + id
  ])
    assert.equal(youtubeId(url), null)
})

test('tree indentation recognizes directories, empty folders and nested files', () => {
  assert.deepEqual(treeLines('app\n  src/\n\t\tmain.ts\n\n  assets/'), [
    { depth: 0, name: 'app', folder: true },
    { depth: 1, name: 'src/', folder: true },
    { depth: 2, name: 'main.ts', folder: false },
    { depth: 1, name: 'assets/', folder: true }
  ])
})
test('source progress is bounded and tolerates a percent sign', () => {
  assert.deepEqual(['-5', '35%', '101', 'bad'].map(progressValue), [0, 35, 100, 0])
})
