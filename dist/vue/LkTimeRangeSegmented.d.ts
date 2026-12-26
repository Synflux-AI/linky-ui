import { type AllowedComponentProps, type ComponentCustomProps, type HTMLAttributes, type VNode, type VNodeProps } from 'vue';
import { type LkSegmentedOption, type LkSegmentedSize } from './LkSegmented.js';
export interface LkTimeRangeSegmentedProps<T = string | number> {
    modelValue: T;
    options: readonly LkSegmentedOption<T>[];
    mobileFill?: boolean;
    plain?: boolean;
    size?: LkSegmentedSize;
    asTabs?: boolean;
    ariaLabel?: string;
}
type LkTimeRangeSegmentedCallProps<T extends string | number> = LkTimeRangeSegmentedProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkTimeRangeSegmentedProps | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkTimeRangeSegmentedComponent = <T extends string | number = string>(props: LkTimeRangeSegmentedCallProps<T>, ctx?: {
    attrs: Record<string, any>;
    slots: {
        option?: (props: {
            option: LkSegmentedOption<T>;
            active: boolean;
        }) => any;
    };
    emit: (event: 'update:modelValue', value: T) => void;
}) => VNode & {
    __ctx?: {
        props: LkTimeRangeSegmentedCallProps<T>;
        slots: {
            option?: (props: {
                option: LkSegmentedOption<T>;
                active: boolean;
            }) => any;
        };
        emit: (event: 'update:modelValue', value: T) => void;
    };
};
export declare const LkTimeRangeSegmented: LkTimeRangeSegmentedComponent;
export {};
