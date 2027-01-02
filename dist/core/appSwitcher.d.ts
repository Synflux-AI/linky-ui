export type AppSwitcherSvgTag = 'path' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon' | 'g';
export interface AppSwitcherSvgNode {
    readonly tag: AppSwitcherSvgTag;
    readonly attrs: Readonly<Record<string, string | number>>;
    readonly children?: readonly AppSwitcherSvgNode[];
}
export interface AppSwitcherIconSpec {
    readonly viewBox: string;
    readonly fill?: string;
    readonly stroke?: string;
    readonly strokeWidth?: number | string;
    readonly strokeLinecap?: string;
    readonly strokeLinejoin?: string;
    readonly framed?: boolean;
    readonly elements: readonly AppSwitcherSvgNode[];
}
export interface AppSwitcherGroup {
    readonly id: string;
    readonly title: string;
    readonly badge?: string;
}
export interface AppSwitcherItem {
    readonly id: string;
    readonly name: string;
    readonly shortName?: string;
    readonly description?: string;
    readonly url: string;
    readonly host?: string;
    readonly groupId: string;
    readonly keywords?: string;
    readonly icon?: AppSwitcherIconSpec;
    readonly openInNewTab?: boolean;
}
export interface AppSwitcherCatalog {
    readonly groups: readonly AppSwitcherGroup[];
    readonly items: readonly AppSwitcherItem[];
    readonly portalUrl?: string;
    readonly portalLabel?: string;
}
export interface AppSwitcherFilteredGroup {
    readonly group: AppSwitcherGroup;
    readonly items: readonly AppSwitcherItem[];
}
export interface AppSwitcherFilterResult {
    readonly groups: readonly AppSwitcherFilteredGroup[];
    readonly flatItems: readonly AppSwitcherItem[];
    readonly totalCount: number;
}
export type AppSwitcherMoveDirection = 'next' | 'prev' | 'first' | 'last';
export interface AppSwitcherLoaderOptions {
    readonly ttlMs?: number;
    readonly storageKey?: string;
    readonly fetchImpl?: typeof fetch;
}
export interface AppSwitcherLoader {
    load: (opts?: {
        force?: boolean;
    }) => Promise<AppSwitcherCatalog>;
    clear: () => void;
}
/** Validates and normalizes an http/https URL; rejects javascript:, data:, relative, and control-char inputs. */
export declare function sanitizeAppSwitcherUrl(raw: unknown): string | null;
/** Validates a structured SVG icon specification against strict tag, attribute, paint, depth, and node limits. */
export declare function sanitizeAppSwitcherIcon(raw: unknown): AppSwitcherIconSpec | undefined;
/** Returns true when an icon spec should render frameless (bare) without a boxed background/border. */
export declare function isAppSwitcherIconBare(spec: AppSwitcherIconSpec | undefined): boolean;
/** Normalizes an untrusted app-switcher catalog payload into safe groups, items, and optional portal link. */
export declare function normalizeAppSwitcherCatalog(raw: unknown): AppSwitcherCatalog;
/** Resolves the active app ID from an explicit ID or longest matching origin + pathname prefix. */
export declare function resolveCurrentAppId(items: readonly AppSwitcherItem[], currentUrl?: string, explicitCurrentId?: string): string | null;
/** Filters a catalog using multi-token case-insensitive matching while preserving group order. */
export declare function filterAppSwitcherCatalog(catalog: AppSwitcherCatalog, query: string): AppSwitcherFilterResult;
/** Moves active item highlight index across a flat list with clean wrap-around. */
export declare function moveAppSwitcherIndex(total: number, current: number, direction: AppSwitcherMoveDirection): number;
/** Creates a deduplicating, TTL-cached loader for an app-switcher catalog JSON endpoint. */
export declare function createAppSwitcherLoader(endpoint: string, options?: AppSwitcherLoaderOptions): AppSwitcherLoader;
