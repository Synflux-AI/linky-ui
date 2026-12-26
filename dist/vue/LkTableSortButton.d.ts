import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import type { SortDirection } from '../core/sort.js';
export type LkTableSortAlign = 'left' | 'center' | 'right';
export type LkTableSortIconPosition = 'end' | 'start' | 'auto';
export interface LkTableSortButtonProps {
    label?: string;
    direction: SortDirection;
    align?: LkTableSortAlign;
    pill?: boolean;
    disabled?: boolean;
    iconPosition?: LkTableSortIconPosition;
    block?: boolean;
}
export declare const LkTableSortButton: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        default: undefined;
    };
    direction: {
        type: PropType<SortDirection>;
        default: null;
    };
    align: {
        type: PropType<LkTableSortAlign>;
        default: string;
    };
    pill: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    iconPosition: {
        type: PropType<LkTableSortIconPosition>;
        default: string;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    click: (_event: MouseEvent) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        default: undefined;
    };
    direction: {
        type: PropType<SortDirection>;
        default: null;
    };
    align: {
        type: PropType<LkTableSortAlign>;
        default: string;
    };
    pill: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    iconPosition: {
        type: PropType<LkTableSortIconPosition>;
        default: string;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onClick?: ((_event: MouseEvent) => any) | undefined;
}>, {
    label: string;
    direction: SortDirection;
    align: LkTableSortAlign;
    pill: boolean;
    disabled: boolean;
    iconPosition: LkTableSortIconPosition;
    block: boolean;
}, SlotsType<{
    default?: () => VNodeChild;
    icon?: (props: {
        direction: SortDirection;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
