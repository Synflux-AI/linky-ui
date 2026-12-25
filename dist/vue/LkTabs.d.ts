import { type PropType } from 'vue';
export type LkTabItem<T = string | number> = {
    value: T;
    label: string;
    count?: number | string;
    disabled?: boolean;
};
export interface LkTabsProps<T = string | number> {
    modelValue: T;
    items: readonly LkTabItem<T>[];
    ariaLabel?: string;
}
export declare const LkTabs: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<string | number>;
        required: true;
    };
    items: {
        type: PropType<readonly LkTabItem[]>;
        required: true;
    };
    ariaLabel: {
        type: StringConstructor;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:modelValue': (_value: string | number) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<string | number>;
        required: true;
    };
    items: {
        type: PropType<readonly LkTabItem[]>;
        required: true;
    };
    ariaLabel: {
        type: StringConstructor;
        default: undefined;
    };
}>> & Readonly<{
    "onUpdate:modelValue"?: ((_value: string | number) => any) | undefined;
}>, {
    ariaLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
