import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import { type DateInput } from '../core/businessTime.js';
export interface LkLastUpdatedProps {
    value?: DateInput | null;
    label?: string;
    emptyText?: string;
    withSeconds?: boolean;
    relative?: boolean;
    nowMs?: number;
    refreshMs?: number;
    block?: boolean;
    showRefresh?: boolean;
    loading?: boolean;
    refreshLabel?: string;
    nativeTitle?: boolean;
}
export declare const LkLastUpdated: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: PropType<DateInput | null | undefined>;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    withSeconds: {
        type: BooleanConstructor;
        default: boolean;
    };
    relative: {
        type: BooleanConstructor;
        default: boolean;
    };
    nowMs: {
        type: NumberConstructor;
        default: undefined;
    };
    refreshMs: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    showRefresh: {
        type: BooleanConstructor;
        default: boolean;
    };
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    refreshLabel: {
        type: StringConstructor;
        default: string;
    };
    nativeTitle: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    refresh: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: PropType<DateInput | null | undefined>;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    withSeconds: {
        type: BooleanConstructor;
        default: boolean;
    };
    relative: {
        type: BooleanConstructor;
        default: boolean;
    };
    nowMs: {
        type: NumberConstructor;
        default: undefined;
    };
    refreshMs: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    showRefresh: {
        type: BooleanConstructor;
        default: boolean;
    };
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    refreshLabel: {
        type: StringConstructor;
        default: string;
    };
    nativeTitle: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onRefresh?: (() => any) | undefined;
}>, {
    value: DateInput | null | undefined;
    label: string;
    emptyText: string;
    withSeconds: boolean;
    relative: boolean;
    nowMs: number;
    refreshMs: number | undefined;
    block: boolean;
    showRefresh: boolean;
    loading: boolean;
    refreshLabel: string;
    nativeTitle: boolean;
}, SlotsType<{
    default?: (props: {
        empty: boolean;
        formatted: string;
        full: string;
        iso: string;
    }) => VNodeChild;
    value?: (props: {
        formatted: string;
        full: string;
        iso: string;
    }) => VNodeChild;
    refresh?: () => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
