import { type PropType, type SlotsType, type VNode, type VNodeChild } from 'vue';
import { getBubbleFilterActions, type BubbleAxisScaleOptions, type BubbleFilterActionKind, type BubbleFilterMode, type BubbleScaleMode, type BubbleTone } from '../core/charts/bubble.js';
export interface LkBubbleDatum {
    key: string;
    label: string;
    x: number | null;
    y: number | null;
    size?: number | null;
    tone?: BubbleTone;
    color?: string;
    fill?: string;
    priority?: number;
    description?: string;
    meta?: Record<string, unknown>;
}
export interface LkBubbleFilterPayload {
    action: BubbleFilterActionKind;
    key: string | null;
    item: LkBubbleDatum | null;
}
export interface LkBubbleQuadrantLabels {
    topRight?: string;
    topLeft?: string;
    bottomLeft?: string;
    bottomRight?: string;
}
export interface LkBubbleChartProps {
    items: readonly LkBubbleDatum[];
    mode?: 'bubble' | 'quadrant';
    width?: number;
    height?: number;
    minWidth?: number;
    xLabel?: string;
    yLabel?: string;
    xScaleMode?: BubbleScaleMode;
    yScaleMode?: BubbleScaleMode;
    xScaleOptions?: BubbleAxisScaleOptions;
    yScaleOptions?: BubbleAxisScaleOptions;
    xReference?: number | null;
    yReference?: number | null;
    xReferenceLabel?: string;
    yReferenceLabel?: string;
    showMedianLines?: boolean;
    quadrantLabels?: LkBubbleQuadrantLabels;
    formatX?: (value: number) => string;
    formatY?: (value: number) => string;
    formatSize?: (value: number) => string;
    maxLabels?: number;
    showLabels?: boolean;
    selectedKey?: string | null;
    selectionMode?: BubbleFilterMode | null;
    filterable?: boolean;
    includeLabel?: string;
    excludeLabel?: string;
    clearFilterLabel?: string;
    detailPlaceholder?: string;
    ariaLabel?: string;
    loading?: boolean;
    loadingText?: string;
    error?: string;
    emptyText?: string;
    teleportTo?: string | false;
}
export declare const LkBubbleChart: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkBubbleDatum[]>;
        required: true;
    };
    mode: {
        type: PropType<'bubble' | 'quadrant'>;
        default: string;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    minWidth: {
        type: NumberConstructor;
        default: number;
    };
    xLabel: {
        type: StringConstructor;
        default: undefined;
    };
    yLabel: {
        type: StringConstructor;
        default: undefined;
    };
    xScaleMode: {
        type: PropType<BubbleScaleMode | undefined>;
        default: undefined;
    };
    yScaleMode: {
        type: PropType<BubbleScaleMode | undefined>;
        default: undefined;
    };
    xScaleOptions: {
        type: PropType<BubbleAxisScaleOptions | undefined>;
        default: undefined;
    };
    yScaleOptions: {
        type: PropType<BubbleAxisScaleOptions | undefined>;
        default: undefined;
    };
    xReference: {
        type: PropType<number | null | undefined>;
        default: undefined;
    };
    yReference: {
        type: PropType<number | null | undefined>;
        default: undefined;
    };
    xReferenceLabel: {
        type: StringConstructor;
        default: undefined;
    };
    yReferenceLabel: {
        type: StringConstructor;
        default: undefined;
    };
    showMedianLines: {
        type: BooleanConstructor;
        default: boolean;
    };
    quadrantLabels: {
        type: PropType<LkBubbleQuadrantLabels | undefined>;
        default: undefined;
    };
    formatX: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatY: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatSize: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    maxLabels: {
        type: NumberConstructor;
        default: number;
    };
    showLabels: {
        type: BooleanConstructor;
        default: boolean;
    };
    selectedKey: {
        type: PropType<string | null | undefined>;
        default: null;
    };
    selectionMode: {
        type: PropType<BubbleFilterMode | null | undefined>;
        default: null;
    };
    filterable: {
        type: BooleanConstructor;
        default: boolean;
    };
    includeLabel: {
        type: StringConstructor;
        default: string;
    };
    excludeLabel: {
        type: StringConstructor;
        default: string;
    };
    clearFilterLabel: {
        type: StringConstructor;
        default: string;
    };
    detailPlaceholder: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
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
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    focus: (_key: string | null, _item: LkBubbleDatum | null) => true;
    filter: (_payload: LkBubbleFilterPayload) => true;
    'update:selectedKey': (_key: string | null) => true;
    'update:selectionMode': (_mode: BubbleFilterMode | null) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkBubbleDatum[]>;
        required: true;
    };
    mode: {
        type: PropType<'bubble' | 'quadrant'>;
        default: string;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    minWidth: {
        type: NumberConstructor;
        default: number;
    };
    xLabel: {
        type: StringConstructor;
        default: undefined;
    };
    yLabel: {
        type: StringConstructor;
        default: undefined;
    };
    xScaleMode: {
        type: PropType<BubbleScaleMode | undefined>;
        default: undefined;
    };
    yScaleMode: {
        type: PropType<BubbleScaleMode | undefined>;
        default: undefined;
    };
    xScaleOptions: {
        type: PropType<BubbleAxisScaleOptions | undefined>;
        default: undefined;
    };
    yScaleOptions: {
        type: PropType<BubbleAxisScaleOptions | undefined>;
        default: undefined;
    };
    xReference: {
        type: PropType<number | null | undefined>;
        default: undefined;
    };
    yReference: {
        type: PropType<number | null | undefined>;
        default: undefined;
    };
    xReferenceLabel: {
        type: StringConstructor;
        default: undefined;
    };
    yReferenceLabel: {
        type: StringConstructor;
        default: undefined;
    };
    showMedianLines: {
        type: BooleanConstructor;
        default: boolean;
    };
    quadrantLabels: {
        type: PropType<LkBubbleQuadrantLabels | undefined>;
        default: undefined;
    };
    formatX: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatY: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    formatSize: {
        type: PropType<((value: number) => string) | undefined>;
        default: undefined;
    };
    maxLabels: {
        type: NumberConstructor;
        default: number;
    };
    showLabels: {
        type: BooleanConstructor;
        default: boolean;
    };
    selectedKey: {
        type: PropType<string | null | undefined>;
        default: null;
    };
    selectionMode: {
        type: PropType<BubbleFilterMode | null | undefined>;
        default: null;
    };
    filterable: {
        type: BooleanConstructor;
        default: boolean;
    };
    includeLabel: {
        type: StringConstructor;
        default: string;
    };
    excludeLabel: {
        type: StringConstructor;
        default: string;
    };
    clearFilterLabel: {
        type: StringConstructor;
        default: string;
    };
    detailPlaceholder: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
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
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    onFilter?: ((_payload: LkBubbleFilterPayload) => any) | undefined;
    onFocus?: ((_key: string | null, _item: LkBubbleDatum | null) => any) | undefined;
    "onUpdate:selectedKey"?: ((_key: string | null) => any) | undefined;
    "onUpdate:selectionMode"?: ((_mode: BubbleFilterMode | null) => any) | undefined;
}>, {
    mode: "bubble" | "quadrant";
    width: number;
    height: number;
    minWidth: number;
    xLabel: string;
    yLabel: string;
    xScaleMode: BubbleScaleMode | undefined;
    yScaleMode: BubbleScaleMode | undefined;
    xScaleOptions: BubbleAxisScaleOptions | undefined;
    yScaleOptions: BubbleAxisScaleOptions | undefined;
    xReference: number | null | undefined;
    yReference: number | null | undefined;
    xReferenceLabel: string;
    yReferenceLabel: string;
    showMedianLines: boolean;
    quadrantLabels: LkBubbleQuadrantLabels | undefined;
    formatX: ((value: number) => string) | undefined;
    formatY: ((value: number) => string) | undefined;
    formatSize: ((value: number) => string) | undefined;
    maxLabels: number;
    showLabels: boolean;
    selectedKey: string | null | undefined;
    selectionMode: BubbleFilterMode | null | undefined;
    filterable: boolean;
    includeLabel: string;
    excludeLabel: string;
    clearFilterLabel: string;
    detailPlaceholder: string;
    ariaLabel: string;
    loading: boolean;
    loadingText: string;
    error: string;
    emptyText: string;
    teleportTo: string | false;
}, SlotsType<{
    detail?: (props: {
        item: LkBubbleDatum;
        isFocused: boolean;
        isFiltered: boolean;
        filterMode: BubbleFilterMode | null;
        actions: ReturnType<typeof getBubbleFilterActions>;
        applyFilter: (action: BubbleFilterActionKind) => void;
        clearFocus: () => void;
    }) => VNodeChild;
    tooltip?: (props: {
        item: LkBubbleDatum;
    }) => VNodeChild;
    legend?: () => VNodeChild;
    empty?: () => VNodeChild;
    loading?: () => VNodeChild;
    error?: (props: {
        message: string;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
