import { formatBusinessDateTime, type DateInput } from '../businessTime.js';
export type TrendBucketGranularity = 'minute' | 'hour' | 'day';
export type TrendBucketRangePreset = '1h' | '24h' | 'today' | 'yesterday' | '7d' | '30d' | 'this-month' | 'last-month' | 'this_month' | 'last_month' | 'custom';
export interface TrendBucketItem {
    key: string;
    label: string;
    startMs: number;
    future: boolean;
    weekend: boolean;
}
export interface ComputeTrendBucketsOptions {
    range?: TrendBucketRangePreset;
    now?: DateInput;
    start?: DateInput;
    end?: DateInput;
    granularity?: TrendBucketGranularity;
    completePeriod?: boolean;
}
export interface TrendBucketsResult {
    granularity: TrendBucketGranularity;
    keys: string[];
    future: boolean[];
    buckets: TrendBucketItem[];
}
export type TrendComparisonMode = 'previous-period' | 'previous-week' | 'previous-month' | 'yesterday' | 'last_week' | 'last_month';
export interface TrendSeriesPointInput {
    timestamp?: DateInput;
    key?: string;
    value: number | null | undefined;
}
export interface ComputeComparisonSeriesOptions {
    currentKeys: readonly string[];
    previousPoints: readonly TrendSeriesPointInput[];
    granularity: TrendBucketGranularity;
    mode?: TrendComparisonMode;
    shiftMs?: number;
    aggregate?: 'sum' | 'avg' | 'last';
}
export interface ComparisonSeriesResult {
    mode: TrendComparisonMode;
    granularity: TrendBucketGranularity;
    values: Array<number | null>;
    matchedCount: number;
    byKey: Record<string, number | null>;
}
export interface ComparisonLineMeta {
    label: string;
    color: string;
    opacity: number;
    dash: string;
}
/**
 * Formats an instant as a UTC+8 bucket key:
 * `day` -> `YYYY-MM-DD`, `hour` -> `YYYY-MM-DD HH:00`, `minute` -> `YYYY-MM-DD HH:mm`.
 */
export declare function getTrendBucketKey(value: DateInput, granularity: TrendBucketGranularity): string;
/** Formats a bucket key as a compact axis label (`MM/DD` for day, `HH:mm` for hour/minute). */
export declare function formatTrendBucketLabel(key: string, granularity: TrendBucketGranularity): string;
/** Returns the Chinese weekday name for a bucket key starting with `YYYY-MM-DD`. */
export declare function getTrendBucketWeekday(key: string): string;
/** Returns `true` only for `YYYY-MM-DD` day keys falling on Saturday or Sunday. */
export declare function isWeekendTrendBucket(key: string): boolean;
/** Returns the UTC epoch milliseconds at the start of a UTC+8 bucket key. */
export declare function getTrendBucketStartMs(key: string, granularity: TrendBucketGranularity): number;
/**
 * Generates contiguous UTC+8 trend buckets for presets or explicit bounds.
 * Completely independent of the host/browser local timezone.
 */
export declare function computeTrendBuckets(options: ComputeTrendBucketsOptions): TrendBucketsResult;
/** Shifts a previous-period instant forward onto its corresponding current-period UTC+8 bucket key. */
export declare function shiftToCurrentBucketKey(previous: DateInput, mode: TrendComparisonMode, granularity: TrendBucketGranularity, shiftMs?: number): string;
/** Returns neutral comparison overlay line metadata (label, color, opacity, dash). */
export declare function getComparisonLineMeta(mode: TrendComparisonMode, preset?: string): ComparisonLineMeta;
/**
 * Aligns previous-period data points onto `currentKeys` for period-over-period comparison charts.
 * Preserves UTC+8 alignment including month-end clamping (e.g. Aug 31 -> Sep 30).
 */
export declare function computeComparisonSeries(options: ComputeComparisonSeriesOptions): ComparisonSeriesResult;
export { formatBusinessDateTime };
