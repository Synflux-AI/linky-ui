import { type PropType } from 'vue';
export type LkNoticeTone = 'info' | 'ok' | 'warn' | 'alert' | 'err';
export interface LkNoticeProps {
    tone?: LkNoticeTone;
    title?: string;
}
export declare const LkNotice: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    tone: {
        type: PropType<LkNoticeTone>;
        default: string;
    };
    title: {
        type: StringConstructor;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    tone: {
        type: PropType<LkNoticeTone>;
        default: string;
    };
    title: {
        type: StringConstructor;
        default: undefined;
    };
}>> & Readonly<{}>, {
    tone: LkNoticeTone;
    title: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
