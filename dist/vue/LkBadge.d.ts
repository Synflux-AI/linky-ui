import { type PropType } from 'vue';
export type LkBadgeTone = 'brand' | 'neutral' | 'outline' | 'ok' | 'warn' | 'err';
export interface LkBadgeProps {
    tone?: LkBadgeTone;
}
export declare const LkBadge: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    tone: {
        type: PropType<LkBadgeTone>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    tone: {
        type: PropType<LkBadgeTone>;
        default: string;
    };
}>> & Readonly<{}>, {
    tone: LkBadgeTone;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
