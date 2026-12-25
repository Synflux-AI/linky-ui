import { type AllowedComponentProps, type ButtonHTMLAttributes, type ComponentCustomProps, type VNode, type VNodeProps } from 'vue';
import { type ComparisonOption } from '../core/compareSwitch.js';
export interface LkComparisonSwitchProps<T extends string = string> {
    modelValue: T;
    options: readonly ComparisonOption<T>[];
    ariaLabel?: string;
    disabled?: boolean;
    baseWidthRem?: number;
    wideWidthRem?: number;
    peekRem?: number;
}
type LkComparisonSwitchCallProps<T extends string> = LkComparisonSwitchProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<ButtonHTMLAttributes, keyof LkComparisonSwitchProps | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkComparisonSwitchComponent = <T extends string = string>(props: LkComparisonSwitchCallProps<T>, ctx?: {
    attrs: Record<string, any>;
    slots: Record<string, any>;
    emit: (event: 'update:modelValue', value: T) => void;
}) => VNode & {
    __ctx?: {
        props: LkComparisonSwitchCallProps<T>;
        slots: Record<string, never>;
        emit: (event: 'update:modelValue', value: T) => void;
    };
};
export declare const LkComparisonSwitch: LkComparisonSwitchComponent;
export {};
