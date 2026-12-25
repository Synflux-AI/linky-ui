import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import { type LkButtonSize, type LkButtonVariant } from './LkButton.js';
export interface LkCopyButtonProps {
    text: string;
    label?: string;
    copiedLabel?: string;
    resetMs?: number;
    variant?: LkButtonVariant;
    size?: LkButtonSize;
    icon?: boolean;
    disabled?: boolean;
}
export declare const LkCopyButton: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    text: {
        type: StringConstructor;
        required: true;
    };
    label: {
        type: StringConstructor;
        default: undefined;
    };
    copiedLabel: {
        type: StringConstructor;
        default: string;
    };
    resetMs: {
        type: NumberConstructor;
        default: number;
    };
    variant: {
        type: PropType<LkButtonVariant>;
        default: undefined;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    icon: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, {
    copied: import("vue").Ref<boolean, boolean>;
    renderView: () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
        [key: string]: any;
    }>;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    copied: (_text: string) => true;
    'copied-change': (_copied: boolean) => true;
    error: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    text: {
        type: StringConstructor;
        required: true;
    };
    label: {
        type: StringConstructor;
        default: undefined;
    };
    copiedLabel: {
        type: StringConstructor;
        default: string;
    };
    resetMs: {
        type: NumberConstructor;
        default: number;
    };
    variant: {
        type: PropType<LkButtonVariant>;
        default: undefined;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    icon: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onCopied?: ((_text: string) => any) | undefined;
    "onCopied-change"?: ((_copied: boolean) => any) | undefined;
    onError?: (() => any) | undefined;
}>, {
    label: string;
    copiedLabel: string;
    resetMs: number;
    variant: LkButtonVariant;
    size: LkButtonSize;
    icon: boolean;
    disabled: boolean;
}, SlotsType<{
    default?: () => VNodeChild;
    copied?: () => VNodeChild;
    icon?: (props: {
        copied: boolean;
    }) => VNodeChild;
}>, {}, {}, "copied", import("vue").ComponentProvideOptions, true, {}, any>;
