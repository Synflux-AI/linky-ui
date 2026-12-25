const NICE_FACTORS = [1, 2, 5];
const TONE_RANK = {
    neutral: 0,
    warn: 1,
    danger: 2,
};
function clamp(value, lo, hi) {
    return Math.min(hi, Math.max(lo, value));
}
function sanitizeRect(rect) {
    return {
        left: Number.isFinite(rect.left) ? rect.left : 0,
        top: Number.isFinite(rect.top) ? rect.top : 0,
        width: Number.isFinite(rect.width) && rect.width > 0 ? rect.width : 0,
        height: Number.isFinite(rect.height) && rect.height > 0 ? rect.height : 0,
    };
}
function finiteValues(values) {
    const out = [];
    for (const v of values) {
        if (typeof v === 'number' && Number.isFinite(v))
            out.push(v);
    }
    return out;
}
function roundClean(value) {
    if (!Number.isFinite(value) || value === 0)
        return 0;
    return Number(value.toPrecision(12));
}
function buildNiceLinearStep(rawStep) {
    if (!Number.isFinite(rawStep) || rawStep <= 0)
        return 1;
    const exp = Math.floor(Math.log10(rawStep));
    const base = 10 ** exp;
    if (!Number.isFinite(base) || base <= 0)
        return rawStep;
    for (const factor of NICE_FACTORS) {
        const candidate = roundClean(factor * base);
        if (candidate >= rawStep)
            return candidate;
    }
    return roundClean(10 * base);
}
/** Computes the exact median of finite values, or `null` when none are finite. */
export function computeMedian(values) {
    const sorted = finiteValues(values).sort((a, b) => a - b);
    const n = sorted.length;
    if (n === 0)
        return null;
    const mid = Math.floor(n / 2);
    if (n % 2 === 1)
        return sorted[mid] ?? null;
    const lo = sorted[mid - 1];
    const hi = sorted[mid];
    return (lo + hi) / 2;
}
function buildAxisScale(rawValues, rangeStart, rangeEnd, options, defaultIncludeMedian) {
    const mode = options.mode ?? 'linear';
    const values = finiteValues(rawValues);
    const spanPx = Math.abs(rangeEnd - rangeStart);
    const minTickGap = Number.isFinite(options.minTickGap) && options.minTickGap >= 0
        ? options.minTickGap
        : 40;
    const explicitRef = typeof options.reference === 'number' && Number.isFinite(options.reference)
        ? options.reference
        : null;
    const includeMedian = options.includeMedian ?? defaultIncludeMedian;
    const median = includeMedian ? computeMedian(values) : null;
    const reference = explicitRef ?? median;
    if (mode === 'linear') {
        const dataMin = values.length ? Math.min(...values) : 0;
        const dataMax = values.length ? Math.max(...values) : 0;
        const refVals = reference !== null ? [reference] : [];
        const combinedMin = Math.min(dataMin, ...refVals);
        const combinedMax = Math.max(dataMax, ...refVals);
        const hasExplicitMin = typeof options.min === 'number' && Number.isFinite(options.min);
        const hasExplicitMax = typeof options.max === 'number' && Number.isFinite(options.max);
        let min = hasExplicitMin
            ? options.min
            : (values.length === 0 || combinedMin >= 0 ? 0 : combinedMin);
        let max = hasExplicitMax
            ? options.max
            : Math.max(combinedMax, Number.isFinite(options.minSpanMax) ? options.minSpanMax : 0);
        if (hasExplicitMin && hasExplicitMax && min > max) {
            ;
            [min, max] = [max, min];
        }
        if (!hasExplicitMax && options.headroom !== undefined && Number.isFinite(options.headroom) && options.headroom > 1 && max > min) {
            max = min + (max - min) * options.headroom;
        }
        if (!(max > min)) {
            if (min === 0 && max === 0) {
                max = 1;
            }
            else if (hasExplicitMin && !hasExplicitMax) {
                max = min + Math.max(1, Math.abs(min) * 0.25);
            }
            else if (hasExplicitMax && !hasExplicitMin) {
                min = max - Math.max(1, Math.abs(max) * 0.25);
            }
            else {
                const pad = Math.max(1, Math.abs(min) * 0.25);
                if (!hasExplicitMin && min >= 0) {
                    min = 0;
                    max = Math.max(max, pad);
                }
                else {
                    min -= pad;
                    max += pad;
                }
            }
        }
        const domainSpan = max - min;
        const at = (value) => {
            if (typeof value !== 'number' || !Number.isFinite(value))
                return rangeStart;
            const t = (value - min) / domainSpan;
            const out = rangeStart + t * (rangeEnd - rangeStart);
            return Number.isFinite(out) ? out : rangeStart;
        };
        let ticks;
        if (options.ticks && options.ticks.length > 0) {
            ticks = filterTicksByGap(finiteValues(options.ticks).filter((t) => t >= min - domainSpan * 0.02 && t <= max + domainSpan * 0.02), at, minTickGap);
        }
        else {
            const targetCount = Math.max(2, Math.min(6, Math.floor(spanPx / Math.max(1, minTickGap)) || 2));
            const step = buildNiceLinearStep(domainSpan / targetCount);
            const firstTick = Math.ceil(min / step) * step;
            const rawTicks = [];
            for (let i = 0; i <= 20; i += 1) {
                const tick = roundClean(firstTick + i * step);
                if (tick > max + step * 1e-6)
                    break;
                if (tick >= min - step * 1e-6)
                    rawTicks.push(tick);
            }
            if (rawTicks.length === 0)
                rawTicks.push(roundClean(min), roundClean(max));
            ticks = filterTicksByGap(rawTicks, at, minTickGap);
        }
        return {
            mode,
            domain: [roundClean(min), roundClean(max)],
            ticks,
            at,
            reference,
            referenceCoord: reference !== null ? at(reference) : null,
        };
    }
    // 'log' and 'mean-log' modes use log1p compression anchored at 0 so zeros never yield -Infinity.
    const positiveValues = values.map((v) => Math.max(0, v));
    const dataMax = positiveValues.length ? Math.max(...positiveValues) : 0;
    const refPositive = reference !== null ? Math.max(0, reference) : 0;
    const floorMax = Number.isFinite(options.minSpanMax) ? Math.max(0, options.minSpanMax) : 0;
    const headroom = Number.isFinite(options.headroom) && options.headroom > 0
        ? options.headroom
        : 1.3;
    const explicitMax = typeof options.max === 'number' && Number.isFinite(options.max) && options.max > 0
        ? options.max
        : null;
    const baseMax = explicitMax ?? Math.max(dataMax, refPositive, floorMax) * headroom;
    const max = baseMax > 0 && Number.isFinite(baseMax) ? baseMax : 1;
    const explicitPivot = typeof options.pivot === 'number' && Number.isFinite(options.pivot) && options.pivot > 0
        ? options.pivot
        : null;
    const positiveMedian = computeMedian(positiveValues.filter((v) => v > 0));
    const pivot = explicitPivot ?? (mode === 'mean-log'
        ? (refPositive > 0 ? refPositive : (positiveMedian ?? max))
        : (refPositive > 0 ? refPositive / 3 : (positiveMedian ?? max / 5)));
    const safePivot = pivot > 0 && Number.isFinite(pivot) ? pivot : 1;
    const denom = Math.log1p(max / safePivot);
    const at = (value) => {
        if (typeof value !== 'number' || !Number.isFinite(value))
            return rangeStart;
        const clamped = Math.max(0, value);
        const t = denom > 0 ? Math.log1p(clamped / safePivot) / denom : 0;
        const out = rangeStart + t * (rangeEnd - rangeStart);
        return Number.isFinite(out) ? out : rangeStart;
    };
    let ticks;
    if (options.ticks && options.ticks.length > 0) {
        ticks = filterTicksByGap(finiteValues(options.ticks).filter((t) => t >= 0 && t <= max * 1.05), at, minTickGap);
    }
    else {
        const rawTicks = [0];
        const startExp = Math.floor(Math.log10(safePivot)) - 2;
        const endExp = Math.ceil(Math.log10(max));
        for (let exp = startExp; exp <= endExp; exp += 1) {
            const unit = 10 ** exp;
            if (!Number.isFinite(unit) || unit <= 0)
                continue;
            for (const factor of NICE_FACTORS) {
                const tick = roundClean(factor * unit);
                if (tick > 0 && tick <= max) {
                    rawTicks.push(tick);
                }
            }
        }
        ticks = filterTicksByGap(rawTicks, at, minTickGap);
    }
    return {
        mode,
        domain: [0, roundClean(max)],
        ticks,
        at,
        reference,
        referenceCoord: reference !== null ? at(reference) : null,
    };
}
function filterTicksByGap(sortedOrUnsorted, at, minGap) {
    const unique = [...new Set(sortedOrUnsorted.map(roundClean))].sort((a, b) => a - b);
    if (unique.length <= 1 || minGap <= 0)
        return unique;
    const out = [unique[0]];
    for (let i = 1; i < unique.length; i += 1) {
        const tick = unique[i];
        const prev = out[out.length - 1];
        if (Math.abs(at(tick) - at(prev)) >= minGap) {
            out.push(tick);
        }
    }
    return out;
}
/**
 * Builds X, Y, and bounded sqrt radius scales for bubble charts.
 * Cleanly handles empty, single-point, zero, equal-value, and non-finite inputs.
 */
export function buildBubbleScales(points, rect, options = {}) {
    const safeRect = sanitizeRect(rect);
    const includeMedian = options.includeMedian ?? false;
    const x = buildAxisScale(points.map((p) => p.x), safeRect.left, safeRect.left + safeRect.width, options.x ?? {}, includeMedian);
    const y = buildAxisScale(points.map((p) => p.y), safeRect.top + safeRect.height, safeRect.top, options.y ?? {}, includeMedian);
    const minRadius = Number.isFinite(options.minRadius) && options.minRadius >= 1
        ? options.minRadius
        : 5;
    const rawMaxRadius = Number.isFinite(options.maxRadius) ? options.maxRadius : 24;
    const maxRadius = Math.max(minRadius, rawMaxRadius);
    const positiveSizes = finiteValues(points.map((p) => p.size)).filter((v) => v > 0);
    const sizeFloor = Number.isFinite(options.maxValueFloor) && options.maxValueFloor > 0
        ? options.maxValueFloor
        : 0;
    const maxValue = Math.max(sizeFloor, positiveSizes.length ? Math.max(...positiveSizes) : 0);
    const radius = {
        minRadius,
        maxRadius,
        maxValue,
        at: (value) => {
            if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || maxValue <= 0) {
                return minRadius;
            }
            const ratio = clamp(value / maxValue, 0, 1);
            return clamp(minRadius + Math.sqrt(ratio) * (maxRadius - minRadius), minRadius, maxRadius);
        },
    };
    return {
        rect: safeRect,
        x,
        y,
        radius,
        xRef: x.reference,
        yRef: y.reference,
    };
}
/**
 * Builds log-scaled quadrant chart scales with optional threshold reference lines.
 */
export function buildQuadrantScales(points, rect, options = {}) {
    const xThreshold = options.xThreshold !== undefined
        ? (typeof options.xThreshold === 'number' && Number.isFinite(options.xThreshold) ? options.xThreshold : null)
        : (typeof options.x?.reference === 'number' && Number.isFinite(options.x.reference) ? options.x.reference : null);
    const yThreshold = options.yThreshold !== undefined
        ? (typeof options.yThreshold === 'number' && Number.isFinite(options.yThreshold) ? options.yThreshold : null)
        : (typeof options.y?.reference === 'number' && Number.isFinite(options.y.reference) ? options.y.reference : null);
    const xPivot = options.x?.pivot ?? (xThreshold !== null && xThreshold > 0 ? xThreshold / 3 : 3);
    const yPivot = options.y?.pivot ?? (yThreshold !== null && yThreshold > 0 ? yThreshold / 2 : 1.5);
    const scales = buildBubbleScales(points, rect, {
        ...options,
        x: {
            mode: 'log',
            headroom: 1.32,
            minSpanMax: xThreshold !== null ? Math.max(xThreshold, 1) : undefined,
            pivot: xPivot,
            reference: xThreshold,
            ...options.x,
        },
        y: {
            mode: 'log',
            headroom: 1.45,
            minSpanMax: yThreshold !== null ? Math.max(yThreshold, 1) : undefined,
            pivot: yPivot,
            reference: yThreshold,
            ...options.y,
        },
    });
    return {
        ...scales,
        xThreshold,
        yThreshold,
        xThresholdCoord: xThreshold !== null ? scales.x.at(xThreshold) : null,
        yThresholdCoord: yThreshold !== null ? scales.y.at(yThreshold) : null,
    };
}
function truncateLabel(label, maxChars) {
    const limit = Math.max(2, Math.floor(maxChars));
    return label.length > limit ? `${label.slice(0, limit - 1)}…` : label;
}
function estimateLabelWidth(text, fontSize) {
    const ratio = fontSize / 10.5;
    let width = 6 * ratio;
    for (const ch of text) {
        width += (ch.charCodeAt(0) > 127 ? 10.5 : 6.0) * ratio;
    }
    return width;
}
/**
 * Deterministic collision-avoidance label placer keeping labels inside plot bounds
 * without overlapping bubbles, reserved boxes, or other placed labels.
 */
export function placeBubbleLabels(nodes, rect, options = {}) {
    const safeRect = sanitizeRect(rect);
    const maxLabels = Number.isFinite(options.maxLabels) ? Math.max(0, Math.floor(options.maxLabels)) : 10;
    if (maxLabels === 0 || safeRect.width <= 0 || safeRect.height <= 0)
        return [];
    const maxChars = Number.isFinite(options.maxChars) ? options.maxChars : 22;
    const fontSize = Number.isFinite(options.fontSize) && options.fontSize > 0
        ? options.fontSize
        : 10.5;
    const pad = Number.isFinite(options.plotPadding) && options.plotPadding >= 0
        ? options.plotPadding
        : 3;
    const corners = options.corners ?? [0, 0, 0, 0];
    const cornerHeight = Number.isFinite(options.cornerHeight) && options.cornerHeight >= 0
        ? options.cornerHeight
        : 22;
    const validNodes = nodes.filter((node) => Number.isFinite(node.cx) && Number.isFinite(node.cy) && Number.isFinite(node.r) && node.r >= 0);
    if (validNodes.length === 0)
        return [];
    const targets = [...validNodes].sort((a, b) => {
        const empDiff = Number(Boolean(b.emphasized)) - Number(Boolean(a.emphasized));
        if (empDiff !== 0)
            return empDiff;
        const toneDiff = TONE_RANK[b.tone ?? 'neutral'] - TONE_RANK[a.tone ?? 'neutral'];
        if (toneDiff !== 0)
            return toneDiff;
        const priDiff = (b.priority ?? 0) - (a.priority ?? 0);
        if (priDiff !== 0)
            return priDiff;
        const weightDiff = (b.weight ?? 0) - (a.weight ?? 0);
        if (weightDiff !== 0)
            return weightDiff;
        return a.key.localeCompare(b.key);
    });
    const { left: L, top: T, width: W, height: H } = safeRect;
    const occupied = [];
    if (corners[0] > 0)
        occupied.push({ x1: L + W - corners[0], y1: T, x2: L + W, y2: T + cornerHeight });
    if (corners[1] > 0)
        occupied.push({ x1: L, y1: T, x2: L + corners[1], y2: T + cornerHeight });
    if (corners[2] > 0)
        occupied.push({ x1: L, y1: T + H - cornerHeight, x2: L + corners[2], y2: T + H });
    if (corners[3] > 0)
        occupied.push({ x1: L + W - corners[3], y1: T + H - cornerHeight, x2: L + W, y2: T + H });
    if (options.reservedBoxes) {
        for (const box of options.reservedBoxes) {
            if (Number.isFinite(box.x1) && Number.isFinite(box.y1) && Number.isFinite(box.x2) && Number.isFinite(box.y2)) {
                occupied.push(box);
            }
        }
    }
    const labelHeight = Math.max(12, Math.round(fontSize * 1.24));
    const collides = (box, self) => {
        if (box.x1 < L + pad || box.x2 > L + W - pad || box.y1 < T + pad || box.y2 > T + H - pad) {
            return true;
        }
        for (const p of occupied) {
            if (!(box.x2 < p.x1 - 3 || box.x1 > p.x2 + 3 || box.y2 < p.y1 - 2 || box.y1 > p.y2 + 2)) {
                return true;
            }
        }
        for (const bn of validNodes) {
            const clearance = bn === self ? bn.r + 1 : bn.r + 2;
            const nearX = Math.max(box.x1, Math.min(bn.cx, box.x2));
            const nearY = Math.max(box.y1, Math.min(bn.cy, box.y2));
            const dx = bn.cx - nearX;
            const dy = bn.cy - nearY;
            if (dx * dx + dy * dy < clearance * clearance)
                return true;
        }
        return false;
    };
    const placed = [];
    for (const item of targets) {
        if (placed.length >= maxLabels)
            break;
        const text = truncateLabel(item.label, maxChars);
        if (!text)
            continue;
        const tw = estimateLabelWidth(text, fontSize);
        const gap = item.r + 5;
        const candidates = [
            { x: item.cx + gap, y: item.cy + 3.5, anchor: 'start', bx: item.cx + gap, by: item.cy - 8 },
            { x: item.cx - gap, y: item.cy + 3.5, anchor: 'end', bx: item.cx - gap - tw, by: item.cy - 8 },
            { x: item.cx, y: item.cy - gap - 3, anchor: 'middle', bx: item.cx - tw / 2, by: item.cy - gap - 14 },
            { x: item.cx, y: item.cy + gap + 11, anchor: 'middle', bx: item.cx - tw / 2, by: item.cy + gap },
            { x: item.cx + gap + 6, y: item.cy - gap * 0.65, anchor: 'start', bx: item.cx + gap + 6, by: item.cy - gap * 0.65 - 11 },
            { x: item.cx - gap - 6, y: item.cy - gap * 0.65, anchor: 'end', bx: item.cx - gap - 6 - tw, by: item.cy - gap * 0.65 - 11 },
            { x: item.cx + gap + 6, y: item.cy + gap * 0.75 + 6, anchor: 'start', bx: item.cx + gap + 6, by: item.cy + gap * 0.75 - 5 },
            { x: item.cx - gap - 6, y: item.cy + gap * 0.75 + 6, anchor: 'end', bx: item.cx - gap - 6 - tw, by: item.cy + gap * 0.75 - 5 },
        ];
        for (const cand of candidates) {
            const box = { x1: cand.bx, y1: cand.by, x2: cand.bx + tw, y2: cand.by + labelHeight };
            if (!collides(box, item)) {
                occupied.push(box);
                placed.push({
                    key: item.key,
                    text,
                    x: cand.x,
                    y: cand.y,
                    anchor: cand.anchor,
                    box,
                    emphasized: Boolean(item.emphasized),
                    tone: item.tone ?? 'neutral',
                });
                break;
            }
        }
    }
    return placed;
}
/**
 * Quadrant-tuned wrapper around `placeBubbleLabels` reserving default corner label widths.
 */
export function placeQuadrantLabels(nodes, rect, options = {}) {
    return placeBubbleLabels(nodes, rect, {
        maxLabels: 10,
        cornerHeight: 22,
        corners: [122, 68, 62, 82],
        ...options,
    });
}
/**
 * Creates a normalized bubble focus & filter state.
 * Bubble inspection (`focusedKey`) is strictly decoupled from page filtering (`filter`).
 */
export function createBubbleFocusState(initial) {
    const focusedKey = initial?.focusedKey ?? null;
    const filterKey = initial?.filterKey ?? null;
    const filterMode = filterKey === null
        ? null
        : (initial?.filterMode ?? 'include');
    return {
        focusedKey,
        filter: {
            key: filterKey,
            mode: filterMode,
        },
    };
}
/**
 * Toggles detail inspection for `key` while strictly leaving `state.filter` untouched.
 * Clicking a bubble must never trigger filtering directly.
 */
export function toggleBubbleFocus(state, key) {
    return {
        focusedKey: state.focusedKey === key ? null : key,
        filter: state.filter,
    };
}
/** Clears active detail inspection while leaving `state.filter` untouched. */
export function clearBubbleFocus(state) {
    if (state.focusedKey === null)
        return state;
    return {
        focusedKey: null,
        filter: state.filter,
    };
}
/** Clears `focusedKey` if it disappeared from a non-empty dataset without touching `state.filter`. */
export function reconcileBubbleFocus(state, availableKeys) {
    if (state.focusedKey === null || availableKeys.length === 0)
        return state;
    if (availableKeys.includes(state.focusedKey))
        return state;
    return {
        focusedKey: null,
        filter: state.filter,
    };
}
/**
 * Applies an explicit `include` / `exclude` / `clear` filter action.
 * Separate from bubble focus toggling so inspection never mutates filters accidentally.
 */
export function applyBubbleFilterAction(state, action, key) {
    if (action === 'clear') {
        return {
            focusedKey: state.focusedKey,
            filter: { key: null, mode: null },
        };
    }
    const target = key !== undefined ? key : state.focusedKey;
    if (!target)
        return state;
    return {
        focusedKey: state.focusedKey,
        filter: { key: target, mode: action },
    };
}
/** Returns explicit descriptors for the three separate filter action buttons. */
export function getBubbleFilterActions(filter, targetKey, labels) {
    const hasTarget = typeof targetKey === 'string' && targetKey.length > 0;
    const hasFilter = filter.key !== null && filter.mode !== null;
    return [
        {
            action: 'include',
            label: labels?.include ?? '仅看',
            active: hasTarget && filter.key === targetKey && filter.mode === 'include',
            disabled: !hasTarget,
        },
        {
            action: 'exclude',
            label: labels?.exclude ?? '排除',
            active: hasTarget && filter.key === targetKey && filter.mode === 'exclude',
            disabled: !hasTarget,
        },
        {
            action: 'clear',
            label: labels?.clear ?? '恢复',
            active: false,
            disabled: !hasFilter,
        },
    ];
}
/** Returns the cyclic next action (`include` -> `exclude` -> `clear`) for a target bubble. */
export function getNextBubbleFilterAction(filter, targetKey, labels) {
    if (!targetKey || filter.key !== targetKey || filter.mode === null) {
        return { action: 'include', label: labels?.include ?? '仅看' };
    }
    if (filter.mode === 'include') {
        return { action: 'exclude', label: labels?.exclude ?? '排除' };
    }
    return { action: 'clear', label: labels?.clear ?? '恢复' };
}
/**
 * Computes bubble visual emphasis/dimming while keeping every bubble visible (`isVisible: true`)
 * even when a single item is included or excluded.
 */
export function getBubbleVisualState(state, key) {
    const isFocused = state.focusedKey === key;
    const hasFilter = state.filter.key !== null && state.filter.mode !== null;
    const isFiltered = hasFilter && state.filter.key === key;
    const isIncluded = isFiltered && state.filter.mode === 'include';
    const isExcluded = isFiltered && state.filter.mode === 'exclude';
    const isDimmed = hasFilter && !isFocused && (state.filter.mode === 'exclude' ? isFiltered : !isFiltered);
    return {
        isFocused,
        isFiltered,
        isIncluded,
        isExcluded,
        isDimmed,
        isVisible: true,
        strokeDashed: isExcluded,
    };
}
