export interface PopoverRect {
    top: number;
    left: number;
    width: number;
    height: number;
    bottom?: number;
    right?: number;
}
export interface PopoverSize {
    width: number;
    height: number;
}
export type PopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
export interface PopoverPositionOptions {
    placement?: PopoverPlacement;
    offset?: number;
    padding?: number;
}
export interface PopoverPosition {
    top: number;
    left: number;
    placement: PopoverPlacement;
    maxHeight: number;
}
/** Measures a floating panel's natural unclipped height, accounting for vertical borders. */
export declare function measureNaturalHeight(el: HTMLElement | null, fallback: number): number;
/** Computes clamped floating panel coordinates with vertical auto-flip and maxHeight. */
export declare function computePopoverPosition(anchor: PopoverRect, panel: PopoverSize, viewport: PopoverSize, options?: PopoverPositionOptions): PopoverPosition;
