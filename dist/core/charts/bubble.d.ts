export interface ChartPlotRect {
    left: number;
    top: number;
    width: number;
    height: number;
}
export type BubbleScaleMode = 'linear' | 'log' | 'mean-log';
export interface BubbleAxisScaleOptions {
    mode?: BubbleScaleMode;
    min?: number;
    max?: number;
    minSpanMax?: number;
    headroom?: number;
    pivot?: number;
    reference?: number | null;
    includeMedian?: boolean;
    ticks?: readonly number[];
    minTickGap?: number;
}
export interface BubblePointInput {
    x: number | null | undefined;
    y: number | null | undefined;
    size?: number | null | undefined;
}
export interface BubbleAxisScale {
    mode: BubbleScaleMode;
    domain: readonly [number, number];
    ticks: number[];
    at: (value: number | null | undefined) => number;
    reference: number | null;
    referenceCoord: number | null;
}
export interface BubbleRadiusScale {
    minRadius: number;
    maxRadius: number;
    maxValue: number;
    at: (value: number | null | undefined) => number;
}
export interface BubbleScalesOptions {
    x?: BubbleAxisScaleOptions;
    y?: BubbleAxisScaleOptions;
    minRadius?: number;
    maxRadius?: number;
    maxValueFloor?: number;
    includeMedian?: boolean;
}
export interface BubbleScalesResult {
    rect: ChartPlotRect;
    x: BubbleAxisScale;
    y: BubbleAxisScale;
    radius: BubbleRadiusScale;
    xRef: number | null;
    yRef: number | null;
}
export interface QuadrantScalesOptions extends BubbleScalesOptions {
    xThreshold?: number | null;
    yThreshold?: number | null;
}
export interface QuadrantScalesResult extends BubbleScalesResult {
    xThreshold: number | null;
    yThreshold: number | null;
    xThresholdCoord: number | null;
    yThresholdCoord: number | null;
}
export type BubbleTone = 'neutral' | 'warn' | 'danger';
export interface BubbleLabelNode {
    key: string;
    label: string;
    cx: number;
    cy: number;
    r: number;
    weight?: number;
    priority?: number;
    tone?: BubbleTone;
    emphasized?: boolean;
}
export interface ReservedBox {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}
export interface PlaceBubbleLabelsOptions {
    maxLabels?: number;
    maxChars?: number;
    fontSize?: number;
    plotPadding?: number;
    /** Reserved corner label widths: [top-right, top-left, bottom-left, bottom-right]. */
    corners?: readonly [number, number, number, number];
    cornerHeight?: number;
    reservedBoxes?: readonly ReservedBox[];
}
export interface PlacedBubbleLabel {
    key: string;
    text: string;
    x: number;
    y: number;
    anchor: 'start' | 'middle' | 'end';
    box: ReservedBox;
    emphasized: boolean;
    tone: BubbleTone;
}
export type BubbleFilterMode = 'include' | 'exclude';
export type BubbleFilterActionKind = 'include' | 'exclude' | 'clear';
export interface BubbleFilterState {
    key: string | null;
    mode: BubbleFilterMode | null;
}
export interface BubbleFocusState {
    focusedKey: string | null;
    filter: BubbleFilterState;
}
export interface BubbleFilterActionDescriptor {
    action: BubbleFilterActionKind;
    label: string;
    active: boolean;
    disabled: boolean;
}
export interface BubbleVisualState {
    isFocused: boolean;
    isFiltered: boolean;
    isIncluded: boolean;
    isExcluded: boolean;
    isDimmed: boolean;
    isVisible: true;
    strokeDashed: boolean;
}
/** Computes the exact median of finite values, or `null` when none are finite. */
export declare function computeMedian(values: readonly (number | null | undefined)[]): number | null;
/**
 * Builds X, Y, and bounded sqrt radius scales for bubble charts.
 * Cleanly handles empty, single-point, zero, equal-value, and non-finite inputs.
 */
export declare function buildBubbleScales(points: readonly BubblePointInput[], rect: ChartPlotRect, options?: BubbleScalesOptions): BubbleScalesResult;
/**
 * Builds log-scaled quadrant chart scales with optional threshold reference lines.
 */
export declare function buildQuadrantScales(points: readonly BubblePointInput[], rect: ChartPlotRect, options?: QuadrantScalesOptions): QuadrantScalesResult;
/**
 * Deterministic collision-avoidance label placer keeping labels inside plot bounds
 * without overlapping bubbles, reserved boxes, or other placed labels.
 */
export declare function placeBubbleLabels(nodes: readonly BubbleLabelNode[], rect: ChartPlotRect, options?: PlaceBubbleLabelsOptions): PlacedBubbleLabel[];
/**
 * Quadrant-tuned wrapper around `placeBubbleLabels` reserving default corner label widths.
 */
export declare function placeQuadrantLabels(nodes: readonly BubbleLabelNode[], rect: ChartPlotRect, options?: PlaceBubbleLabelsOptions): PlacedBubbleLabel[];
/**
 * Creates a normalized bubble focus & filter state.
 * Bubble inspection (`focusedKey`) is strictly decoupled from page filtering (`filter`).
 */
export declare function createBubbleFocusState(initial?: {
    focusedKey?: string | null;
    filterKey?: string | null;
    filterMode?: BubbleFilterMode | null;
}): BubbleFocusState;
/**
 * Toggles detail inspection for `key` while strictly leaving `state.filter` untouched.
 * Clicking a bubble must never trigger filtering directly.
 */
export declare function toggleBubbleFocus(state: BubbleFocusState, key: string): BubbleFocusState;
/** Clears active detail inspection while leaving `state.filter` untouched. */
export declare function clearBubbleFocus(state: BubbleFocusState): BubbleFocusState;
/** Clears `focusedKey` if it disappeared from a non-empty dataset without touching `state.filter`. */
export declare function reconcileBubbleFocus(state: BubbleFocusState, availableKeys: readonly string[]): BubbleFocusState;
/**
 * Applies an explicit `include` / `exclude` / `clear` filter action.
 * Separate from bubble focus toggling so inspection never mutates filters accidentally.
 */
export declare function applyBubbleFilterAction(state: BubbleFocusState, action: BubbleFilterActionKind, key?: string | null): BubbleFocusState;
/** Returns explicit descriptors for the three separate filter action buttons. */
export declare function getBubbleFilterActions(filter: BubbleFilterState, targetKey: string | null | undefined, labels?: Partial<Record<BubbleFilterActionKind, string>>): BubbleFilterActionDescriptor[];
/** Returns the cyclic next action (`include` -> `exclude` -> `clear`) for a target bubble. */
export declare function getNextBubbleFilterAction(filter: BubbleFilterState, targetKey: string | null | undefined, labels?: Partial<Record<BubbleFilterActionKind, string>>): {
    action: BubbleFilterActionKind;
    label: string;
};
/**
 * Computes bubble visual emphasis/dimming while keeping every bubble visible (`isVisible: true`)
 * even when a single item is included or excluded.
 */
export declare function getBubbleVisualState(state: BubbleFocusState, key: string): BubbleVisualState;
