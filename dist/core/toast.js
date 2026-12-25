const MAX_TIMER_DELAY_MS = 2_147_483_647;
const EMPTY_ITEMS = Object.freeze([]);
function sanitizeDuration(value, fallback) {
    if (value === undefined)
        return fallback;
    if (value === Number.POSITIVE_INFINITY)
        return 0;
    if (!Number.isFinite(value))
        return fallback;
    return value <= 0 ? 0 : Math.min(value, MAX_TIMER_DELAY_MS);
}
/** Framework-agnostic toast queue with bounded eviction and injectable timers. */
export function createToastStore(options = {}) {
    const defaultDurationMs = sanitizeDuration(options.defaultDurationMs, 3500);
    const maxItems = Number.isFinite(options.maxItems) ? Math.max(1, Math.floor(options.maxItems)) : 5;
    const now = options.now ?? (() => Date.now());
    const setTimer = options.setTimer ?? ((fn, ms) => globalThis.setTimeout(fn, ms));
    const clearTimer = options.clearTimer ?? ((h) => globalThis.clearTimeout(h));
    let seq = 0;
    let items = EMPTY_ITEMS;
    const timers = new Map();
    const listeners = new Set();
    const emit = () => {
        for (const listener of [...listeners])
            listener(items);
    };
    const cancelTimer = (id) => {
        const handle = timers.get(id);
        if (handle === undefined)
            return;
        timers.delete(id);
        clearTimer(handle);
    };
    const dismiss = (id) => {
        cancelTimer(id);
        const next = items.filter((item) => item.id !== id);
        if (next.length === items.length)
            return;
        items = next.length === 0 ? EMPTY_ITEMS : Object.freeze(next);
        emit();
    };
    const resolveDuration = (tone, override) => {
        const toneDefault = options.durations?.[tone] !== undefined
            ? sanitizeDuration(options.durations[tone], defaultDurationMs)
            : defaultDurationMs;
        return sanitizeDuration(override, toneDefault);
    };
    const push = (input) => {
        const data = typeof input === 'string' ? { message: input } : input;
        const rawMessage = typeof data.message === 'string' ? data.message : '';
        if (rawMessage.trim().length === 0)
            return '';
        const dedupeKey = typeof data.dedupeKey === 'string' && data.dedupeKey.length > 0
            ? data.dedupeKey
            : undefined;
        if (dedupeKey !== undefined) {
            const existingIdx = items.findIndex((item) => item.dedupeKey === dedupeKey);
            if (existingIdx !== -1) {
                const existing = items[existingIdx];
                const tone = data.tone ?? existing.tone;
                const durationMs = resolveDuration(tone, data.durationMs);
                cancelTimer(existing.id);
                const next = items.slice();
                next[existingIdx] = Object.freeze({
                    id: existing.id,
                    message: rawMessage,
                    tone,
                    durationMs,
                    createdAt: now(),
                    dedupeKey,
                });
                items = Object.freeze(next);
                if (durationMs > 0)
                    timers.set(existing.id, setTimer(() => dismiss(existing.id), durationMs));
                emit();
                return existing.id;
            }
        }
        const id = data.id ?? `lk-toast-${++seq}`;
        const tone = data.tone ?? 'info';
        const durationMs = resolveDuration(tone, data.durationMs);
        cancelTimer(id);
        const next = items.filter((item) => item.id !== id);
        while (next.length >= maxItems) {
            const evicted = next.shift();
            if (evicted)
                cancelTimer(evicted.id);
        }
        const item = dedupeKey !== undefined
            ? { id, message: rawMessage, tone, durationMs, createdAt: now(), dedupeKey }
            : { id, message: rawMessage, tone, durationMs, createdAt: now() };
        next.push(Object.freeze(item));
        items = Object.freeze(next);
        if (durationMs > 0)
            timers.set(id, setTimer(() => dismiss(id), durationMs));
        emit();
        return id;
    };
    const pushShorthand = (tone, message, durationOrOptions) => {
        if (typeof durationOrOptions === 'number')
            return push({ message, tone, durationMs: durationOrOptions });
        if (durationOrOptions && typeof durationOrOptions === 'object')
            return push({ ...durationOrOptions, message, tone });
        return push({ message, tone });
    };
    return {
        push,
        show: push,
        info: (message, durationOrOptions) => pushShorthand('info', message, durationOrOptions),
        ok: (message, durationOrOptions) => pushShorthand('ok', message, durationOrOptions),
        warn: (message, durationOrOptions) => pushShorthand('warn', message, durationOrOptions),
        err: (message, durationOrOptions) => pushShorthand('err', message, durationOrOptions),
        dismiss,
        clear() {
            for (const handle of timers.values())
                clearTimer(handle);
            timers.clear();
            if (items.length === 0)
                return;
            items = EMPTY_ITEMS;
            emit();
        },
        getItems: () => items,
        subscribe(fn) {
            listeners.add(fn);
            return () => { listeners.delete(fn); };
        },
    };
}
