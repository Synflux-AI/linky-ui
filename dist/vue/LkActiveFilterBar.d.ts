import { type PropType, type SlotsType, type VNodeChild } from 'vue';
export type LkActiveFilterTone = 'neutral' | 'brand' | 'danger';
export interface LkActiveFilterItem {
    key: string;
    label: string;
    value: string | readonly string[];
    code?: string;
    negated?: boolean;
    note?: string;
    tone?: LkActiveFilterTone;
}
export interface LkActiveFilterBarProps {
    items: readonly LkActiveFilterItem[];
    prefixLabel?: string;
    clearLabel?: string;
    showClear?: boolean;
}
export declare const LkActiveFilterBar: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkActiveFilterItem[]>;
        required: true;
    };
    prefixLabel: {
        type: StringConstructor;
        default: string;
    };
    clearLabel: {
        type: StringConstructor;
        default: string;
    };
    showClear: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    remove: (_key: string) => true;
    clear: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkActiveFilterItem[]>;
        required: true;
    };
    prefixLabel: {
        type: StringConstructor;
        default: string;
    };
    clearLabel: {
        type: StringConstructor;
        default: string;
    };
    showClear: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
}>> & Readonly<{
    onClear?: (() => any) | undefined;
    onRemove?: ((_key: string) => any) | undefined;
}>, {
    prefixLabel: string;
    clearLabel: string;
    showClear: boolean | undefined;
}, SlotsType<{
    default?: () => VNodeChild;
    chip?: (props: {
        item: LkActiveFilterItem;
        displayLabel: string;
        valueText: string;
        tone: LkActiveFilterTone;
        remove: () => void;
    }) => VNodeChild;
    value?: (props: {
        item: LkActiveFilterItem;
        text: string;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
