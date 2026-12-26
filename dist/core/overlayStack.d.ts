export type OverlayKind = 'drawer' | 'dialog';
export type OverlayId = string | symbol;
export interface OverlayEntry {
    id: OverlayId;
    kind: OverlayKind;
    baseZ: number;
    topZ: number;
    drawerLevel: number;
}
export interface PointerPoint {
    x: number;
    y: number;
}
export interface ImeEventLike {
    isComposing?: boolean;
    keyCode?: number;
}
export interface StackedDrawerWidthOptions {
    baseWidth?: number;
    stackInset?: number;
    minWidth?: number;
}
export declare const BACKDROP_DRAG_THRESHOLD_PX = 10;
export declare const DEFAULT_DRAWER_BASE_WIDTH = 640;
export declare const DEFAULT_DRAWER_STACK_INSET = 80;
export declare const DEFAULT_DRAWER_MIN_WIDTH = 360;
/** Returns true when a keyboard event occurred during active IME composition. */
export declare function isImeComposing(event: ImeEventLike | null | undefined): boolean;
/**
 * Computes the width of a stacked drawer above `belowWidth`, capped by `baseWidth`
 * and clamped to at least `minWidth` with finite-number guards.
 */
export declare function computeStackedDrawerWidth(belowWidth: number | null, options?: StackedDrawerWidthOptions): number;
/** Reference-counted body scroll lock (SSR-safe no-op outside a browser). */
export declare function lockBodyScroll(): void;
/** Releases one body scroll lock and restores the original overflow value at zero. */
export declare function unlockBodyScroll(): void;
/**
 * Registers a modal drawer (base z-index 50, +2 per layer) or dialog
 * (base z-index 60, +2 per layer), locks body scroll, and notifies open listeners.
 */
export declare function pushOverlay(id: OverlayId, kind: OverlayKind): OverlayEntry;
/** Removes an overlay entry and releases its body scroll lock if it was present. */
export declare function popOverlay(id: OverlayId): boolean;
/** Returns true when `id` is currently the topmost active overlay. */
export declare function isTopOverlay(id: OverlayId): boolean;
/** Subscribes to new overlay openings so floating popovers can dismiss themselves. */
export declare function subscribeOverlayOpen(listener: (entry: OverlayEntry) => void): () => void;
/** Highest z-index currently occupied by an active overlay, or 0 if empty. */
export declare function getTopOverlayZ(): number;
/** Recommended z-index for floating popovers rendered above the active overlay stack. */
export declare function getFloatingZIndex(minZ?: number): number;
export declare function getOverlayStackDepth(): number;
/** Clears the overlay stack and restores body scroll state (intended for tests). */
export declare function resetOverlayStack(): void;
/**
 * Guard against closing a backdrop when a pointer interaction began inside the panel,
 * drifted beyond the drag threshold, or synthesized a delayed click-through event.
 */
export declare function shouldIgnoreBackdropClick(downTarget: EventTarget | null | undefined, upTarget: EventTarget | null | undefined, downPoint?: PointerPoint | null, upPoint?: PointerPoint | null, thresholdPx?: number): boolean;
