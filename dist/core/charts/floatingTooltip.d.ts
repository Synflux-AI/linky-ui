export declare const DEFAULT_TOUCH_AUTO_DISMISS_MS = 2400;
export interface FloatingTooltipAnchor {
    left: number;
    top: number;
    bottom?: number;
}
export interface FloatingTooltipSize {
    width: number;
    height: number;
}
export type FloatingTooltipPlacement = 'above' | 'below';
export interface FloatingTooltipPositionOptions {
    gap?: number;
    gutter?: number;
    preferredPlacement?: FloatingTooltipPlacement;
    flipWhenTight?: boolean;
}
export interface FloatingTooltipPosition {
    left: number;
    top: number;
    placement: FloatingTooltipPlacement;
}
export interface TouchAutoDismissTimers {
    setTimeout?: (fn: () => void, ms: number) => unknown;
    clearTimeout?: (handle: unknown) => void;
}
export interface TouchAutoDismiss {
    schedule(onDismiss: () => void): void;
    clear(): void;
}
/**
 * Computes horizontally centered and viewport-clamped coordinates for a floating chart tooltip
 * with optional automatic above/below flipping when vertical space is tight.
 */
export declare function computeFloatingTooltipPosition(anchor: FloatingTooltipAnchor, tooltipSize: FloatingTooltipSize, viewport: FloatingTooltipSize, options?: FloatingTooltipPositionOptions): FloatingTooltipPosition;
/**
 * Manages a single debounced auto-dismiss timer for touch chart overlays (default 2400ms).
 * Tracks active state explicitly so timer handle `0` and unmount cleanup work reliably.
 */
export declare function createTouchAutoDismiss(delayMs?: number, timers?: TouchAutoDismissTimers): TouchAutoDismiss;
