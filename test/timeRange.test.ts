import { describe, expect, it } from 'bun:test'
import {
  addBusinessMonths,
  clampDateRange,
  computeComparisonPeriod,
  countDateRangeDays,
  getTimeRangePresetOptions,
  parseLinkedTimeRange,
  resolveTimeRange,
  validateDateRange,
} from '../src/core/timeRange.js'

// 2026-03-31 16:30:00 UTC === 2026-04-01 00:30:00 Asia/Shanghai (+08:00)
const UTC_CROSS_MIDNIGHT_MS = Date.parse('2026-03-31T16:30:00.000Z')
// 2026-05-15 04:00:00 UTC === 2026-05-15 12:00:00 Asia/Shanghai (+08:00)
const MID_MAY_MS = Date.parse('2026-05-15T04:00:00.000Z')

describe('timeRange core', () => {
  it('returns labeled preset options in order', () => {
    expect(getTimeRangePresetOptions(['today', '7d', 'this-month'])).toEqual([
      { value: 'today', label: '今天' },
      { value: '7d', label: '7天' },
      { value: 'this-month', label: '本月' },
    ])
  })

  it('resolves named presets in Asia/Shanghai (+08:00) including UTC midnight crossover', () => {
    const today = resolveTimeRange('today', { nowMs: UTC_CROSS_MIDNIGHT_MS })
    expect(today.startDate).toBe('2026-04-01')
    expect(today.endDate).toBe('2026-04-01')
    expect(today.days).toBe(1)

    const yesterday = resolveTimeRange('yesterday', { nowMs: UTC_CROSS_MIDNIGHT_MS })
    expect(yesterday.startDate).toBe('2026-03-31')
    expect(yesterday.endDate).toBe('2026-03-31')
    expect(yesterday.days).toBe(1)

    const week = resolveTimeRange('7d', { nowMs: MID_MAY_MS })
    expect(week.startDate).toBe('2026-05-09')
    expect(week.endDate).toBe('2026-05-15')
    expect(week.days).toBe(7)

    const thirty = resolveTimeRange('30d', { nowMs: MID_MAY_MS })
    expect(thirty.startDate).toBe('2026-04-16')
    expect(thirty.endDate).toBe('2026-05-15')
    expect(thirty.days).toBe(30)

    const thisMonth = resolveTimeRange('this-month', { nowMs: MID_MAY_MS })
    expect(thisMonth.startDate).toBe('2026-05-01')
    expect(thisMonth.endDate).toBe('2026-05-15')
    expect(thisMonth.days).toBe(15)

    const lastMonth = resolveTimeRange('last-month', { nowMs: UTC_CROSS_MIDNIGHT_MS })
    expect(lastMonth.startDate).toBe('2026-03-01')
    expect(lastMonth.endDate).toBe('2026-03-31')
    expect(lastMonth.days).toBe(31)
  })

  it('resolves custom ranges and rejects missing or inverted bounds', () => {
    const custom = resolveTimeRange('custom', {
      custom: { start: '2026-05-01', end: '2026-05-03' },
    })
    expect(custom.startDate).toBe('2026-05-01')
    expect(custom.endDate).toBe('2026-05-03')
    expect(custom.days).toBe(3)
    expect(custom.endMs - custom.startMs).toBe(3 * 86_400_000 - 1)

    expect(() => resolveTimeRange('custom')).toThrow(RangeError)
    expect(() => resolveTimeRange('custom', { custom: { start: '2026-05-05', end: '2026-05-01' } })).toThrow(RangeError)
  })

  it('validates invalid, ordered, future, minDate, and maxDays ranges', () => {
    expect(validateDateRange({ start: '', end: '2026-05-01' }, { nowMs: MID_MAY_MS }).reason).toBe('invalid')
    expect(validateDateRange({ start: '2026-02-30', end: '2026-03-01' }, { nowMs: MID_MAY_MS }).reason).toBe('invalid')
    expect(validateDateRange({ start: '2026-05-10', end: '2026-05-09' }, { nowMs: MID_MAY_MS }).reason).toBe('order')
    expect(validateDateRange({ start: '2026-05-10', end: '2026-05-16' }, { nowMs: MID_MAY_MS }).reason).toBe('future')
    expect(validateDateRange({ start: '2026-05-10', end: '2026-05-16' }, { nowMs: MID_MAY_MS, allowFuture: true }).valid).toBe(true)
    expect(validateDateRange({ start: '2026-04-01', end: '2026-04-05' }, { nowMs: MID_MAY_MS, minDate: '2026-04-02' }).reason).toBe('minDate')
    expect(validateDateRange({ start: '2026-05-01', end: '2026-05-10' }, { nowMs: MID_MAY_MS, maxDays: 7 }).reason).toBe('exceedsMaxDays')

    const ok = validateDateRange({ start: '2026-05-15', end: '2026-05-15' }, { nowMs: MID_MAY_MS, maxDays: 7 })
    expect(ok).toMatchObject({ valid: true, days: 1, startDate: '2026-05-15', endDate: '2026-05-15' })
  })

  it('clamps, swaps, and trims ranges while keeping time suffixes', () => {
    const swapped = clampDateRange(
      { start: '2026-05-20T09:00', end: '2026-05-01T18:00' },
      { nowMs: MID_MAY_MS, minDate: '2026-05-05', maxDays: 5, anchor: 'end' },
    )
    expect(swapped).toEqual({
      start: '2026-05-11T09:00',
      end: '2026-05-15T18:00',
    })

    const anchoredStart = clampDateRange(
      { start: '2026-05-01', end: '2026-05-15' },
      { nowMs: MID_MAY_MS, maxDays: 7, anchor: 'start' },
    )
    expect(anchoredStart).toEqual({ start: '2026-05-01', end: '2026-05-07' })
  })

  it('computes previous-period, previous-week, and month-clamped previous-month comparison windows', () => {
    expect(countDateRangeDays('2026-05-09', '2026-05-15')).toBe(7)
    expect(countDateRangeDays('2026-05-15', '2026-05-09')).toBe(0)

    const prevPeriod = computeComparisonPeriod({ start: '2026-05-09', end: '2026-05-15' })
    expect(prevPeriod.startDate).toBe('2026-05-02')
    expect(prevPeriod.endDate).toBe('2026-05-08')
    expect(prevPeriod.days).toBe(7)

    const prevWeek = computeComparisonPeriod({ start: '2026-05-15', end: '2026-05-15' }, 'previous-week')
    expect(prevWeek.startDate).toBe('2026-05-08')
    expect(prevWeek.endDate).toBe('2026-05-08')

    const prevMonth = computeComparisonPeriod({ start: '2026-03-01', end: '2026-03-31' }, 'previous-month')
    expect(prevMonth.startDate).toBe('2026-02-01')
    expect(prevMonth.endDate).toBe('2026-02-28')

    const leapShift = addBusinessMonths('2024-03-31T12:00:00', -1)
    expect(leapShift.toISOString()).toBe('2024-02-29T04:00:00.000Z')
  })

  it('parses linked query params with validation fallback', () => {
    expect(parseLinkedTimeRange(
      { start: '2026-05-01', end: '2026-05-07' },
      '7d',
      { maxDays: 31, nowMs: MID_MAY_MS },
    )).toEqual({ preset: 'custom', custom: { start: '2026-05-01', end: '2026-05-07' } })

    expect(parseLinkedTimeRange(
      { start: '2026-04-01', end: '2026-05-15', range: '30d' },
      '7d',
      { maxDays: 31, nowMs: MID_MAY_MS },
    )).toEqual({ preset: '30d' })

    expect(parseLinkedTimeRange({ range: 'invalid' }, '7d', { nowMs: MID_MAY_MS })).toEqual({ preset: '7d' })
    expect(parseLinkedTimeRange(
      { range: 'custom' },
      '7d',
      { allowed: ['7d', 'custom'], nowMs: MID_MAY_MS },
    )).toEqual({ preset: '7d' })
  })

  it('handles half-open ResolvedDateRange previous-month comparisons without spillover or collapse', () => {
    const marLastMonth = resolveTimeRange('last-month', { nowMs: Date.parse('2026-03-31T16:30:00.000Z') })
    const marPrev = computeComparisonPeriod(marLastMonth, 'previous-month')
    expect(marPrev.startDate).toBe('2026-02-01')
    expect(marPrev.endDate).toBe('2026-02-28')
    expect(marPrev.days).toBe(28)
    expect(marPrev.endMs).toBeGreaterThan(marPrev.startMs)

    const febLastMonth = resolveTimeRange('last-month', { nowMs: Date.parse('2026-03-15T04:00:00.000Z') })
    const febPrev = computeComparisonPeriod(febLastMonth, 'previous-month')
    expect(febPrev.startDate).toBe('2026-01-01')
    expect(febPrev.endDate).toBe('2026-01-28')
    expect(febPrev.days).toBe(28)

    const yestMar29 = resolveTimeRange('yesterday', { nowMs: Date.parse('2026-03-30T04:00:00.000Z') })
    const yestMar29Prev = computeComparisonPeriod(yestMar29, 'previous-month')
    expect(yestMar29Prev.startDate).toBe('2026-02-28')
    expect(yestMar29Prev.endDate).toBe('2026-02-28')
    expect(yestMar29Prev.days).toBe(1)
    expect(yestMar29Prev.endMs - yestMar29Prev.startMs).toBe(86_400_000)

    const yestMar31 = resolveTimeRange('yesterday', { nowMs: Date.parse('2026-04-01T04:00:00.000Z') })
    const yestMar31Prev = computeComparisonPeriod(yestMar31, 'previous-month')
    expect(yestMar31Prev.startDate).toBe('2026-02-28')
    expect(yestMar31Prev.endDate).toBe('2026-02-28')
    expect(yestMar31Prev.days).toBe(1)
    expect(yestMar31Prev.endMs - yestMar31Prev.startMs).toBe(86_400_000)
  })

  it('converts non-+08:00 ISO timestamps across UTC+8 midnight in validation and comparison', () => {
    const nowMs = Date.parse('2026-03-31T15:00:00.000Z') // 2026-03-31 23:00 +08:00
    const futureEnd = validateDateRange(
      { start: '2026-03-31T15:00:00.000Z', end: '2026-03-31T18:00:00.000Z' },
      { nowMs },
    )
    expect(futureEnd.valid).toBe(false)
    expect(futureEnd.reason).toBe('future')
    expect(futureEnd.endDate).toBe('2026-04-01')

    const mixedOrdered = validateDateRange(
      { start: '2026-04-01T01:00:00+08:00', end: '2026-03-31T20:00:00.000Z' },
      { nowMs, allowFuture: true },
    )
    expect(mixedOrdered.valid).toBe(true)
    expect(mixedOrdered.startDate).toBe('2026-04-01')
    expect(mixedOrdered.endDate).toBe('2026-04-01')
    expect(mixedOrdered.days).toBe(1)

    const utcDay = computeComparisonPeriod(
      { start: '2026-03-31T16:00:00.000Z', end: '2026-04-01T15:59:59.999Z' },
      'previous-period',
    )
    expect(utcDay.startDate).toBe('2026-03-31')
    expect(utcDay.endDate).toBe('2026-03-31')
    expect(utcDay.days).toBe(1)
  })

  it('normalizes same-day inverted times, boundary clamps, and malformed suffixes in clampDateRange', () => {
    expect(clampDateRange(
      { start: '2026-05-10T18:00', end: '2026-05-10T09:00' },
      { nowMs: MID_MAY_MS },
    )).toEqual({ start: '2026-05-10T09:00', end: '2026-05-10T18:00' })

    expect(clampDateRange(
      { start: '2026-05-16T18:00', end: '2026-05-17T09:00' },
      { nowMs: MID_MAY_MS },
    )).toEqual({ start: '2026-05-15T09:00', end: '2026-05-15T18:00' })

    expect(clampDateRange(
      { start: '2026-05-10garbage', end: '2026-05-12T10:00' },
      { nowMs: MID_MAY_MS },
    )).toEqual({ start: '2026-05-10', end: '2026-05-12T10:00' })
  })
})
