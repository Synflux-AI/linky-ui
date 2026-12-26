import { type PropType, type SlotsType, type VNodeChild } from 'vue';
export interface LkPaginationSummarySlotProps {
    page: number;
    totalPages: number | undefined;
    pageSize: number;
    total: number | undefined;
}
export interface LkPaginationProps {
    page: number;
    pageSize: number;
    total?: number;
    totalPages?: number;
    hasNext?: boolean;
    showTotal?: boolean;
    showPageSize?: boolean;
    pageSizeOptions?: readonly number[];
    showJump?: boolean;
    jumpOnBlur?: boolean;
    prevLabel?: string;
    nextLabel?: string;
    testIdPrefix?: string;
}
export declare const LkPagination: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    page: {
        type: NumberConstructor;
        required: true;
    };
    pageSize: {
        type: NumberConstructor;
        required: true;
    };
    total: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    totalPages: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    hasNext: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
    showPageSize: {
        type: BooleanConstructor;
        default: boolean;
    };
    pageSizeOptions: {
        type: PropType<readonly number[] | undefined>;
        default: undefined;
    };
    showJump: {
        type: BooleanConstructor;
        default: boolean;
    };
    jumpOnBlur: {
        type: BooleanConstructor;
        default: boolean;
    };
    prevLabel: {
        type: StringConstructor;
        default: undefined;
    };
    nextLabel: {
        type: StringConstructor;
        default: undefined;
    };
    testIdPrefix: {
        type: StringConstructor;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:page': (_page: number) => true;
    'update:pageSize': (_pageSize: number) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    page: {
        type: NumberConstructor;
        required: true;
    };
    pageSize: {
        type: NumberConstructor;
        required: true;
    };
    total: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    totalPages: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    hasNext: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
    showPageSize: {
        type: BooleanConstructor;
        default: boolean;
    };
    pageSizeOptions: {
        type: PropType<readonly number[] | undefined>;
        default: undefined;
    };
    showJump: {
        type: BooleanConstructor;
        default: boolean;
    };
    jumpOnBlur: {
        type: BooleanConstructor;
        default: boolean;
    };
    prevLabel: {
        type: StringConstructor;
        default: undefined;
    };
    nextLabel: {
        type: StringConstructor;
        default: undefined;
    };
    testIdPrefix: {
        type: StringConstructor;
        default: undefined;
    };
}>> & Readonly<{
    "onUpdate:page"?: ((_page: number) => any) | undefined;
    "onUpdate:pageSize"?: ((_pageSize: number) => any) | undefined;
}>, {
    total: number | undefined;
    totalPages: number | undefined;
    hasNext: boolean | undefined;
    showTotal: boolean;
    showPageSize: boolean;
    pageSizeOptions: readonly number[] | undefined;
    showJump: boolean;
    jumpOnBlur: boolean;
    prevLabel: string;
    nextLabel: string;
    testIdPrefix: string;
}, SlotsType<{
    summary?: (props: LkPaginationSummarySlotProps) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
