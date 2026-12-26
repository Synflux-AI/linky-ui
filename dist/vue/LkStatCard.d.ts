import { type PropType, type SlotsType, type VNodeChild } from 'vue';
export type LkStatTone = 'neutral' | 'ok' | 'warn' | 'err';
export type LkStatSize = 'md' | 'lg';
export type LkStatSurface = 'default' | 'danger-active';
export interface LkStatCardProps {
    label: string;
    value: string | number;
    delta?: string;
    subtext?: string;
    tone?: LkStatTone;
    deltaTone?: LkStatTone;
    subtextTone?: LkStatTone;
    size?: LkStatSize;
    dense?: boolean;
    compact?: boolean;
    embedded?: boolean;
    wrapValue?: boolean;
    inlineMeta?: boolean;
    dot?: string;
    reserveMeta?: boolean;
    surface?: LkStatSurface;
}
export declare const LkStatCard: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        required: true;
    };
    value: {
        type: PropType<string | number>;
        required: true;
    };
    delta: {
        type: StringConstructor;
        default: undefined;
    };
    subtext: {
        type: StringConstructor;
        default: undefined;
    };
    tone: {
        type: PropType<LkStatTone>;
        default: string;
    };
    deltaTone: {
        type: PropType<LkStatTone>;
        default: string;
    };
    subtextTone: {
        type: PropType<LkStatTone | undefined>;
        default: undefined;
    };
    size: {
        type: PropType<LkStatSize>;
        default: string;
    };
    dense: {
        type: BooleanConstructor;
        default: boolean;
    };
    compact: {
        type: BooleanConstructor;
        default: boolean;
    };
    embedded: {
        type: BooleanConstructor;
        default: boolean;
    };
    wrapValue: {
        type: BooleanConstructor;
        default: boolean;
    };
    inlineMeta: {
        type: BooleanConstructor;
        default: boolean;
    };
    dot: {
        type: StringConstructor;
        default: undefined;
    };
    reserveMeta: {
        type: BooleanConstructor;
        default: boolean;
    };
    surface: {
        type: PropType<LkStatSurface>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    label: {
        type: StringConstructor;
        required: true;
    };
    value: {
        type: PropType<string | number>;
        required: true;
    };
    delta: {
        type: StringConstructor;
        default: undefined;
    };
    subtext: {
        type: StringConstructor;
        default: undefined;
    };
    tone: {
        type: PropType<LkStatTone>;
        default: string;
    };
    deltaTone: {
        type: PropType<LkStatTone>;
        default: string;
    };
    subtextTone: {
        type: PropType<LkStatTone | undefined>;
        default: undefined;
    };
    size: {
        type: PropType<LkStatSize>;
        default: string;
    };
    dense: {
        type: BooleanConstructor;
        default: boolean;
    };
    compact: {
        type: BooleanConstructor;
        default: boolean;
    };
    embedded: {
        type: BooleanConstructor;
        default: boolean;
    };
    wrapValue: {
        type: BooleanConstructor;
        default: boolean;
    };
    inlineMeta: {
        type: BooleanConstructor;
        default: boolean;
    };
    dot: {
        type: StringConstructor;
        default: undefined;
    };
    reserveMeta: {
        type: BooleanConstructor;
        default: boolean;
    };
    surface: {
        type: PropType<LkStatSurface>;
        default: string;
    };
}>> & Readonly<{}>, {
    delta: string;
    subtext: string;
    tone: LkStatTone;
    deltaTone: LkStatTone;
    subtextTone: LkStatTone | undefined;
    size: LkStatSize;
    dense: boolean;
    compact: boolean;
    embedded: boolean;
    wrapValue: boolean;
    inlineMeta: boolean;
    dot: string;
    reserveMeta: boolean;
    surface: LkStatSurface;
}, SlotsType<{
    label?: () => VNodeChild;
    tooltip?: () => VNodeChild;
    action?: () => VNodeChild;
    value?: () => VNodeChild;
    'value-extra'?: () => VNodeChild;
    'value-tip'?: () => VNodeChild;
    delta?: () => VNodeChild;
    subtext?: () => VNodeChild;
    meta?: () => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
