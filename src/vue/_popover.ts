import { onBeforeMount, onBeforeUnmount, ref, watch, type CSSProperties, type Ref } from 'vue'
import { getFloatingZIndex, subscribeOverlayOpen } from '../core/overlayStack.js'
import { computePopoverPosition, measureNaturalHeight, type PopoverPlacement } from '../core/position.js'

let popoverSeq = 0
let activePopoverDismiss: (() => void) | null = null
export const nextPopoverId = (prefix: string): string => `lk-${prefix}-${++popoverSeq}`

const FOCUSABLE_SEL = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

export function resolveElement(el: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined' || !el) return null
  if (el instanceof HTMLElement) return el
  const root = (el as { $el?: unknown }).$el
  return root instanceof HTMLElement ? root : null
}

export function splitHostAttrs(attrs: Record<string, unknown>): {
  hostAttrs: { class?: unknown; style?: unknown }
  triggerAttrs: Record<string, unknown>
} {
  const hostAttrs: { class?: unknown; style?: unknown } = {}
  const triggerAttrs: Record<string, unknown> = {}
  for (const key of Object.keys(attrs)) {
    if (key === 'class') hostAttrs.class = attrs[key]
    else if (key === 'style') hostAttrs.style = attrs[key]
    else triggerAttrs[key] = attrs[key]
  }
  return { hostAttrs, triggerAttrs }
}

export function focusElement(el: HTMLElement | null): void {
  if (!el || el.isConnected === false) return
  try {
    const target = el.matches(FOCUSABLE_SEL) ? el : (el.querySelector<HTMLElement>(FOCUSABLE_SEL) ?? el)
    if (typeof target.focus === 'function') target.focus()
  } catch { /* detached node */ }
}

export function findEnabledIndex(
  items: readonly { disabled?: boolean }[],
  current: number,
  dir: 'next' | 'prev' | 'first' | 'last',
): number {
  const len = items.length
  if (len === 0) return -1
  if (dir === 'first') return items.findIndex((item) => !item.disabled)
  if (dir === 'last') {
    for (let i = len - 1; i >= 0; i -= 1) if (!items[i]?.disabled) return i
    return -1
  }
  const step = dir === 'next' ? 1 : -1
  const start = current >= 0 && current < len ? current : (dir === 'next' ? -1 : 0)
  for (let offset = 1; offset <= len; offset += 1) {
    const idx = (start + step * offset + len * 2) % len
    if (!items[idx]?.disabled) return idx
  }
  return -1
}

export type PopoverCloseReason = 'escape' | 'outside' | 'overlay'
export interface PopoverOptions {
  open: Ref<boolean>; triggerRef: Ref<HTMLElement | null>; panelRef: Ref<HTMLElement | null>
  placement: () => PopoverPlacement; matchWidth?: boolean; offset?: number; padding?: number
  onClose: (reason: PopoverCloseReason) => void
}

function isInsideElement(el: HTMLElement | null, target: EventTarget | null, path: EventTarget[]): boolean {
  if (!el) return false
  if (target && (target === el || path.includes(el))) return true
  return typeof Node !== 'undefined' && target instanceof Node && el.contains(target)
}

export function areStylesEqual(a: CSSProperties, b: CSSProperties): boolean {
  const recA = a as Record<string, unknown>
  const recB = b as Record<string, unknown>
  const keysA = Object.keys(recA)
  const keysB = Object.keys(recB)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(recB, key) || recA[key] !== recB[key]) return false
  }
  return true
}

export interface PopoverHandle {
  panelStyle: Ref<CSSProperties>
  updatePosition: () => void
  restoreFocus: () => void
}

export function usePopover(opts: PopoverOptions): PopoverHandle {
  const panelStyle = ref<CSSProperties>({ position: 'fixed', top: '0px', left: '0px', zIndex: '60' })
  let active = false
  let unsubOverlay: (() => void) | null = null
  const restoreFocus = () => focusElement(opts.triggerRef.value)
  const dismiss = () => { if (active && opts.open.value) opts.onClose('outside') }

  const updatePosition = () => {
    if (!active || !opts.open.value || typeof window === 'undefined') return
    const [anchorEl, panelEl] = [opts.triggerRef.value, opts.panelRef.value]
    if (!anchorEl || !panelEl) return
    const a = anchorEl.getBoundingClientRect()
    const p = panelEl.getBoundingClientRect()
    const panelWidth = Math.max(p.width || panelEl.offsetWidth || 0, opts.matchWidth ? a.width : 0)
    const panelHeight = Math.max(p.height || 0, measureNaturalHeight(panelEl, 0))
    const pos = computePopoverPosition(
      { top: a.top, left: a.left, width: a.width, height: a.height, bottom: a.bottom, right: a.right },
      { width: panelWidth, height: panelHeight },
      { width: window.innerWidth, height: window.innerHeight },
      { placement: opts.placement(), offset: opts.offset, padding: opts.padding },
    )
    const nextStyle: CSSProperties = {
      position: 'fixed', top: `${pos.top}px`, left: `${pos.left}px`, maxHeight: `${pos.maxHeight}px`,
      zIndex: String(getFloatingZIndex()),
      ...(opts.matchWidth && a.width > 0 ? { minWidth: `${a.width}px` } : {}),
    }
    if (!areStylesEqual(panelStyle.value, nextStyle)) panelStyle.value = nextStyle
  }

  const onKeydown = (e: Event) => {
    if (!active || !opts.open.value) return
    const ke = e as KeyboardEvent
    if (ke.isComposing || ke.keyCode === 229 || ke.defaultPrevented || ke.key !== 'Escape') return
    ke.preventDefault(); ke.stopPropagation()
    opts.onClose('escape'); restoreFocus()
  }
  const onPointerdown = (e: Event) => {
    if (!active || !opts.open.value) return
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    if (isInsideElement(opts.triggerRef.value, e.target, path) || isInsideElement(opts.panelRef.value, e.target, path)) return
    opts.onClose('outside')
  }
  const onScroll = (e: Event) => {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    if (isInsideElement(opts.panelRef.value, e.target, path)) return
    updatePosition()
  }
  const activate = () => {
    if (active || typeof document === 'undefined') return
    if (activePopoverDismiss && activePopoverDismiss !== dismiss) {
      const prev = activePopoverDismiss
      activePopoverDismiss = null
      prev()
    }
    active = true
    activePopoverDismiss = dismiss
    const initialStyle: CSSProperties = { position: 'fixed', top: '0px', left: '0px', zIndex: String(getFloatingZIndex()) }
    if (!areStylesEqual(panelStyle.value, initialStyle)) panelStyle.value = initialStyle
    ;(typeof window !== 'undefined' ? window : document).addEventListener('keydown', onKeydown, true)
    document.addEventListener('pointerdown', onPointerdown, true)
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updatePosition)
      window.addEventListener('scroll', onScroll, true)
    }
    unsubOverlay = subscribeOverlayOpen(() => { if (active && opts.open.value) opts.onClose('overlay') })
  }
  const deactivate = () => {
    if (!active) return
    active = false
    if (activePopoverDismiss === dismiss) activePopoverDismiss = null
    if (typeof document !== 'undefined') {
      ;(typeof window !== 'undefined' ? window : document).removeEventListener('keydown', onKeydown, true)
      document.removeEventListener('pointerdown', onPointerdown, true)
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', onScroll, true)
    }
    unsubOverlay?.(); unsubOverlay = null
  }

  onBeforeMount(() => { if (opts.open.value) activate() })
  watch(opts.open, (isOpen) => { if (isOpen) activate(); else deactivate() }, { flush: 'sync' })
  watch([opts.open, opts.panelRef, opts.placement], ([isOpen, el]) => {
    if (isOpen && el && active) updatePosition()
  }, { flush: 'post' })
  onBeforeUnmount(deactivate)

  return { panelStyle, updatePosition, restoreFocus }
}
