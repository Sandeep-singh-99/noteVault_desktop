import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import type * as XlsxService from './xlsx-service'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !specifier.endsWith('.ts') &&
      context.parentURL?.includes('/src/')
    ) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  }
})

const { buildXlsxBuffer, importXlsxFromBuffer } = (await import(
  new URL('./xlsx-service.ts', import.meta.url).href
)) as typeof XlsxService

test('importXlsxFromBuffer and buildXlsxBuffer preserve custom number formats and drawing/chart parts', async () => {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Dashboard')
  ws.getCell('A1').value = 12310000
  ws.getCell('A1').numFmt = '$#,##0'
  ws.getCell('A1').border = { bottom: { style: 'thin', color: { argb: 'FF405F90' } } }
  ws.getCell('B1').value = 0.625
  ws.getCell('B1').numFmt = '0.0%'
  ws.getCell('C1').value = 2.6
  ws.getCell('C1').numFmt = '0.0"x"'
  ws.getCell('D1').value = { formula: 'FUTURE_FN(A1)', result: 99 }
  const baseBuf = Buffer.from(await wb.xlsx.writeBuffer())

  // Inject a native drawing with a named picture anchor and a chart reference
  const zip = await JSZip.loadAsync(baseBuf)
  const drawingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
      <xdr:twoCellAnchor>
        <xdr:from><xdr:col>1</xdr:col><xdr:colOff>190500</xdr:colOff><xdr:row>23</xdr:row><xdr:rowOff>95250</xdr:rowOff></xdr:from>
        <xdr:to><xdr:col>4</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>39</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
        <xdr:graphicFrame>
          <xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Multi-Year Quota by Region"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
          <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart r:id="rId1"/></a:graphicData></a:graphic>
        </xdr:graphicFrame>
        <xdr:clientData/>
      </xdr:twoCellAnchor>
    </xdr:wsDr>`
  const chartXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><c:chart><c:title><c:tx><c:rich><a:p><a:r><a:t>Quota by Region</a:t></a:r></a:p></c:rich></c:tx></c:title><c:plotArea><c:barChart><c:ser><c:tx><c:v>Year 1</c:v></c:tx><c:cat><c:strRef><c:f>Dashboard!$K$16:$K$19</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>Dashboard!$L$16:$L$19</c:f></c:numRef></c:val></c:ser><c:ser><c:tx><c:v>Year 2</c:v></c:tx><c:cat><c:strRef><c:f>Dashboard!$K$16:$K$19</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>Dashboard!$M$16:$M$19</c:f></c:numRef></c:val></c:ser></c:barChart></c:plotArea></c:chart></c:chartSpace>`
  zip.file('xl/drawings/drawing1.xml', drawingXml)
  zip.file(
    'xl/drawings/_rels/drawing1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/></Relationships>`
  )
  zip.file('xl/charts/chart1.xml', chartXml)
  zip.file(
    'xl/worksheets/_rels/sheet1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`
  )
  const rawS1 = await zip.file('xl/worksheets/sheet1.xml')!.async('string')
  const withR = /xmlns:r=/.test(rawS1)
    ? rawS1
    : rawS1.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ')
  const s1Xml = withR.replace('</worksheet>', '<drawing r:id="rId1"/></worksheet>')
  zip.file('xl/worksheets/sheet1.xml', s1Xml)
  const ctXml = (await zip.file('[Content_Types].xml')!.async('string')).replace(
    '</Types>',
    '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>'
  )
  zip.file('[Content_Types].xml', ctXml)
  const inputBuf = await zip.generateAsync({ type: 'nodebuffer' })

  const importedJson = await importXlsxFromBuffer(inputBuf)
  const imported = JSON.parse(importedJson) as {
    sheets: Array<{
      cells: Record<string, { cached?: string; f?: { numFmt?: string; border?: { bottom?: { style: string; color?: string } } } }>
      charts?: Array<{
        type: string
        title: string
        range: string
        row: number
        col: number
        colOff?: number
        rowOff?: number
        width?: number
        height?: number
        seriesNames?: string[]
        labels?: string[]
        series?: Array<{ name: string; values: number[] }>
      }>
      preservedDrawing?: { drawingXml: string; files: Record<string, unknown> }
    }>
  }
  assert.equal(imported.sheets[0].cells.A1?.f?.numFmt, '$#,##0')
  assert.equal(imported.sheets[0].cells.A1?.f?.border?.bottom?.style, 'thin')
  assert.equal(imported.sheets[0].cells.A1?.f?.border?.bottom?.color, '#405f90')
  assert.equal(imported.sheets[0].cells.B1?.f?.numFmt, '0.0%')
  assert.equal(imported.sheets[0].cells.C1?.f?.numFmt, '0.0"x"')
  assert.equal(imported.sheets[0].cells.D1?.cached, '99')
  assert.equal(imported.sheets[0].charts?.[0]?.type, 'bar')
  assert.equal(imported.sheets[0].charts?.[0]?.title, 'Quota by Region')
  assert.equal(imported.sheets[0].charts?.[0]?.range, 'K16:M19')
  assert.deepEqual(imported.sheets[0].charts?.[0]?.seriesNames, ['Year 1', 'Year 2'])
  assert.equal(imported.sheets[0].charts?.[0]?.row, 23)
  assert.equal(imported.sheets[0].charts?.[0]?.col, 1)
  assert.equal(imported.sheets[0].charts?.[0]?.colOff, 20)
  assert.equal(imported.sheets[0].charts?.[0]?.rowOff, 10)
  assert.ok(imported.sheets[0].preservedDrawing?.files['xl/charts/chart1.xml'])

  // Also test oneCellAnchor + pie3DChart + cached chart values
  const cacheZip = await JSZip.loadAsync(baseBuf)
  cacheZip.file(
    'xl/drawings/drawing1.xml',
    `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
      <xdr:oneCellAnchor>
        <xdr:from><xdr:col>2</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>10</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
        <xdr:ext cx="3429000" cy="2286000"/>
        <xdr:graphicFrame><a:graphic><a:graphicData><c:chart r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame>
        <xdr:clientData/>
      </xdr:oneCellAnchor>
    </xdr:wsDr>`
  )
  cacheZip.file(
    'xl/drawings/_rels/drawing1.xml.rels',
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/></Relationships>`
  )
  cacheZip.file(
    'xl/charts/chart1.xml',
    `<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart><c:plotArea><c:pie3DChart><c:ser><c:tx><c:v>Count</c:v></c:tx><c:cat><c:strRef><c:strCache><c:pt idx="0"><c:v>Balanced</c:v></c:pt><c:pt idx="1"><c:v>Over</c:v></c:pt></c:strCache></c:strRef></c:cat><c:val><c:numRef><c:numCache><c:pt idx="0"><c:v>35</c:v></c:pt><c:pt idx="1"><c:v>11</c:v></c:pt></c:numCache></c:numRef></c:val></c:ser></c:pie3DChart></c:plotArea></c:chart></c:chartSpace>`
  )
  cacheZip.file(
    'xl/worksheets/_rels/sheet1.xml.rels',
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`
  )
  const rawS1b = await cacheZip.file('xl/worksheets/sheet1.xml')!.async('string')
  const s1b = (/xmlns:r=/.test(rawS1b) ? rawS1b : rawS1b.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ')).replace('</worksheet>', '<drawing r:id="rId1"/></worksheet>')
  cacheZip.file('xl/worksheets/sheet1.xml', s1b)
  const cacheParsed = JSON.parse(await importXlsxFromBuffer(await cacheZip.generateAsync({ type: 'nodebuffer' }))) as typeof imported
  assert.equal(cacheParsed.sheets[0].charts?.[0]?.type, 'pie')
  assert.deepEqual(cacheParsed.sheets[0].charts?.[0]?.labels, ['Balanced', 'Over'])
  assert.deepEqual(cacheParsed.sheets[0].charts?.[0]?.series, [{ name: 'Count', values: [35, 11] }])
  assert.equal(cacheParsed.sheets[0].charts?.[0]?.width, 360)
  assert.equal(cacheParsed.sheets[0].charts?.[0]?.height, 240)

  const exportedBuf = await buildXlsxBuffer(importedJson)
  const outZip = await JSZip.loadAsync(exportedBuf)
  assert.ok(outZip.file('xl/charts/chart1.xml'), 'Expected chart1.xml to survive round-trip')
  const outDrawing = await outZip.file('xl/drawings/drawing1.xml')?.async('string')
  assert.ok(outDrawing?.includes('Multi-Year Quota by Region'), 'Expected chart name preserved')
  assert.ok(outDrawing?.includes('<xdr:row>23</xdr:row>'), 'Expected chart anchor preserved')

  const reWb = new ExcelJS.Workbook()
  await reWb.xlsx.load(exportedBuf as unknown as ArrayBuffer)
  const reWs = reWb.getWorksheet('Dashboard')!
  assert.equal(reWs.getCell('A1').numFmt, '$#,##0')
  assert.equal(reWs.getCell('B1').numFmt, '0.0%')
  assert.equal(reWs.getCell('C1').numFmt, '0.0"x"')
})
