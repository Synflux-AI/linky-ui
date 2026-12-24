import { type PropType } from 'vue';
import { type VersionWatcher } from '../core/versionUpgrade.js';
export interface LkVersionBannerProps {
    watcher?: VersionWatcher;
    hasUpdate?: boolean;
    latestVersion?: string | null;
    isAdmin?: boolean;
    refreshLabel?: string;
    dismissible?: boolean;
}
export declare const LkVersionBanner: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    watcher: {
        type: PropType<VersionWatcher>;
        default: undefined;
    };
    hasUpdate: {
        type: BooleanConstructor;
        default: boolean;
    };
    latestVersion: {
        type: PropType<string | null>;
        default: null;
    };
    isAdmin: {
        type: BooleanConstructor;
        default: boolean;
    };
    refreshLabel: {
        type: StringConstructor;
        default: string;
    };
    dismissible: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    refresh: () => true;
    dismiss: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    watcher: {
        type: PropType<VersionWatcher>;
        default: undefined;
    };
    hasUpdate: {
        type: BooleanConstructor;
        default: boolean;
    };
    latestVersion: {
        type: PropType<string | null>;
        default: null;
    };
    isAdmin: {
        type: BooleanConstructor;
        default: boolean;
    };
    refreshLabel: {
        type: StringConstructor;
        default: string;
    };
    dismissible: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onDismiss?: (() => any) | undefined;
    onRefresh?: (() => any) | undefined;
}>, {
    watcher: VersionWatcher;
    hasUpdate: boolean;
    latestVersion: string | null;
    isAdmin: boolean;
    refreshLabel: string;
    dismissible: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
