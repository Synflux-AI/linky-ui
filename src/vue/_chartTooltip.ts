import { onBeforeUnmount, ref, watch, type CSSProperties, type Ref } from 'vue'
import { getFloatingZIndex, subscribeOverlayOpen } from '../core/overlayStack.js'
import { computePopoverPosition, type PopoverPlacement, type PopoverRect } from '../core/position.js'

function isInsideNode(el: HTMLElement | null, target: EventTarget | null, path: EventTarget[]): boolean {
  if (!el) return false
  if (target && (target === el || path.includes(el))) return true
  return typeof Node !== 'undefined' && target instanceof Node && el.contains(target)
}

export interface ChartTooltipOptions {
  hostRef: Ref<HTMLElement | null>
  panelRef: Ref<HTMLElement | null>
  placement?: () => PopoverPlacement
  offset?: number
  padding?: number
  onDismiss: () => void
}

export interface ChartTooltipHandle {
  open: Ref<boolean>
  pinned: Ref<boolean>
  panelStyle: Ref<CSSProperties>
  showAt: (anchor: PopoverRect, pin?: boolean) => void
  updateAnchor: (anchor: PopoverRect) => void
  reposition: () => void
  close: () => void
}

/**
 * SSR-safe floating chart tooltip helper built on `@linky/ui/core/position`.
 * Ignores internal scroll inside the tooltip panel, isolates Escape from outer overlays,
 * dismisses on outside pointerdown or overlay open, and tears down cleanly on unmount.
 */
export function useChartTooltip(opts: ChartTooltipOptions): ChartTooltipHandle {
  const open = ref(false)
  const pinned = ref(false)
  const panelStyle = ref<CSSProperties>({
    position: 'fixed',
    top: '0px',
    left: '0px',
    zIndex: '60',
  })

  let lastAnchor: PopoverRect | null = null
  let listening = false
  let unsubOverlay: (() => void) | null = null

  const reposition = () => {
    if (!open.value || !lastAnchor || typeof window === 'undefined') return
    const panelEl = opts.panelRef.value
    const rect = panelEl?.getBoundingClientRect()
    const panelWidth = Math.max(rect?.width || panelEl?.offsetWidth || 0, 180)
    const panelHeight = Math.max(rect?.height || panelEl?.offsetHeight || 0, 48)
    const pos = computePopoverPosition(
      lastAnchor,
      { width: panelWidth, height: panelHeight },
      { width: window.innerWidth, height: window.innerHeight },
      {
        placement: opts.placement ? opts.placement() : 'top-start',
        offset: opts.offset ?? 8,
        padding: opts.padding ?? 8,
      },
    )
    panelStyle.value = {
      position: 'fixed',
      top: `${pos.top}px`,
      left: `${pos.left}px`,
      maxHeight: `${pos.maxHeight}px`,
      zIndex: String(getFloatingZIndex()),
      pointerEvents: pinned.value ? 'auto' : 'none',
    }
  }

  const close = () => {
    pinned.value = false
    open.value = false
    lastAnchor = null
    opts.onDismiss()
  }

  const onKeydown = (e: Event) => {
    if (!open.value) return
    const ke = e as KeyboardEvent
    if (ke.isComposing || ke.keyCode === 229 || ke.defaultPrevented || ke.key !== 'Escape') return
    ke.preventDefault()
    ke.stopPropagation()
    close()
  }

  const onPointerdown = (e: Event) => {
    if (!open.value) return
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    if (isInsideNode(opts.panelRef.value, e.target, path)) return
    if (pinned.value && isInsideNode(opts.hostRef.value, e.target, path)) return
    if (!pinned.value && isInsideNode(opts.hostRef.value, e.target, path)) return
    close()
  }

  const onScroll = (e: Event) => {
    if (!open.value) return
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    if (isInsideNode(opts.panelRef.value, e.target, path)) return
    if (pinned.value) reposition()
    else close()
  }

  const addListeners = () => {
    if (listening || typeof document === 'undefined') return
    listening = true
    const keyTarget = typeof window !== 'undefined' ? window : document
    keyTarget.addEventListener('keydown', onKeydown, true)
    document.addEventListener('pointerdown', onPointerdown, true)
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', reposition)
      window.addEventListener('scroll', onScroll, true)
    }
    unsubOverlay = subscribeOverlayOpen(() => {
      if (open.value) close()
    })
  }

  const removeListeners = () => {
    if (!listening) return
    listening = false
    if (typeof document !== 'undefined') {
      const keyTarget = typeof window !== 'undefined' ? window : document
      keyTarget.removeEventListener('keydown', onKeydown, true)
      document.removeEventListener('pointerdown', onPointerdown, true)
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', onScroll, true)
    }
    unsubOverlay?.()
    unsubOverlay = null
  }

  const showAt = (anchor: PopoverRect, pin = false) => {
    lastAnchor = anchor
    pinned.value = pin
    open.value = true
    panelStyle.value = {
      position: 'fixed',
      top: `${anchor.top}px`,
      left: `${anchor.left}px`,
      zIndex: String(getFloatingZIndex()),
      pointerEvents: pin ? 'auto' : 'none',
    }
    reposition()
  }

  const updateAnchor = (anchor: PopoverRect) => {
    lastAnchor = anchor
    if (open.value) reposition()
  }

  watch(open, (isOpen) => {
    if (isOpen) addListeners()
    else removeListeners()
  }, { flush: 'sync' })

  watch([open, opts.panelRef], ([isOpen, el]) => {
    if (isOpen && el) reposition()
  }, { flush: 'post' })

  onBeforeUnmount(removeListeners)

  return { open, pinned, panelStyle, showAt, updateAnchor, reposition, close }
}
