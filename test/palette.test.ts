import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import {
  ERROR_PALETTE,
  OTHER_COLOR,
  SEMANTIC_COLORS,
  SERIES_PALETTE,
  buildRankColorMap,
  mapRankColors,
  pickPaletteColor,
  pickSeriesColor,
} from '../src/core/palette.js'
import * as neutral from '../src/core/paletteNeutral.js'
import { LINKY_TOKENS } from '../src/tokens/index.js'

describe('palette', () => {
  it('defines 8-color series and error ramps plus neutral other color', () => {
    expect(SERIES_PALETTE).toHaveLength(8)
    expect(SERIES_PALETTE[0]).toBe('#3e4ebc')
    expect(ERROR_PALETTE).toHaveLength(8)
    expect(OTHER_COLOR).toBe('#94a3b8')
  })

  it('keeps SEMANTIC_COLORS synchronized with LINKY_TOKENS', () => {
    expect(SEMANTIC_COLORS.primary).toBe(LINKY_TOKENS.color.primary[600])
    expect(SEMANTIC_COLORS.ok).toBe(LINKY_TOKENS.color.ok)
    expect(SEMANTIC_COLORS.okSoft).toBe(LINKY_TOKENS.color.okSoft)
    expect(SEMANTIC_COLORS.warn).toBe(LINKY_TOKENS.color.warn)
    expect(SEMANTIC_COLORS.warnSoft).toBe(LINKY_TOKENS.color.warnSoft)
    expect(SEMANTIC_COLORS.alert).toBe(LINKY_TOKENS.color.alert)
    expect(SEMANTIC_COLORS.alertSoft).toBe(LINKY_TOKENS.color.alertSoft)
    expect(SEMANTIC_COLORS.err).toBe(LINKY_TOKENS.color.err)
    expect(SEMANTIC_COLORS.errStrong).toBe(LINKY_TOKENS.color.errStrong)
    expect(SEMANTIC_COLORS.errSoft).toBe(LINKY_TOKENS.color.errSoft)
    expect(SEMANTIC_COLORS.other).toBe(LINKY_TOKENS.color.ink4)
  })

  it('picks series colors safely and overflows to OTHER_COLOR', () => {
    expect(pickSeriesColor(0)).toBe('#3e4ebc')
    expect(pickSeriesColor(7)).toBe(SERIES_PALETTE[7])
    expect(pickSeriesColor(8)).toBe(OTHER_COLOR)
    expect(pickSeriesColor(-1)).toBe(OTHER_COLOR)
    expect(pickSeriesColor(Number.NaN)).toBe(OTHER_COLOR)
    expect(pickSeriesColor(0, ERROR_PALETTE)).toBe('#dc2626')

    const map = buildRankColorMap(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'])
    expect(map.a).toBe(SERIES_PALETTE[0])
    expect(map.h).toBe(SERIES_PALETTE[7])
    expect(map.i).toBe(OTHER_COLOR)
  })

  it('exports brand-free paletteNeutral helpers matching palette re-exports', () => {
    expect(ERROR_PALETTE).toBe(neutral.ERROR_PALETTE)
    expect(OTHER_COLOR).toBe(neutral.OTHER_COLOR)
    expect(pickPaletteColor).toBe(neutral.pickPaletteColor)
    expect(mapRankColors).toBe(neutral.mapRankColors)

    const custom = ['#111111', '#222222'] as const
    expect(neutral.pickPaletteColor(0, custom)).toBe('#111111')
    expect(neutral.pickPaletteColor(1.9, custom)).toBe('#222222')
    expect(neutral.pickPaletteColor(2, custom)).toBe(OTHER_COLOR)
    expect(neutral.pickPaletteColor(-1, custom)).toBe(OTHER_COLOR)
    expect(neutral.pickPaletteColor(Number.POSITIVE_INFINITY, custom)).toBe(OTHER_COLOR)
    expect(neutral.mapRankColors(['first', 'second', 'overflow'], custom)).toEqual({
      first: '#111111',
      second: '#222222',
      overflow: OTHER_COLOR,
    })

    for (const rel of ['dist/core/paletteNeutral.js', 'dist/core/paletteNeutral.d.ts']) {
      const content = readFileSync(join(process.cwd(), rel), 'utf8')
      expect(content).not.toMatch(/#3e4ebc/i)
    }
  })
})
