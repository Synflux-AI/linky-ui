import { type PropType } from 'vue';
import type { SortDirection } from '../core/sort.js';
export type LkTableSortAlign = 'left' | 'right';
export interface LkTableSortButtonProps {
    label?: string;
    direction: SortDirection;
    align?: LkTableSortAlign;
    disabled?: boolean;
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
    disabled: {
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
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onClick?: ((_event: MouseEvent) => any) | undefined;
}>, {
    label: string;
    direction: SortDirection;
    align: LkTableSortAlign;
    disabled: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
