const CHUNK_ERROR_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk/i;
const trimVersion = (value) => {
    const s = typeof value === 'string' ? value.trim() : '';
    return s.length > 0 ? s : null;
};
const resolveDoc = (doc) => doc === undefined ? (typeof document !== 'undefined' ? document : null) : doc;
const resolveWin = (win) => win === undefined ? (typeof window !== 'undefined' ? window : null) : win;
const DEV_VERSIONS = new Set(['', 'dev', 'development', '0.0.0-dev']);
/** Trims whitespace and strips a single optional leading `v`/`V` prefix. */
export function normalizeVersion(raw) {
    return typeof raw === 'string' ? raw.trim().replace(/^[vV]/, '') : '';
}
/** Returns `true` when the normalized version is blank or a dev placeholder. */
export function isDevVersion(raw) {
    return DEV_VERSIONS.has(normalizeVersion(raw).toLowerCase());
}
/** Formats upgrade banner copy with version detail restricted to admins. */
export function formatVersionBannerText({ isAdmin, latestVersion }) {
    if (isAdmin) {
        const normalized = normalizeVersion(latestVersion).replace(/^[vV]+/, '');
        if (normalized)
            return `发现新版本 v${normalized}，刷新后生效`;
    }
    return '页面已升级，刷新后生效';
}
/** Reads `<meta name="app-version">` trimmed content, or `null` outside a matching DOM. */
export function readMetaVersion(doc) {
    return trimVersion(resolveDoc(doc)?.querySelector?.('meta[name="app-version"]')?.getAttribute('content'));
}
/** Polls a version manifest and notifies subscribers when a different version is deployed. */
export function createVersionWatcher(options = {}) {
    const doc = resolveDoc(options.doc);
    const win = resolveWin(options.win);
    const currentVersion = options.currentVersion === undefined ? readMetaVersion(doc) : trimVersion(options.currentVersion);
    const url = options.url ?? '/version.json';
    const pollIntervalMs = options.pollIntervalMs ?? 300_000;
    const visibilityThrottleMs = options.visibilityThrottleMs ?? 60_000;
    const allowNonJsonContentType = options.allowNonJsonContentType ?? false;
    const ignoreDev = options.ignoreDev ?? true;
    const normalizedCurrent = normalizeVersion(currentVersion);
    const isCurrentInactive = !normalizedCurrent || (ignoreDev && isDevVersion(currentVersion));
    const fetchImpl = options.fetchFn ?? (typeof fetch !== 'undefined' ? (input, init) => globalThis.fetch(input, init) : undefined);
    const now = options.now ?? (() => Date.now());
    const onReload = options.onReload ?? (() => win?.location?.reload?.());
    let state = { currentVersion, latestVersion: null, hasUpdate: false, dismissed: false };
    const listeners = new Set();
    let clearTimerFn = null;
    let inFlight = null;
    let lastCheckAt = null;
    let started = false;
    const emit = () => {
        const snapshot = { ...state };
        for (const listener of [...listeners])
            listener(snapshot);
    };
    const onVisibilityChange = () => {
        if (doc?.visibilityState !== 'hidden')
            void checkNow(false);
    };
    const onFocus = () => {
        void checkNow(false);
    };
    const onPoll = () => {
        if (doc?.visibilityState === 'hidden')
            return;
        void checkNow(false);
    };
    async function runCheck() {
        if (!fetchImpl || isCurrentInactive)
            return false;
        try {
            const res = await fetchImpl(url, { cache: 'no-store' });
            if (!res.ok)
                return state.hasUpdate;
            if (!allowNonJsonContentType && res.headers) {
                const contentType = res.headers.get?.('content-type') ?? null;
                if (contentType !== null) {
                    const mediaType = (contentType.split(';', 1)[0] ?? '').trim();
                    if (!/^(?:application\/json|.+\+json)$/i.test(mediaType)) {
                        return state.hasUpdate;
                    }
                }
            }
            const fetched = trimVersion((await res.json())?.version);
            const normalizedFetched = normalizeVersion(fetched);
            if (!fetched || !normalizedFetched || (ignoreDev && isDevVersion(fetched)))
                return state.hasUpdate;
            const hasUpdate = normalizedFetched !== normalizedCurrent;
            const sameLatest = state.latestVersion !== null && normalizeVersion(state.latestVersion) === normalizedFetched;
            const dismissed = hasUpdate && sameLatest ? state.dismissed : false;
            if (!sameLatest || hasUpdate !== state.hasUpdate || dismissed !== state.dismissed) {
                state = { ...state, latestVersion: fetched, hasUpdate, dismissed };
                emit();
            }
            return state.hasUpdate;
        }
        catch {
            return state.hasUpdate;
        }
    }
    function checkNow(force = false) {
        if (isCurrentInactive || !fetchImpl)
            return Promise.resolve(false);
        if (inFlight)
            return inFlight;
        if (!force && state.hasUpdate && !state.dismissed) {
            return Promise.resolve(true);
        }
        const ts = now();
        if (!force && lastCheckAt !== null && ts - lastCheckAt < visibilityThrottleMs) {
            return Promise.resolve(state.hasUpdate);
        }
        lastCheckAt = ts;
        inFlight = runCheck().finally(() => { inFlight = null; });
        return inFlight;
    }
    return {
        start() {
            if (started || isCurrentInactive || !fetchImpl || (!win && !doc))
                return;
            started = true;
            if (win && pollIntervalMs > 0) {
                if (win.setInterval) {
                    const handle = win.setInterval(onPoll, pollIntervalMs);
                    clearTimerFn = () => {
                        if (win.clearInterval)
                            win.clearInterval(handle);
                        else
                            globalThis.clearInterval(handle);
                    };
                }
                else {
                    const handle = globalThis.setInterval(onPoll, pollIntervalMs);
                    clearTimerFn = () => { globalThis.clearInterval(handle); };
                }
            }
            doc?.addEventListener?.('visibilitychange', onVisibilityChange);
            win?.addEventListener?.('focus', onFocus);
        },
        stop() {
            if (!started)
                return;
            started = false;
            clearTimerFn?.();
            clearTimerFn = null;
            doc?.removeEventListener?.('visibilitychange', onVisibilityChange);
            win?.removeEventListener?.('focus', onFocus);
        },
        checkNow,
        dismiss() {
            if (!state.hasUpdate || state.dismissed)
                return;
            state = { ...state, dismissed: true };
            emit();
        },
        reload: () => onReload(),
        getState: () => ({ ...state }),
        subscribe(fn) {
            listeners.add(fn);
            return () => { listeners.delete(fn); };
        },
    };
}
/** Reloads once on stale dynamic-import chunk failures with a cooldown guard. */
export function installChunkRecovery(options = {}) {
    const win = resolveWin(options.win);
    if (!win?.addEventListener)
        return () => { };
    const cooldownMs = options.cooldownMs ?? 10_000;
    const storageKey = options.storageKey ?? 'lk:chunk-reload-at';
    const now = options.now ?? (() => Date.now());
    let storage = options.storage ?? null;
    if (options.storage === undefined) {
        try {
            storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
        }
        catch {
            storage = null;
        }
    }
    const onReload = options.onReload ?? (() => win.location?.reload?.());
    const { canReload, onReloadBlocked } = options;
    const requireStorageLock = options.requireStorageLock ?? false;
    let memoryLastReload = null;
    const triggerReload = (preventDefault) => {
        if (canReload?.() === false) {
            onReloadBlocked?.('draft');
            return;
        }
        const ts = now();
        let last = memoryLastReload;
        let storageReadFailed = false;
        if (storage) {
            try {
                const stored = Number(storage.getItem(storageKey));
                if (Number.isFinite(stored) && stored > 0)
                    last = last === null ? stored : Math.max(last, stored);
            }
            catch {
                storageReadFailed = true;
            }
        }
        if (last !== null && ts - last < cooldownMs) {
            onReloadBlocked?.('cooldown');
            return;
        }
        if (requireStorageLock && (!storage || storageReadFailed)) {
            onReloadBlocked?.('storage');
            return;
        }
        let wroteStorage = false;
        if (storage) {
            try {
                storage.setItem(storageKey, String(ts));
                wroteStorage = true;
            }
            catch {
                // Ignore storage write errors unless requireStorageLock is enabled.
            }
        }
        if (requireStorageLock && !wroteStorage) {
            onReloadBlocked?.('storage');
            return;
        }
        memoryLastReload = ts;
        preventDefault?.();
        onReload();
    };
    const onPreloadError = (event) => {
        const prevent = event && typeof event === 'object' ? event.preventDefault : undefined;
        triggerReload(typeof prevent === 'function' ? () => prevent.call(event) : undefined);
    };
    const onUnhandledRejection = (event) => {
        const reason = event && typeof event === 'object' ? event.reason : undefined;
        const msg = typeof reason === 'string'
            ? reason
            : reason && typeof reason === 'object' && 'message' in reason
                ? String(reason.message ?? '')
                : '';
        if (CHUNK_ERROR_RE.test(msg))
            triggerReload();
    };
    win.addEventListener('vite:preloadError', onPreloadError);
    win.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
        win.removeEventListener?.('vite:preloadError', onPreloadError);
        win.removeEventListener?.('unhandledrejection', onUnhandledRejection);
    };
}
