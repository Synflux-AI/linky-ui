/** Restraint-first SaaS chart palette (brand primary first, low-glare hues). */
export declare const SERIES_PALETTE: readonly ['#3e4ebc', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
/** Warm ramp reserved for error charts, ordered from highest severity to lowest. */
export declare const ERROR_PALETTE: readonly ['#dc2626', '#f97316', '#f59e0b', '#b91c1c', '#fb923c', '#ea580c', '#fbbf24', '#fcd34d'];
/** Neutral color for overflow ("other") buckets beyond a palette length. */
export declare const OTHER_COLOR = "#94a3b8";
export declare const SEMANTIC_COLORS: {
    readonly primary: '#3e4ebc';
    readonly ok: '#15803d';
    readonly okSoft: '#dcfce7';
    readonly warn: '#b45309';
    readonly warnSoft: '#fef3c7';
    readonly alert: '#c2410c';
    readonly alertSoft: '#fff7ed';
    readonly err: '#b91c1c';
    readonly errStrong: '#dc2626';
    readonly errSoft: '#fee2e2';
    readonly other: "#94a3b8";
};
/** Returns the palette color for a 0-based series rank, or OTHER_COLOR out of bounds. */
export declare function pickSeriesColor(index: number, palette?: readonly string[]): string;
/** Maps a ranked list of series names to palette colors with overflow assigned to OTHER_COLOR. */
export declare function buildRankColorMap(rankedNames: readonly string[], palette?: readonly string[]): Record<string, string>;
