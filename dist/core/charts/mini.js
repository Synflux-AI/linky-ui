export const AVAILABILITY_COLORS = {
    up: '#16a34a',
    high: '#4ade80',
    degraded: '#f59e0b',
    down: '#dc2626',
    na: '#e2e8f0',
};
/** Classifies a 0–100 availability percentage into four flat status tiers. */
export function classifyAvailability(rate, thresholds = {}) {
    if (typeof rate !== 'number' || !Number.isFinite(rate))
        return 'na';
    const up = thresholds.up ?? 99.95;
    const high = thresholds.high ?? 90;
    const degraded = thresholds.degraded ?? 40;
    if (rate >= up)
        return 'up';
    if (rate >= high)
        return 'high';
    if (rate >= degraded)
        return 'degraded';
    return 'down';
}
/**
 * Computes availability bar segments and aggregate summary while preserving
 * explicit `ok` / `total` numerator and denominator counts.
 */
export function computeAvailabilityLayout(items, options = {}) {
    const width = Number.isFinite(options.width) && options.width > 0 ? options.width : 160;
    const height = Number.isFinite(options.height) && options.height > 0 ? options.height : 16;
    const gap = Number.isFinite(options.gap) && options.gap >= 0 ? options.gap : 1.5;
    const radius = Number.isFinite(options.radius) && options.radius >= 0 ? options.radius : 1.5;
    const pendingFrom = options.pendingFrom ?? Number.POSITIVE_INFINITY;
    const palette = {
        ...AVAILABILITY_COLORS,
        ...options.colors,
    };
    const n = items.length;
    const totalGap = n > 1 ? gap * (n - 1) : 0;
    const segWidth = n > 0 ? Math.max(0, (width - totalGap) / n) : 0;
    let sumOk = 0;
    let sumTotal = 0;
    let anyCounts = false;
    let rateSum = 0;
    let rateCount = 0;
    let validBuckets = 0;
    const segments = items.map((rawItem, index) => {
        const item = typeof rawItem === 'number' || rawItem === null
            ? { rate: rawItem }
            : rawItem;
        const future = Boolean(item.future) || index > pendingFrom;
        const pending = Boolean(item.pending) || index === pendingFrom || future;
        let ok = null;
        let total = null;
        let ratio = null;
        let rate = null;
        const hasExplicitCounts = typeof item.total === 'number' && Number.isFinite(item.total) && item.total >= 0
            && typeof item.ok === 'number' && Number.isFinite(item.ok);
        if (hasExplicitCounts) {
            total = Math.max(0, item.total);
            ok = total > 0 ? Math.max(0, Math.min(total, item.ok)) : 0;
            if (!future && total > 0) {
                ratio = ok / total;
                rate = ratio * 100;
                sumOk += ok;
                sumTotal += total;
                anyCounts = true;
                validBuckets += 1;
            }
        }
        else if (!future && typeof item.rate === 'number' && Number.isFinite(item.rate)) {
            rate = Math.max(0, Math.min(100, item.rate));
            ratio = rate / 100;
            rateSum += rate;
            rateCount += 1;
            validBuckets += 1;
        }
        const level = future ? 'na' : classifyAvailability(rate, options.thresholds);
        const color = palette[level];
        const x = index * (segWidth + gap);
        return {
            index,
            key: item.key ?? index,
            label: item.label ?? '',
            x,
            y: 0,
            width: segWidth,
            height,
            radius: Math.min(radius, segWidth / 2, height / 2),
            ok,
            total,
            ratio,
            rate,
            level,
            color,
            fillOpacity: pending ? 0.35 : 1,
            stroke: pending ? color : 'transparent',
            strokeStyle: pending ? 'dashed' : 'solid',
            pending,
            future,
        };
    });
    let summaryRatio = null;
    let summaryRate = null;
    if (anyCounts && sumTotal > 0) {
        summaryRatio = sumOk / sumTotal;
        summaryRate = summaryRatio * 100;
    }
    else if (rateCount > 0) {
        summaryRate = rateSum / rateCount;
        summaryRatio = summaryRate / 100;
    }
    return {
        width,
        height,
        gap,
        segments,
        summary: {
            ok: anyCounts ? sumOk : null,
            total: anyCounts ? sumTotal : null,
            hasCounts: anyCounts,
            ratio: summaryRatio,
            rate: summaryRate,
            level: classifyAvailability(summaryRate, options.thresholds),
            validBuckets,
            bucketCount: n,
        },
    };
}
export const WATERFALL_PALETTE = [
    'var(--lk-primary-600, #475569)',
    '#0ea5e9',
    '#f59e0b',
    '#10b981',
    '#8b5cf6',
    '#ec4899',
];
function sanitizeDuration(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
/**
 * Computes sequential (or explicitly offset) latency waterfall segment percentages,
 * marker positions (such as TTFT), and adaptive axis ticks.
 */
export function computeWaterfallLayout(segments, options = {}) {
    const minWidthPct = Number.isFinite(options.minWidthPct) && options.minWidthPct >= 0
        ? options.minWidthPct
        : 1.5;
    let cursor = 0;
    let totalMs = 0;
    let maxEndMs = 0;
    const startByKey = new Map();
    const rawSegments = segments.map((seg, index) => {
        const durationMs = sanitizeDuration(seg.durationMs);
        const explicitStart = sanitizeDuration(seg.startMs);
        const startMs = explicitStart ?? cursor;
        startByKey.set(seg.key, startMs);
        if (durationMs !== null) {
            totalMs += durationMs;
            const endMs = startMs + durationMs;
            if (endMs > maxEndMs)
                maxEndMs = endMs;
            cursor = explicitStart !== null ? Math.max(cursor, endMs) : cursor + durationMs;
        }
        return {
            key: seg.key,
            label: seg.label,
            color: seg.color ?? WATERFALL_PALETTE[index % WATERFALL_PALETTE.length],
            durationMs,
            startMs,
            present: durationMs !== null,
        };
    });
    const rawMarkers = (options.markers ?? []).map((marker) => {
        const offsetMs = sanitizeDuration(marker.offsetMs);
        const leadStartMs = marker.relativeTo ? (startByKey.get(marker.relativeTo) ?? 0) : 0;
        const absoluteMs = offsetMs !== null ? leadStartMs + offsetMs : null;
        if (absoluteMs !== null && absoluteMs > maxEndMs)
            maxEndMs = absoluteMs;
        return {
            key: marker.key,
            label: marker.label,
            color: marker.color ?? '#f59e0b',
            offsetMs,
            absoluteMs,
            leadStartMs,
            notApplicable: Boolean(marker.notApplicable) && offsetMs === null,
            note: marker.note,
        };
    });
    const hasPhaseData = rawSegments.some((seg) => seg.present);
    const hasData = hasPhaseData || rawMarkers.some((marker) => marker.absoluteMs !== null);
    const scaleEndMs = Math.max(totalMs, maxEndMs, 1);
    const pct = (value) => Math.min(100, Math.max(0, (value / scaleEndMs) * 100));
    const laidOutSegments = rawSegments.map((seg) => {
        if (!seg.present) {
            return { ...seg, offsetPct: 0, widthPct: 0 };
        }
        const rawOffsetPct = pct(seg.startMs);
        const rawWidthPct = pct(seg.durationMs ?? 0);
        const widthPct = Math.min(100, Math.max(rawWidthPct, minWidthPct));
        const offsetPct = Math.min(rawOffsetPct, Math.max(0, 100 - widthPct));
        return {
            ...seg,
            offsetPct,
            widthPct,
        };
    });
    const laidOutMarkers = rawMarkers.map((marker) => {
        if (marker.absoluteMs === null) {
            return {
                ...marker,
                leadOffsetPct: 0,
                leadWidthPct: 0,
                markerPct: null,
            };
        }
        const rawLeadOffsetPct = pct(marker.leadStartMs);
        const rawLeadWidthPct = pct(marker.absoluteMs - marker.leadStartMs);
        const leadWidthPct = Math.min(100, Math.max(rawLeadWidthPct, minWidthPct));
        const leadOffsetPct = Math.min(rawLeadOffsetPct, Math.max(0, 100 - leadWidthPct));
        return {
            ...marker,
            leadOffsetPct,
            leadWidthPct,
            markerPct: pct(marker.absoluteMs),
        };
    });
    const positions = !hasData ? [] : (scaleEndMs <= 4 ? [0, 1] : [0, 0.25, 0.5, 0.75, 1]);
    const ticks = positions.map((position) => ({
        position,
        valueMs: scaleEndMs * position,
    }));
    return {
        segments: laidOutSegments,
        markers: laidOutMarkers,
        totalMs,
        scaleEndMs,
        hasPhaseData,
        hasData,
        ticks,
    };
}
const TIMELINE_TONE_COLORS = {
    neutral: 'var(--lk-ink-4, #94a3b8)',
    brand: 'var(--lk-primary-600, #475569)',
    ok: 'var(--lk-ok, #15803d)',
    warn: 'var(--lk-warn, #b45309)',
    alert: 'var(--lk-alert, #c2410c)',
    err: 'var(--lk-err, #b91c1c)',
};
/**
 * Computes geometry for a compact event/status timeline strip.
 * Uses proportional time positioning when finite start/end bounds exist, otherwise equal-width slots.
 */
export function computeTimelineLayout(items, options = {}) {
    const width = Number.isFinite(options.width) && options.width > 0 ? options.width : 160;
    const height = Number.isFinite(options.height) && options.height > 0 ? options.height : 16;
    const gap = Number.isFinite(options.gap) && options.gap >= 0 ? options.gap : 1.5;
    const radius = Number.isFinite(options.radius) && options.radius >= 0 ? options.radius : 1.5;
    const minSegH = Number.isFinite(options.minSegmentHeight) && options.minSegmentHeight > 0
        ? Math.min(height, options.minSegmentHeight)
        : Math.min(height, 1);
    const minSegW = Number.isFinite(options.minSegmentWidth) && options.minSegmentWidth > 0
        ? options.minSegmentWidth
        : 2;
    if (items.length === 0) {
        return { mode: 'equal', width, height, segments: [] };
    }
    const timeBounds = items
        .filter((item) => typeof item.start === 'number' && Number.isFinite(item.start))
        .map((item) => {
        const start = item.start;
        const end = typeof item.end === 'number' && Number.isFinite(item.end) && item.end >= start ? item.end : start;
        return { start, end };
    });
    const hasExplicitDomain = typeof options.domainStart === 'number' && Number.isFinite(options.domainStart)
        && typeof options.domainEnd === 'number' && Number.isFinite(options.domainEnd)
        && options.domainEnd > options.domainStart;
    const useTimeMode = timeBounds.length > 0 && (hasExplicitDomain || timeBounds.length === items.length);
    const domainStart = hasExplicitDomain
        ? options.domainStart
        : (timeBounds.length ? Math.min(...timeBounds.map((b) => b.start)) : 0);
    const rawDomainEnd = hasExplicitDomain
        ? options.domainEnd
        : (timeBounds.length ? Math.max(...timeBounds.map((b) => b.end)) : 1);
    const domainEnd = rawDomainEnd > domainStart ? rawDomainEnd : domainStart + 1;
    const domainSpan = domainEnd - domainStart;
    const positiveValues = items
        .map((item) => (typeof item.value === 'number' && Number.isFinite(item.value) && item.value > 0 ? item.value : 0));
    const maxVal = Math.max(Number.isFinite(options.maxValue) && options.maxValue > 0 ? options.maxValue : 0, ...positiveValues);
    const totalGap = items.length > 1 ? gap * (items.length - 1) : 0;
    const equalWidth = Math.max(0, (width - totalGap) / items.length);
    const segments = [];
    for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const tone = item.tone ?? 'neutral';
        const color = item.color ?? TIMELINE_TONE_COLORS[tone];
        const opacity = typeof item.opacity === 'number' && Number.isFinite(item.opacity)
            ? Math.max(0, Math.min(1, item.opacity))
            : 1;
        const hasVal = typeof item.value === 'number' && Number.isFinite(item.value);
        const segH = hasVal
            ? (maxVal > 0 && item.value > 0
                ? Math.max(minSegH, Math.min(height, (item.value / maxVal) * height))
                : minSegH)
            : height;
        const y = height - segH;
        let x;
        let segW;
        let start = null;
        let end = null;
        if (useTimeMode && typeof item.start === 'number' && Number.isFinite(item.start)) {
            start = item.start;
            end = typeof item.end === 'number' && Number.isFinite(item.end) && item.end >= item.start ? item.end : item.start;
            const isOutOfBounds = end > start
                ? (end <= domainStart || start >= domainEnd)
                : (start < domainStart || start > domainEnd);
            if (isOutOfBounds)
                continue;
            const startRatio = Math.max(0, Math.min(1, (start - domainStart) / domainSpan));
            const endRatio = Math.max(startRatio, Math.min(1, (end - domainStart) / domainSpan));
            segW = Math.min(width, Math.max(minSegW, (endRatio - startRatio) * width));
            x = Math.min(startRatio * width, Math.max(0, width - segW));
        }
        else {
            x = index * (equalWidth + gap);
            segW = equalWidth;
        }
        segments.push({
            index,
            key: item.key ?? index,
            label: item.label ?? '',
            x,
            y,
            width: segW,
            height: segH,
            radius: Math.min(radius, segW / 2, segH / 2),
            color,
            opacity,
            borderColor: item.borderColor ?? 'transparent',
            borderStyle: item.borderStyle ?? 'solid',
            tone,
            value: hasVal ? item.value : null,
            start,
            end,
        });
    }
    return {
        mode: useTimeMode ? 'time' : 'equal',
        width,
        height,
        segments,
    };
}
/**
 * Computes SVG polyline, path, and closed area path strings for a compact sparkline.
 * Safely handles empty, single-point, flat, and non-finite inputs.
 */
export function computeSparklinePath(values, options = {}) {
    const width = Number.isFinite(options.width) && options.width > 0 ? options.width : 64;
    const height = Number.isFinite(options.height) && options.height > 0 ? options.height : 20;
    const rawPad = Number.isFinite(options.padding) && options.padding >= 0 ? options.padding : 2;
    const pad = Math.min(rawPad, Math.max(0, (height - 1) / 2));
    const nullMode = options.nullMode ?? 'break';
    const series = nullMode === 'skip'
        ? values
            .map((v, index) => ({ index, value: typeof v === 'number' && Number.isFinite(v) ? v : null }))
            .filter((entry) => entry.value !== null)
        : values.map((v, index) => ({ index, value: typeof v === 'number' && Number.isFinite(v) ? v : null }));
    const finiteVals = series
        .map((entry) => entry.value)
        .filter((v) => v !== null);
    if (finiteVals.length === 0) {
        return {
            width,
            height,
            linePath: '',
            areaPath: '',
            pointsAttr: '',
            points: [],
            isolatedPoints: [],
            min: null,
            max: null,
            isEmpty: true,
            isSingle: false,
            isFlat: false,
        };
    }
    const dataMin = Math.min(...finiteVals);
    const dataMax = Math.max(...finiteVals);
    const min = typeof options.min === 'number' && Number.isFinite(options.min) ? options.min : dataMin;
    const max = typeof options.max === 'number' && Number.isFinite(options.max) ? options.max : dataMax;
    const isFlat = !(max > min);
    const innerH = Math.max(0, height - pad * 2);
    const baselineY = height - pad;
    const denomX = Math.max(1, series.length - 1);
    if (finiteVals.length === 1) {
        const single = series.find((entry) => entry.value !== null);
        const x = series.length === 1 ? width / 2 : (series.indexOf(single) / denomX) * width;
        const y = height / 2;
        const pt = { index: single.index, x, y, value: single.value };
        return {
            width,
            height,
            linePath: '',
            areaPath: '',
            pointsAttr: `${x.toFixed(1)},${y.toFixed(1)}`,
            points: [pt],
            isolatedPoints: [pt],
            min: dataMin,
            max: dataMax,
            isEmpty: false,
            isSingle: true,
            isFlat: true,
        };
    }
    const points = [];
    const runs = [];
    let currentRun = [];
    for (let i = 0; i < series.length; i += 1) {
        const entry = series[i];
        if (entry.value === null) {
            if (currentRun.length > 0) {
                runs.push(currentRun);
                currentRun = [];
            }
            continue;
        }
        const x = (i / denomX) * width;
        const y = isFlat
            ? height / 2
            : pad + (1 - Math.max(0, Math.min(1, (entry.value - min) / (max - min)))) * innerH;
        const pt = { index: entry.index, x, y, value: entry.value };
        points.push(pt);
        currentRun.push(pt);
    }
    if (currentRun.length > 0)
        runs.push(currentRun);
    const lineSubpaths = [];
    const areaSubpaths = [];
    const isolatedPoints = [];
    for (const run of runs) {
        if (run.length < 2) {
            if (run[0])
                isolatedPoints.push(run[0]);
            continue;
        }
        const first = run[0];
        const last = run[run.length - 1];
        const coords = run.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        lineSubpaths.push(coords);
        areaSubpaths.push(`${coords} L${last.x.toFixed(1)} ${baselineY.toFixed(1)} L${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`);
    }
    return {
        width,
        height,
        linePath: lineSubpaths.join(' '),
        areaPath: areaSubpaths.join(' '),
        pointsAttr: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        points,
        isolatedPoints,
        min: dataMin,
        max: dataMax,
        isEmpty: false,
        isSingle: false,
        isFlat,
    };
}
