import type { ChartPlotRect } from './bubble.js';
/** Brand-free neutral-first chart palette (reads `--lk-primary-600` when provided). */
export declare const CHART_SERIES_PALETTE: readonly ['var(--lk-primary-600, #475569)', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
export interface StackedBarBucketInput {
    key: string;
    label: string;
    total?: number;
    future?: boolean;
    segments?: Record<string, number>;
}
export interface StackedOverlayLineInput {
    key: string;
    label: string;
    points: readonly (number | null | undefined)[];
    axis?: 'left' | 'right';
    color?: string;
    opacity?: number;
    dash?: string;
    strokeWidth?: number;
}
export interface StackedBarPadding {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
}
export interface StackedBarLayoutOptions {
    width?: number;
    height?: number;
    padding?: StackedBarPadding;
    maxLegend?: number;
    palette?: readonly string[];
    colorMap?: Record<string, string>;
    barColor?: string;
    seriesOrder?: readonly string[];
    aggregateKeys?: readonly string[];
    hiddenKeys?: readonly string[];
    otherKey?: string;
    integerTicks?: boolean;
    barRadius?: number;
    maxBarWidth?: number;
    barWidthRatio?: number;
    minLabelGap?: number;
    highlightWeekends?: boolean;
    overlayLines?: readonly StackedOverlayLineInput[];
    rightAxisAutoScale?: boolean;
}
export interface StackedBarLegendEntry {
    key: string;
    color: string;
    total: number;
    hidden: boolean;
    isAggregate: boolean;
}
export interface StackedBarSegmentLayout {
    key: string;
    value: number;
    y: number;
    height: number;
    color: string;
    path: string;
}
export interface StackedBarColumnLayout {
    index: number;
    key: string;
    label: string;
    slotX: number;
    slotCx: number;
    barX: number;
    barWidth: number;
    total: number;
    rawTotal: number;
    segments: StackedBarSegmentLayout[];
    empty: boolean;
    future: boolean;
    weekend: boolean;
    showLabel: boolean;
}
export interface StackedAxisTick {
    value: number;
    y: number;
}
export interface StackedRightAxisTick {
    ratio: number;
    value: number;
    y: number;
}
export interface StackedOverlayNode {
    index: number;
    x: number;
    y: number;
    value: number;
    showDot: boolean;
}
export interface StackedOverlayLineLayout {
    key: string;
    label: string;
    axis: 'left' | 'right';
    color: string;
    opacity: number;
    dash?: string;
    strokeWidth: number;
    path: string;
    nodes: Array<StackedOverlayNode | null>;
}
export interface StackedBarLayout {
    width: number;
    height: number;
    plot: ChartPlotRect;
    slotWidth: number;
    barWidth: number;
    niceMax: number;
    yTicks: StackedAxisTick[];
    hasRightAxis: boolean;
    rightAxisMax: number;
    rightAxisTicks: StackedRightAxisTick[];
    legend: StackedBarLegendEntry[];
    columns: StackedBarColumnLayout[];
    totals: number[];
    overlayLines: StackedOverlayLineLayout[];
}
/**
 * Generates a top-corners-only rounded SVG bar path so stacked segments sit flush
 * without gaps at their shared horizontal edges.
 */
export declare function barSegmentPath(x: number, y: number, w: number, h: number, radius: number): string;
/**
 * Computes a tight nice ceiling for a 4-interval vertical axis (1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10).
 * Safely handles zero, negative, non-finite, subnormal, and near-MAX_VALUE inputs.
 */
export declare function niceAxisMax(maxValue: number, options?: {
    steps?: number;
    integer?: boolean;
}): number;
/**
 * Ranks stacked series keys by non-negative total descending, respecting explicit ordering
 * and placing aggregate keys (plus overflow `otherKey`) at the end.
 */
export declare function rankStackedSeries(buckets: readonly StackedBarBucketInput[], options?: {
    maxLegend?: number;
    palette?: readonly string[];
    colorMap?: Record<string, string>;
    seriesOrder?: readonly string[];
    aggregateKeys?: readonly string[];
    otherKey?: string;
    hiddenKeys?: readonly string[];
}): {
    keys: string[];
    colorOf: (key: string) => string;
    entries: StackedBarLegendEntry[];
};
/**
 * Computes pure stacked bar geometry, nice Y ticks, column totals, weekend shading flags,
 * and optional left/right-axis overlay trend lines.
 */
export declare function computeStackedBarLayout(buckets: readonly StackedBarBucketInput[], options?: StackedBarLayoutOptions): StackedBarLayout;
