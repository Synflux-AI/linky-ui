function normalizeNumber(value: number | null | undefined): number {
  const n = Number(value ?? 0)
  return Number.isFinite(n) && n !== 0 ? n : 0
}

function formatSubCent(abs: number): string {
  const fixed = abs.toFixed(6)
  if (fixed === '0.000000') return '0.00'
  return fixed.replace(/(\.\d*?[1-9])0+$/, '$1')
}

function trimDecimals(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.?0+$/, '')
}

/** Formats balance/ledger USD amounts with fixed two-decimal precision (`$X.XX`). */
export function formatMoney(usd: number | null | undefined): string {
  const n = normalizeNumber(usd)
  const sign = n < 0 ? '-' : ''
  return `${sign}$${Math.abs(n).toFixed(2)}`
}

/**
 * Formats per-request USD cost. Non-zero values below `10^-decimals` render as
 * `<$0.001` (for default `decimals = 3`), keeping trailing zeros at least 2 decimals.
 */
export function formatCostDetail(usd: number | null | undefined, decimals = 3): string {
  const n = normalizeNumber(usd)
  if (n === 0) return '$0.00'
  const precision = Math.max(2, Math.floor(decimals))
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  const min = 10 ** -precision
  if (abs < min) return `${sign}<$${min.toFixed(precision)}`
  return `${sign}$${abs.toFixed(precision).replace(/(\.\d{2}\d*?)0+$/, '$1')}`
}

/** Formats summary USD totals compactly (`$X.XXM` / `$X.XXK`) while preserving sub-cent detail. */
export function formatCostShort(usd: number | null | undefined): string {
  const n = normalizeNumber(usd)
  if (n === 0) return '$0.00'
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(2)}K`
  if (abs >= 0.01) return `${sign}$${abs.toFixed(2)}`
  const formatted = formatSubCent(abs)
  return formatted === '0.00' ? '$0.00' : `${sign}$${formatted}`
}

/** Formats token counts using compact B/M/K suffixes. */
export function formatTokens(n: number | null | undefined): string {
  const v = normalizeNumber(n)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`
  return `${sign}${abs}`
}

/** Formats general integer/request counts with trailing zeros trimmed. */
export function formatCountShort(n: number | null | undefined): string {
  const v = normalizeNumber(n)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000_000) return `${sign}${trimDecimals(abs / 1_000_000_000, 2)}B`
  if (abs >= 1_000_000) return `${sign}${trimDecimals(abs / 1_000_000, 2)}M`
  if (abs >= 1_000) return `${sign}${trimDecimals(abs / 1_000, 1)}K`
  return `${sign}${abs}`
}

/**
 * Formats cache hit percentage floored to two decimal places so values below
 * 100% (such as 99.999%) never round up to a misleading `100.00%`.
 */
export function cacheRatePct(cached: number, total: number): string {
  if (!Number.isFinite(cached) || !Number.isFinite(total) || total <= 0 || cached <= 0) {
    return '0.00%'
  }
  if (cached >= total) return '100.00%'
  const basisPoints = Math.min(9999, Math.floor((cached * 10_000) / total))
  return `${(basisPoints / 100).toFixed(2)}%`
}
