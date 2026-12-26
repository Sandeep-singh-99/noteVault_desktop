import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import JSZip from 'jszip'
import PptxGenJS from 'pptxgenjs'
import type { importPresentation as ImportPresentationFn } from './pptx-import'

registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === '../shared/pptx-icons' && context.parentURL?.endsWith('/pptx-import.ts')
        ? '../shared/pptx-icons.ts'
        : specifier,
      context
    )
  }
})

const { importPresentation } = (await import(
  new URL('./pptx-import.ts', import.meta.url).href
)) as {
  importPresentation: typeof ImportPresentationFn
}

test('importPresentation preserves fonts, Material icons, nv-icon, dashed lines, arrows, and rounded cards', async () => {
  const pres = new PptxGenJS()
  const slide = pres.addSlide()
  slide.addText('report_problem', {
    x: 1,
    y: 1,
    w: 1,
    h: 1,
    fontFace: 'Material Icons',
    fontSize: 32,
    color: 'EF4444'
  })
  slide.addText('Executive Summary', {
    x: 2,
    y: 1,
    w: 5,
    h: 0.8,
    fontFace: 'Segoe UI',
    fontSize: 28,
    bold: true,
    color: '0F172A'
  })
  slide.addShape('roundRect', {
    x: 1,
    y: 2.2,
    w: 3,
    h: 2,
    rectRadius: 0.15,
    fill: { color: 'FFFFFF' },
    line: { color: 'CBD5E1', width: 1 }
  })
  slide.addShape('line', {
    x: 4.2,
    y: 3.2,
    w: 2,
    h: 0,
    line: { color: '2563EB', width: 2, dashType: 'dash', endArrowType: 'triangle' }
  })
  slide.addShape('ellipse', {
    x: 6.5,
    y: 2.8,
    w: 0.8,
    h: 0.8,
    objectName: 'nv-icon:Shield',
    fill: { color: 'EFF6FF' },
    line: { color: '2563EB' }
  })

  const buf = (await pres.write({ outputType: 'nodebuffer' })) as Buffer
  const parsed = JSON.parse(await importPresentation(buf)) as {
    slides: Array<{
      objects: Array<{
        kind: string
        shape?: string
        text?: string
        font?: string
        radius?: number
        strokeStyle?: string
        arrowEnd?: boolean
        color?: string
      }>
    }>
  }
  const objs = parsed.slides[0].objects
  const matIcon = objs.find((o) => o.kind === 'icon' && o.text === 'AlertTriangle')
  assert.ok(matIcon, 'Expected Material icon report_problem to map to AlertTriangle')

  const nvIcon = objs.find((o) => o.kind === 'icon' && o.text === 'Shield')
  assert.ok(nvIcon, 'Expected nv-icon:Shield to round-trip as icon Shield')

  const heading = objs.find((o) => o.text === 'Executive Summary')
  assert.equal(heading?.font, 'Segoe UI')

  const card = objs.find((o) => o.shape === 'roundRect')
  assert.ok(card && (card.radius ?? 0) > 0, 'Expected rounded corner radius on card')

  const line = objs.find((o) => o.shape === 'line')
  assert.equal(line?.strokeStyle, 'dashed')
  assert.equal(line?.arrowEnd, true)
})

test('importPresentation skips alpha=0 black boxes, preserves 0-height lines, and parses rich multi-run paragraphs', async () => {
  const zip = new JSZip()
  zip.file(
    'ppt/presentation.xml',
    `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>
      <p:sldSz cx="9144000" cy="5143500"/>
    </p:presentation>`
  )
  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
    </Relationships>`
  )
  zip.file(
    'ppt/slides/slide1.xml',
    `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <p:cSld><p:spTree>
        <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
        <p:grpSpPr/>
        <p:sp>
          <p:nvSpPr><p:cNvPr id="2" name="TransparentBox"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
          <p:spPr>
            <a:xfrm><a:off x="0" y="0"/><a:ext cx="4000000" cy="1000000"/></a:xfrm>
            <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            <a:solidFill><a:srgbClr val="000000"><a:alpha val="0"/></a:srgbClr></a:solidFill>
            <a:ln><a:noFill/></a:ln>
          </p:spPr>
          <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t></a:t></a:r></a:p></p:txBody>
        </p:sp>
        <p:sp>
          <p:nvSpPr><p:cNvPr id="3" name="TintedCircle"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
          <p:spPr>
            <a:xfrm><a:off x="100000" y="100000"/><a:ext cx="500000" cy="500000"/></a:xfrm>
            <a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>
            <a:solidFill><a:srgbClr val="3B82F6"><a:alpha val="10000"/></a:srgbClr></a:solidFill>
            <a:ln w="14300"><a:solidFill><a:srgbClr val="3B82F6"/></a:solidFill></a:ln>
          </p:spPr>
        </p:sp>
        <p:cxnSp>
          <p:nvCxnSpPr><p:cNvPr id="4" name="Divider"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>
          <p:spPr>
            <a:xfrm><a:off x="400000" y="2000000"/><a:ext cx="4500000" cy="0"/></a:xfrm>
            <a:prstGeom prst="straightConnector1"><a:avLst/></a:prstGeom>
            <a:ln w="9525"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln>
          </p:spPr>
        </p:cxnSp>
        <p:sp>
          <p:nvSpPr><p:cNvPr id="5" name="RichCard"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
          <p:spPr>
            <a:xfrm><a:off x="500000" y="1000000"/><a:ext cx="2500000" cy="2500000"/></a:xfrm>
            <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            <a:noFill/>
          </p:spPr>
          <p:txBody>
            <a:bodyPr anchor="t" tIns="0" rIns="0" bIns="0" lIns="0"/>
            <a:lstStyle/>
            <a:p>
              <a:pPr algn="l"><a:spcBef><a:spcPts val="0"/></a:spcBef></a:pPr>
              <a:r><a:rPr sz="2400"><a:solidFill><a:srgbClr val="1C4587"/></a:solidFill><a:latin typeface="Material Icons"/></a:rPr><a:t>assignment</a:t></a:r>
            </a:p>
            <a:p>
              <a:pPr algn="l"><a:spcBef><a:spcPts val="900"/></a:spcBef></a:pPr>
              <a:r><a:rPr b="0" sz="1300"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill><a:latin typeface="Inter ExtraBold"/></a:rPr><a:t>Project Overview</a:t></a:r>
            </a:p>
            <a:p>
              <a:pPr algn="l"><a:spcBef><a:spcPts val="600"/></a:spcBef></a:pPr>
              <a:r><a:rPr sz="1050"><a:solidFill><a:srgbClr val="475569"/></a:solidFill><a:latin typeface="Inter"/></a:rPr><a:t>Body text</a:t></a:r>
            </a:p>
          </p:txBody>
        </p:sp>
      </p:spTree></p:cSld>
    </p:sld>`
  )

  const buf = await zip.generateAsync({ type: 'nodebuffer' })
  const parsed = JSON.parse(await importPresentation(buf)) as {
    slides: Array<{
      title: string
      objects: Array<{
        kind: string
        shape?: string
        fill?: string
        fillOpacity?: number
        opacity?: number
        h: number
        strokeWidth?: number
        valign?: string
        padding?: number[]
        text?: string
        paragraphs?: Array<{
          spaceBefore?: number
          runs: Array<{
            text: string
            icon?: string
            size?: number
            color?: string
            font?: string
            weight?: number
          }>
        }>
      }>
    }>
  }

  const slide = parsed.slides[0]
  assert.equal(slide.title, 'Project Overview')

  const blackBox = slide.objects.find((o) => o.fill === '#000000')
  assert.equal(blackBox, undefined, 'Transparent alpha=0 shape should not import as black box')

  const circle = slide.objects.find((o) => o.shape === 'ellipse')
  assert.equal(circle?.fill, '#3B82F6')
  assert.equal(circle?.fillOpacity, 10)
  assert.equal(circle?.opacity, undefined)

  const divider = slide.objects.find((o) => o.shape === 'line')
  assert.equal(divider?.h, 0, 'Horizontal connector with cy=0 must keep h=0')
  assert.equal(divider?.strokeWidth, 0.75)

  const card = slide.objects.find((o) => o.paragraphs?.length)
  assert.ok(card, 'Multi-paragraph text box must preserve paragraphs')
  assert.equal(card?.valign, 'top')
  assert.deepEqual(card?.padding, [0, 0, 0, 0])
  assert.equal(card?.paragraphs?.length, 3)
  assert.equal(card?.paragraphs?.[0].runs[0].icon, 'FileText')
  assert.equal(card?.paragraphs?.[1].spaceBefore, 9)
  assert.equal(card?.paragraphs?.[1].runs[0].font, 'Inter')
  assert.equal(card?.paragraphs?.[1].runs[0].weight, 800)
  assert.equal(card?.paragraphs?.[1].runs[0].size, 13)
  assert.equal(card?.paragraphs?.[1].runs[0].color, '#0F172A')
  assert.equal(card?.paragraphs?.[2].runs[0].size, 10.5)
  assert.equal(card?.paragraphs?.[2].runs[0].color, '#475569')
})
