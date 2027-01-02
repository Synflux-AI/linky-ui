import { type PropType, type VNode } from 'vue';
import { type AppSwitcherCatalog, type AppSwitcherItem } from '../core/appSwitcher.js';
import type { PopoverPlacement } from '../core/position.js';
export interface LkAppSwitcherProps {
    catalog?: AppSwitcherCatalog;
    endpoint?: string;
    loadCatalog?: (opts?: {
        force?: boolean;
    }) => Promise<AppSwitcherCatalog>;
    currentAppId?: string;
    currentUrl?: string;
    portalUrl?: string;
    portalLabel?: string;
    label?: string;
    searchPlaceholder?: string;
    placement?: PopoverPlacement;
    searchable?: boolean;
    teleportTo?: string | false;
}
export declare const LkAppSwitcher: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    catalog: {
        type: PropType<AppSwitcherCatalog>;
        default: undefined;
    };
    endpoint: {
        type: StringConstructor;
        default: undefined;
    };
    loadCatalog: {
        type: PropType<(opts?: {
            force?: boolean;
        }) => Promise<AppSwitcherCatalog>>;
        default: undefined;
    };
    currentAppId: {
        type: StringConstructor;
        default: undefined;
    };
    currentUrl: {
        type: StringConstructor;
        default: undefined;
    };
    portalUrl: {
        type: StringConstructor;
        default: undefined;
    };
    portalLabel: {
        type: StringConstructor;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    searchPlaceholder: {
        type: StringConstructor;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    searchable: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>, () => VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    select: (_item: AppSwitcherItem) => true;
    'open-change': (_open: boolean) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    catalog: {
        type: PropType<AppSwitcherCatalog>;
        default: undefined;
    };
    endpoint: {
        type: StringConstructor;
        default: undefined;
    };
    loadCatalog: {
        type: PropType<(opts?: {
            force?: boolean;
        }) => Promise<AppSwitcherCatalog>>;
        default: undefined;
    };
    currentAppId: {
        type: StringConstructor;
        default: undefined;
    };
    currentUrl: {
        type: StringConstructor;
        default: undefined;
    };
    portalUrl: {
        type: StringConstructor;
        default: undefined;
    };
    portalLabel: {
        type: StringConstructor;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: string;
    };
    searchPlaceholder: {
        type: StringConstructor;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    searchable: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
}>> & Readonly<{
    "onOpen-change"?: ((_open: boolean) => any) | undefined;
    onSelect?: ((_item: AppSwitcherItem) => any) | undefined;
}>, {
    catalog: AppSwitcherCatalog;
    endpoint: string;
    loadCatalog: (opts?: {
        force?: boolean;
    }) => Promise<AppSwitcherCatalog>;
    currentAppId: string;
    currentUrl: string;
    portalUrl: string;
    portalLabel: string;
    label: string;
    searchPlaceholder: string;
    placement: PopoverPlacement;
    searchable: boolean;
    teleportTo: string | false;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
