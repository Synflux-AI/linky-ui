import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import {
  BACKDROP_DRAG_THRESHOLD_PX,
  computeStackedDrawerWidth,
  DEFAULT_DRAWER_BASE_WIDTH,
  DEFAULT_DRAWER_MIN_WIDTH,
  DEFAULT_DRAWER_STACK_INSET,
  getFloatingZIndex,
  getOverlayStackDepth,
  getTopOverlayZ,
  isImeComposing,
  isTopOverlay,
  lockBodyScroll,
  popOverlay,
  pushOverlay,
  resetOverlayStack,
  shouldIgnoreBackdropClick,
  subscribeOverlayOpen,
  unlockBodyScroll,
} from '../src/core/overlayStack.js'

const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

function installMockBody(initialOverflow = 'auto') {
  const body = { style: { overflow: initialOverflow } }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { body },
  })
  return body
}

function removeMockDocument() {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: undefined,
  })
}

beforeEach(() => {
  resetOverlayStack()
})

afterEach(() => {
  resetOverlayStack()
  if (originalDocument) {
    Object.defineProperty(globalThis, 'document', originalDocument)
  } else {
    removeMockDocument()
  }
})

describe('overlayStack', () => {
  it('assigns monotonic z-index values for drawers, dialogs, and mixed stacks', () => {
    const d1 = pushOverlay('drawer-1', 'drawer')
    expect(d1).toMatchObject({ baseZ: 50, topZ: 51, drawerLevel: 0 })

    const d2 = pushOverlay('drawer-2', 'drawer')
    expect(d2).toMatchObject({ baseZ: 52, topZ: 53, drawerLevel: 1 })

    const m1 = pushOverlay('dialog-1', 'dialog')
    expect(m1).toMatchObject({ baseZ: 60, topZ: 60, drawerLevel: 2 })

    const d3 = pushOverlay('drawer-3', 'drawer')
    expect(d3).toMatchObject({ baseZ: 62, topZ: 63, drawerLevel: 2 })

    const m2 = pushOverlay('dialog-2', 'dialog')
    expect(m2).toMatchObject({ baseZ: 64, topZ: 64, drawerLevel: 3 })

    expect(getTopOverlayZ()).toBe(64)
    expect(getFloatingZIndex()).toBe(66)
    expect(getOverlayStackDepth()).toBe(5)
    expect(isTopOverlay('dialog-2')).toBe(true)
    expect(isTopOverlay('drawer-3')).toBe(false)

    expect(popOverlay('dialog-2')).toBe(true)
    expect(popOverlay('dialog-2')).toBe(false)
    expect(isTopOverlay('drawer-3')).toBe(true)
  })

  it('starts standalone dialogs at z-index 60 and deduplicates repeated push', () => {
    const first = pushOverlay('solo', 'dialog')
    expect(first.baseZ).toBe(60)
    expect(getOverlayStackDepth()).toBe(1)

    const again = pushOverlay('solo', 'dialog')
    expect(again.baseZ).toBe(60)
    expect(getOverlayStackDepth()).toBe(1)
  })

  it('notifies open subscribers and supports unsubscribe', () => {
    const opened: string[] = []
    const unsubscribe = subscribeOverlayOpen((entry) => {
      opened.push(String(entry.id))
    })

    pushOverlay('first', 'drawer')
    unsubscribe()
    pushOverlay('second', 'dialog')

    expect(opened).toEqual(['first'])
  })

  it('locks and restores body scroll with reference counting and handles SSR safely', () => {
    removeMockDocument()
    expect(() => lockBodyScroll()).not.toThrow()
    expect(() => unlockBodyScroll()).not.toThrow()

    const body = installMockBody('scroll')
    lockBodyScroll()
    expect(body.style.overflow).toBe('hidden')
    lockBodyScroll()
    expect(body.style.overflow).toBe('hidden')
    unlockBodyScroll()
    expect(body.style.overflow).toBe('hidden')
    unlockBodyScroll()
    expect(body.style.overflow).toBe('scroll')
    unlockBodyScroll()
    expect(body.style.overflow).toBe('scroll')

    pushOverlay('a', 'drawer')
    pushOverlay('b', 'dialog')
    expect(body.style.overflow).toBe('hidden')
    popOverlay('a')
    expect(body.style.overflow).toBe('hidden')
    popOverlay('b')
    expect(body.style.overflow).toBe('scroll')
  })

  it('guards backdrop clicks against mismatched targets and pointer drags', () => {
    const backdrop = {} as EventTarget
    const inner = {} as EventTarget

    expect(shouldIgnoreBackdropClick(backdrop, backdrop, { x: 10, y: 10 }, { x: 12, y: 12 })).toBe(false)
    expect(
      shouldIgnoreBackdropClick(
        backdrop,
        backdrop,
        { x: 0, y: 0 },
        { x: BACKDROP_DRAG_THRESHOLD_PX, y: 0 },
      ),
    ).toBe(false)
    expect(
      shouldIgnoreBackdropClick(
        backdrop,
        backdrop,
        { x: 0, y: 0 },
        { x: BACKDROP_DRAG_THRESHOLD_PX + 1, y: 0 },
      ),
    ).toBe(true)
    expect(shouldIgnoreBackdropClick(inner, backdrop)).toBe(true)
    expect(shouldIgnoreBackdropClick(null, backdrop)).toBe(true)
    expect(shouldIgnoreBackdropClick(backdrop, null)).toBe(true)
  })

  it('detects IME composition across isComposing and keyCode 229', () => {
    expect(isImeComposing(null)).toBe(false)
    expect(isImeComposing(undefined)).toBe(false)
    expect(isImeComposing({})).toBe(false)
    expect(isImeComposing({ isComposing: false, keyCode: 27 })).toBe(false)
    expect(isImeComposing({ isComposing: true })).toBe(true)
    expect(isImeComposing({ keyCode: 229 })).toBe(true)
    expect(isImeComposing({ isComposing: true, keyCode: 229 })).toBe(true)
  })

  it('computes stacked drawer widths capped by baseWidth and floored by minWidth', () => {
    expect(DEFAULT_DRAWER_BASE_WIDTH).toBe(640)
    expect(DEFAULT_DRAWER_STACK_INSET).toBe(80)
    expect(DEFAULT_DRAWER_MIN_WIDTH).toBe(360)

    expect(computeStackedDrawerWidth(null)).toBe(640)
    expect(computeStackedDrawerWidth(Number.NaN)).toBe(640)
    expect(computeStackedDrawerWidth(Number.POSITIVE_INFINITY)).toBe(640)
    expect(computeStackedDrawerWidth(Number.NEGATIVE_INFINITY)).toBe(640)

    // Normal cascade down to minWidth floor
    expect(computeStackedDrawerWidth(640)).toBe(560)
    expect(computeStackedDrawerWidth(560)).toBe(480)
    expect(computeStackedDrawerWidth(480)).toBe(400)
    expect(computeStackedDrawerWidth(400)).toBe(360)
    expect(computeStackedDrawerWidth(360)).toBe(360)

    // Capped by baseWidth when belowWidth is wider
    expect(computeStackedDrawerWidth(800)).toBe(640)
    expect(computeStackedDrawerWidth(800, { baseWidth: 880 })).toBe(720)

    // Floored by minWidth
    expect(computeStackedDrawerWidth(0)).toBe(360)
    expect(computeStackedDrawerWidth(-50)).toBe(360)
    expect(computeStackedDrawerWidth(300)).toBe(360)
    expect(computeStackedDrawerWidth(null, { baseWidth: 300, minWidth: 360 })).toBe(360)

    // Guards against invalid/negative option values
    expect(computeStackedDrawerWidth(640, { baseWidth: Number.NaN, stackInset: Number.NaN, minWidth: Number.NaN })).toBe(560)
    expect(computeStackedDrawerWidth(600, { stackInset: -40 })).toBe(600)
  })
})
