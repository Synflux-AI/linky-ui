import { type AllowedComponentProps, type ComponentCustomProps, type HTMLAttributes, type VNode, type VNodeProps } from 'vue';
export type LkTabItem<T = string | number> = {
    value: T;
    label: string;
    count?: number | string;
    disabled?: boolean;
    dividerBefore?: boolean;
    testId?: string;
};
export interface LkTabsProps<T = string | number> {
    modelValue: T;
    items: readonly LkTabItem<T>[];
    ariaLabel?: string;
}
type LkTabsCallProps<T extends string | number> = LkTabsProps<T> & {
    'onUpdate:modelValue'?: (value: T) => void;
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkTabsProps | 'onUpdate:modelValue'> & {
    [key: `data-${string}`]: unknown;
};
export type LkTabsComponent = <T extends string | number = string | number>(props: LkTabsCallProps<T>, ctx?: {
    attrs: Record<string, any>;
    slots: {
        option?: (props: {
            item: LkTabItem<T>;
            option: LkTabItem<T>;
            active: boolean;
        }) => any;
        after?: () => any;
    };
    emit: (event: 'update:modelValue', value: T) => void;
}) => VNode & {
    __ctx?: {
        props: LkTabsCallProps<T>;
        slots: {
            option?: (props: {
                item: LkTabItem<T>;
                option: LkTabItem<T>;
                active: boolean;
            }) => any;
            after?: () => any;
        };
        emit: (event: 'update:modelValue', value: T) => void;
    };
};
export declare const LkTabs: LkTabsComponent;
export {};
