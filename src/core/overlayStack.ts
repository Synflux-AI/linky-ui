export type OverlayKind = 'drawer' | 'dialog'
export type OverlayId = string | symbol

export interface OverlayEntry {
  id: OverlayId
  kind: OverlayKind
  baseZ: number
  topZ: number
  drawerLevel: number
}

export interface PointerPoint {
  x: number
  y: number
}

export interface ImeEventLike {
  isComposing?: boolean
  keyCode?: number
}

export interface StackedDrawerWidthOptions {
  baseWidth?: number
  stackInset?: number
  minWidth?: number
}

export const BACKDROP_DRAG_THRESHOLD_PX = 10
export const DEFAULT_DRAWER_BASE_WIDTH = 640
export const DEFAULT_DRAWER_STACK_INSET = 80
export const DEFAULT_DRAWER_MIN_WIDTH = 360

/** Returns true when a keyboard event occurred during active IME composition. */
export function isImeComposing(event: ImeEventLike | null | undefined): boolean {
  return Boolean(event && (event.isComposing || event.keyCode === 229))
}

/**
 * Computes the width of a stacked drawer above `belowWidth`, capped by `baseWidth`
 * and clamped to at least `minWidth` with finite-number guards.
 */
export function computeStackedDrawerWidth(
  belowWidth: number | null,
  options: StackedDrawerWidthOptions = {},
): number {
  const minWidth = typeof options.minWidth === 'number' && Number.isFinite(options.minWidth)
    ? Math.max(0, options.minWidth)
    : DEFAULT_DRAWER_MIN_WIDTH
  const baseWidth = typeof options.baseWidth === 'number' && Number.isFinite(options.baseWidth)
    ? Math.max(0, options.baseWidth)
    : DEFAULT_DRAWER_BASE_WIDTH
  const stackInset = typeof options.stackInset === 'number' && Number.isFinite(options.stackInset)
    ? Math.max(0, options.stackInset)
    : DEFAULT_DRAWER_STACK_INSET

  if (belowWidth === null || typeof belowWidth !== 'number' || !Number.isFinite(belowWidth)) {
    return Math.max(minWidth, baseWidth)
  }
  return Math.max(minWidth, Math.min(baseWidth, belowWidth - stackInset))
}

let stack: OverlayEntry[] = []
const openListeners = new Set<(entry: OverlayEntry) => void>()

let lockCount = 0
let overflowBeforeLock = ''

function hasDocumentBody(): boolean {
  return typeof document !== 'undefined' && document.body != null
}

/** Reference-counted body scroll lock (SSR-safe no-op outside a browser). */
export function lockBodyScroll(): void {
  if (!hasDocumentBody()) return
  if (lockCount === 0) {
    overflowBeforeLock = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  lockCount += 1
}

/** Releases one body scroll lock and restores the original overflow value at zero. */
export function unlockBodyScroll(): void {
  if (!hasDocumentBody() || lockCount === 0) return
  lockCount -= 1
  if (lockCount === 0) {
    document.body.style.overflow = overflowBeforeLock
  }
}

/**
 * Registers a modal drawer (base z-index 50, +2 per layer) or dialog
 * (base z-index 60, +2 per layer), locks body scroll, and notifies open listeners.
 */
export function pushOverlay(id: OverlayId, kind: OverlayKind): OverlayEntry {
  popOverlay(id)
  const drawerLevel = stack.filter((entry) => entry.kind === 'drawer').length
  const prev = stack[stack.length - 1]
  const baseZ = kind === 'drawer'
    ? (prev ? prev.baseZ + 2 : 50)
    : Math.max(60, prev ? prev.baseZ + 2 : 60)
  const topZ = kind === 'drawer' ? baseZ + 1 : baseZ
  const entry: OverlayEntry = { id, kind, baseZ, topZ, drawerLevel }

  stack = [...stack, entry]
  lockBodyScroll()
  for (const listener of [...openListeners]) {
    listener(entry)
  }
  return entry
}

/** Removes an overlay entry and releases its body scroll lock if it was present. */
export function popOverlay(id: OverlayId): boolean {
  const next = stack.filter((entry) => entry.id !== id)
  if (next.length === stack.length) return false
  stack = next
  unlockBodyScroll()
  return true
}

/** Returns true when `id` is currently the topmost active overlay. */
export function isTopOverlay(id: OverlayId): boolean {
  const top = stack[stack.length - 1]
  return top !== undefined && top.id === id
}

/** Subscribes to new overlay openings so floating popovers can dismiss themselves. */
export function subscribeOverlayOpen(listener: (entry: OverlayEntry) => void): () => void {
  openListeners.add(listener)
  return () => {
    openListeners.delete(listener)
  }
}

/** Highest z-index currently occupied by an active overlay, or 0 if empty. */
export function getTopOverlayZ(): number {
  const top = stack[stack.length - 1]
  return top ? top.topZ : 0
}

/** Recommended z-index for floating popovers rendered above the active overlay stack. */
export function getFloatingZIndex(minZ = 60): number {
  const top = getTopOverlayZ()
  return top > 0 ? Math.max(minZ, top + 2) : minZ
}

export function getOverlayStackDepth(): number {
  return stack.length
}

/** Clears the overlay stack and restores body scroll state (intended for tests). */
export function resetOverlayStack(): void {
  stack = []
  if (lockCount > 0 && hasDocumentBody()) {
    document.body.style.overflow = overflowBeforeLock
  }
  lockCount = 0
  overflowBeforeLock = ''
}

/**
 * Guard against closing a backdrop when a pointer interaction began inside the panel,
 * drifted beyond the drag threshold, or synthesized a delayed click-through event.
 */
export function shouldIgnoreBackdropClick(
  downTarget: EventTarget | null | undefined,
  upTarget: EventTarget | null | undefined,
  downPoint?: PointerPoint | null,
  upPoint?: PointerPoint | null,
  thresholdPx = BACKDROP_DRAG_THRESHOLD_PX,
): boolean {
  if (!downTarget || !upTarget || downTarget !== upTarget) return true
  if (downPoint && upPoint) {
    return Math.hypot(upPoint.x - downPoint.x, upPoint.y - downPoint.y) > thresholdPx
  }
  return false
}
