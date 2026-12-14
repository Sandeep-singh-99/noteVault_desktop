import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Document, Packer } from 'docx'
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

test('retains linked and embedded images, underline, and paragraph alignment in a Word round trip', async () => {
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jbZ0AAAAASUVORK5CYII='
  const linkedImage = 'https://example.invalid/picture.png?size=large&amp;page=2'
  const html = `<p style="text-align: center"><u>Centered title</u></p><p></p>
    <img src="${linkedImage}" alt="A &quot;linked&quot; image">
    <img src="data:image/png;base64,${png}" alt="Embedded image">`

  const exported = await buildDocxBuffer(html)
  const imported = JSON.parse(await importDocxFromBuffer(exported)) as { html: string }

  assert.match(imported.html, /<p style="text-align: center"><u>Centered title<\/u><\/p><p><\/p>/)
  assert.ok(imported.html.includes(`src="${linkedImage}"`), imported.html)
  assert.match(imported.html, /alt="A &quot;linked&quot; image"/)
  assert.ok(imported.html.includes(`src="data:image/png;base64,${png}"`), imported.html)
  assert.match(imported.html, /alt="Embedded image"/)
})

test('imports web image relationships from an external DOCX while ignoring local file links', async () => {
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const drawing = (id: string) => `<w:p><w:r><w:drawing><wp:inline>
    <a:graphic><a:graphicData><pic:pic><pic:blipFill>
      <a:blip r:link="${id}"/>
    </pic:blipFill></pic:pic></a:graphicData></a:graphic>
  </wp:inline></w:drawing></w:r></w:p>`
  const document = new Document({ sections: [{ children: [] }] })
  const fixture = await Packer.toBuffer(document, false, [
    {
      path: 'word/document.xml',
      data: `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
        xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
        xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
        xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="${office}">
        <w:body>${drawing('rIdWeb')}${drawing('rIdLocal')}</w:body>
      </w:document>`
    },
    {
      path: 'word/_rels/document.xml.rels',
      data: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdWeb" Type="${office}/image" TargetMode="External" Target="https://example.invalid/photo"/>
        <Relationship Id="rIdLocal" Type="${office}/image" TargetMode="External" Target="file:///C:/private.png"/>
      </Relationships>`
    }
  ])
  const imported = JSON.parse(await importDocxFromBuffer(fixture)) as { html: string }
  assert.match(imported.html, /<img src="https:\/\/example\.invalid\/photo"/)
  assert.doesNotMatch(imported.html, /private\.png/)
})
