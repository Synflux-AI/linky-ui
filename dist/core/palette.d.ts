import { ERROR_PALETTE, OTHER_COLOR, mapRankColors, pickPaletteColor } from './paletteNeutral.js';
export { ERROR_PALETTE, OTHER_COLOR, mapRankColors, pickPaletteColor };
/** Restraint-first SaaS chart palette (brand primary first, low-glare hues). */
export declare const SERIES_PALETTE: readonly ['#3e4ebc', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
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
