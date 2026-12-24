/** Restraint-first SaaS chart palette (brand primary first, low-glare hues). */
export const SERIES_PALETTE = [
  '#3e4ebc',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
] as const

/** Warm ramp reserved for error charts, ordered from highest severity to lowest. */
export const ERROR_PALETTE = [
  '#dc2626',
  '#f97316',
  '#f59e0b',
  '#b91c1c',
  '#fb923c',
  '#ea580c',
  '#fbbf24',
  '#fcd34d',
] as const

/** Neutral color for overflow ("other") buckets beyond a palette length. */
export const OTHER_COLOR = '#94a3b8'

export const SEMANTIC_COLORS = {
  primary: '#3e4ebc',
  ok: '#15803d',
  okSoft: '#dcfce7',
  warn: '#b45309',
  warnSoft: '#fef3c7',
  alert: '#c2410c',
  alertSoft: '#fff7ed',
  err: '#b91c1c',
  errStrong: '#dc2626',
  errSoft: '#fee2e2',
  other: OTHER_COLOR,
} as const

/** Returns the palette color for a 0-based series rank, or OTHER_COLOR out of bounds. */
export function pickSeriesColor(
  index: number,
  palette: readonly string[] = SERIES_PALETTE,
): string {
  if (!Number.isFinite(index)) return OTHER_COLOR
  const slot = Math.floor(index)
  if (slot < 0 || slot >= palette.length) return OTHER_COLOR
  return palette[slot] ?? OTHER_COLOR
}

/** Maps a ranked list of series names to palette colors with overflow assigned to OTHER_COLOR. */
export function buildRankColorMap(
  rankedNames: readonly string[],
  palette: readonly string[] = SERIES_PALETTE,
): Record<string, string> {
  const map: Record<string, string> = {}
  for (let i = 0; i < rankedNames.length; i += 1) {
    const name = rankedNames[i]
    if (name !== undefined) {
      map[name] = pickSeriesColor(i, palette)
    }
  }
  return map
}
