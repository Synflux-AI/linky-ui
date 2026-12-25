import { describe, expect, it } from 'bun:test'
import {
  computeComparisonGeometry,
  estimateComparisonOptionWidthRem,
  isElementHoverExpanded,
  nextComparisonValue,
  resolveComparisonClick,
  type ComparisonOption,
} from '../src/core/compareSwitch.js'

type CompareKey = 'none' | 'yesterday' | 'last_week'

const OPTIONS: readonly ComparisonOption<CompareKey>[] = [
  { label: '关闭对比', value: 'none' },
  { label: '较昨日', value: 'yesterday' },
  { label: '较上周', value: 'last_week' },
]

describe('compareSwitch core', () => {
  it('estimates option widths using threshold, CJK/ASCII weighting, and custom config', () => {
    expect(estimateComparisonOptionWidthRem({ label: '较昨日', value: 'yesterday' })).toBe(3.9)
    expect(estimateComparisonOptionWidthRem({ label: '关闭对比', value: 'none' })).toBe(4.5)
    expect(estimateComparisonOptionWidthRem({ label: '较前 7 天', value: 'prev7' })).toBe(4.5)
    expect(estimateComparisonOptionWidthRem(
      { label: '上期', value: 'prev' },
      { baseWidthRem: 3.2, wideWidthRem: 5, wideThreshold: 1 },
    )).toBe(5)

    const cjkLong = estimateComparisonOptionWidthRem({ label: '对比过去七天', value: 'cjk' })
    const asciiWeek = estimateComparisonOptionWidthRem({ label: 'Previous week', value: 'week' })
    const asciiPeriod = estimateComparisonOptionWidthRem({ label: 'Previous period', value: 'period' })
    expect(cjkLong).toBeGreaterThan(4.5)
    expect(asciiWeek).toBeGreaterThan(cjkLong)
    expect(asciiPeriod).toBeGreaterThan(asciiWeek)
  })

  it('computes collapsed, expanded, track, and shift geometry for first, middle, and last options', () => {
    const mid = computeComparisonGeometry(OPTIONS, 'yesterday')
    expect(mid.activeIndex).toBe(1)
    expect(mid.isLast).toBe(false)
    expect(mid.peekSide).toBe('right')
    expect(mid.totalRem).toBe(12.3)
    expect(mid.collapsedRem).toBe(6)
    expect(mid.cssVars).toEqual({
      '--lk-compare-collapsed': '6rem',
      '--lk-compare-expanded': 'calc(12.3rem + 6px)',
      '--lk-compare-track': '12.3rem',
      '--lk-compare-shift': '-4.5rem',
    })

    const last = computeComparisonGeometry(OPTIONS, 'last_week')
    expect(last.isLast).toBe(true)
    expect(last.peekSide).toBe('left')
    expect(last.cssVars['--lk-compare-shift']).toBe('calc(2.1rem - 6px - 8.4rem)')

    const first = computeComparisonGeometry(OPTIONS, 'none')
    expect(first.peekSide).toBe('right')
    expect(first.cssVars['--lk-compare-collapsed']).toBe('6.6rem')
    expect(first.cssVars['--lk-compare-shift']).toBe('0rem')
  })

  it('handles empty and single-option edge cases', () => {
    const empty = computeComparisonGeometry([], 'none')
    expect(empty.cssVars['--lk-compare-collapsed']).toBe('0rem')
    expect(empty.cssVars['--lk-compare-track']).toBe('0rem')

    const single = computeComparisonGeometry([{ label: '较昨日', value: 'yesterday' }], 'yesterday')
    expect(single.cssVars['--lk-compare-collapsed']).toBe('calc(3.9rem + 6px)')
    expect(single.cssVars['--lk-compare-expanded']).toBe('calc(3.9rem + 6px)')
    expect(single.cssVars['--lk-compare-shift']).toBe('0rem')
  })

  it('cycles values with nextComparisonValue and falls back cleanly', () => {
    expect(nextComparisonValue(OPTIONS, 'none')).toBe('yesterday')
    expect(nextComparisonValue(OPTIONS, 'yesterday')).toBe('last_week')
    expect(nextComparisonValue(OPTIONS, 'last_week')).toBe('none')
    expect(nextComparisonValue(OPTIONS, 'missing' as CompareKey)).toBe('none')
    expect(nextComparisonValue([], 'none')).toBe('none')
  })

  it('resolves hover clicks directly and non-hover clicks cyclically', () => {
    expect(resolveComparisonClick({
      options: OPTIONS,
      currentValue: 'yesterday',
      clickedValue: 'none',
      isHoverExpanded: true,
    })).toBe('none')

    expect(resolveComparisonClick({
      options: OPTIONS,
      currentValue: 'yesterday',
      clickedValue: 'yesterday',
      isHoverExpanded: true,
    })).toBe('yesterday')

    expect(resolveComparisonClick({
      options: OPTIONS,
      currentValue: 'yesterday',
      clickedValue: 'none',
      isHoverExpanded: false,
    })).toBe('last_week')

    expect(resolveComparisonClick({
      options: OPTIONS,
      currentValue: 'yesterday',
      clickedValue: 'unknown',
      isHoverExpanded: true,
    })).toBe('last_week')
  })

  it('checks hover expansion safely without throwing in non-browser or broken matchers', () => {
    expect(isElementHoverExpanded(null, null)).toBe(false)
    expect(isElementHoverExpanded(
      { matches: (sel) => sel === ':hover' },
      { matchMedia: (q) => ({ matches: q === '(hover: hover)' }) },
    )).toBe(true)
    expect(isElementHoverExpanded(
      { matches: (sel) => sel === ':hover' },
      { matchMedia: () => ({ matches: false }) },
    )).toBe(false)
    expect(isElementHoverExpanded(
      { matches: () => { throw new Error('unsupported') } },
      { matchMedia: () => ({ matches: true }) },
    )).toBe(false)
  })
})
