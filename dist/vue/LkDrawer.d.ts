import { type PropType } from 'vue';
export type LkDrawerSize = 'form' | 'detail' | 'wide';
export interface LkDrawerProps {
    open: boolean;
    title?: string;
    size?: LkDrawerSize;
    mobileFullScreen?: boolean;
    closeOnBackdrop?: boolean;
    closeOnEsc?: boolean;
    showClose?: boolean;
    busy?: boolean;
    teleportTo?: string | false;
}
export declare const LkDrawer: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    open: {
        type: BooleanConstructor;
        required: true;
    };
    title: {
        type: StringConstructor;
        default: undefined;
    };
    size: {
        type: PropType<LkDrawerSize>;
        default: string;
    };
    mobileFullScreen: {
        type: BooleanConstructor;
        default: boolean;
    };
    closeOnBackdrop: {
        type: BooleanConstructor;
        default: boolean;
    };
    closeOnEsc: {
        type: BooleanConstructor;
        default: boolean;
    };
    showClose: {
        type: BooleanConstructor;
        default: boolean;
    };
    busy: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>[] | import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:open': (_open: boolean) => true;
    close: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    open: {
        type: BooleanConstructor;
        required: true;
    };
    title: {
        type: StringConstructor;
        default: undefined;
    };
    size: {
        type: PropType<LkDrawerSize>;
        default: string;
    };
    mobileFullScreen: {
        type: BooleanConstructor;
        default: boolean;
    };
    closeOnBackdrop: {
        type: BooleanConstructor;
        default: boolean;
    };
    closeOnEsc: {
        type: BooleanConstructor;
        default: boolean;
    };
    showClose: {
        type: BooleanConstructor;
        default: boolean;
    };
    busy: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    onClose?: (() => any) | undefined;
    "onUpdate:open"?: ((_open: boolean) => any) | undefined;
}>, {
    title: string;
    size: LkDrawerSize;
    mobileFullScreen: boolean;
    closeOnBackdrop: boolean;
    closeOnEsc: boolean;
    showClose: boolean;
    busy: boolean;
    teleportTo: string | false;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
