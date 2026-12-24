export declare const WEEKDAY_LABELS: readonly ['一', '二', '三', '四', '五', '六', '日'];
export interface CalendarCell {
    date: string;
    day: number;
    inMonth: boolean;
    isToday: boolean;
    disabled: boolean;
    isStart: boolean;
    isEnd: boolean;
    inRange: boolean;
}
export interface MonthGridOptions {
    today?: string;
    minDate?: string;
    maxDate?: string;
    rangeStart?: string;
    rangeEnd?: string;
}
export interface DateRangeValue {
    start: string;
    end: string;
}
export type RangeSlot = 'start' | 'end';
export interface PickRangeResult extends DateRangeValue {
    nextSlot: RangeSlot;
    swapped: boolean;
}
/**
 * Builds a Monday-first 6x7 (42-cell) calendar grid for the given year and 1-based month.
 */
export declare function buildMonthGrid(year: number, month: number, options?: MonthGridOptions): CalendarCell[];
/**
 * Pure two-click range picker transition. Updates only the YYYY-MM-DD prefix so
 * attached time suffixes remain untouched, and swaps dates when the second click
 * falls earlier than the start date.
 */
export declare function pickRangeDate(current: DateRangeValue, clickedDate: string, activeSlot: RangeSlot): PickRangeResult;
