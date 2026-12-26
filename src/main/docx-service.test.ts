import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerHooks } from 'node:module'
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Tab, TextRun } from 'docx'
import JSZip from 'jszip'
import type {
  buildDocxBuffer as BuildDocxBufferFn,
  importDocxFromBuffer as ImportDocxFromBufferFn
} from './docx-service'

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === './docx-metadata' && context.parentURL?.endsWith('/docx-service.ts')
        ? './docx-metadata.ts'
        : specifier,
      context
    )
  }
})
const { buildDocxBuffer, importDocxFromBuffer } = (await import(
  new URL('./docx-service.ts', import.meta.url).href
)) as {
  buildDocxBuffer: typeof BuildDocxBufferFn
  importDocxFromBuffer: typeof ImportDocxFromBufferFn
}
hook.deregister()

test('imports Word titles and code styles and preserves code indentation on export', async () => {
  const document = new Document({
    styles: {
      paragraphStyles: [{ id: 'SourceCode', name: 'Source Code' }]
    },
    sections: [
      {
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            text: 'Project guide'
          }),
          new Paragraph({ style: 'SourceCode', text: 'if (count < 3) {' }),
          new Paragraph({
            style: 'SourceCode',
            children: [new TextRun({ children: [new Tab(), 'print(count)'] })]
          }),
          new Paragraph({ style: 'SourceCode', text: '}' }),
          new Paragraph({
            children: [new TextRun('Use '), new TextRun({ text: 'count', font: 'Consolas' })]
          }),
          new Paragraph({ children: [new TextRun({ text: 'count += 1', font: 'Courier New' })] })
        ]
      }
    ]
  })
  const payload = await importDocxFromBuffer(await Packer.toBuffer(document))
  const imported = JSON.parse(payload) as { html: string }
  const title = '<p data-docx-style="title" style="text-align: center">Project guide</p>'
  const block = '<pre><code>if (count &lt; 3) {\n\tprint(count)\n}</code></pre>'
  assert.ok(imported.html.includes(title), imported.html)
  assert.ok(imported.html.includes(block), imported.html)
  assert.ok(imported.html.includes('<p>Use <code>count</code></p>'), imported.html)
  assert.ok(imported.html.includes('<pre><code>count += 1</code></pre>'), imported.html)

  const reopened = JSON.parse(await importDocxFromBuffer(await buildDocxBuffer(payload))) as {
    html: string
  }
  assert.ok(reopened.html.includes(title), reopened.html)
  assert.ok(reopened.html.includes(block), reopened.html)
  assert.ok(reopened.html.includes('<p>Use <code>count</code></p>'), reopened.html)
})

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
  const parsed = JSON.parse(importedJson)
  assert.equal(parsed.version, 1)
  assert.match(parsed.html, /Project Spec/)
  assert.match(parsed.html, /Done task/)
  assert.deepEqual(parsed.pageSetup, {
    ...JSON.parse(body).pageSetup,
    margins: { top: 0.75, right: 0.75, bottom: 0.75, left: 0.75 },
    pageNumberStyle: 'page-of-total'
  })
  const zip = await JSZip.loadAsync(buf)
  assert.match(
    await zip.file('word/document.xml')!.async('string'),
    /<w:pgSz w:w="15840" w:h="12240" w:orient="landscape"\/>/
  )
})

test('retains linked and embedded images, underline, and paragraph alignment in a Word round trip', async () => {
  const png =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jbZ0AAAAASUVORK5CYII='
  const linkedImage = 'https://example.invalid/picture.png?size=large&amp;page=2'
  const html = `<p style="text-align: center"><u>Centered title</u></p><p></p>
    <img src="${linkedImage}" alt="A &quot;linked&quot; image" data-image-width="320" data-image-height="320">
    <img src="data:image/png;base64,${png}" alt="Embedded image">`

  const exported = await buildDocxBuffer(html)
  const imported = JSON.parse(await importDocxFromBuffer(exported)) as { html: string }

  assert.match(imported.html, /<p style="text-align: center"><u>Centered title<\/u><\/p><p><\/p>/)
  assert.ok(imported.html.includes(`src="${linkedImage}"`), imported.html)
  assert.match(imported.html, /alt="A &quot;linked&quot; image"/)
  assert.ok(imported.html.includes(`src="data:image/png;base64,${png}"`), imported.html)
  assert.match(imported.html, /alt="Embedded image"/)
  assert.match(imported.html, /data-image-width="320" data-image-height="320"/)
})

test('preserves heading levels, nested list numbering, merged cells, and a link query', async () => {
  const html =
    '<h5>Deep heading</h5><ol start="7"><li><p>First</p><ul><li><p>Nested</p></li></ul></li>' +
    '<li><p>Last</p></li></ol><ol start="3"><li><p>Restart</p></li></ol><ol><li><p>Default</p></li></ol>' +
    '<table><tr><td colspan="2" rowspan="2"><p>Combined</p></td><td><p>A</p></td></tr><tr><td><p>B</p></td></tr></table>' +
    '<p><a href="https://example.invalid/?a=1&amp;b=2">Link</a></p>'
  const buffer = await buildDocxBuffer(html)
  const imported = JSON.parse(await importDocxFromBuffer(buffer)) as { html: string }
  assert.match(imported.html, /<h5>Deep heading<\/h5>/)
  assert.match(
    imported.html,
    /<ol start="7"><li>First<ul><li>Nested<\/li><\/ul><\/li><li>Last<\/li><\/ol>/
  )
  assert.match(imported.html, /<ol start="3"><li>Restart<\/li><\/ol>/)
  assert.match(imported.html, /<ol><li>Default<\/li><\/ol>/)
  assert.match(imported.html, /<td colspan="2" rowspan="2"><p>Combined<\/p><\/td>/)
  assert.match(imported.html, /href="https:\/\/example\.invalid\/\?a=1&amp;b=2"/)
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

test('exports margins, columns, border, watermark, first-page header/footer, roman pages, footnotes, callouts, and colored code', async () => {
  const payload = JSON.stringify({
    version: 1,
    html: [
      '<p data-indent="2">Indented<sup data-docx-footnote="fn-1" data-footnote-num="1">[1]</sup></p>',
      '<div data-docx-callout="warning"><p>Watch out</p></div>',
      '<pre><code class="language-javascript">const x = 1;</code></pre>',
      '<div data-docx-footnote-def="fn-1" data-footnote-num="1">Footnote body</div>'
    ].join(''),
    pageSetup: {
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5 },
      columns: 2,
      watermark: 'DRAFT',
      pageBorder: true,
      differentFirstPage: true,
      firstPageHeaderText: 'Cover',
      firstPageFooterText: 'Page 1',
      headerText: 'Body Header',
      footerText: 'NoteVault',
      showPageNumbers: true,
      pageNumberStyle: 'roman',
      exportCodeColors: true
    }
  })
  const buf = await buildDocxBuffer(payload, 'Enhanced')
  const zip = await JSZip.loadAsync(buf)
  const docXml = await zip.file('word/document.xml')!.async('string')
  const footnotesXml = await zip.file('word/footnotes.xml')?.async('string')
  assert.match(docXml, /w:cols[^>]*w:num="2"/)
  assert.match(docXml, /w:pgBorders/)
  assert.match(docXml, /w:pgNumType[^>]*lowerRoman/)
  assert.match(docXml, /w:titlePg/)
  assert.match(docXml, /w:color w:val="8250DF"/)
  assert.ok(footnotesXml && footnotesXml.includes('Footnote body'))

  const reimported = JSON.parse(await importDocxFromBuffer(buf)) as {
    pageSetup?: {
      margins?: { top?: number; right?: number; bottom?: number; left?: number }
      columns?: number
      watermark?: string
      pageBorder?: boolean
      differentFirstPage?: boolean
      firstPageHeaderText?: string
      firstPageFooterText?: string
      headerText?: string
      footerText?: string
      showPageNumbers?: boolean
      pageNumberStyle?: string
    }
  }
  assert.deepEqual(reimported.pageSetup?.margins, { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5 })
  assert.equal(reimported.pageSetup?.columns, 2)
  assert.equal(reimported.pageSetup?.watermark, 'DRAFT')
  assert.equal(reimported.pageSetup?.pageBorder, true)
  assert.equal(reimported.pageSetup?.differentFirstPage, true)
  assert.equal(reimported.pageSetup?.firstPageHeaderText, 'Cover')
  assert.equal(reimported.pageSetup?.firstPageFooterText, 'Page 1')
  assert.equal(reimported.pageSetup?.headerText, 'Body Header')
  assert.equal(reimported.pageSetup?.footerText, 'NoteVault')
  assert.equal(reimported.pageSetup?.showPageNumbers, true)
  assert.equal(reimported.pageSetup?.pageNumberStyle, 'roman')
})
