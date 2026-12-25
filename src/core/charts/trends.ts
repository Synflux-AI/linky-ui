import {
  addBusinessDays,
  formatBusinessDate,
  formatBusinessDateTime,
  getBusinessDateParts,
  parseBusinessDateTime,
  type DateInput,
} from '../businessTime.js'
import { addBusinessMonths, resolveTimeRange } from '../timeRange.js'

const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000
const MAX_SUBDAY_BUCKETS = 24 * 32
const MAX_DAY_BUCKETS = 367
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})(?:$| )/
const TREND_WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

export type TrendBucketGranularity = 'minute' | 'hour' | 'day'

export type TrendBucketRangePreset =
  | '1h'
  | '24h'
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this-month'
  | 'last-month'
  | 'this_month'
  | 'last_month'
  | 'custom'

export interface TrendBucketItem {
  key: string
  label: string
  startMs: number
  future: boolean
  weekend: boolean
}

export interface ComputeTrendBucketsOptions {
  range?: TrendBucketRangePreset
  now?: DateInput
  start?: DateInput
  end?: DateInput
  granularity?: TrendBucketGranularity
  completePeriod?: boolean
}

export interface TrendBucketsResult {
  granularity: TrendBucketGranularity
  keys: string[]
  future: boolean[]
  buckets: TrendBucketItem[]
}

export type TrendComparisonMode =
  | 'previous-period'
  | 'previous-week'
  | 'previous-month'
  | 'yesterday'
  | 'last_week'
  | 'last_month'

export interface TrendSeriesPointInput {
  timestamp?: DateInput
  key?: string
  value: number | null | undefined
}

export interface ComputeComparisonSeriesOptions {
  currentKeys: readonly string[]
  previousPoints: readonly TrendSeriesPointInput[]
  granularity: TrendBucketGranularity
  mode?: TrendComparisonMode
  shiftMs?: number
  aggregate?: 'sum' | 'avg' | 'last'
}

export interface ComparisonSeriesResult {
  mode: TrendComparisonMode
  granularity: TrendBucketGranularity
  values: Array<number | null>
  matchedCount: number
  byKey: Record<string, number | null>
}

export interface ComparisonLineMeta {
  label: string
  color: string
  opacity: number
  dash: string
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toMs(input: DateInput | undefined): number {
  if (input === undefined) return Number.NaN
  if (input instanceof Date) return input.getTime()
  if (typeof input === 'string') return parseBusinessDateTime(input).getTime()
  return typeof input === 'number' && Number.isFinite(input) ? input : Number.NaN
}

function weekdayOfKey(key: string): number | null {
  const match = DATE_PREFIX_RE.exec(key)
  if (!match) return null
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay()
}

/**
 * Formats an instant as a UTC+8 bucket key:
 * `day` -> `YYYY-MM-DD`, `hour` -> `YYYY-MM-DD HH:00`, `minute` -> `YYYY-MM-DD HH:mm`.
 */
export function getTrendBucketKey(value: DateInput, granularity: TrendBucketGranularity): string {
  const ms = toMs(value)
  if (!Number.isFinite(ms)) return ''
  if (granularity === 'day') return formatBusinessDate(ms)
  const parts = getBusinessDateParts(ms)
  if (!parts) return ''
  const date = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
  if (granularity === 'hour') return `${date} ${pad(parts.hour)}:00`
  return `${date} ${pad(parts.hour)}:${pad(parts.minute)}`
}

/** Formats a bucket key as a compact axis label (`MM/DD` for day, `HH:mm` for hour/minute). */
export function formatTrendBucketLabel(key: string, granularity: TrendBucketGranularity): string {
  if (granularity === 'day') return key.length >= 10 ? key.slice(5, 10).replace('-', '/') : key
  return key.length >= 16 ? key.slice(11, 16) : key
}

/** Returns the Chinese weekday name for a bucket key starting with `YYYY-MM-DD`. */
export function getTrendBucketWeekday(key: string): string {
  const day = weekdayOfKey(key)
  return day === null ? '' : (TREND_WEEKDAY_LABELS[day] ?? '')
}

/** Returns `true` only for `YYYY-MM-DD` day keys falling on Saturday or Sunday. */
export function isWeekendTrendBucket(key: string): boolean {
  if (!DATE_ONLY_RE.test(key)) return false
  const day = weekdayOfKey(key)
  return day === 0 || day === 6
}

/** Returns the UTC epoch milliseconds at the start of a UTC+8 bucket key. */
export function getTrendBucketStartMs(key: string, granularity: TrendBucketGranularity): number {
  if (granularity === 'day') {
    return parseBusinessDateTime(`${key}T00:00:00`).getTime()
  }
  return parseBusinessDateTime(`${key.replace(' ', 'T')}:00`).getTime()
}

function emptyBuckets(granularity: TrendBucketGranularity): TrendBucketsResult {
  return { granularity, keys: [], future: [], buckets: [] }
}

function resolveRangePreset(
  range: TrendBucketRangePreset,
  nowMs: number,
  startInput?: DateInput,
  endInput?: DateInput,
): { startMs: number; endMs: number } | null {
  if (range === 'custom' || (startInput !== undefined && endInput !== undefined)) {
    const startMs = toMs(startInput)
    const endMs = toMs(endInput)
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return null
    return { startMs, endMs }
  }
  if (range === '1h') return { startMs: nowMs - HOUR_MS, endMs: nowMs }
  if (range === '24h') return { startMs: nowMs - 24 * HOUR_MS, endMs: nowMs }
  const normalized = range === 'this_month'
    ? 'this-month'
    : range === 'last_month'
      ? 'last-month'
      : range
  if (normalized === 'yesterday' || normalized === 'last-month') {
    const resolved = resolveTimeRange(normalized, { nowMs })
    return { startMs: resolved.startMs, endMs: resolved.endMs }
  }
  const resolved = resolveTimeRange(normalized, { nowMs })
  return { startMs: resolved.startMs, endMs: nowMs }
}

/**
 * Generates contiguous UTC+8 trend buckets for presets or explicit bounds.
 * Completely independent of the host/browser local timezone.
 */
export function computeTrendBuckets(options: ComputeTrendBucketsOptions): TrendBucketsResult {
  const nowMs = options.now !== undefined ? toMs(options.now) : Date.now()
  const range: TrendBucketRangePreset = options.range ?? 'custom'
  const fallbackGranularity: TrendBucketGranularity = options.granularity ?? 'day'
  if (!Number.isFinite(nowMs)) return emptyBuckets(fallbackGranularity)

  const normRange = range === 'this_month' ? 'this-month' : range === 'last_month' ? 'last-month' : range

  if (normRange === 'this-month') {
    const parts = getBusinessDateParts(nowMs)
    if (!parts) return emptyBuckets('day')
    const granularity = options.granularity ?? 'day'
    if (granularity === 'day') {
      const lastDay = options.completePeriod
        ? new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate()
        : parts.day
      const keys = Array.from({ length: lastDay }, (_, i) => `${parts.year}-${pad(parts.month)}-${pad(i + 1)}`)
      const buckets: TrendBucketItem[] = keys.map((key) => {
        const startMs = getTrendBucketStartMs(key, 'day')
        return {
          key,
          label: formatTrendBucketLabel(key, 'day'),
          startMs,
          future: startMs > nowMs,
          weekend: isWeekendTrendBucket(key),
        }
      })
      return { granularity, keys, future: buckets.map((b) => b.future), buckets }
    }
  }

  if (normRange === 'today' || normRange === 'yesterday') {
    const parts = getBusinessDateParts(nowMs)
    if (!parts) return emptyBuckets(options.granularity ?? 'hour')
    const todayKey = formatBusinessDate(nowMs)
    const dayKey = normRange === 'yesterday' ? addBusinessDays(todayKey, -1) : todayKey
    const granularity = options.granularity ?? 'hour'
    if (granularity === 'day') {
      const startMs = getTrendBucketStartMs(dayKey, 'day')
      const bucket: TrendBucketItem = {
        key: dayKey,
        label: formatTrendBucketLabel(dayKey, 'day'),
        startMs,
        future: false,
        weekend: isWeekendTrendBucket(dayKey),
      }
      return { granularity, keys: [dayKey], future: [false], buckets: [bucket] }
    }
    if (granularity === 'hour') {
      const lastHour = normRange === 'yesterday' || options.completePeriod ? 23 : parts.hour
      const keys: string[] = []
      for (let h = 0; h <= lastHour; h += 1) keys.push(`${dayKey} ${pad(h)}:00`)
      const buckets: TrendBucketItem[] = keys.map((key) => {
        const startMs = getTrendBucketStartMs(key, 'hour')
        return {
          key,
          label: formatTrendBucketLabel(key, 'hour'),
          startMs,
          future: startMs > nowMs,
          weekend: false,
        }
      })
      return { granularity, keys, future: buckets.map((b) => b.future), buckets }
    }
  }

  if (normRange === '7d' || normRange === '30d') {
    const granularity = options.granularity ?? 'day'
    if (granularity === 'day') {
      const back = normRange === '7d' ? 6 : 29
      const todayKey = formatBusinessDate(nowMs)
      const keys: string[] = []
      for (let offset = -back; offset <= 0; offset += 1) {
        keys.push(addBusinessDays(todayKey, offset))
      }
      const buckets: TrendBucketItem[] = keys.map((key) => {
        const startMs = getTrendBucketStartMs(key, 'day')
        return {
          key,
          label: formatTrendBucketLabel(key, 'day'),
          startMs,
          future: startMs > nowMs,
          weekend: isWeekendTrendBucket(key),
        }
      })
      return { granularity, keys, future: buckets.map((b) => b.future), buckets }
    }
  }

  const bounds = resolveRangePreset(range, nowMs, options.start, options.end)
  if (!bounds) return emptyBuckets(fallbackGranularity)

  const spanMs = bounds.endMs - bounds.startMs
  const granularity: TrendBucketGranularity = options.granularity ?? (
    spanMs <= HOUR_MS ? 'minute' : spanMs <= 48 * HOUR_MS ? 'hour' : 'day'
  )

  const keys: string[] = []
  if (granularity === 'day') {
    let key = formatBusinessDate(bounds.startMs)
    const lastKey = bounds.endMs > bounds.startMs ? formatBusinessDate(bounds.endMs - 1) : key
    while (key && lastKey && key <= lastKey && keys.length < MAX_DAY_BUCKETS) {
      keys.push(key)
      key = addBusinessDays(key, 1)
    }
  } else {
    const stepMs = granularity === 'minute' ? MINUTE_MS : HOUR_MS
    const firstKey = getTrendBucketKey(bounds.startMs, granularity)
    let cursorMs = getTrendBucketStartMs(firstKey, granularity)
    if (bounds.startMs === bounds.endMs && firstKey) {
      keys.push(firstKey)
    } else {
      while (Number.isFinite(cursorMs) && cursorMs < bounds.endMs && keys.length < MAX_SUBDAY_BUCKETS) {
        keys.push(getTrendBucketKey(cursorMs, granularity))
        cursorMs += stepMs
      }
    }
  }

  const buckets: TrendBucketItem[] = keys.map((key) => {
    const startMs = getTrendBucketStartMs(key, granularity)
    return {
      key,
      label: formatTrendBucketLabel(key, granularity),
      startMs,
      future: startMs > nowMs,
      weekend: granularity === 'day' && isWeekendTrendBucket(key),
    }
  })

  return {
    granularity,
    keys,
    future: buckets.map((b) => b.future),
    buckets,
  }
}

/** Shifts a previous-period instant forward onto its corresponding current-period UTC+8 bucket key. */
export function shiftToCurrentBucketKey(
  previous: DateInput,
  mode: TrendComparisonMode,
  granularity: TrendBucketGranularity,
  shiftMs?: number,
): string {
  const prevMs = toMs(previous)
  if (!Number.isFinite(prevMs)) return ''
  if (mode === 'previous-month' || mode === 'last_month') {
    const shifted = addBusinessMonths(prevMs, 1)
    return getTrendBucketKey(shifted, granularity)
  }
  if (mode === 'previous-week' || mode === 'last_week') {
    return getTrendBucketKey(prevMs + 7 * DAY_MS, granularity)
  }
  if (mode === 'yesterday') {
    return getTrendBucketKey(prevMs + DAY_MS, granularity)
  }
  if (typeof shiftMs === 'number' && Number.isFinite(shiftMs)) {
    return getTrendBucketKey(prevMs + shiftMs, granularity)
  }
  return getTrendBucketKey(prevMs, granularity)
}

/** Returns neutral comparison overlay line metadata (label, color, opacity, dash). */
export function getComparisonLineMeta(
  mode: TrendComparisonMode,
  preset?: string,
): ComparisonLineMeta {
  if (mode === 'yesterday') {
    return {
      label: preset === 'yesterday' ? '前日同期' : '昨日同期',
      color: 'var(--lk-ink-3, #64748b)',
      opacity: 0.78,
      dash: '6 4',
    }
  }
  if (mode === 'previous-month' || mode === 'last_month') {
    return {
      label: '上月同期',
      color: 'var(--lk-ink-3, #64748b)',
      opacity: 0.78,
      dash: '2 4',
    }
  }
  if (mode === 'previous-week' || mode === 'last_week') {
    return {
      label: preset === '7d' ? '前 7 天' : '上周同期',
      color: 'var(--lk-ink-3, #64748b)',
      opacity: 0.78,
      dash: '2 4',
    }
  }
  return {
    label: '上期同期',
    color: 'var(--lk-ink-3, #64748b)',
    opacity: 0.78,
    dash: '6 4',
  }
}

function inferPreviousPeriodShiftMs(
  currentKeys: readonly string[],
  granularity: TrendBucketGranularity,
): number {
  if (currentKeys.length === 0) return 0
  const firstMs = getTrendBucketStartMs(currentKeys[0]!, granularity)
  const lastMs = getTrendBucketStartMs(currentKeys[currentKeys.length - 1]!, granularity)
  if (!Number.isFinite(firstMs) || !Number.isFinite(lastMs)) return 0
  const stepMs = granularity === 'minute' ? MINUTE_MS : granularity === 'hour' ? HOUR_MS : DAY_MS
  return Math.max(stepMs, lastMs - firstMs + stepMs)
}

/**
 * Aligns previous-period data points onto `currentKeys` for period-over-period comparison charts.
 * Preserves UTC+8 alignment including month-end clamping (e.g. Aug 31 -> Sep 30).
 */
export function computeComparisonSeries(
  options: ComputeComparisonSeriesOptions,
): ComparisonSeriesResult {
  const mode: TrendComparisonMode = options.mode ?? 'previous-period'
  const aggregate = options.aggregate ?? 'sum'
  const { currentKeys, previousPoints, granularity } = options

  const shiftMs = mode === 'previous-period'
    ? (typeof options.shiftMs === 'number' && Number.isFinite(options.shiftMs)
        ? options.shiftMs
        : inferPreviousPeriodShiftMs(currentKeys, granularity))
    : undefined

  const acc = new Map<string, { sum: number; count: number; last: number }>()
  const currentKeySet = new Set(currentKeys)

  for (const point of previousPoints) {
    if (typeof point.value !== 'number' || !Number.isFinite(point.value)) continue
    let targetKey = ''
    if (point.timestamp !== undefined) {
      targetKey = shiftToCurrentBucketKey(point.timestamp, mode, granularity, shiftMs)
    } else if (point.key) {
      const startMs = getTrendBucketStartMs(point.key, granularity)
      targetKey = Number.isFinite(startMs)
        ? shiftToCurrentBucketKey(startMs, mode, granularity, shiftMs)
        : ''
    }
    if (!targetKey || !currentKeySet.has(targetKey)) continue
    const prev = acc.get(targetKey)
    if (prev) {
      prev.sum += point.value
      prev.count += 1
      prev.last = point.value
    } else {
      acc.set(targetKey, { sum: point.value, count: 1, last: point.value })
    }
  }

  const byKey: Record<string, number | null> = {}
  let matchedCount = 0
  const values = currentKeys.map((key) => {
    const entry = acc.get(key)
    if (!entry) {
      byKey[key] = null
      return null
    }
    matchedCount += 1
    const val = aggregate === 'avg' ? entry.sum / entry.count : aggregate === 'last' ? entry.last : entry.sum
    byKey[key] = val
    return val
  })

  return {
    mode,
    granularity,
    values,
    matchedCount,
    byKey,
  }
}

export { formatBusinessDateTime }
