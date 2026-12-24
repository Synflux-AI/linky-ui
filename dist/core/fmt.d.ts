/** Formats balance/ledger USD amounts with fixed two-decimal precision (`$X.XX`). */
export declare function formatMoney(usd: number | null | undefined): string;
/**
 * Formats per-request USD cost. Non-zero values below `10^-decimals` render as
 * `<$0.001` (for default `decimals = 3`), keeping trailing zeros at least 2 decimals.
 */
export declare function formatCostDetail(usd: number | null | undefined, decimals?: number): string;
/** Formats summary USD totals compactly (`$X.XXM` / `$X.XXK`) while preserving sub-cent detail. */
export declare function formatCostShort(usd: number | null | undefined): string;
/** Formats token counts using compact B/M/K suffixes. */
export declare function formatTokens(n: number | null | undefined): string;
/** Formats general integer/request counts with trailing zeros trimmed. */
export declare function formatCountShort(n: number | null | undefined): string;
/**
 * Formats cache hit percentage floored to two decimal places so values below
 * 100% (such as 99.999%) never round up to a misleading `100.00%`.
 */
export declare function cacheRatePct(cached: number, total: number): string;
