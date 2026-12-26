export const DEFAULT_TOUCH_AUTO_DISMISS_MS = 2400
const MAX_TIMER_DELAY_MS = 2_147_483_647

export interface FloatingTooltipAnchor {
  left: number
  top: number
  bottom?: number
}

export interface FloatingTooltipSize {
  width: number
  height: number
}

export type FloatingTooltipPlacement = 'above' | 'below'

export interface FloatingTooltipPositionOptions {
  gap?: number
  gutter?: number
  preferredPlacement?: FloatingTooltipPlacement
  flipWhenTight?: boolean
}

export interface FloatingTooltipPosition {
  left: number
  top: number
  placement: FloatingTooltipPlacement
}

export interface TouchAutoDismissTimers {
  setTimeout?: (fn: () => void, ms: number) => unknown
  clearTimeout?: (handle: unknown) => void
}

export interface TouchAutoDismiss {
  schedule(onDismiss: () => void): void
  clear(): void
}

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function nonNegFiniteOr(value: number | undefined, fallback: number): number {
  const num = finiteOr(value, fallback)
  return num >= 0 ? num : fallback
}

/**
 * Computes horizontally centered and viewport-clamped coordinates for a floating chart tooltip
 * with optional automatic above/below flipping when vertical space is tight.
 */
export function computeFloatingTooltipPosition(
  anchor: FloatingTooltipAnchor,
  tooltipSize: FloatingTooltipSize,
  viewport: FloatingTooltipSize,
  options: FloatingTooltipPositionOptions = {},
): FloatingTooltipPosition {
  const gap = nonNegFiniteOr(options.gap, 8)
  const gutter = nonNegFiniteOr(options.gutter, 8)
  const preferredPlacement: FloatingTooltipPlacement = options.preferredPlacement ?? 'above'
  const flipWhenTight = options.flipWhenTight ?? true

  const tooltipW = nonNegFiniteOr(tooltipSize.width, 0)
  const tooltipH = nonNegFiniteOr(tooltipSize.height, 0)
  const vpW = nonNegFiniteOr(viewport.width, 0)
  const vpH = nonNegFiniteOr(viewport.height, 0)

  const anchorLeft = finiteOr(anchor.left, gutter)
  const anchorTop = finiteOr(anchor.top, gutter)
  const anchorBottom =
    anchor.bottom !== undefined && Number.isFinite(anchor.bottom) ? anchor.bottom : anchorTop

  const rawLeft = anchorLeft - tooltipW / 2
  const maxLeft = Math.max(gutter, vpW - tooltipW - gutter)
  const left = Math.min(Math.max(rawLeft, gutter), maxLeft)

  const spaceAbove = anchorTop - gap - gutter
  const spaceBelow = vpH - anchorBottom - gap - gutter
  const spacePreferred = preferredPlacement === 'above' ? spaceAbove : spaceBelow
  const spaceOpposite = preferredPlacement === 'above' ? spaceBelow : spaceAbove
  const placement: FloatingTooltipPlacement =
    flipWhenTight && tooltipH > spacePreferred && spaceOpposite > spacePreferred
      ? preferredPlacement === 'above'
        ? 'below'
        : 'above'
      : preferredPlacement

  const rawTop = placement === 'above' ? anchorTop - gap - tooltipH : anchorBottom + gap
  const maxTop = Math.max(gutter, vpH - tooltipH - gutter)
  const top = Math.min(Math.max(rawTop, gutter), maxTop)

  return { left, top, placement }
}

/**
 * Manages a single debounced auto-dismiss timer for touch chart overlays (default 2400ms).
 * Tracks active state explicitly so timer handle `0` and unmount cleanup work reliably.
 */
export function createTouchAutoDismiss(
  delayMs = DEFAULT_TOUCH_AUTO_DISMISS_MS,
  timers?: TouchAutoDismissTimers,
): TouchAutoDismiss {
  const effectiveDelay = Number.isFinite(delayMs)
    ? delayMs <= 0
      ? 0
      : Math.min(delayMs, MAX_TIMER_DELAY_MS)
    : DEFAULT_TOUCH_AUTO_DISMISS_MS

  let active = false
  let handle: unknown = null
  let generation = 0

  const startTimer = (fn: () => void, ms: number): { started: boolean; handle: unknown } => {
    if (timers?.setTimeout) {
      return { started: true, handle: timers.setTimeout(fn, ms) }
    }
    if (typeof globalThis.setTimeout === 'function') {
      return { started: true, handle: globalThis.setTimeout(fn, ms) }
    }
    return { started: false, handle: null }
  }

  const stopTimer = (timerHandle: unknown): void => {
    if (timers?.clearTimeout) {
      timers.clearTimeout(timerHandle)
      return
    }
    if (typeof globalThis.clearTimeout === 'function') {
      globalThis.clearTimeout(timerHandle as ReturnType<typeof setTimeout>)
    }
  }

  const clear = (): void => {
    generation += 1
    if (!active) return
    const prevHandle = handle
    active = false
    handle = null
    stopTimer(prevHandle)
  }

  const schedule = (onDismiss: () => void): void => {
    clear()
    if (effectiveDelay <= 0) return
    const token = generation
    const started = startTimer(() => {
      if (token !== generation) return
      active = false
      handle = null
      onDismiss()
    }, effectiveDelay)
    if (started.started) {
      active = true
      handle = started.handle
    }
  }

  return { schedule, clear }
}
