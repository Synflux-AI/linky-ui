import { type PropType, type SlotsType, type VNode, type VNodeChild } from 'vue';
import { type StackedBarBucketInput, type StackedBarColumnLayout, type StackedOverlayLineInput } from '../core/charts/stackedBar.js';
export interface LkStackedBarChartProps {
    buckets: readonly StackedBarBucketInput[];
    height?: number;
    width?: number;
    overlayLines?: readonly StackedOverlayLineInput[];
    rightAxisAutoScale?: boolean;
    palette?: readonly string[];
    colorMap?: Record<string, string>;
    barColor?: string;
    seriesLabels?: Record<string, string>;
    seriesOrder?: readonly string[];
    aggregateKeys?: readonly string[];
    maxLegend?: number;
    showLegend?: boolean;
    integerTicks?: boolean;
    highlightWeekends?: boolean;
    formatValue?: (value: number) => string;
    formatAxisValue?: (value: number) => string;
    formatRightAxisValue?: (value: number) => string;
    formatTooltipTitle?: (bucket: StackedBarBucketInput) => string;
    emptyText?: string;
    loading?: boolean;
    loadingText?: string;
    error?: string;
    floatingTooltip?: boolean;
    teleportTo?: string | false;
    ariaLabel?: string;
}
export declare const LkStackedBarChart: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    buckets: {
        type: PropType<readonly StackedBarBucketInput[]>;
        required: true;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    width: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    overlayLines: {
        type: PropType<readonly StackedOverlayLineInput[] | undefined>;
        default: undefined;
    };
    rightAxisAutoScale: {
        type: BooleanConstructor;
        default: boolean;
    };
    palette: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    colorMap: {
        type: PropType<Record<string, string> | undefined>;
        default: undefined;
    };
    barColor: {
        type: StringConstructor;
        default: undefined;
    };
    seriesLabels: {
        type: PropType<Record<string, string> | undefined>;
        default: undefined;
    };
    seriesOrder: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    aggregateKeys: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    maxLegend: {
        type: NumberConstructor;
        default: number;
    };
    showLegend: {
        type: BooleanConstructor;
        default: boolean;
    };
    integerTicks: {
        type: BooleanConstructor;
        default: boolean;
    };
    highlightWeekends: {
        type: BooleanConstructor;
        default: boolean;
    };
    formatValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatAxisValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatRightAxisValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatTooltipTitle: {
        type: PropType<((bucket: StackedBarBucketInput) => string) | undefined>;
        default: undefined;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    loadingText: {
        type: StringConstructor;
        default: string;
    };
    error: {
        type: StringConstructor;
        default: undefined;
    };
    floatingTooltip: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>, () => VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'select-bucket': (_key: string, _index: number) => true;
    'hover-bucket': (_key: string | null, _index: number | null) => true;
    'legend-toggle': (_key: string, _hidden: boolean) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    buckets: {
        type: PropType<readonly StackedBarBucketInput[]>;
        required: true;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    width: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    overlayLines: {
        type: PropType<readonly StackedOverlayLineInput[] | undefined>;
        default: undefined;
    };
    rightAxisAutoScale: {
        type: BooleanConstructor;
        default: boolean;
    };
    palette: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    colorMap: {
        type: PropType<Record<string, string> | undefined>;
        default: undefined;
    };
    barColor: {
        type: StringConstructor;
        default: undefined;
    };
    seriesLabels: {
        type: PropType<Record<string, string> | undefined>;
        default: undefined;
    };
    seriesOrder: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    aggregateKeys: {
        type: PropType<readonly string[] | undefined>;
        default: undefined;
    };
    maxLegend: {
        type: NumberConstructor;
        default: number;
    };
    showLegend: {
        type: BooleanConstructor;
        default: boolean;
    };
    integerTicks: {
        type: BooleanConstructor;
        default: boolean;
    };
    highlightWeekends: {
        type: BooleanConstructor;
        default: boolean;
    };
    formatValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatAxisValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatRightAxisValue: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatTooltipTitle: {
        type: PropType<((bucket: StackedBarBucketInput) => string) | undefined>;
        default: undefined;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    loadingText: {
        type: StringConstructor;
        default: string;
    };
    error: {
        type: StringConstructor;
        default: undefined;
    };
    floatingTooltip: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{
    "onHover-bucket"?: ((_key: string | null, _index: number | null) => any) | undefined;
    "onLegend-toggle"?: ((_key: string, _hidden: boolean) => any) | undefined;
    "onSelect-bucket"?: ((_key: string, _index: number) => any) | undefined;
}>, {
    height: number;
    width: number | undefined;
    overlayLines: readonly StackedOverlayLineInput[] | undefined;
    rightAxisAutoScale: boolean;
    palette: readonly string[] | undefined;
    colorMap: Record<string, string> | undefined;
    barColor: string;
    seriesLabels: Record<string, string> | undefined;
    seriesOrder: readonly string[] | undefined;
    aggregateKeys: readonly string[] | undefined;
    maxLegend: number;
    showLegend: boolean;
    integerTicks: boolean;
    highlightWeekends: boolean;
    formatValue: ((value: number) => string) | undefined;
    formatAxisValue: ((value: number) => string) | undefined;
    formatRightAxisValue: ((value: number) => string) | undefined;
    formatTooltipTitle: ((bucket: StackedBarBucketInput) => string) | undefined;
    emptyText: string;
    loading: boolean;
    loadingText: string;
    error: string;
    floatingTooltip: boolean;
    teleportTo: string | false;
    ariaLabel: string;
}, SlotsType<{
    tooltip?: (props: {
        column: StackedBarColumnLayout;
        bucket: StackedBarBucketInput;
        overlayValues: Array<{
            key: string;
            label: string;
            value: number;
            color: string;
            axis: 'left' | 'right';
        }>;
        close: () => void;
    }) => VNodeChild;
    empty?: () => VNodeChild;
    loading?: () => VNodeChild;
    error?: (props: {
        message: string;
    }) => VNodeChild;
    'legend-extra'?: () => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
