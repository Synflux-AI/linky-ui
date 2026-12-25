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

/** Returns the palette color for a 0-based rank, or OTHER_COLOR out of bounds. */
export function pickPaletteColor(
  index: number,
  palette: readonly string[],
): string {
  if (!Number.isFinite(index)) return OTHER_COLOR
  const slot = Math.floor(index)
  if (slot < 0 || slot >= palette.length) return OTHER_COLOR
  return palette[slot] ?? OTHER_COLOR
}

/** Maps a ranked list of series names to palette colors with overflow assigned to OTHER_COLOR. */
export function mapRankColors(
  rankedNames: readonly string[],
  palette: readonly string[],
): Record<string, string> {
  const map: Record<string, string> = {}
  for (let i = 0; i < rankedNames.length; i += 1) {
    const name = rankedNames[i]
    if (name !== undefined) {
      map[name] = pickPaletteColor(i, palette)
    }
  }
  return map
}
