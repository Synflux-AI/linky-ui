import { type AllowedComponentProps, type ComponentCustomProps, type HTMLAttributes, type VNode, type VNodeProps } from 'vue';
export type LkSegmentedSize = 'md' | 'lg';
export type LkSegmentedOptionTone = 'default' | 'danger';
export type LkSegmentedOption<T = string | number> = {
    value: T;
    label: string;
    disabled?: boolean;
    dividerBefore?: boolean;
    testId?: string;
    tone?: LkSegmentedOptionTone;
    attrs?: Record<string, string>;
};
export interface LkSegmentedProps<T = string | number> {
    modelValue: T;
    options: readonly LkSegmentedOption<T>[];
    plain?: boolean;
    size?: LkSegmentedSize;
    ariaLabel?: string;
    asTabs?: boolean;
    mobileFill?: boolean;
}
type LkSegmentedCallProps<T extends string | number> = LkSegmentedProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkSegmentedProps | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkSegmentedComponent = <T extends string | number = string | number>(props: LkSegmentedCallProps<T>, ctx?: {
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
        props: LkSegmentedCallProps<T>;
        slots: {
            option?: (props: {
                option: LkSegmentedOption<T>;
                active: boolean;
            }) => any;
        };
        emit: (event: 'update:modelValue', value: T) => void;
    };
};
export declare const LkSegmented: LkSegmentedComponent;
export {};
