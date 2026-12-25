export interface VersionManifest {
    version: string;
    commit?: string;
    builtAt?: string;
}
export interface VersionState {
    currentVersion: string | null;
    latestVersion: string | null;
    hasUpdate: boolean;
    dismissed: boolean;
}
export interface VersionBannerTextOptions {
    isAdmin: boolean;
    latestVersion?: string | null;
}
export interface VersionDocumentLike {
    visibilityState?: string;
    querySelector?: (selector: string) => {
        getAttribute(name: string): string | null;
    } | null;
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
}
export interface VersionWindowLike {
    location?: {
        reload?: () => void;
    };
    addEventListener?: (type: string, listener: (event: unknown) => void) => void;
    removeEventListener?: (type: string, listener: (event: unknown) => void) => void;
    setInterval?: (fn: () => void, ms: number) => unknown;
    clearInterval?: (handle: unknown) => void;
}
export type ChunkReloadBlockReason = 'draft' | 'storage' | 'cooldown';
export interface VersionFetchResponseLike {
    ok: boolean;
    headers?: {
        get(name: string): string | null;
    };
    json: () => Promise<unknown>;
}
export type VersionFetchFn = (input: string, init?: {
    cache?: RequestCache;
}) => Promise<VersionFetchResponseLike>;
export interface VersionStorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}
export interface VersionWatcherOptions {
    currentVersion?: string | null;
    url?: string;
    pollIntervalMs?: number;
    visibilityThrottleMs?: number;
    allowNonJsonContentType?: boolean;
    ignoreDev?: boolean;
    fetchFn?: VersionFetchFn;
    now?: () => number;
    onReload?: () => void;
    win?: VersionWindowLike | null;
    doc?: VersionDocumentLike | null;
}
export interface VersionWatcher {
    start(): void;
    stop(): void;
    checkNow(force?: boolean): Promise<boolean>;
    dismiss(): void;
    reload(): void;
    getState(): VersionState;
    subscribe(fn: (state: VersionState) => void): () => void;
}
export interface ChunkRecoveryOptions {
    cooldownMs?: number;
    storageKey?: string;
    now?: () => number;
    win?: VersionWindowLike | null;
    storage?: VersionStorageLike | null;
    onReload?: () => void;
    canReload?: () => boolean;
    requireStorageLock?: boolean;
    onReloadBlocked?: (reason: ChunkReloadBlockReason) => void;
}
/** Trims whitespace and strips a single optional leading `v`/`V` prefix. */
export declare function normalizeVersion(raw: unknown): string;
/** Returns `true` when the normalized version is blank or a dev placeholder. */
export declare function isDevVersion(raw: unknown): boolean;
/** Formats upgrade banner copy with version detail restricted to admins. */
export declare function formatVersionBannerText({ isAdmin, latestVersion }: VersionBannerTextOptions): string;
/** Reads `<meta name="app-version">` trimmed content, or `null` outside a matching DOM. */
export declare function readMetaVersion(doc?: VersionDocumentLike | null): string | null;
/** Polls a version manifest and notifies subscribers when a different version is deployed. */
export declare function createVersionWatcher(options?: VersionWatcherOptions): VersionWatcher;
/** Reloads once on stale dynamic-import chunk failures with a cooldown guard. */
export declare function installChunkRecovery(options?: ChunkRecoveryOptions): () => void;
