import { type CSSProperties, type Ref } from 'vue';
import { type PopoverPlacement, type PopoverRect } from '../core/position.js';
export interface ChartTooltipOptions {
    hostRef: Ref<HTMLElement | null>;
    panelRef: Ref<HTMLElement | null>;
    placement?: () => PopoverPlacement;
    offset?: number;
    padding?: number;
    onDismiss: () => void;
}
export interface ChartTooltipHandle {
    open: Ref<boolean>;
    pinned: Ref<boolean>;
    panelStyle: Ref<CSSProperties>;
    showAt: (anchor: PopoverRect, pin?: boolean) => void;
    updateAnchor: (anchor: PopoverRect) => void;
    reposition: () => void;
    close: () => void;
    closeSilent: () => void;
}
/**
 * SSR-safe floating chart tooltip helper built on `@linky/ui/core/position`.
 * Ignores internal scroll inside the tooltip panel, isolates Escape from outer overlays,
 * dismisses on outside pointerdown or overlay open, and tears down cleanly on unmount.
 */
export declare function useChartTooltip(opts: ChartTooltipOptions): ChartTooltipHandle;
