export interface SelectOptionLike {
    label: string;
    value: string;
    keywords?: string;
    disabled?: boolean;
}
export type SelectActiveDirection = 'next' | 'prev' | 'first' | 'last';
export interface RectLike {
    top: number;
    left: number;
    width: number;
    height: number;
    bottom?: number;
    right?: number;
}
export interface SizeLike {
    width: number;
    height: number;
}
export interface MultiSelectSummaryOptions {
    placeholder?: string;
    summaryPrefix?: string;
    summaryOverride?: string;
}
export interface SelectPanelPositionOptions {
    maxHeight?: number;
    minWidth?: number;
    maxWidth?: number;
    edge?: number;
    gap?: number;
    estimatedHeight?: number;
}
export type SelectPanelPlacement = 'below' | 'above';
export interface SelectPanelPosition {
    left: number;
    top: number;
    width: number;
    maxHeight: number;
    placement: SelectPanelPlacement;
}
/**
 * Filters select options by case-insensitive substring match on `label` or `keywords`.
 * Empty or whitespace-only queries return a shallow copy of the input list unchanged.
 */
export declare function filterSelectOptions<T extends SelectOptionLike>(options: readonly T[], query: string): T[];
/**
 * Moves the active option index while skipping `disabled` options and wrapping around.
 * Returns `-1` when the list is empty or every option is disabled.
 */
export declare function moveActiveOptionIndex(options: readonly Pick<SelectOptionLike, 'disabled'>[], currentIndex: number, direction: SelectActiveDirection): number;
/** Toggles a single value in a multi-select value list without mutating the input. */
export declare function toggleMultiSelectValue(selected: readonly string[], value: string): string[];
/**
 * Selects all non-disabled option values while preserving any existing values in order without duplicates.
 */
export declare function selectAllOptionValues(options: readonly SelectOptionLike[], current?: readonly string[]): string[];
/**
 * Inverts ONLY the visible non-disabled options passed in `options`.
 * Already-selected values that are absent from `options` (e.g. hidden by a search filter)
 * or marked `disabled` in `options` are preserved untouched.
 */
export declare function invertOptionValues(options: readonly SelectOptionLike[], current: readonly string[]): string[];
/** Formats the trigger summary text for a multi-select control. */
export declare function formatMultiSelectSummary(selectedOptions: readonly Pick<SelectOptionLike, 'label'>[], options?: MultiSelectSummaryOptions): string;
/**
 * Computes clamped floating panel coordinates for a select trigger.
 * Keeps panel width >= trigger width (capped by `maxWidth` and clamped to viewport),
 * flips above/below based on available vertical space, and clamps `maxHeight` within the visible side.
 */
export declare function computeSelectPanelPosition(triggerRect: RectLike, viewport: SizeLike, options?: SelectPanelPositionOptions): SelectPanelPosition;
