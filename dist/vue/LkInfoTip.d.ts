import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import { type PopoverPlacement } from '../core/position.js';
export interface LkInfoTipProps {
    label: string;
    text?: string;
    points?: readonly string[];
    placement?: PopoverPlacement;
    teleportTo?: string | false;
    closeDelayMs?: number;
}
export declare const LkInfoTip: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        required: true;
    };
    text: {
        type: StringConstructor;
        default: undefined;
    };
    points: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    closeDelayMs: {
        type: NumberConstructor;
        default: number;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        required: true;
    };
    text: {
        type: StringConstructor;
        default: undefined;
    };
    points: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    closeDelayMs: {
        type: NumberConstructor;
        default: number;
    };
}>> & Readonly<{}>, {
    text: string;
    points: readonly string[] | undefined;
    placement: PopoverPlacement;
    teleportTo: string | false;
    closeDelayMs: number;
}, SlotsType<{
    default?: () => VNodeChild;
    trigger?: (props: {
        open: boolean;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
