import {
  ERROR_PALETTE,
  OTHER_COLOR,
  mapRankColors,
  pickPaletteColor,
} from './paletteNeutral.js'

export { ERROR_PALETTE, OTHER_COLOR, mapRankColors, pickPaletteColor }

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
  return pickPaletteColor(index, palette)
}

/** Maps a ranked list of series names to palette colors with overflow assigned to OTHER_COLOR. */
export function buildRankColorMap(
  rankedNames: readonly string[],
  palette: readonly string[] = SERIES_PALETTE,
): Record<string, string> {
  return mapRankColors(rankedNames, palette)
}
