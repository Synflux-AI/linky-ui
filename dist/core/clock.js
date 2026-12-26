import { BUSINESS_UTC_OFFSET_MINUTES, formatBusinessDate, formatBusinessDateTime, parseBusinessDateTime, } from './businessTime.js';
export const DEFAULT_RELATIVE_CLOCK_INTERVAL_MS = 30_000;
const MAX_TIMER_DELAY_MS = 2_147_483_647;
function pad(value) {
    return String(value).padStart(2, '0');
}
function normalizeZero(value) {
    return value === 0 ? 0 : value;
}
function toDate(value) {
    if (value instanceof Date)
        return new Date(value.getTime());
    if (typeof value === 'string')
        return parseBusinessDateTime(value);
    return new Date(value);
}
function formatUtcOffset(offsetMinutes) {
    const total = normalizeZero(Math.trunc(offsetMinutes));
    if (total === 0)
        return 'UTC';
    const sign = total > 0 ? '+' : '-';
    const abs = Math.abs(total);
    const hours = Math.floor(abs / 60);
    const minutes = abs % 60;
    return minutes === 0 ? `UTC${sign}${hours}` : `UTC${sign}${hours}:${pad(minutes)}`;
}
function formatPartsDate(parts) {
    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}
function formatPartsDateTime(parts, withSeconds) {
    const date = formatPartsDate(parts);
    const time = `${pad(parts.hour)}:${pad(parts.minute)}`;
    return withSeconds ? `${date} ${time}:${pad(parts.second)}` : `${date} ${time}`;
}
function defaultLocalParts(date) {
    return {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: date.getHours(),
        minute: date.getMinutes(),
        second: date.getSeconds(),
        offsetMinutes: normalizeZero(-date.getTimezoneOffset()),
    };
}
function getShiftedParts(ms, offsetMinutes) {
    const shifted = new Date(ms + offsetMinutes * 60_000);
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
        hour: shifted.getUTCHours(),
        minute: shifted.getUTCMinutes(),
        second: shifted.getUTCSeconds(),
    };
}
function defaultFormatRelative(valueMs, nowMs, fallbackAbsolute) {
    const diffMs = nowMs - valueMs;
    if (diffMs < 0) {
        const futureSec = Math.floor(-diffMs / 1000);
        if (futureSec < 60)
            return '刚刚';
        if (futureSec < 3600)
            return `${Math.floor(futureSec / 60)} 分钟后`;
        if (futureSec < 86_400)
            return `${Math.floor(futureSec / 3600)} 小时后`;
        return fallbackAbsolute;
    }
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60)
        return '刚刚';
    if (diffSec < 3600)
        return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86_400)
        return `${Math.floor(diffSec / 3600)} 小时前`;
    return fallbackAbsolute;
}
/**
 * Creates a reference-counted shared clock timer.
 * Starts a single interval when the first subscriber joins and clears it when the last unsubscribes.
 */
export function createSharedClock(options = {}) {
    const intervalMs = typeof options.intervalMs === 'number' && Number.isFinite(options.intervalMs) && options.intervalMs > 0
        ? Math.min(options.intervalMs, MAX_TIMER_DELAY_MS)
        : DEFAULT_RELATIVE_CLOCK_INTERVAL_MS;
    const now = options.now ?? (() => Date.now());
    const startInterval = (fn, ms) => {
        if (options.setInterval) {
            return { started: true, handle: options.setInterval(fn, ms) };
        }
        if (typeof globalThis.setInterval === 'function') {
            return { started: true, handle: globalThis.setInterval(fn, ms) };
        }
        return { started: false, handle: null };
    };
    const stopInterval = (handle) => {
        if (options.clearInterval) {
            options.clearInterval(handle);
            return;
        }
        if (typeof globalThis.clearInterval === 'function') {
            globalThis.clearInterval(handle);
        }
    };
    const listeners = new Set();
    let timerActive = false;
    let timerHandle = null;
    const tick = () => {
        const ts = now();
        for (const entry of [...listeners]) {
            if (!listeners.has(entry))
                continue;
            try {
                entry.listener(ts);
            }
            catch {
                // Isolate subscriber failures so remaining listeners continue receiving ticks.
            }
        }
    };
    const subscribe = (listener) => {
        const wasEmpty = listeners.size === 0;
        const entry = { listener };
        listeners.add(entry);
        if (wasEmpty && !timerActive) {
            const started = startInterval(tick, intervalMs);
            if (started.started) {
                timerActive = true;
                timerHandle = started.handle;
            }
        }
        let active = true;
        return () => {
            if (!active)
                return;
            active = false;
            listeners.delete(entry);
            if (listeners.size === 0 && timerActive) {
                const handle = timerHandle;
                timerActive = false;
                timerHandle = null;
                stopInterval(handle);
            }
        };
    };
    return {
        getNow: () => now(),
        subscribe,
        subscriberCount: () => listeners.size,
        tick,
    };
}
const defaultRelativeClock = createSharedClock({ intervalMs: DEFAULT_RELATIVE_CLOCK_INTERVAL_MS });
/** Subscribes to the shared 30-second relative clock singleton (SSR-safe; no timer starts until subscribed). */
export function subscribeRelativeClock(listener) {
    return defaultRelativeClock.subscribe(listener);
}
/** Returns the current epoch milliseconds from the shared relative clock singleton. */
export function getRelativeClockNow() {
    return defaultRelativeClock.getNow();
}
/**
 * Formats an instant into a dual-timezone display model anchored to UTC+8 (or a custom business offset).
 * Inject `localPartsFn` and `nowMs` for deterministic cross-timezone unit tests.
 */
export function formatTimeDisplayModel(value, options = {}) {
    const empty = options.empty ?? '—';
    if (value === null || value === undefined || (typeof value === 'string' && value.trim().length === 0)) {
        return {
            valid: false,
            text: empty,
            absoluteText: '',
            dateText: '',
            relativeText: '',
            localDetailText: '',
            businessDetailText: '',
            isoText: '',
            isBusinessZone: false,
            showZoneHelp: false,
            zoneLabel: '',
            localOffsetMinutes: null,
        };
    }
    const date = toDate(value);
    const ms = date.getTime();
    if (!Number.isFinite(ms)) {
        return {
            valid: false,
            text: empty,
            absoluteText: '',
            dateText: '',
            relativeText: '',
            localDetailText: '',
            businessDetailText: '',
            isoText: '',
            isBusinessZone: false,
            showZoneHelp: false,
            zoneLabel: '',
            localOffsetMinutes: null,
        };
    }
    const seconds = Boolean(options.seconds);
    const businessOffsetMinutes = typeof options.businessOffsetMinutes === 'number' && Number.isFinite(options.businessOffsetMinutes)
        ? normalizeZero(Math.trunc(options.businessOffsetMinutes))
        : BUSINESS_UTC_OFFSET_MINUTES;
    let dateText;
    let absoluteText;
    let businessFullSeconds;
    if (businessOffsetMinutes === BUSINESS_UTC_OFFSET_MINUTES) {
        dateText = formatBusinessDate(date);
        absoluteText = formatBusinessDateTime(date, seconds);
        businessFullSeconds = formatBusinessDateTime(date, true);
    }
    else {
        const bizParts = getShiftedParts(ms, businessOffsetMinutes);
        dateText = formatPartsDate(bizParts);
        absoluteText = formatPartsDateTime(bizParts, seconds);
        businessFullSeconds = formatPartsDateTime(bizParts, true);
    }
    const isoText = date.toISOString();
    const nowMs = typeof options.nowMs === 'number' && Number.isFinite(options.nowMs)
        ? options.nowMs
        : getRelativeClockNow();
    const relativeText = options.formatRelativeFn
        ? options.formatRelativeFn(isoText, nowMs)
        : defaultFormatRelative(ms, nowMs, absoluteText);
    const mode = options.mode ?? 'datetime';
    const text = mode === 'date' ? dateText : mode === 'relative' ? relativeText : absoluteText;
    const localParts = (options.localPartsFn ?? defaultLocalParts)(date);
    const localOffsetMinutes = Number.isFinite(localParts.offsetMinutes)
        ? normalizeZero(Math.trunc(localParts.offsetMinutes))
        : null;
    const isBusinessZone = localOffsetMinutes === businessOffsetMinutes;
    const businessZone = formatUtcOffset(businessOffsetMinutes);
    const localZone = localOffsetMinutes !== null ? formatUtcOffset(localOffsetMinutes) : '';
    const businessDetailText = `${businessFullSeconds} ${businessZone}`;
    const localDetailText = localZone
        ? `${formatPartsDateTime(localParts, true)} ${localZone}`
        : formatPartsDateTime(localParts, true);
    const showZoneHelp = !isBusinessZone;
    const zoneLabel = options.showZoneLabel === true
        ? businessZone
        : options.showZoneLabel === false
            ? ''
            : isBusinessZone
                ? ''
                : businessZone;
    return {
        valid: true,
        text,
        absoluteText,
        dateText,
        relativeText,
        localDetailText,
        businessDetailText,
        isoText,
        isBusinessZone,
        showZoneHelp,
        zoneLabel,
        localOffsetMinutes,
    };
}
