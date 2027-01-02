import { useCallback, useEffect, useState, type RefObject } from 'react'

export interface VirtualRange {
  start: number
  end: number
  topSpacer: number
  bottomSpacer: number
  totalHeight: number
}

export function computeVirtualRange(
  count: number,
  itemHeight: number,
  scrollTop: number,
  viewportHeight: number,
  overscan = 8
): VirtualRange {
  const totalHeight = count * itemHeight
  if (count === 0 || itemHeight <= 0) {
    return { start: 0, end: 0, topSpacer: 0, bottomSpacer: 0, totalHeight: 0 }
  }
  const safeTop = Math.max(0, scrollTop)
  const safeViewport = Math.max(itemHeight * 12, viewportHeight)
  const start = Math.max(0, Math.floor(safeTop / itemHeight) - overscan)
  const end = Math.min(count, Math.ceil((safeTop + safeViewport) / itemHeight) + overscan)
  const topSpacer = start * itemHeight
  const bottomSpacer = Math.max(0, totalHeight - end * itemHeight)
  return { start, end, topSpacer, bottomSpacer, totalHeight }
}

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null
  while (node) {
    const style = window.getComputedStyle(node)
    if (/(auto|scroll)/.test(style.overflowY)) {
      return node
    }
    node = node.parentElement
  }
  return null
}

/**
 * Lightweight fixed-height windowing hook that tracks the nearest scrollable ancestor
 * (or an explicit container ref) to keep large lists and trees fast with minimal DOM nodes.
 */
export function useVirtualWindow(
  targetRef: RefObject<HTMLElement | null>,
  count: number,
  itemHeight: number,
  enabled: boolean,
  overscan = 8
): VirtualRange {
  const [metrics, setMetrics] = useState({ scrollTop: 0, viewportHeight: 600 })

  const update = useCallback(() => {
    const target = targetRef.current
    if (!target) return
    const scroller = findScrollParent(target)
    if (!scroller) {
      setMetrics((prev) =>
        prev.scrollTop === 0 && prev.viewportHeight === window.innerHeight
          ? prev
          : { scrollTop: 0, viewportHeight: window.innerHeight }
      )
      return
    }
    const targetRect = target.getBoundingClientRect()
    const scrollerRect = scroller.getBoundingClientRect()
    const offsetInsideScroller = targetRect.top - scrollerRect.top + scroller.scrollTop
    const scrollTop = Math.max(0, scroller.scrollTop - offsetInsideScroller)
    const viewportHeight = scroller.clientHeight || 600
    setMetrics((prev) =>
      Math.abs(prev.scrollTop - scrollTop) < itemHeight / 2 &&
      Math.abs(prev.viewportHeight - viewportHeight) < 8
        ? prev
        : { scrollTop, viewportHeight }
    )
  }, [targetRef, itemHeight])

  useEffect(() => {
    if (!enabled) return
    const target = targetRef.current
    if (!target) return
    const scroller = findScrollParent(target)
    update()

    let raf = 0
    const schedule = (): void => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        update()
      })
    }

    const scrollTarget: EventTarget = scroller ?? window
    scrollTarget.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })

    let ro: ResizeObserver | undefined
    if (scroller && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(schedule)
      ro.observe(scroller)
    }

    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      scrollTarget.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      ro?.disconnect()
    }
  }, [enabled, targetRef, update, count])

  if (!enabled) {
    return {
      start: 0,
      end: count,
      topSpacer: 0,
      bottomSpacer: 0,
      totalHeight: count * itemHeight
    }
  }

  return computeVirtualRange(count, itemHeight, metrics.scrollTop, metrics.viewportHeight, overscan)
}
