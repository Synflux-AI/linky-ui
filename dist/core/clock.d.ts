import { type DateInput } from './businessTime.js';
export declare const DEFAULT_RELATIVE_CLOCK_INTERVAL_MS = 30000;
export type ClockListener = (nowMs: number) => void;
export interface SharedClockOptions {
    intervalMs?: number;
    now?: () => number;
    setInterval?: (fn: () => void, ms: number) => unknown;
    clearInterval?: (handle: unknown) => void;
}
export interface SharedClock {
    getNow(): number;
    subscribe(listener: ClockListener): () => void;
    subscriberCount(): number;
    tick(): void;
}
export interface LocalDateParts {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    offsetMinutes: number;
}
export type TimeDisplayMode = 'datetime' | 'date' | 'relative';
export interface TimeDisplayModelOptions {
    mode?: TimeDisplayMode;
    seconds?: boolean;
    nowMs?: number;
    empty?: string;
    showZoneLabel?: boolean;
    businessOffsetMinutes?: number;
    formatRelativeFn?: (iso: string, nowMs: number) => string;
    localPartsFn?: (date: Date) => LocalDateParts;
}
export interface TimeDisplayModel {
    valid: boolean;
    text: string;
    absoluteText: string;
    dateText: string;
    relativeText: string;
    localDetailText: string;
    businessDetailText: string;
    isoText: string;
    isBusinessZone: boolean;
    showZoneHelp: boolean;
    zoneLabel: string;
    localOffsetMinutes: number | null;
}
/**
 * Creates a reference-counted shared clock timer.
 * Starts a single interval when the first subscriber joins and clears it when the last unsubscribes.
 */
export declare function createSharedClock(options?: SharedClockOptions): SharedClock;
/** Subscribes to the shared 30-second relative clock singleton (SSR-safe; no timer starts until subscribed). */
export declare function subscribeRelativeClock(listener: ClockListener): () => void;
/** Returns the current epoch milliseconds from the shared relative clock singleton. */
export declare function getRelativeClockNow(): number;
/**
 * Formats an instant into a dual-timezone display model anchored to UTC+8 (or a custom business offset).
 * Inject `localPartsFn` and `nowMs` for deterministic cross-timezone unit tests.
 */
export declare function formatTimeDisplayModel(value: DateInput | null | undefined, options?: TimeDisplayModelOptions): TimeDisplayModel;
