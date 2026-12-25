import { addBusinessDays, formatBusinessDate, formatBusinessDateTime, getBusinessDateParts, parseBusinessDateTime, resolvePresetRange, } from './businessTime.js';
import { pickRangeDate } from './calendar.js';
const DAY_MS = 86_400_000;
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const NAIVE_DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})([T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)$/;
export const TIME_RANGE_PRESET_LABELS = {
    today: '今天',
    yesterday: '昨天',
    '7d': '7天',
    '30d': '30天',
    'this-month': '本月',
    'last-month': '上月',
    custom: '自定义',
};
const DEFAULT_PRESET_ORDER = [
    'today',
    'yesterday',
    '7d',
    '30d',
    'this-month',
    'last-month',
];
function pad(value) {
    return String(value).padStart(2, '0');
}
function extractDateKey(value) {
    if (!value)
        return '';
    const trimmed = value.trim();
    if (!DATE_PREFIX_RE.test(trimmed))
        return '';
    const parsed = parseBusinessDateTime(trimmed);
    if (!Number.isFinite(parsed.getTime()))
        return '';
    return formatBusinessDate(parsed);
}
function parseClampEndpoint(raw) {
    if (!raw)
        return null;
    const trimmed = raw.trim();
    if (!DATE_PREFIX_RE.test(trimmed))
        return null;
    const parsed = parseBusinessDateTime(trimmed);
    if (Number.isFinite(parsed.getTime())) {
        if (DATE_ONLY_RE.test(trimmed))
            return { date: trimmed, suffix: '' };
        const naive = NAIVE_DATETIME_RE.exec(trimmed);
        if (naive)
            return { date: trimmed.slice(0, 10), suffix: naive[4] };
        const formatted = formatBusinessDateTime(parsed, { withSeconds: true, separator: 'T' });
        return { date: formatted.slice(0, 10), suffix: formatted.slice(10) };
    }
    const prefix = trimmed.slice(0, 10);
    const fallback = parseBusinessDateTime(prefix);
    return Number.isFinite(fallback.getTime()) ? { date: prefix, suffix: '' } : null;
}
function parseStartMs(value) {
    const parsed = parseBusinessDateTime(value);
    return parsed.getTime();
}
function parseEndMs(value) {
    const trimmed = value.trim();
    const parsed = parseBusinessDateTime(trimmed);
    const time = parsed.getTime();
    if (!Number.isFinite(time))
        return Number.NaN;
    return DATE_ONLY_RE.test(trimmed) ? time + DAY_MS - 1 : time;
}
function utcDayIndex(dateKey) {
    const match = DATE_ONLY_RE.exec(dateKey);
    if (!match)
        return Number.NaN;
    return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY_MS);
}
function toCorePreset(preset) {
    if (preset === 'this-month')
        return 'thisMonth';
    if (preset === 'last-month')
        return 'lastMonth';
    return preset;
}
function resolveEffectiveMaxDate(options) {
    const allowFuture = options.allowFuture ?? false;
    const nowMs = options.nowMs ?? Date.now();
    const today = Number.isFinite(nowMs) ? formatBusinessDate(nowMs) : '';
    const explicitMax = extractDateKey(options.maxDate);
    if (allowFuture)
        return explicitMax;
    if (!explicitMax)
        return today;
    if (!today)
        return explicitMax;
    return explicitMax < today ? explicitMax : today;
}
/** Returns labeled preset options in the requested order. */
export function getTimeRangePresetOptions(presets = DEFAULT_PRESET_ORDER) {
    return presets.map((value) => ({
        value,
        label: TIME_RANGE_PRESET_LABELS[value],
    }));
}
/** Shifts a timestamp by calendar months in Asia/Shanghai (+08:00), clamping month-end days. */
export function addBusinessMonths(value, months) {
    const instant = value instanceof Date
        ? value
        : typeof value === 'string'
            ? parseBusinessDateTime(value)
            : new Date(value);
    const parts = getBusinessDateParts(instant);
    if (!parts)
        return new Date(Number.NaN);
    const target = new Date(Date.UTC(parts.year, parts.month - 1 + months, 1));
    const year = target.getUTCFullYear();
    const month = target.getUTCMonth() + 1;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = Math.min(parts.day, lastDay);
    const shifted = parseBusinessDateTime(`${year}-${pad(month)}-${pad(day)}T${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`);
    return new Date(shifted.getTime() + parts.millisecond);
}
/** Counts inclusive UTC+8 calendar days between two YYYY-MM-DD keys (0 if invalid or inverted). */
export function countDateRangeDays(startDate, endDate) {
    const startKey = extractDateKey(startDate);
    const endKey = extractDateKey(endDate);
    if (!startKey || !endKey)
        return 0;
    const startIdx = utcDayIndex(startKey);
    const endIdx = utcDayIndex(endKey);
    if (!Number.isFinite(startIdx) || !Number.isFinite(endIdx) || endIdx < startIdx)
        return 0;
    return endIdx - startIdx + 1;
}
/** Resolves a named or custom time range preset into UTC+8 date keys and UTC epoch bounds. */
export function resolveTimeRange(preset, options = {}) {
    if (preset === 'custom') {
        const custom = options.custom;
        if (!custom) {
            throw new RangeError('Custom time range requires start and end bounds');
        }
        const startMs = parseStartMs(custom.start);
        const endMs = parseEndMs(custom.end);
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
            throw new RangeError('Invalid custom time range bounds');
        }
        if (endMs < startMs) {
            throw new RangeError('Custom time range end must not precede start');
        }
        const startDate = formatBusinessDate(startMs);
        const endDate = formatBusinessDate(endMs);
        return {
            preset: 'custom',
            startDate,
            endDate,
            startMs,
            endMs,
            startIso: new Date(startMs).toISOString(),
            endIso: new Date(endMs).toISOString(),
            days: countDateRangeDays(startDate, endDate),
        };
    }
    const base = resolvePresetRange(toCorePreset(preset), options.nowMs);
    const startDate = formatBusinessDate(base.startMs);
    const inclusiveEndMs = (preset === 'yesterday' || preset === 'last-month')
        ? base.endMs - 1
        : base.endMs;
    const endDate = formatBusinessDate(inclusiveEndMs);
    return {
        preset,
        startDate,
        endDate,
        startMs: base.startMs,
        endMs: base.endMs,
        startIso: base.startIso,
        endIso: base.endIso,
        days: countDateRangeDays(startDate, endDate),
    };
}
/** Validates a date or datetime range in Asia/Shanghai (+08:00). */
export function validateDateRange(range, options = {}) {
    const startDate = extractDateKey(range.start);
    const endDate = extractDateKey(range.end);
    const startMs = parseStartMs(range.start);
    const endMs = parseEndMs(range.end);
    if (!startDate || !endDate || !Number.isFinite(startMs) || !Number.isFinite(endMs)) {
        return {
            valid: false,
            reason: 'invalid',
            message: '请选择开始与结束日期',
            days: 0,
            startDate,
            endDate,
        };
    }
    if (endDate < startDate || endMs < startMs) {
        return {
            valid: false,
            reason: 'order',
            message: '结束日期需晚于或等于开始日期',
            days: 0,
            startDate,
            endDate,
        };
    }
    const effectiveMaxDate = resolveEffectiveMaxDate(options);
    if (effectiveMaxDate && endDate > effectiveMaxDate) {
        const today = formatBusinessDate(options.nowMs ?? Date.now());
        const isFuture = !(options.allowFuture ?? false) && today && endDate > today;
        return {
            valid: false,
            reason: 'future',
            message: isFuture ? '结束日期不能晚于今天' : `结束日期不能晚于 ${effectiveMaxDate}`,
            days: countDateRangeDays(startDate, endDate),
            startDate,
            endDate,
        };
    }
    const minDate = extractDateKey(options.minDate);
    if (minDate && startDate < minDate) {
        return {
            valid: false,
            reason: 'minDate',
            message: `开始日期不能早于 ${minDate}`,
            days: countDateRangeDays(startDate, endDate),
            startDate,
            endDate,
        };
    }
    const days = countDateRangeDays(startDate, endDate);
    if (options.maxDays !== undefined && options.maxDays > 0 && days > options.maxDays) {
        return {
            valid: false,
            reason: 'exceedsMaxDays',
            message: `超出 ${options.maxDays} 天上限`,
            days,
            startDate,
            endDate,
        };
    }
    return {
        valid: true,
        message: '',
        days,
        startDate,
        endDate,
    };
}
/** Orders, clamps to bounds, and trims a date range to `maxDays` while keeping time suffixes. */
export function clampDateRange(range, options = {}) {
    const startEp = parseClampEndpoint(range.start);
    const endEp = parseClampEndpoint(range.end);
    if (!startEp || !endEp)
        return { start: range.start, end: range.end };
    const ordered = endEp.date < startEp.date
        ? pickRangeDate({ start: `${startEp.date}${startEp.suffix}`, end: `${endEp.date}${endEp.suffix}` }, endEp.date, 'end')
        : { start: `${startEp.date}${startEp.suffix}`, end: `${endEp.date}${endEp.suffix}` };
    let start = extractDateKey(ordered.start);
    let end = extractDateKey(ordered.end);
    const minDate = extractDateKey(options.minDate);
    const maxDate = resolveEffectiveMaxDate(options);
    if (minDate && start < minDate)
        start = minDate;
    if (minDate && end < minDate)
        end = minDate;
    if (maxDate && end > maxDate)
        end = maxDate;
    if (maxDate && start > maxDate)
        start = maxDate;
    const maxDays = options.maxDays;
    if (maxDays !== undefined && maxDays > 0 && countDateRangeDays(start, end) > maxDays) {
        const anchor = options.anchor ?? 'end';
        if (anchor === 'start') {
            end = addBusinessDays(start, maxDays - 1);
            if (maxDate && end > maxDate)
                end = maxDate;
        }
        else {
            start = addBusinessDays(end, -(maxDays - 1));
            if (minDate && start < minDate)
                start = minDate;
        }
    }
    let startSuffix = ordered.start.slice(10);
    let endSuffix = ordered.end.slice(10);
    if (start === end && parseStartMs(`${start}${startSuffix}`) > parseEndMs(`${end}${endSuffix}`)) {
        const tmp = startSuffix;
        startSuffix = endSuffix;
        endSuffix = tmp;
    }
    return {
        start: `${start}${startSuffix}`,
        end: `${end}${endSuffix}`,
    };
}
function isResolvedLike(value) {
    return 'startDate' in value && 'endDate' in value;
}
/** Computes the comparison window for a date range (previous period, week, or month). */
export function computeComparisonPeriod(current, mode = 'previous-period') {
    const curStartDate = isResolvedLike(current) ? current.startDate : extractDateKey(current.start);
    const curEndDate = isResolvedLike(current) ? current.endDate : extractDateKey(current.end);
    const curStartMs = isResolvedLike(current) ? current.startMs : parseStartMs(current.start);
    const curEndMs = isResolvedLike(current) ? current.endMs : parseEndMs(current.end);
    const spanDays = countDateRangeDays(curStartDate, curEndDate);
    if (!curStartDate || !curEndDate || spanDays === 0 || !Number.isFinite(curStartMs) || !Number.isFinite(curEndMs)) {
        throw new RangeError('Invalid current date range for comparison period');
    }
    let startMs;
    let endMs;
    let startDate;
    let endDate;
    if (mode === 'previous-month') {
        const isHalfOpen = isResolvedLike(current)
            && curEndMs > curStartMs
            && formatBusinessDate(curEndMs) !== curEndDate
            && formatBusinessDate(curEndMs - 1) === curEndDate;
        startMs = addBusinessMonths(curStartMs, -1).getTime();
        if (isHalfOpen) {
            const prevInclusiveEndMs = addBusinessMonths(curEndMs - 1, -1).getTime();
            endMs = prevInclusiveEndMs + 1;
            startDate = formatBusinessDate(startMs);
            endDate = formatBusinessDate(prevInclusiveEndMs);
        }
        else {
            endMs = addBusinessMonths(curEndMs, -1).getTime();
            if (endMs < startMs)
                endMs = startMs;
            startDate = formatBusinessDate(startMs);
            endDate = formatBusinessDate(endMs);
        }
    }
    else {
        const shiftDays = mode === 'previous-week' ? 7 : spanDays;
        startMs = curStartMs - shiftDays * DAY_MS;
        endMs = curEndMs - shiftDays * DAY_MS;
        startDate = addBusinessDays(curStartDate, -shiftDays);
        endDate = addBusinessDays(curEndDate, -shiftDays);
    }
    return {
        mode,
        startDate,
        endDate,
        startMs,
        endMs,
        startIso: new Date(startMs).toISOString(),
        endIso: new Date(endMs).toISOString(),
        days: countDateRangeDays(startDate, endDate),
    };
}
/** Parses `start`/`end` or `range` URL query parameters into a safe time range preset. */
export function parseLinkedTimeRange(query, fallback, options = {}) {
    if (typeof query.start === 'string' && typeof query.end === 'string') {
        const validation = validateDateRange({ start: query.start, end: query.end }, { maxDays: options.maxDays, nowMs: options.nowMs });
        if (validation.valid) {
            return {
                preset: 'custom',
                custom: { start: query.start, end: query.end },
            };
        }
    }
    const allowed = options.allowed ?? DEFAULT_PRESET_ORDER;
    const rawRange = query.range;
    if (typeof rawRange === 'string' && rawRange !== 'custom' && allowed.includes(rawRange)) {
        return { preset: rawRange };
    }
    return { preset: fallback };
}
