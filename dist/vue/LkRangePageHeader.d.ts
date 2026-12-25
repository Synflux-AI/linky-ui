import { type PropType, type SlotsType, type VNodeChild } from 'vue';
export interface LkRangePageHeaderProps {
    title: string;
    subtitle?: string;
    timezone?: string;
    headingTag?: 'h1' | 'h2' | 'h3';
}
export declare const LkRangePageHeader: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    title: {
        type: StringConstructor;
        required: true;
    };
    subtitle: {
        type: StringConstructor;
        default: undefined;
    };
    timezone: {
        type: StringConstructor;
        default: undefined;
    };
    headingTag: {
        type: PropType<'h1' | 'h2' | 'h3'>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    title: {
        type: StringConstructor;
        required: true;
    };
    subtitle: {
        type: StringConstructor;
        default: undefined;
    };
    timezone: {
        type: StringConstructor;
        default: undefined;
    };
    headingTag: {
        type: PropType<'h1' | 'h2' | 'h3'>;
        default: string;
    };
}>> & Readonly<{}>, {
    subtitle: string;
    timezone: string;
    headingTag: "h1" | "h2" | "h3";
}, SlotsType<{
    title?: () => VNodeChild;
    subtitle?: () => VNodeChild;
    controls?: () => VNodeChild;
    default?: () => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
