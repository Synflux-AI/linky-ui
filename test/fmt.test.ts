import { describe, expect, it } from 'bun:test'
import {
  cacheRatePct,
  formatCostDetail,
  formatCostShort,
  formatCountShort,
  formatMoney,
  formatTokens,
} from '../src/core/fmt.js'

describe('fmt', () => {
  it('formats money with fixed two-decimal precision', () => {
    expect(formatMoney(0)).toBe('$0.00')
    expect(formatMoney(-0)).toBe('$0.00')
    expect(formatMoney(null)).toBe('$0.00')
    expect(formatMoney(undefined)).toBe('$0.00')
    expect(formatMoney(Number.NaN)).toBe('$0.00')
    expect(formatMoney(12.5)).toBe('$12.50')
    expect(formatMoney(-3.1)).toBe('-$3.10')
  })

  it('formats detailed cost with floor threshold for tiny non-zero values', () => {
    expect(formatCostDetail(0)).toBe('$0.00')
    expect(formatCostDetail(0.0004)).toBe('<$0.001')
    expect(formatCostDetail(-0.0004)).toBe('-<$0.001')
    expect(formatCostDetail(0.00352, 3)).toBe('$0.004')
    expect(formatCostDetail(0.00352, 6)).toBe('$0.00352')
    expect(formatCostDetail(1.2, 4)).toBe('$1.20')
  })

  it('formats compact summary cost', () => {
    expect(formatCostShort(0)).toBe('$0.00')
    expect(formatCostShort(1_500_000)).toBe('$1.50M')
    expect(formatCostShort(2_340)).toBe('$2.34K')
    expect(formatCostShort(12.345)).toBe('$12.35')
    expect(formatCostShort(0.0045)).toBe('$0.0045')
    expect(formatCostShort(1e-8)).toBe('$0.00')
  })

  it('formats token counts and general compact counts', () => {
    expect(formatTokens(null)).toBe('0')
    expect(formatTokens(999)).toBe('999')
    expect(formatTokens(1_250)).toBe('1.3K')
    expect(formatTokens(2_500_000)).toBe('2.50M')
    expect(formatTokens(3_400_000_000)).toBe('3.40B')

    expect(formatCountShort(0)).toBe('0')
    expect(formatCountShort(42)).toBe('42')
    expect(formatCountShort(2_000)).toBe('2K')
    expect(formatCountShort(1_500_000)).toBe('1.5M')
    expect(formatCountShort(2_000_000_000)).toBe('2B')
  })

  it('floors cache hit percentage and never rounds below-100% up to 100.00%', () => {
    expect(cacheRatePct(0, 0)).toBe('0.00%')
    expect(cacheRatePct(-5, 100)).toBe('0.00%')
    expect(cacheRatePct(10, -1)).toBe('0.00%')
    expect(cacheRatePct(Number.NaN, 100)).toBe('0.00%')
    expect(cacheRatePct(29, 100)).toBe('29.00%')
    expect(cacheRatePct(1, 100_000)).toBe('0.00%')
    expect(cacheRatePct(99_999, 100_000)).toBe('99.99%')
    expect(cacheRatePct(999_999_999_999, 1_000_000_000_000)).toBe('99.99%')
    expect(cacheRatePct(100_000, 100_000)).toBe('100.00%')
    expect(cacheRatePct(120, 100)).toBe('100.00%')
  })
})
