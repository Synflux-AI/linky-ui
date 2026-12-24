import { type PropType } from 'vue';
export type LkSegmentedOption<T = string | number> = {
    value: T;
    label: string;
    disabled?: boolean;
};
export interface LkSegmentedProps<T = string | number> {
    modelValue: T;
    options: readonly LkSegmentedOption<T>[];
    plain?: boolean;
    ariaLabel?: string;
}
export declare const LkSegmented: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<string | number>;
        required: true;
    };
    options: {
        type: PropType<readonly LkSegmentedOption[]>;
        required: true;
    };
    plain: {
        type: BooleanConstructor;
        default: boolean;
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
    options: {
        type: PropType<readonly LkSegmentedOption[]>;
        required: true;
    };
    plain: {
        type: BooleanConstructor;
        default: boolean;
    };
    ariaLabel: {
        type: StringConstructor;
        default: undefined;
    };
}>> & Readonly<{
    "onUpdate:modelValue"?: ((_value: string | number) => any) | undefined;
}>, {
    plain: boolean;
    ariaLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
