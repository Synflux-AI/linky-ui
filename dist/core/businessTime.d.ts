export declare const BUSINESS_TIME_ZONE = "Asia/Shanghai";
export declare const BUSINESS_UTC_OFFSET = "+08:00";
export declare const BUSINESS_UTC_OFFSET_MINUTES = 480;
export declare const RANGE_NOW_ALIGN_MS = 15000;
export type DateInput = Date | number | string;
export interface BusinessDateParts {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
}
export interface FormatBusinessDateTimeOptions {
    withSeconds?: boolean;
    separator?: ' ' | 'T';
}
export type PresetRange = '1h' | '24h' | 'today' | 'yesterday' | '7d' | '30d' | 'thisMonth' | 'lastMonth';
export interface PresetRangeResult {
    startMs: number;
    endMs: number;
    startIso: string;
    endIso: string;
}
export type CustomRangeValidationReason = 'invalid' | 'future' | 'order' | 'exceedsMaxDays';
export interface ValidateCustomRangeOptions {
    maxDays?: number;
    nowMs?: number;
}
export interface CustomRangeValidation {
    valid: boolean;
    reason?: CustomRangeValidationReason;
    message: string;
    durationMs: number;
    durationLabel: string;
}
/**
 * Parses a date or datetime string. Inputs without an explicit timezone offset
 * are interpreted in Asia/Shanghai (+08:00), and overflowing calendar dates are rejected.
 */
export declare function parseBusinessDateTime(input: string): Date;
/** Extracts calendar and clock components in Asia/Shanghai (+08:00). */
export declare function getBusinessDateParts(value: DateInput): BusinessDateParts | null;
/** Formats an instant as YYYY-MM-DD in Asia/Shanghai (+08:00). */
export declare function formatBusinessDate(value: DateInput): string;
/** Formats an instant as YYYY-MM-DD HH:mm (optionally with seconds or 'T' separator). */
export declare function formatBusinessDateTime(value: DateInput, options?: boolean | FormatBusinessDateTimeOptions): string;
/** True when the runtime's local UTC offset matches Asia/Shanghai (+08:00). */
export declare function getBrowserIsBusinessTz(date?: Date): boolean;
/** Shifts a YYYY-MM-DD business date key by a signed number of calendar days. */
export declare function addBusinessDays(dateKey: string, days: number): string;
/** Computes a preset window aligned down to 15-second boundaries for cache-friendly queries. */
export declare function resolvePresetRange(preset: PresetRange, nowMs?: number): PresetRangeResult;
/**
 * Formats clock input as the user types, automatically inserting colons so
 * numeric mobile keypads without a colon key can enter `103000` as `10:30:00`.
 */
export declare function typeClockInput(raw: string, withSeconds?: boolean): string;
/** Validates a custom time range against future bounds and an optional maxDays limit. */
export declare function validateCustomRange(startMs: number, endMs: number, options?: ValidateCustomRangeOptions): CustomRangeValidation;
