import { type AppSwitcherCatalog, type AppSwitcherItem } from '../core/appSwitcher.js';
import { type PopoverPlacement } from '../core/position.js';
export interface MountAppSwitcherOptions {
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
    renderIcon?: (item: AppSwitcherItem) => Element | null;
    onSelect?: (item: AppSwitcherItem, event: MouseEvent) => void;
    onOpenChange?: (open: boolean) => void;
}
/** Mounts a framework-agnostic, CSP-safe cross-system app switcher into host and returns its disposer. */
export declare function mountAppSwitcher(host: HTMLElement, options?: MountAppSwitcherOptions): () => void;
