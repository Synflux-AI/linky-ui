import { type PropType, type VNode } from 'vue';
import { type WaterfallMarkerInput, type WaterfallSegmentInput } from '../core/charts/mini.js';
export interface LkLatencyWaterfallProps {
    segments: readonly WaterfallSegmentInput[];
    markers?: readonly WaterfallMarkerInput[];
    variant?: 'rows' | 'compact';
    showAxis?: boolean;
    showTotal?: boolean;
    totalLabel?: string;
    emptyText?: string;
    formatDuration?: (ms: number | null) => string;
    height?: number;
    ariaLabel?: string;
}
export declare const LkLatencyWaterfall: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    segments: {
        type: PropType<readonly WaterfallSegmentInput[]>;
        required: true;
    };
    markers: {
        type: PropType<readonly WaterfallMarkerInput[] | undefined>;
        default: undefined;
    };
    variant: {
        type: PropType<'rows' | 'compact'>;
        default: string;
    };
    showAxis: {
        type: BooleanConstructor;
        default: boolean;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
    totalLabel: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    formatDuration: {
        type: PropType<((ms: number | null) => string) | undefined>;
        default: undefined;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>, () => VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    segments: {
        type: PropType<readonly WaterfallSegmentInput[]>;
        required: true;
    };
    markers: {
        type: PropType<readonly WaterfallMarkerInput[] | undefined>;
        default: undefined;
    };
    variant: {
        type: PropType<'rows' | 'compact'>;
        default: string;
    };
    showAxis: {
        type: BooleanConstructor;
        default: boolean;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
    totalLabel: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    formatDuration: {
        type: PropType<((ms: number | null) => string) | undefined>;
        default: undefined;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    markers: readonly WaterfallMarkerInput[] | undefined;
    variant: "compact" | "rows";
    showAxis: boolean;
    showTotal: boolean;
    totalLabel: string;
    emptyText: string;
    formatDuration: ((ms: number | null) => string) | undefined;
    height: number;
    ariaLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
