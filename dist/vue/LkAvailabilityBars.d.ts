import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import { type AvailabilityBucketInput, type AvailabilitySegmentLayout, type AvailabilitySummary } from '../core/charts/mini.js';
export interface LkAvailabilityBarsProps {
    items: readonly (AvailabilityBucketInput | number | null)[];
    width?: number;
    height?: number;
    size?: 'sm' | 'md';
    gap?: number;
    radius?: number;
    pendingFrom?: number;
    activeIndex?: number | null;
    showSummary?: boolean;
    summaryLabel?: string;
    emptyText?: string;
    ariaLabel?: string;
    teleportTo?: string | false;
}
export declare const LkAvailabilityBars: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly (AvailabilityBucketInput | number | null)[]>;
        required: true;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    size: {
        type: PropType<'sm' | 'md'>;
        default: string;
    };
    gap: {
        type: NumberConstructor;
        default: number;
    };
    radius: {
        type: NumberConstructor;
        default: number;
    };
    pendingFrom: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    activeIndex: {
        type: PropType<number | null | undefined>;
        default: null;
    };
    showSummary: {
        type: BooleanConstructor;
        default: boolean;
    };
    summaryLabel: {
        type: StringConstructor;
        default: undefined;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    hover: (_index: number | null) => true;
    select: (_index: number, _segment: AvailabilitySegmentLayout) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly (AvailabilityBucketInput | number | null)[]>;
        required: true;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    size: {
        type: PropType<'sm' | 'md'>;
        default: string;
    };
    gap: {
        type: NumberConstructor;
        default: number;
    };
    radius: {
        type: NumberConstructor;
        default: number;
    };
    pendingFrom: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    activeIndex: {
        type: PropType<number | null | undefined>;
        default: null;
    };
    showSummary: {
        type: BooleanConstructor;
        default: boolean;
    };
    summaryLabel: {
        type: StringConstructor;
        default: undefined;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    onHover?: ((_index: number | null) => any) | undefined;
    onSelect?: ((_index: number, _segment: AvailabilitySegmentLayout) => any) | undefined;
}>, {
    width: number;
    height: number | undefined;
    size: "md" | "sm";
    gap: number;
    radius: number;
    pendingFrom: number | undefined;
    activeIndex: number | null | undefined;
    showSummary: boolean;
    summaryLabel: string;
    emptyText: string;
    ariaLabel: string;
    teleportTo: string | false;
}, SlotsType<{
    tooltip?: (props: {
        segment: AvailabilitySegmentLayout;
    }) => VNodeChild;
    summary?: (props: {
        summary: AvailabilitySummary;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
