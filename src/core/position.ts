export interface PopoverRect {
  top: number
  left: number
  width: number
  height: number
  bottom?: number
  right?: number
}

export interface PopoverSize {
  width: number
  height: number
}

export type PopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'

export interface PopoverPositionOptions {
  placement?: PopoverPlacement
  offset?: number
  padding?: number
}

export interface PopoverPosition {
  top: number
  left: number
  placement: PopoverPlacement
  maxHeight: number
}

/** Measures a floating panel's natural unclipped height, accounting for vertical borders. */
export function measureNaturalHeight(el: HTMLElement | null, fallback: number): number {
  const borderY = el ? Math.max(0, el.offsetHeight - el.clientHeight) : 0
  return el
    ? Math.max(el.offsetHeight, el.scrollHeight ? el.scrollHeight + borderY : 0) || fallback
    : fallback
}

/** Computes clamped floating panel coordinates with vertical auto-flip and maxHeight. */
export function computePopoverPosition(
  anchor: PopoverRect,
  panel: PopoverSize,
  viewport: PopoverSize,
  options: PopoverPositionOptions = {},
): PopoverPosition {
  const placement = options.placement ?? 'bottom-start'
  const offset = options.offset ?? 6
  const padding = options.padding ?? 8
  const [preferredSide, align] = placement.split('-') as ['bottom' | 'top', 'start' | 'end']
  const anchorBottom = anchor.bottom ?? anchor.top + anchor.height
  const anchorRight = anchor.right ?? anchor.left + anchor.width

  const spaceBelow = viewport.height - anchorBottom - offset - padding
  const spaceAbove = anchor.top - offset - padding
  const spacePreferred = preferredSide === 'bottom' ? spaceBelow : spaceAbove
  const spaceOpposite = preferredSide === 'bottom' ? spaceAbove : spaceBelow
  const chosenSide = panel.height > spacePreferred && spaceOpposite > spacePreferred
    ? (preferredSide === 'bottom' ? 'top' : 'bottom')
    : preferredSide

  const maxViewportHeight = Math.max(0, viewport.height - padding * 2)
  const maxHeight = Math.max(0, Math.min(chosenSide === 'bottom' ? spaceBelow : spaceAbove, maxViewportHeight))
  const effectiveHeight = Math.min(panel.height, maxHeight)
  const rawTop = chosenSide === 'bottom' ? anchorBottom + offset : anchor.top - offset - effectiveHeight
  const maxTop = Math.max(padding, viewport.height - effectiveHeight - padding)
  const rawLeft = align === 'start' ? anchor.left : anchorRight - panel.width
  const maxLeft = Math.max(padding, viewport.width - panel.width - padding)
  return {
    top: Math.min(Math.max(rawTop, padding), maxTop),
    left: Math.min(Math.max(rawLeft, padding), maxLeft),
    placement: `${chosenSide}-${align}`,
    maxHeight,
  }
}
