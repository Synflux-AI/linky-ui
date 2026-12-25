import { type DateInput } from './businessTime.js';
import { type DateRangeValue } from './calendar.js';
export type TimeRangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'this-month' | 'last-month' | 'custom';
export type NamedTimeRangePreset = Exclude<TimeRangePreset, 'custom'>;
export declare const TIME_RANGE_PRESET_LABELS: Record<TimeRangePreset, string>;
export interface TimeRangePresetOption {
    value: TimeRangePreset;
    label: string;
}
export interface ResolveTimeRangeOptions {
    nowMs?: number;
    custom?: DateRangeValue;
}
export interface ResolvedDateRange {
    preset: TimeRangePreset;
    startDate: string;
    endDate: string;
    startMs: number;
    endMs: number;
    startIso: string;
    endIso: string;
    days: number;
}
export type DateRangeValidationReason = 'invalid' | 'order' | 'future' | 'minDate' | 'exceedsMaxDays';
export interface ValidateDateRangeOptions {
    maxDays?: number;
    minDate?: string;
    maxDate?: string;
    allowFuture?: boolean;
    nowMs?: number;
}
export interface DateRangeValidation {
    valid: boolean;
    reason?: DateRangeValidationReason;
    message: string;
    days: number;
    startDate: string;
    endDate: string;
}
export interface ClampDateRangeOptions extends ValidateDateRangeOptions {
    anchor?: 'start' | 'end';
}
export type ComparisonPeriodMode = 'previous-period' | 'previous-week' | 'previous-month';
export interface ComparisonPeriodResult {
    mode: ComparisonPeriodMode;
    startDate: string;
    endDate: string;
    startMs: number;
    endMs: number;
    startIso: string;
    endIso: string;
    days: number;
}
export interface ParseLinkedTimeRangeOptions {
    maxDays?: number;
    allowed?: readonly TimeRangePreset[];
    nowMs?: number;
}
/** Returns labeled preset options in the requested order. */
export declare function getTimeRangePresetOptions(presets?: readonly TimeRangePreset[]): TimeRangePresetOption[];
/** Shifts a timestamp by calendar months in Asia/Shanghai (+08:00), clamping month-end days. */
export declare function addBusinessMonths(value: DateInput, months: number): Date;
/** Counts inclusive UTC+8 calendar days between two YYYY-MM-DD keys (0 if invalid or inverted). */
export declare function countDateRangeDays(startDate: string, endDate: string): number;
/** Resolves a named or custom time range preset into UTC+8 date keys and UTC epoch bounds. */
export declare function resolveTimeRange(preset: TimeRangePreset, options?: ResolveTimeRangeOptions): ResolvedDateRange;
/** Validates a date or datetime range in Asia/Shanghai (+08:00). */
export declare function validateDateRange(range: DateRangeValue, options?: ValidateDateRangeOptions): DateRangeValidation;
/** Orders, clamps to bounds, and trims a date range to `maxDays` while keeping time suffixes. */
export declare function clampDateRange(range: DateRangeValue, options?: ClampDateRangeOptions): DateRangeValue;
/** Computes the comparison window for a date range (previous period, week, or month). */
export declare function computeComparisonPeriod(current: DateRangeValue | Pick<ResolvedDateRange, 'startDate' | 'endDate' | 'startMs' | 'endMs'>, mode?: ComparisonPeriodMode): ComparisonPeriodResult;
/** Parses `start`/`end` or `range` URL query parameters into a safe time range preset. */
export declare function parseLinkedTimeRange(query: Record<string, unknown>, fallback: TimeRangePreset, options?: ParseLinkedTimeRangeOptions): {
    preset: TimeRangePreset;
    custom?: DateRangeValue;
};
