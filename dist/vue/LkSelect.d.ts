import { type PropType } from 'vue';
import type { PopoverPlacement } from '../core/position.js';
export interface LkSelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}
export type LkSelectSize = 'md' | 'sm';
export interface LkSelectProps {
    modelValue?: string | null;
    options: readonly LkSelectOption[];
    placeholder?: string;
    size?: LkSelectSize;
    disabled?: boolean;
    placement?: PopoverPlacement;
    teleportTo?: string | false;
}
export declare const LkSelect: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<string | null | undefined>;
        default: undefined;
    };
    options: {
        type: PropType<readonly LkSelectOption[]>;
        required: true;
    };
    placeholder: {
        type: StringConstructor;
        default: string;
    };
    size: {
        type: PropType<LkSelectSize>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => (import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null)[] | (import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>[] | import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>)[], {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:modelValue': (_value: string) => true;
    change: (_value: string) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<string | null | undefined>;
        default: undefined;
    };
    options: {
        type: PropType<readonly LkSelectOption[]>;
        required: true;
    };
    placeholder: {
        type: StringConstructor;
        default: string;
    };
    size: {
        type: PropType<LkSelectSize>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    onChange?: ((_value: string) => any) | undefined;
    "onUpdate:modelValue"?: ((_value: string) => any) | undefined;
}>, {
    modelValue: string | null | undefined;
    placeholder: string;
    size: LkSelectSize;
    disabled: boolean;
    placement: PopoverPlacement;
    teleportTo: string | false;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
