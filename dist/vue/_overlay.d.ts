import { type Slots, type VNode } from 'vue';
import { type OverlayEntry, type OverlayKind } from '../core/overlayStack.js';
export declare const nextOverlayTitleId: (prefix: string) => string;
export declare const maybeTeleport: (to: string | false, content: VNode | VNode[]) => VNode | VNode[];
export declare function renderOverlayHeader(prefix: 'dialog' | 'drawer', titleId: string, title: string | undefined, showClose: boolean, slots: Slots, onClose: () => void): VNode | null;
export interface OverlayLifecycleOptions {
    kind: OverlayKind;
    open: () => boolean;
    closeOnBackdrop: () => boolean;
    closeOnEsc: () => boolean;
    onRequestClose: () => void;
}
export declare function useOverlayLifecycle(opts: OverlayLifecycleOptions): {
    entry: import("vue").Ref<{
        id: import("../core/overlayStack.js").OverlayId;
        kind: OverlayKind;
        baseZ: number;
        topZ: number;
        drawerLevel: number;
    } | null, OverlayEntry | {
        id: import("../core/overlayStack.js").OverlayId;
        kind: OverlayKind;
        baseZ: number;
        topZ: number;
        drawerLevel: number;
    } | null>;
    onBackdropPointerdown: (e: PointerEvent) => void;
    onBackdropPointercancel: () => void;
    onBackdropClick: (e: MouseEvent) => void;
};
