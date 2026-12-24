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

  const maxHeight = Math.max(0, chosenSide === 'bottom' ? spaceBelow : spaceAbove)
  const rawTop = chosenSide === 'bottom' ? anchorBottom + offset : anchor.top - offset - panel.height
  const rawLeft = align === 'start' ? anchor.left : anchorRight - panel.width
  const maxLeft = Math.max(padding, viewport.width - panel.width - padding)
  return {
    top: Math.max(padding, rawTop),
    left: Math.min(Math.max(rawLeft, padding), maxLeft),
    placement: `${chosenSide}-${align}`,
    maxHeight,
  }
}
