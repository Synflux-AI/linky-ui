import { type PropType } from 'vue';
import type { ToastStore } from '../core/toast.js';
export interface LkToastHostProps {
    store: ToastStore;
    teleportTo?: string | false;
}
export declare const LkToastHost: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    store: {
        type: PropType<ToastStore>;
        required: true;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>[] | import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    store: {
        type: PropType<ToastStore>;
        required: true;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{}>, {
    teleportTo: string | false;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
