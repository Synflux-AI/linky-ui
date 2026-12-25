import { type AllowedComponentProps, type ButtonHTMLAttributes, type ComponentCustomProps, type VNode, type VNodeProps } from 'vue';
import type { PopoverPlacement } from '../core/position.js';
export interface LkSelectOption<T = string> {
    value: T;
    label: string;
    disabled?: boolean;
}
export type LkSelectSize = 'md' | 'sm';
export interface LkSelectProps<T = string> {
    modelValue?: T | null;
    options: readonly LkSelectOption<T>[];
    placeholder?: string;
    size?: LkSelectSize;
    disabled?: boolean;
    block?: boolean;
    placement?: PopoverPlacement;
    teleportTo?: string | false;
}
type LkSelectCallProps<T extends string> = LkSelectProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
    onChange?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<ButtonHTMLAttributes, keyof LkSelectProps | 'onChange' | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkSelectComponent = <T extends string = string>(props: LkSelectCallProps<T>, ctx?: {
    attrs: Record<string, any>;
    slots: Record<string, any>;
    emit: {
        (event: 'update:modelValue', value: T): void;
        (event: 'change', value: T): void;
    };
}) => VNode & {
    __ctx?: {
        props: LkSelectCallProps<T>;
        slots: Record<string, never>;
        emit: {
            (event: 'update:modelValue', value: T): void;
            (event: 'change', value: T): void;
        };
    };
};
export declare const LkSelect: LkSelectComponent;
export {};
