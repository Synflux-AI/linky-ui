/** Computes clamped floating panel coordinates with vertical auto-flip and maxHeight. */
export function computePopoverPosition(anchor, panel, viewport, options = {}) {
    const placement = options.placement ?? 'bottom-start';
    const offset = options.offset ?? 6;
    const padding = options.padding ?? 8;
    const [preferredSide, align] = placement.split('-');
    const anchorBottom = anchor.bottom ?? anchor.top + anchor.height;
    const anchorRight = anchor.right ?? anchor.left + anchor.width;
    const spaceBelow = viewport.height - anchorBottom - offset - padding;
    const spaceAbove = anchor.top - offset - padding;
    const spacePreferred = preferredSide === 'bottom' ? spaceBelow : spaceAbove;
    const spaceOpposite = preferredSide === 'bottom' ? spaceAbove : spaceBelow;
    const chosenSide = panel.height > spacePreferred && spaceOpposite > spacePreferred
        ? (preferredSide === 'bottom' ? 'top' : 'bottom')
        : preferredSide;
    const maxHeight = Math.max(0, chosenSide === 'bottom' ? spaceBelow : spaceAbove);
    const rawTop = chosenSide === 'bottom' ? anchorBottom + offset : anchor.top - offset - panel.height;
    const rawLeft = align === 'start' ? anchor.left : anchorRight - panel.width;
    const maxLeft = Math.max(padding, viewport.width - panel.width - padding);
    return {
        top: Math.max(padding, rawTop),
        left: Math.min(Math.max(rawLeft, padding), maxLeft),
        placement: `${chosenSide}-${align}`,
        maxHeight,
    };
}
