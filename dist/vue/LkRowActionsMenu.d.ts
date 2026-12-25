import { type PropType, type VNode } from 'vue';
import type { PopoverPlacement } from '../core/position.js';
import { type LkButtonSize } from './LkButton.js';
export interface LkMenuItem {
    key: string;
    label: string;
    danger?: boolean;
    disabled?: boolean;
    dividerBefore?: boolean;
}
export interface LkRowActionsMenuProps {
    items: readonly LkMenuItem[];
    label?: string;
    size?: LkButtonSize;
    placement?: PopoverPlacement;
    disabled?: boolean;
    teleportTo?: string | false;
}
export declare const LkRowActionsMenu: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkMenuItem[]>;
        required: true;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => (VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null)[] | (VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>[] | VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>)[], {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    select: (_key: string) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    items: {
        type: PropType<readonly LkMenuItem[]>;
        required: true;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    size: {
        type: PropType<LkButtonSize>;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    onSelect?: ((_key: string) => any) | undefined;
}>, {
    label: string;
    size: LkButtonSize;
    placement: PopoverPlacement;
    disabled: boolean;
    teleportTo: string | false;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
