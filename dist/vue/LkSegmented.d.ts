import { type AllowedComponentProps, type ComponentCustomProps, type HTMLAttributes, type VNode, type VNodeProps } from 'vue';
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
type LkSegmentedCallProps<T extends string | number> = LkSegmentedProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkSegmentedProps | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkSegmentedComponent = <T extends string | number = string | number>(props: LkSegmentedCallProps<T>, ctx?: {
    attrs: Record<string, any>;
    slots: Record<string, any>;
    emit: (event: 'update:modelValue', value: T) => void;
}) => VNode & {
    __ctx?: {
        props: LkSegmentedCallProps<T>;
        slots: Record<string, never>;
        emit: (event: 'update:modelValue', value: T) => void;
    };
};
export declare const LkSegmented: LkSegmentedComponent;
export {};
