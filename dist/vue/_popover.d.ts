import { type CSSProperties, type Ref } from 'vue';
import { type PopoverPlacement } from '../core/position.js';
export declare const nextPopoverId: (prefix: string) => string;
export declare function resolveElement(el: unknown): HTMLElement | null;
export declare function splitHostAttrs(attrs: Record<string, unknown>): {
    hostAttrs: {
        class?: unknown;
        style?: unknown;
    };
    triggerAttrs: Record<string, unknown>;
};
export declare function focusElement(el: HTMLElement | null): void;
export declare function findEnabledIndex(items: readonly {
    disabled?: boolean;
}[], current: number, dir: 'next' | 'prev' | 'first' | 'last'): number;
export type PopoverCloseReason = 'escape' | 'outside' | 'overlay';
export interface PopoverOptions {
    open: Ref<boolean>;
    triggerRef: Ref<HTMLElement | null>;
    panelRef: Ref<HTMLElement | null>;
    placement: () => PopoverPlacement;
    matchWidth?: boolean;
    offset?: number;
    padding?: number;
    maxHeight?: number;
    ignoreRefs?: readonly Ref<HTMLElement | null>[];
    onClose: (reason: PopoverCloseReason) => void;
}
export declare function areStylesEqual(a: CSSProperties, b: CSSProperties): boolean;
export interface PopoverHandle {
    panelStyle: Ref<CSSProperties>;
    updatePosition: () => void;
    restoreFocus: () => void;
}
export declare function usePopover(opts: PopoverOptions): PopoverHandle;
