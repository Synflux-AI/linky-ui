export const BUSINESS_TIME_ZONE = 'Asia/Shanghai'
export const BUSINESS_UTC_OFFSET = '+08:00'
export const BUSINESS_UTC_OFFSET_MINUTES = 480
export const RANGE_NOW_ALIGN_MS = 15_000

const OFFSET_MS = BUSINESS_UTC_OFFSET_MINUTES * 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

export type DateInput = Date | number | string

export interface BusinessDateParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  millisecond: number
}

export interface FormatBusinessDateTimeOptions {
  withSeconds?: boolean
  separator?: ' ' | 'T'
}

export type PresetRange =
  | '1h'
  | '24h'
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'thisMonth'
  | 'lastMonth'

export interface PresetRangeResult {
  startMs: number
  endMs: number
  startIso: string
  endIso: string
}

export type CustomRangeValidationReason = 'invalid' | 'future' | 'order' | 'exceedsMaxDays'

export interface ValidateCustomRangeOptions {
  maxDays?: number
  nowMs?: number
}

export interface CustomRangeValidation {
  valid: boolean
  reason?: CustomRangeValidationReason
  message: string
  durationMs: number
  durationLabel: string
}

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const NAIVE_DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toInstant(value: DateInput): Date {
  if (value instanceof Date) return new Date(value.getTime())
  if (typeof value === 'string') return parseBusinessDateTime(value)
  return new Date(value)
}

function dateKeyStartMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day, 0, 0, 0, 0) - OFFSET_MS
}

function partsMatch(
  parts: BusinessDateParts | null,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): boolean {
  return (
    parts !== null &&
    parts.year === year &&
    parts.month === month &&
    parts.day === day &&
    parts.hour === hour &&
    parts.minute === minute &&
    parts.second === second
  )
}

/**
 * Parses a date or datetime string. Inputs without an explicit timezone offset
 * are interpreted in Asia/Shanghai (+08:00), and overflowing calendar dates are rejected.
 */
export function parseBusinessDateTime(input: string): Date {
  const trimmed = input.trim()
  if (!trimmed) return new Date(Number.NaN)

  const normalized = trimmed.replace(' ', 'T')
  const dateOnly = DATE_ONLY_RE.exec(normalized)
  if (dateOnly) {
    const year = Number(dateOnly[1])
    const month = Number(dateOnly[2])
    const day = Number(dateOnly[3])
    const parsed = new Date(dateKeyStartMs(year, month, day))
    return partsMatch(getBusinessDateParts(parsed), year, month, day, 0, 0, 0)
      ? parsed
      : new Date(Number.NaN)
  }

  const naive = NAIVE_DATETIME_RE.exec(normalized)
  if (naive) {
    const year = Number(naive[1])
    const month = Number(naive[2])
    const day = Number(naive[3])
    const hour = Number(naive[4])
    const minute = Number(naive[5])
    const second = naive[6] ? Number(naive[6]) : 0
    const ms = naive[7] ? Number(naive[7].padEnd(3, '0')) : 0
    const parsed = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms) - OFFSET_MS)
    return partsMatch(getBusinessDateParts(parsed), year, month, day, hour, minute, second)
      ? parsed
      : new Date(Number.NaN)
  }

  return new Date(normalized)
}

/** Extracts calendar and clock components in Asia/Shanghai (+08:00). */
export function getBusinessDateParts(value: DateInput): BusinessDateParts | null {
  const date = value instanceof Date
    ? value
    : typeof value === 'string'
      ? parseBusinessDateTime(value)
      : new Date(value)
  const time = date.getTime()
  if (!Number.isFinite(time)) return null
  const shifted = new Date(time + OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    millisecond: shifted.getUTCMilliseconds(),
  }
}

/** Formats an instant as YYYY-MM-DD in Asia/Shanghai (+08:00). */
export function formatBusinessDate(value: DateInput): string {
  const parts = getBusinessDateParts(value)
  if (!parts) return ''
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
}

/** Formats an instant as YYYY-MM-DD HH:mm (optionally with seconds or 'T' separator). */
export function formatBusinessDateTime(
  value: DateInput,
  options: boolean | FormatBusinessDateTimeOptions = false,
): string {
  const parts = getBusinessDateParts(value)
  if (!parts) return ''
  const withSeconds = typeof options === 'boolean' ? options : Boolean(options.withSeconds)
  const separator = typeof options === 'boolean' ? ' ' : (options.separator ?? ' ')
  const date = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
  const time = `${pad(parts.hour)}:${pad(parts.minute)}`
  return withSeconds ? `${date}${separator}${time}:${pad(parts.second)}` : `${date}${separator}${time}`
}

/** True when the runtime's local UTC offset matches Asia/Shanghai (+08:00). */
export function getBrowserIsBusinessTz(date: Date = new Date()): boolean {
  return -date.getTimezoneOffset() === BUSINESS_UTC_OFFSET_MINUTES
}

/** Shifts a YYYY-MM-DD business date key by a signed number of calendar days. */
export function addBusinessDays(dateKey: string, days: number): string {
  const match = DATE_ONLY_RE.exec(dateKey)
  if (!match) return ''
  const shifted = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days))
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/** Computes a preset window aligned down to 15-second boundaries for cache-friendly queries. */
export function resolvePresetRange(preset: PresetRange, nowMs = Date.now()): PresetRangeResult {
  const alignedNowMs = Math.floor(nowMs / RANGE_NOW_ALIGN_MS) * RANGE_NOW_ALIGN_MS
  const parts = getBusinessDateParts(alignedNowMs)
  if (!parts) {
    throw new RangeError('Invalid nowMs timestamp')
  }

  const todayStartMs = dateKeyStartMs(parts.year, parts.month, parts.day)
  let startMs: number
  let endMs = alignedNowMs

  switch (preset) {
    case '1h':
      startMs = alignedNowMs - HOUR_MS
      break
    case '24h':
      startMs = alignedNowMs - 24 * HOUR_MS
      break
    case 'today':
      startMs = todayStartMs
      break
    case 'yesterday':
      startMs = todayStartMs - DAY_MS
      endMs = todayStartMs
      break
    case '7d':
      startMs = todayStartMs - 6 * DAY_MS
      break
    case '30d':
      startMs = todayStartMs - 29 * DAY_MS
      break
    case 'thisMonth':
      startMs = dateKeyStartMs(parts.year, parts.month, 1)
      break
    case 'lastMonth': {
      const thisMonthStartMs = dateKeyStartMs(parts.year, parts.month, 1)
      const prevYear = parts.month === 1 ? parts.year - 1 : parts.year
      const prevMonth = parts.month === 1 ? 12 : parts.month - 1
      startMs = dateKeyStartMs(prevYear, prevMonth, 1)
      endMs = thisMonthStartMs
      break
    }
  }

  return {
    startMs,
    endMs,
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
  }
}

/**
 * Formats clock input as the user types, automatically inserting colons so
 * numeric mobile keypads without a colon key can enter `103000` as `10:30:00`.
 */
export function typeClockInput(raw: string, withSeconds = false): string {
  const cleaned = raw.replace(/[^\d:]/g, '')
  if (!/\d/.test(cleaned)) return ''
  const parts = cleaned
    .split(':')
    .flatMap((segment) => segment.match(/\d{1,2}/g) ?? [''])
  return parts.slice(0, withSeconds ? 3 : 2).join(':')
}

function formatDurationLabel(displayMs: number, rawMs: number): string {
  const totalMinutes = Math.floor(displayMs / 60_000)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return hours > 0 ? `${days} 天 ${hours} 小时` : `${days} 天`
  if (hours > 0) return minutes > 0 ? `${hours} 小时 ${minutes} 分钟` : `${hours} 小时`
  if (minutes > 0) return `${minutes} 分钟`
  return `${Math.round(rawMs / 1000)} 秒`
}

/** Validates a custom time range against future bounds and an optional maxDays limit. */
export function validateCustomRange(
  startMs: number,
  endMs: number,
  options: ValidateCustomRangeOptions = {},
): CustomRangeValidation {
  const nowMs = options.nowMs ?? Date.now()
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || !Number.isFinite(nowMs)) {
    return {
      valid: false,
      reason: 'invalid',
      message: '请选择开始与结束时间',
      durationMs: 0,
      durationLabel: '',
    }
  }
  if (endMs > nowMs) {
    return {
      valid: false,
      reason: 'future',
      message: '结束时间不能晚于现在',
      durationMs: endMs - startMs,
      durationLabel: '',
    }
  }
  const durationMs = endMs - startMs
  if (durationMs <= 0) {
    return {
      valid: false,
      reason: 'order',
      message: '结束时间需晚于开始时间',
      durationMs,
      durationLabel: '',
    }
  }
  if (options.maxDays !== undefined && options.maxDays > 0 && durationMs > options.maxDays * DAY_MS) {
    return {
      valid: false,
      reason: 'exceedsMaxDays',
      message: `超出 ${options.maxDays} 天上限`,
      durationMs,
      durationLabel: '',
    }
  }

  const endParts = getBusinessDateParts(toInstant(endMs))
  const isEndOfDay =
    endParts !== null &&
    endParts.hour === 23 &&
    endParts.minute === 59 &&
    endParts.second === 59
  const remainderMs = ((endMs % 1000) + 1000) % 1000
  const displayMs = isEndOfDay ? durationMs + (1000 - remainderMs) : durationMs

  return {
    valid: true,
    message: '',
    durationMs,
    durationLabel: formatDurationLabel(displayMs, durationMs),
  }
}
