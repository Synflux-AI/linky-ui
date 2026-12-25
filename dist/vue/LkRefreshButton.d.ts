import { type PropType } from 'vue';
import type { LkButtonSize, LkButtonVariant } from './LkButton.js';
export interface LkRefreshButtonProps {
    loading?: boolean;
    task?: () => unknown | Promise<unknown>;
    label?: string;
    iconOnly?: boolean;
    size?: LkButtonSize;
    variant?: LkButtonVariant;
    disabled?: boolean;
}
export declare const LkRefreshButton: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    task: {
        type: PropType<() => unknown | Promise<unknown>>;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    iconOnly: {
        type: BooleanConstructor;
        default: boolean;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    variant: {
        type: PropType<LkButtonVariant>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, {
    busy: import("vue").ComputedRef<boolean>;
    renderView: () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
        [key: string]: any;
    }>;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    refresh: () => true;
    error: (_err: unknown) => true;
    'busy-change': (_busy: boolean) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    task: {
        type: PropType<() => unknown | Promise<unknown>>;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    iconOnly: {
        type: BooleanConstructor;
        default: boolean;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    variant: {
        type: PropType<LkButtonVariant>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    "onBusy-change"?: ((_busy: boolean) => any) | undefined;
    onError?: ((_err: unknown) => any) | undefined;
    onRefresh?: (() => any) | undefined;
}>, {
    loading: boolean;
    task: () => unknown | Promise<unknown>;
    label: string;
    iconOnly: boolean;
    size: LkButtonSize;
    variant: LkButtonVariant;
    disabled: boolean;
}, {}, {}, {}, "busy", import("vue").ComponentProvideOptions, true, {}, any>;
