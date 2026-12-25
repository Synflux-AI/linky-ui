import { type PropType } from 'vue';
import { type TimelineSegmentInput, type TimelineSegmentLayout } from '../core/charts/mini.js';
export interface LkTimelineStripProps {
    items: readonly TimelineSegmentInput[];
    width?: number | string;
    height?: number;
    gap?: number;
    radius?: number;
    maxValue?: number;
    domainStart?: number;
    domainEnd?: number;
    activeIndex?: number | null;
    ariaLabel?: string;
    emptyText?: string;
}
export declare const LkTimelineStrip: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly TimelineSegmentInput[]>;
        required: true;
    };
    width: {
        type: PropType<number | string>;
        default: string;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    gap: {
        type: NumberConstructor;
        default: number;
    };
    radius: {
        type: NumberConstructor;
        default: number;
    };
    maxValue: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    domainStart: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    domainEnd: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    activeIndex: {
        type: PropType<number | null | undefined>;
        default: null;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    hover: (_index: number | null) => true;
    select: (_index: number, _segment: TimelineSegmentLayout) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly TimelineSegmentInput[]>;
        required: true;
    };
    width: {
        type: PropType<number | string>;
        default: string;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    gap: {
        type: NumberConstructor;
        default: number;
    };
    radius: {
        type: NumberConstructor;
        default: number;
    };
    maxValue: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    domainStart: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    domainEnd: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    activeIndex: {
        type: PropType<number | null | undefined>;
        default: null;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{
    onHover?: ((_index: number | null) => any) | undefined;
    onSelect?: ((_index: number, _segment: TimelineSegmentLayout) => any) | undefined;
}>, {
    width: string | number;
    height: number;
    gap: number;
    radius: number;
    maxValue: number | undefined;
    domainStart: number | undefined;
    domainEnd: number | undefined;
    activeIndex: number | null | undefined;
    ariaLabel: string;
    emptyText: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
