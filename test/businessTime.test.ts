import { describe, expect, it } from 'bun:test'
import {
  BUSINESS_UTC_OFFSET_MINUTES,
  RANGE_NOW_ALIGN_MS,
  addBusinessDays,
  formatBusinessDate,
  formatBusinessDateTime,
  getBrowserIsBusinessTz,
  parseBusinessDateTime,
  resolvePresetRange,
  typeClockInput,
  validateCustomRange,
} from '../src/core/businessTime.js'

describe('businessTime', () => {
  it('parses naive strings as Asia/Shanghai (+08:00) and rejects invalid calendar dates', () => {
    const parsed = parseBusinessDateTime('2026-03-15 08:30:45')
    expect(parsed.toISOString()).toBe('2026-03-15T00:30:45.000Z')

    const dateOnly = parseBusinessDateTime('2026-03-15')
    expect(dateOnly.toISOString()).toBe('2026-03-14T16:00:00.000Z')

    const withZ = parseBusinessDateTime('2026-03-15T00:30:45Z')
    expect(withZ.toISOString()).toBe('2026-03-15T00:30:45.000Z')

    expect(Number.isNaN(parseBusinessDateTime('2026-02-30').getTime())).toBe(true)
    expect(Number.isNaN(parseBusinessDateTime('2026-02-29T12:00').getTime())).toBe(true)
    expect(Number.isNaN(parseBusinessDateTime('').getTime())).toBe(true)
    expect(parseBusinessDateTime('2024-02-29T12:00').toISOString()).toBe('2024-02-29T04:00:00.000Z')
  })

  it('formats dates and datetimes in Asia/Shanghai (+08:00)', () => {
    const instant = '2026-03-14T16:05:09Z'
    expect(formatBusinessDate(instant)).toBe('2026-03-15')
    expect(formatBusinessDateTime(instant)).toBe('2026-03-15 00:05')
    expect(formatBusinessDateTime(instant, true)).toBe('2026-03-15 00:05:09')
    expect(formatBusinessDateTime(instant, { withSeconds: true, separator: 'T' })).toBe(
      '2026-03-15T00:05:09',
    )
    expect(formatBusinessDate('invalid')).toBe('')
    expect(formatBusinessDateTime('invalid')).toBe('')
    expect(addBusinessDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addBusinessDays('2024-02-28', 1)).toBe('2024-02-29')
  })

  it('checks whether browser offset matches UTC+8', () => {
    const now = new Date()
    expect(getBrowserIsBusinessTz(now)).toBe(-now.getTimezoneOffset() === BUSINESS_UTC_OFFSET_MINUTES)
  })

  it('resolves all 8 preset ranges with 15s alignment and year/month boundaries', () => {
    const rawNowMs = Date.parse('2026-01-15T02:00:29.999Z')
    const expectedAlignedMs = Math.floor(rawNowMs / RANGE_NOW_ALIGN_MS) * RANGE_NOW_ALIGN_MS
    expect(new Date(expectedAlignedMs).toISOString()).toBe('2026-01-15T02:00:15.000Z')

    const r1h = resolvePresetRange('1h', rawNowMs)
    expect(r1h.endMs).toBe(expectedAlignedMs)
    expect(r1h.endMs - r1h.startMs).toBe(3_600_000)

    const r24h = resolvePresetRange('24h', rawNowMs)
    expect(r24h.endMs - r24h.startMs).toBe(24 * 3_600_000)

    const rToday = resolvePresetRange('today', rawNowMs)
    expect(rToday.startIso).toBe('2026-01-14T16:00:00.000Z')
    expect(rToday.endMs).toBe(expectedAlignedMs)

    const rYesterday = resolvePresetRange('yesterday', rawNowMs)
    expect(rYesterday.startIso).toBe('2026-01-13T16:00:00.000Z')
    expect(rYesterday.endIso).toBe('2026-01-14T16:00:00.000Z')

    const r7d = resolvePresetRange('7d', rawNowMs)
    expect(r7d.startIso).toBe('2026-01-08T16:00:00.000Z')
    expect(r7d.endMs).toBe(expectedAlignedMs)

    const r30d = resolvePresetRange('30d', rawNowMs)
    expect(r30d.startIso).toBe('2025-12-16T16:00:00.000Z')
    expect(r30d.endMs).toBe(expectedAlignedMs)

    const rThisMonth = resolvePresetRange('thisMonth', rawNowMs)
    expect(rThisMonth.startIso).toBe('2025-12-31T16:00:00.000Z')
    expect(rThisMonth.endMs).toBe(expectedAlignedMs)

    const rLastMonth = resolvePresetRange('lastMonth', rawNowMs)
    expect(rLastMonth.startIso).toBe('2025-11-30T16:00:00.000Z')
    expect(rLastMonth.endIso).toBe('2025-12-31T16:00:00.000Z')
  })

  it('auto-inserts colons for numeric clock inputs', () => {
    expect(typeClockInput('1030')).toBe('10:30')
    expect(typeClockInput('103045', true)).toBe('10:30:45')
    expect(typeClockInput('103045', false)).toBe('10:30')
    expect(typeClockInput('9:3')).toBe('9:3')
    expect(typeClockInput('9:')).toBe('9:')
    expect(typeClockInput('abc')).toBe('')
  })

  it('validates custom ranges and treats 23:59:59 as whole days', () => {
    const nowMs = parseBusinessDateTime('2026-03-10 12:00:00').getTime()
    const s = parseBusinessDateTime('2026-03-01 00:00:00').getTime()
    const e3d = parseBusinessDateTime('2026-03-03 23:59:59').getTime()

    expect(validateCustomRange(s, e3d, { maxDays: 7, nowMs })).toMatchObject({
      valid: true,
      durationLabel: '3 天',
    })

    expect(validateCustomRange(Number.NaN, e3d, { nowMs })).toMatchObject({
      valid: false,
      reason: 'invalid',
    })

    expect(validateCustomRange(s, nowMs + 1000, { nowMs })).toMatchObject({
      valid: false,
      reason: 'future',
    })

    expect(validateCustomRange(e3d, s, { nowMs })).toMatchObject({
      valid: false,
      reason: 'order',
    })

    const e10d = parseBusinessDateTime('2026-03-10 11:00:00').getTime()
    expect(validateCustomRange(s, e10d, { maxDays: 7, nowMs })).toMatchObject({
      valid: false,
      reason: 'exceedsMaxDays',
    })

    const eShort = parseBusinessDateTime('2026-03-01 01:30:00').getTime()
    expect(validateCustomRange(s, eShort, { nowMs }).durationLabel).toBe('1 小时 30 分钟')
  })
})
