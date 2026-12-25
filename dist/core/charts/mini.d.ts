export type AvailabilityLevel = 'up' | 'high' | 'degraded' | 'down' | 'na';
export declare const AVAILABILITY_COLORS: Record<AvailabilityLevel, string>;
export interface AvailabilityThresholds {
    up?: number;
    high?: number;
    degraded?: number;
}
export interface AvailabilityBucketInput {
    key?: string | number;
    label?: string;
    ok?: number | null;
    total?: number | null;
    rate?: number | null;
    pending?: boolean;
    future?: boolean;
}
export interface AvailabilityLayoutOptions {
    width?: number;
    height?: number;
    gap?: number;
    radius?: number;
    pendingFrom?: number;
    thresholds?: AvailabilityThresholds;
    colors?: Partial<Record<AvailabilityLevel, string>>;
}
export interface AvailabilitySegmentLayout {
    index: number;
    key: string | number;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    ok: number | null;
    total: number | null;
    ratio: number | null;
    rate: number | null;
    level: AvailabilityLevel;
    color: string;
    fillOpacity: number;
    stroke: string;
    strokeStyle: 'solid' | 'dashed';
    pending: boolean;
    future: boolean;
}
export interface AvailabilitySummary {
    ok: number | null;
    total: number | null;
    hasCounts: boolean;
    ratio: number | null;
    rate: number | null;
    level: AvailabilityLevel;
    validBuckets: number;
    bucketCount: number;
}
export interface AvailabilityLayout {
    width: number;
    height: number;
    gap: number;
    segments: AvailabilitySegmentLayout[];
    summary: AvailabilitySummary;
}
/** Classifies a 0–100 availability percentage into four flat status tiers. */
export declare function classifyAvailability(rate: number | null | undefined, thresholds?: AvailabilityThresholds): AvailabilityLevel;
/**
 * Computes availability bar segments and aggregate summary while preserving
 * explicit `ok` / `total` numerator and denominator counts.
 */
export declare function computeAvailabilityLayout(items: readonly (AvailabilityBucketInput | number | null)[], options?: AvailabilityLayoutOptions): AvailabilityLayout;
export declare const WATERFALL_PALETTE: readonly ['var(--lk-primary-600, #475569)', '#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];
export interface WaterfallSegmentInput {
    key: string;
    label: string;
    durationMs?: number | null;
    startMs?: number | null;
    color?: string;
}
export interface WaterfallMarkerInput {
    key: string;
    label: string;
    offsetMs?: number | null;
    /** Optional segment key whose `startMs` is the marker zero point (e.g. TTFT relative to upstream). */
    relativeTo?: string;
    color?: string;
    notApplicable?: boolean;
    note?: string;
}
export interface WaterfallLayoutOptions {
    minWidthPct?: number;
}
export interface WaterfallSegmentLayout {
    key: string;
    label: string;
    color: string;
    durationMs: number | null;
    startMs: number;
    offsetPct: number;
    widthPct: number;
    present: boolean;
}
export interface WaterfallMarkerLayout {
    key: string;
    label: string;
    color: string;
    offsetMs: number | null;
    absoluteMs: number | null;
    leadStartMs: number;
    leadOffsetPct: number;
    leadWidthPct: number;
    markerPct: number | null;
    notApplicable: boolean;
    note?: string;
}
export interface WaterfallAxisTick {
    position: number;
    valueMs: number;
}
export interface WaterfallLayout {
    segments: WaterfallSegmentLayout[];
    markers: WaterfallMarkerLayout[];
    totalMs: number;
    scaleEndMs: number;
    hasPhaseData: boolean;
    hasData: boolean;
    ticks: WaterfallAxisTick[];
}
/**
 * Computes sequential (or explicitly offset) latency waterfall segment percentages,
 * marker positions (such as TTFT), and adaptive axis ticks.
 */
export declare function computeWaterfallLayout(segments: readonly WaterfallSegmentInput[], options?: WaterfallLayoutOptions & {
    markers?: readonly WaterfallMarkerInput[];
}): WaterfallLayout;
export type TimelineTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'alert' | 'err';
export interface TimelineSegmentInput {
    key?: string | number;
    label?: string;
    start?: number | null;
    end?: number | null;
    value?: number | null;
    tone?: TimelineTone;
    color?: string;
    opacity?: number;
    borderColor?: string;
    borderStyle?: 'solid' | 'dashed';
}
export interface TimelineLayoutOptions {
    width?: number;
    height?: number;
    gap?: number;
    radius?: number;
    maxValue?: number;
    minSegmentHeight?: number;
    minSegmentWidth?: number;
    domainStart?: number;
    domainEnd?: number;
}
export interface TimelineSegmentLayout {
    index: number;
    key: string | number;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    color: string;
    opacity: number;
    borderColor: string;
    borderStyle: 'solid' | 'dashed';
    tone: TimelineTone;
    value: number | null;
    start: number | null;
    end: number | null;
}
export interface TimelineLayout {
    mode: 'equal' | 'time';
    width: number;
    height: number;
    segments: TimelineSegmentLayout[];
}
/**
 * Computes geometry for a compact event/status timeline strip.
 * Uses proportional time positioning when finite start/end bounds exist, otherwise equal-width slots.
 */
export declare function computeTimelineLayout(items: readonly TimelineSegmentInput[], options?: TimelineLayoutOptions): TimelineLayout;
export interface SparklinePoint {
    index: number;
    x: number;
    y: number;
    value: number;
}
export interface SparklineOptions {
    width?: number;
    height?: number;
    padding?: number;
    min?: number;
    max?: number;
    nullMode?: 'break' | 'skip';
}
export interface SparklinePathResult {
    width: number;
    height: number;
    linePath: string;
    areaPath: string;
    pointsAttr: string;
    points: SparklinePoint[];
    isolatedPoints: SparklinePoint[];
    min: number | null;
    max: number | null;
    isEmpty: boolean;
    isSingle: boolean;
    isFlat: boolean;
}
/**
 * Computes SVG polyline, path, and closed area path strings for a compact sparkline.
 * Safely handles empty, single-point, flat, and non-finite inputs.
 */
export declare function computeSparklinePath(values: readonly (number | null | undefined)[], options?: SparklineOptions): SparklinePathResult;
