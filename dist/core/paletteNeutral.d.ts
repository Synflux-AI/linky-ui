/** Warm ramp reserved for error charts, ordered from highest severity to lowest. */
export declare const ERROR_PALETTE: readonly ['#dc2626', '#f97316', '#f59e0b', '#b91c1c', '#fb923c', '#ea580c', '#fbbf24', '#fcd34d'];
/** Neutral color for overflow ("other") buckets beyond a palette length. */
export declare const OTHER_COLOR = "#94a3b8";
/** Returns the palette color for a 0-based rank, or OTHER_COLOR out of bounds. */
export declare function pickPaletteColor(index: number, palette: readonly string[]): string;
/** Maps a ranked list of series names to palette colors with overflow assigned to OTHER_COLOR. */
export declare function mapRankColors(rankedNames: readonly string[], palette: readonly string[]): Record<string, string>;
