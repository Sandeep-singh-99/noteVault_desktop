import assert from 'node:assert/strict'
import { test } from 'node:test'
import type {
  buildDocxBuffer as BuildDocxBufferFn,
  importDocxFromBuffer as ImportDocxFromBufferFn
} from './docx-service'

const { buildDocxBuffer, importDocxFromBuffer } = (await import(
  new URL('./docx-service.ts', import.meta.url).href
)) as {
  buildDocxBuffer: typeof BuildDocxBufferFn
  importDocxFromBuffer: typeof ImportDocxFromBufferFn
}

test('builds and re-imports a .docx buffer with headings, formatting, task list, pageSetup, and table', async () => {
  const body = JSON.stringify({
    version: 1,
    html: '<h1>Project Spec</h1><p>H<sub>2</sub>O and x<sup>2</sup> <strong>world</strong></p><hr><ul data-type="taskList"><li data-checked="true"><p>Done task</p></li></ul><table><tr><th>Col</th></tr><tr><td>Val</td></tr></table>',
    pageSetup: {
      orientation: 'landscape',
      paperSize: 'Letter',
      headerText: 'Draft Header',
      footerText: 'NoteVault',
      showPageNumbers: true
    }
  })
  const buf = await buildDocxBuffer(body, 'Project Spec')
  assert.ok(Buffer.isBuffer(buf) && buf.length > 500)

  const importedJson = await importDocxFromBuffer(buf)
  const parsed = JSON.parse(importedJson) as { version: number; html: string }
  assert.equal(parsed.version, 1)
  assert.match(parsed.html, /Project Spec/)
  assert.match(parsed.html, /Done task/)
})
