import { type PropType } from 'vue';
export type LkButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'danger-quiet';
export type LkButtonSize = 'md' | 'sm';
export type LkButtonType = 'button' | 'submit' | 'reset';
export interface LkButtonProps {
    variant?: LkButtonVariant;
    size?: LkButtonSize;
    icon?: boolean;
    loading?: boolean;
    disabled?: boolean;
    type?: LkButtonType;
}
export declare const LkButton: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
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
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    type: {
        type: PropType<LkButtonType>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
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
    loading: {
        type: BooleanConstructor;
        default: boolean;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    type: {
        type: PropType<LkButtonType>;
        default: string;
    };
}>> & Readonly<{}>, {
    variant: LkButtonVariant;
    size: LkButtonSize;
    icon: boolean;
    loading: boolean;
    disabled: boolean;
    type: LkButtonType;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
