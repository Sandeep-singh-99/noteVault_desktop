import { useEffect, useMemo, useState, type CSSProperties, type JSX, type ReactNode } from 'react'
import { ExternalLink, ImagePlus, Play, Presentation, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  createShape,
  createSlide,
  defaultChartData,
  defaultTableData,
  parsePptxDeck,
  serializePptxDeck,
  slideThemes,
  type PptxDeck,
  type PptxSlide,
  type SlideLayout,
  type SlideTheme
} from './pptx-deck'
import { PptxChartView, PptxMediaView, PptxShapesLayer } from './pptx-elements'
import { useStudio } from './use-studio'
import { SlideLayer } from './slide-layer'
import { surface } from './slide-style'
import { PptxPresenter } from './pptx-presenter'
import { PptxRibbon } from './pptx-ribbon'
import { PptxSlideRail } from './pptx-slide-rail'
import { cardPreset } from './studio-model'
import { toast } from 'sonner'

interface PptxDocumentProps {
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

function slideThemeStyle(theme: SlideTheme, bgOverride?: string): CSSProperties {
  const palette = slideThemes[theme]
  return {
    '--slide-bg': bgOverride || palette.bg,
    '--slide-fg': palette.fg,
    '--slide-muted': palette.muted,
    '--slide-accent': palette.accent,
    '--slide-card': palette.cardBg,
    '--slide-border': palette.border
  } as CSSProperties
}

export function PptxDocument({
  noteId,
  fileName,
  heading,
  value,
  readOnly,
  onChange
}: PptxDocumentProps): JSX.Element {
  const deck = useMemo(() => parsePptxDeck(value, fileName), [value, fileName])
  const [activeSlideId, setActiveSlideId] = useState<string>(deck.slides[0]?.id ?? '')
  const [gridView, setGridView] = useState(false)
  const [showNotes, setShowNotes] = useState(true)
  const [presenting, setPresenting] = useState(false)
  const [canvasZoom, setCanvasZoom] = useState(1)
  const [history, setHistory] = useState<{ past: string[]; future: string[] }>({
    past: [],
    future: []
  })

  const activeIndex = Math.max(
    0,
    deck.slides.findIndex((slide) => slide.id === activeSlideId)
  )
  const activeSlide = deck.slides[activeIndex] ?? deck.slides[0]
  const studio = useStudio(
    deck,
    activeIndex,
    fileName,
    !!readOnly || presenting,
    gridView,
    updateSlide,
    updateDeck,
    setActiveSlideId
  )
  const showNumbers = deck.showSlideNumbers ?? true

  function commitDeck(nextDeck: PptxDeck): void {
    if (readOnly) return
    const serialized = serializePptxDeck(nextDeck)
    if (serialized === value) return
    setHistory((prev) => ({
      past: [...prev.past.slice(-39), value],
      future: []
    }))
    onChange(serialized)
  }

  function handleUndo(): void {
    if (readOnly || history.past.length === 0) return
    const previous = history.past[history.past.length - 1]
    setHistory((prev) => ({
      past: prev.past.slice(0, -1),
      future: [value, ...prev.future.slice(0, 39)]
    }))
    onChange(previous)
  }

  function handleRedo(): void {
    if (readOnly || history.future.length === 0) return
    const next = history.future[0]
    setHistory((prev) => ({
      past: [...prev.past.slice(-39), value],
      future: prev.future.slice(1)
    }))
    onChange(next)
  }

  useEffect(() => {
    if (readOnly || presenting) return
    function onKeyDown(event: KeyboardEvent): void {
      if (!(event.ctrlKey || event.metaKey)) return
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey && history.past.length > 0) {
        const activeTag = document.activeElement?.tagName
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return
        event.preventDefault()
        handleUndo()
      } else if ((key === 'y' || (key === 'z' && event.shiftKey)) && history.future.length > 0) {
        const activeTag = document.activeElement?.tagName
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return
        event.preventDefault()
        handleRedo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function updateDeck(patch: Partial<PptxDeck>): void {
    commitDeck({ ...deck, ...patch })
  }

  function updateSlide(patch: Partial<PptxSlide>): void {
    if (!activeSlide || readOnly) return
    commitDeck({
      ...deck,
      slides: deck.slides.map((slide) =>
        slide.id === activeSlide.id ? { ...slide, ...patch } : slide
      )
    })
  }

  function addSlide(layout: SlideLayout): void {
    if (readOnly) return
    const next = createSlide(
      layout,
      layout === 'title' ? 'New Title' : layout === 'section' ? 'Section Title' : 'Slide Title'
    )
    const slides = [...deck.slides]
    slides.splice(activeIndex + 1, 0, next)
    commitDeck({ ...deck, slides })
    setActiveSlideId(next.id)
    setGridView(false)
  }

  function switchLayout(layout: SlideLayout): void {
    if (!activeSlide || readOnly) return
    updateSlide({
      freeform: false,
      layout,
      subtitle:
        (layout === 'title' || layout === 'section') && activeSlide.subtitle === undefined
          ? 'Subtitle'
          : activeSlide.subtitle,
      leftHeading:
        layout === 'two-column' && activeSlide.leftHeading === undefined
          ? 'Column A'
          : activeSlide.leftHeading,
      rightHeading:
        layout === 'two-column' && activeSlide.rightHeading === undefined
          ? 'Column B'
          : activeSlide.rightHeading,
      rightBody:
        layout === 'two-column' && activeSlide.rightBody === undefined
          ? '• Supporting detail'
          : activeSlide.rightBody,
      tableData:
        layout === 'table' && (!activeSlide.tableData || activeSlide.tableData.length === 0)
          ? defaultTableData()
          : activeSlide.tableData,
      chart: layout === 'chart' && !activeSlide.chart ? defaultChartData() : activeSlide.chart,
      shapes:
        layout === 'shapes' && (!activeSlide.shapes || activeSlide.shapes.length === 0)
          ? [createShape('roundRect', 0), createShape('rightArrow', 1)]
          : activeSlide.shapes
    })
  }

  function handleTableAction(action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col'): void {
    if (!activeSlide || readOnly) return
    const current =
      activeSlide.tableData && activeSlide.tableData.length > 0
        ? activeSlide.tableData.map((r) => [...r])
        : defaultTableData()
    const colCount = current[0]?.length || 2
    if (action === 'add-row') {
      current.push(Array.from({ length: colCount }, () => ''))
    } else if (action === 'remove-row' && current.length > 2) {
      current.pop()
    } else if (action === 'add-col') {
      current.forEach((row, idx) => row.push(idx === 0 ? `Col ${colCount + 1}` : ''))
    } else if (action === 'remove-col' && colCount > 2) {
      current.forEach((row) => row.pop())
    }
    updateSlide({ tableData: current })
  }

  function updateTableCell(rowIdx: number, colIdx: number, cellValue: string): void {
    if (!activeSlide || readOnly) return
    const current = (activeSlide.tableData ?? defaultTableData()).map((r) => [...r])
    if (!current[rowIdx]) return
    current[rowIdx][colIdx] = cellValue
    updateSlide({ tableData: current })
  }

  function duplicateSlide(index: number): void {
    if (readOnly) return
    const source = deck.slides[index]
    if (!source) return
    const copy: PptxSlide = { ...source, id: crypto.randomUUID() }
    const slides = [...deck.slides]
    slides.splice(index + 1, 0, copy)
    commitDeck({ ...deck, slides })
    setActiveSlideId(copy.id)
  }

  function removeSlide(index: number): void {
    if (readOnly || deck.slides.length <= 1) return
    const slides = deck.slides.filter((_, idx) => idx !== index)
    commitDeck({ ...deck, slides })
    const nextActive = slides[Math.min(index, slides.length - 1)]
    if (nextActive) setActiveSlideId(nextActive.id)
  }

  function moveSlide(index: number, delta: -1 | 1): void {
    if (readOnly) return
    const target = index + delta
    if (target < 0 || target >= deck.slides.length) return
    const slides = [...deck.slides]
    const [moved] = slides.splice(index, 1)
    slides.splice(target, 0, moved)
    commitDeck({ ...deck, slides })
  }

  function reorderSlide(fromIndex: number, toIndex: number): void {
    if (
      readOnly ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= deck.slides.length ||
      toIndex >= deck.slides.length
    ) {
      return
    }
    const slides = [...deck.slides]
    const [moved] = slides.splice(fromIndex, 1)
    slides.splice(toIndex, 0, moved)
    commitDeck({ ...deck, slides })
  }

  function insertListItem(kind: 'bullet' | 'number'): void {
    if (!activeSlide || readOnly) return
    if (studio.one) {
      const lines = (studio.one.text || '').split('\n')
      studio.patch({
        text: lines
          .map((line, i) => (kind === 'bullet' ? '• ' : String(i + 1) + '. ') + line)
          .join('\n')
      })
      return
    }
    const current = activeSlide.body
    const lines = current ? current.split('\n').length : 0
    const marker = kind === 'bullet' ? '• ' : `${lines + 1}. `
    const prefix = current && !current.endsWith('\n') ? `\n${marker}` : marker
    updateSlide({ body: `${current}${prefix}` })
  }

  const bodySizeClass =
    activeSlide?.fontSize === 'sm'
      ? 'vault-pptx-size-sm'
      : activeSlide?.fontSize === 'lg'
        ? 'vault-pptx-size-lg'
        : 'vault-pptx-size-md'

  const slideBodyStyle: CSSProperties = {
    textAlign: activeSlide?.align ?? 'left',
    color: activeSlide?.textColor || undefined,
    fontFamily: activeSlide?.fontFamily || undefined,
    fontSize: activeSlide?.fontSizePt ? `${activeSlide.fontSizePt}px` : undefined,
    fontWeight: activeSlide?.bold ? 650 : undefined,
    fontStyle: activeSlide?.italic ? 'italic' : undefined,
    textDecoration: activeSlide?.underline ? 'underline' : undefined
  }

  return (
    <article className="vault-pptx-document">
      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon" data-ext="pptx">
            <Presentation size={22} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta">
          {window.api?.vault?.openNoteFile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              title="Open .pptx file in PowerPoint"
              onClick={() => void window.api.vault.openNoteFile(noteId)}
            >
              <ExternalLink size={14} aria-hidden="true" />
              Open .pptx
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            className="vault-create gap-1.5"
            onClick={() => setPresenting(true)}
          >
            <Play size={14} aria-hidden="true" />
            Present
          </Button>
        </div>
      </header>

      <PptxRibbon
        fileName={fileName}
        deck={deck}
        onImportSlides={(file) => {
          void (async () => {
            if (!window.api?.vault?.importSlides) {
              toast.error('Import requires the desktop app.')
              return
            }
            try {
              const imported = parsePptxDeck(
                await window.api.vault.importSlides(new Uint8Array(await file.arrayBuffer()))
              )
              const added = imported.slides.map((s) => ({ ...s, id: crypto.randomUUID() }))
              const nextSlides = [
                ...deck.slides.slice(0, activeIndex + 1),
                ...added,
                ...deck.slides.slice(activeIndex + 1)
              ]
              commitDeck({ ...deck, slides: nextSlides })
              if (added[0]) setActiveSlideId(added[0].id)
              toast.info(imported.importWarning || 'Slides inserted.')
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to import .pptx')
            }
          })()
        }}
        onApplyPreset={(kind) => {
          const items = cardPreset(kind)
          const next = createSlide('content', kind === 'thankyou' ? 'Thank You' : activeSlide?.title || 'Slide')
          const slides = [...deck.slides]
          slides.splice(activeIndex + 1, 0, {
            ...next,
            freeform: true,
            bgColor: '#f8fafc',
            body: '',
            objects: items
          })
          commitDeck({ ...deck, slides })
          setActiveSlideId(next.id)
          setGridView(false)
        }}
        activeSlide={
          studio.one
            ? {
                ...activeSlide,
                fontFamily: studio.one.font,
                fontSizePt: studio.one.size,
                textColor: studio.one.color,
                align: studio.one.align,
                bold: studio.one.bold,
                italic: studio.one.italic,
                underline: studio.one.underline
              }
            : activeSlide
        }
        activeIndex={activeIndex}
        readOnly={readOnly}
        gridView={gridView}
        showNotes={showNotes}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        canvasZoom={canvasZoom}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onCanvasZoomChange={setCanvasZoom}
        onToggleGrid={() => {
          if (studio.panel) studio.togglePanel(studio.panel)
          setGridView((v) => !v)
        }}
        onToggleNotes={() => setShowNotes((v) => !v)}
        onAddSlide={addSlide}
        tools={!readOnly && studio.tools}
        inspector={gridView ? undefined : studio.panel}
        objectPropertiesOpen={!gridView && !!studio.one && studio.panel === 'Properties'}
        onInspector={(panel) => {
          setGridView(false)
          studio.togglePanel(panel)
        }}
        onText={() => {
          setGridView(false)
          studio.addText()
        }}
        onBlank={() => {
          setGridView(false)
          studio.addBlank()
        }}
        onImage={() => {
          setGridView(false)
          studio.openImages()
        }}
        onShape={(shape) => {
          setGridView(false)
          studio.shape(shape)
        }}
        onSwitchLayout={switchLayout}
        onUpdateSlide={(patch) => {
          if (studio.one) {
            if (patch.fontFamily) return studio.patch({ font: patch.fontFamily })
            if (patch.fontSizePt) return studio.patch({ size: patch.fontSizePt })
            if (patch.textColor) return studio.patch({ color: patch.textColor })
            if (patch.align) return studio.patch({ align: patch.align })
            if (patch.bold !== undefined) return studio.patch({ bold: patch.bold })
            if (patch.italic !== undefined) return studio.patch({ italic: patch.italic })
            if (patch.underline !== undefined) return studio.patch({ underline: patch.underline })
          }
          updateSlide(patch.layout ? { ...patch, freeform: false } : patch)
        }}
        onUpdateDeck={updateDeck}
        onInsertListItem={insertListItem}
        onTableAction={handleTableAction}
        onStartPresent={() => {
          if (deck.slides[0]) setActiveSlideId(deck.slides[0].id)
          setPresenting(true)
        }}
      />

      {deck.importWarning && (
        <div className="nv-notice" role="status">
          {deck.importWarning}
          <button
            aria-label="Dismiss import notice"
            onClick={() => updateDeck({ importWarning: undefined })}
          >
            <X size={13} />
          </button>
        </div>
      )}
      {gridView ? (
        <PptxSlideRail
          master={deck.master}
          slides={deck.slides}
          theme={deck.theme}
          activeSlideId={activeSlide?.id ?? ''}
          gridView={true}
          readOnly={readOnly}
          showNumbers={showNumbers}
          footerText={deck.footerText}
          onSelectSlide={(id) => {
            setActiveSlideId(id)
            setGridView(false)
          }}
          onMoveSlide={moveSlide}
          onReorderSlide={reorderSlide}
          onDuplicateSlide={duplicateSlide}
          onDeleteSlide={removeSlide}
        />
      ) : (
        <div
          className="vault-pptx-workspace"
          data-inspector={(!!studio.pane && !readOnly) || undefined}
        >
          <PptxSlideRail
            master={deck.master}
            slides={deck.slides}
            theme={deck.theme}
            activeSlideId={activeSlide?.id ?? ''}
            gridView={false}
            readOnly={readOnly}
            showNumbers={showNumbers}
            footerText={deck.footerText}
            onSelectSlide={setActiveSlideId}
            onMoveSlide={moveSlide}
            onReorderSlide={reorderSlide}
            onDuplicateSlide={duplicateSlide}
            onDeleteSlide={removeSlide}
          />

          <div className="vault-pptx-stage-col">
            {activeSlide && (
              <>
                <div className="vault-pptx-stage-scroll">
                  {studio.showRuler && (
                    <div className="nv-ruler" aria-hidden="true">
                      {Array.from({ length: 11 }, (_, i) => (
                        <span key={i}>{i * 10}%</span>
                      ))}
                    </div>
                  )}
                  <div
                    className={`vault-pptx-stage ${bodySizeClass}`}
                    style={{
                      ...slideThemeStyle(activeSlide.theme ?? deck.theme, activeSlide.bgColor),
                      fontFamily: activeSlide.fontFamily || undefined,
                      textAlign: activeSlide.align ?? 'left',
                      ...surface(activeSlide, deck.master),
                      animation:
                        studio.preview && activeSlide.motion && activeSlide.motion !== 'none'
                          ? 'nv-' + activeSlide.motion + ' ' + (activeSlide.speed || 0.55) + 's'
                          : undefined,
                      width: activeSlide.freeform
                        ? 'min(100%, ' +
                          (100 * (deck.master?.width || 13.333333)) / (deck.master?.height || 7.5) +
                          'cqh)'
                        : undefined,
                      marginInline: 'auto',
                      zoom: canvasZoom
                    }}
                    key={activeSlide.id + '-' + studio.preview}
                    onPointerDown={studio.startMarquee}
                    data-layout={activeSlide.layout}
                    data-hidden={activeSlide.hidden || undefined}
                  >
                    {activeSlide.freeform ? null : activeSlide.layout === 'title' ||
                      activeSlide.layout === 'section' ? (
                      <div
                        className="vault-pptx-title-layout"
                        style={{
                          alignItems:
                            activeSlide.align === 'center'
                              ? 'center'
                              : activeSlide.align === 'right'
                                ? 'flex-end'
                                : 'flex-start'
                        }}
                      >
                        <span className="vault-pptx-accent-bar" aria-hidden="true" />
                        <input
                          type="text"
                          className="vault-pptx-input-hero"
                          style={{ textAlign: activeSlide.align ?? 'left' }}
                          aria-label="Slide title"
                          placeholder={
                            activeSlide.layout === 'section'
                              ? 'Section Title'
                              : 'Presentation Title'
                          }
                          value={activeSlide.title}
                          readOnly={readOnly}
                          onChange={(e) => updateSlide({ title: e.target.value })}
                        />
                        <input
                          type="text"
                          className="vault-pptx-input-subtitle"
                          style={{ textAlign: activeSlide.align ?? 'left' }}
                          aria-label="Slide subtitle"
                          placeholder="Click to add subtitle"
                          value={activeSlide.subtitle ?? ''}
                          readOnly={readOnly}
                          onChange={(e) => updateSlide({ subtitle: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="vault-pptx-content-layout">
                        <input
                          type="text"
                          className="vault-pptx-input-heading"
                          style={{ textAlign: activeSlide.align ?? 'left' }}
                          aria-label="Slide title"
                          placeholder="Slide Title"
                          value={activeSlide.title}
                          readOnly={readOnly}
                          onChange={(e) => updateSlide({ title: e.target.value })}
                        />
                        <div className="vault-pptx-divider" aria-hidden="true" />
                        {activeSlide.layout === 'two-column' ? (
                          <div className="vault-pptx-columns">
                            <div className="vault-pptx-col-pane">
                              <input
                                type="text"
                                className="vault-pptx-col-heading"
                                aria-label="Left column heading"
                                placeholder="Column A"
                                value={activeSlide.leftHeading ?? ''}
                                readOnly={readOnly}
                                onChange={(e) => updateSlide({ leftHeading: e.target.value })}
                              />
                              <textarea
                                className="vault-pptx-input-body"
                                style={slideBodyStyle}
                                aria-label="Left column content"
                                placeholder="Left column content…"
                                value={activeSlide.body}
                                readOnly={readOnly}
                                onChange={(e) => updateSlide({ body: e.target.value })}
                              />
                            </div>
                            <div className="vault-pptx-col-pane">
                              <input
                                type="text"
                                className="vault-pptx-col-heading"
                                aria-label="Right column heading"
                                placeholder="Column B"
                                value={activeSlide.rightHeading ?? ''}
                                readOnly={readOnly}
                                onChange={(e) => updateSlide({ rightHeading: e.target.value })}
                              />
                              <textarea
                                className="vault-pptx-input-body"
                                style={slideBodyStyle}
                                aria-label="Right column content"
                                placeholder="Right column content…"
                                value={activeSlide.rightBody ?? ''}
                                readOnly={readOnly}
                                onChange={(e) => updateSlide({ rightBody: e.target.value })}
                              />
                            </div>
                          </div>
                        ) : activeSlide.layout === 'image' ? (
                          <div className="vault-pptx-columns">
                            <textarea
                              className="vault-pptx-input-body"
                              style={slideBodyStyle}
                              aria-label="Slide body"
                              placeholder="Add slide text or captions…"
                              value={activeSlide.body}
                              readOnly={readOnly}
                              onChange={(e) => updateSlide({ body: e.target.value })}
                            />
                            <div className="vault-pptx-image-box">
                              {activeSlide.imageUrl ? (
                                <>
                                  <img
                                    src={activeSlide.imageUrl}
                                    alt={activeSlide.title || 'Slide visual'}
                                    style={{
                                      objectFit: activeSlide.imageSizing ?? 'contain',
                                      borderRadius: activeSlide.imageRounding
                                        ? '9999px'
                                        : undefined,
                                      transform:
                                        activeSlide.imageFlipH || activeSlide.imageFlipV
                                          ? `scale(${activeSlide.imageFlipH ? -1 : 1}, ${activeSlide.imageFlipV ? -1 : 1})`
                                          : undefined
                                    }}
                                  />
                                  {!readOnly && (
                                    <button
                                      type="button"
                                      className="vault-pptx-image-clear"
                                      aria-label="Remove image"
                                      onClick={() => updateSlide({ imageUrl: undefined })}
                                    >
                                      <X size={13} />
                                    </button>
                                  )}
                                </>
                              ) : (
                                <div className="vault-pptx-image-empty">
                                  <ImagePlus size={24} aria-hidden="true" />
                                  <input
                                    type="url"
                                    aria-label="Image URL"
                                    placeholder="Paste image URL or use Insert tab"
                                    readOnly={readOnly}
                                    onBlur={(e) => {
                                      const url = e.target.value.trim()
                                      if (url) updateSlide({ imageUrl: url })
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        ) : activeSlide.layout === 'table' ? (
                          <div className="vault-pptx-table-wrap">
                            <table className="vault-pptx-table">
                              <tbody>
                                {(activeSlide.tableData ?? defaultTableData()).map(
                                  (row, rowIdx) => (
                                    <tr key={rowIdx}>
                                      {row.map((cell, colIdx) => (
                                        <td key={colIdx} data-header={rowIdx === 0 || undefined}>
                                          <input
                                            type="text"
                                            value={cell}
                                            readOnly={readOnly}
                                            aria-label={`Row ${rowIdx + 1} Column ${colIdx + 1}`}
                                            onChange={(e) =>
                                              updateTableCell(rowIdx, colIdx, e.target.value)
                                            }
                                          />
                                        </td>
                                      ))}
                                    </tr>
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        ) : activeSlide.layout === 'chart' ? (
                          <PptxChartView
                            chart={activeSlide.chart ?? defaultChartData()}
                            readOnly={readOnly}
                            onChange={(chart) => updateSlide({ chart })}
                          />
                        ) : activeSlide.layout === 'media' ? (
                          <PptxMediaView
                            media={activeSlide.media}
                            readOnly={readOnly}
                            onChange={(media) => updateSlide({ media })}
                          />
                        ) : activeSlide.layout === 'shapes' ? (
                          <div className="vault-pptx-shapes-hint">
                            {(!activeSlide.shapes || activeSlide.shapes.length === 0) &&
                              'Use Insert → Shape to add shapes on this slide'}
                          </div>
                        ) : (
                          <textarea
                            className="vault-pptx-input-body"
                            style={slideBodyStyle}
                            aria-label="Slide body"
                            placeholder="Click to add slide points…"
                            value={activeSlide.body}
                            readOnly={readOnly}
                            onChange={(e) => updateSlide({ body: e.target.value })}
                          />
                        )}
                      </div>
                    )}
                    <SlideLayer
                      slide={studio.display}
                      master={deck.master}
                      edit={readOnly ? undefined : studio.layer}
                      step={studio.preview ? Infinity : undefined}
                    />
                    <PptxShapesLayer
                      shapes={activeSlide.shapes}
                      readOnly={readOnly}
                      onChange={(shapes) => updateSlide({ shapes })}
                    />
                    {deck.footerText?.trim() && (
                      <span
                        className="vault-pptx-slide-footer"
                        style={{
                          textAlign: deck.master?.footerAlign || 'left',
                          width: 'calc(100% - 48px)'
                        }}
                      >
                        {deck.footerText.trim()}
                      </span>
                    )}
                    {showNumbers && (
                      <span className="vault-pptx-slide-number" aria-hidden="true">
                        {activeIndex + 1}
                      </span>
                    )}
                  </div>
                </div>

                {showNotes && (
                  <div className="vault-pptx-notes">
                    <label htmlFor={`notes-${activeSlide.id}`}>Speaker notes</label>
                    <textarea
                      id={`notes-${activeSlide.id}`}
                      rows={2}
                      placeholder="Add speaker notes for this slide…"
                      value={activeSlide.notes ?? ''}
                      readOnly={readOnly}
                      onChange={(e) => updateSlide({ notes: e.target.value })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
          {!readOnly && studio.pane}
        </div>
      )}

      {presenting && (
        <PptxPresenter
          master={deck.master}
          slides={deck.slides}
          activeIndex={activeIndex}
          theme={deck.theme}
          transition={deck.transition ?? 'fade'}
          showNumbers={showNumbers}
          footerText={deck.footerText}
          onChangeIndex={(idx) => {
            const target = deck.slides[idx]
            if (target) setActiveSlideId(target.id)
          }}
          onClose={() => setPresenting(false)}
        />
      )}
    </article>
  )
}
