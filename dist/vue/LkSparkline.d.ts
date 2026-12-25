import { type PropType, type VNode } from 'vue';
export interface LkSparklineProps {
    values: readonly (number | null | undefined)[];
    width?: number;
    height?: number;
    padding?: number;
    color?: string;
    strokeWidth?: number;
    showArea?: boolean;
    areaOpacity?: number;
    showEndDot?: boolean;
    min?: number;
    max?: number;
    nullMode?: 'break' | 'skip';
    emptyText?: string;
    ariaLabel?: string;
}
export declare const LkSparkline: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    values: {
        type: PropType<readonly (number | null | undefined)[]>;
        required: true;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    padding: {
        type: NumberConstructor;
        default: number;
    };
    color: {
        type: StringConstructor;
        default: string;
    };
    strokeWidth: {
        type: NumberConstructor;
        default: number;
    };
    showArea: {
        type: BooleanConstructor;
        default: boolean;
    };
    areaOpacity: {
        type: NumberConstructor;
        default: number;
    };
    showEndDot: {
        type: BooleanConstructor;
        default: boolean;
    };
    min: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    max: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    nullMode: {
        type: PropType<'break' | 'skip'>;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>, () => VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    values: {
        type: PropType<readonly (number | null | undefined)[]>;
        required: true;
    };
    width: {
        type: NumberConstructor;
        default: number;
    };
    height: {
        type: NumberConstructor;
        default: number;
    };
    padding: {
        type: NumberConstructor;
        default: number;
    };
    color: {
        type: StringConstructor;
        default: string;
    };
    strokeWidth: {
        type: NumberConstructor;
        default: number;
    };
    showArea: {
        type: BooleanConstructor;
        default: boolean;
    };
    areaOpacity: {
        type: NumberConstructor;
        default: number;
    };
    showEndDot: {
        type: BooleanConstructor;
        default: boolean;
    };
    min: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    max: {
        type: PropType<number | undefined>;
        default: undefined;
    };
    nullMode: {
        type: PropType<'break' | 'skip'>;
        default: string;
    };
    emptyText: {
        type: StringConstructor;
        default: string;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    width: number;
    height: number;
    padding: number;
    color: string;
    strokeWidth: number;
    showArea: boolean;
    areaOpacity: number;
    showEndDot: boolean;
    min: number | undefined;
    max: number | undefined;
    nullMode: "break" | "skip";
    emptyText: string;
    ariaLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
