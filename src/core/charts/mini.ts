export type AvailabilityLevel = 'up' | 'high' | 'degraded' | 'down' | 'na'

export const AVAILABILITY_COLORS: Record<AvailabilityLevel, string> = {
  up: '#16a34a',
  high: '#4ade80',
  degraded: '#f59e0b',
  down: '#dc2626',
  na: '#e2e8f0',
}

export interface AvailabilityThresholds {
  up?: number
  high?: number
  degraded?: number
}

export interface AvailabilityBucketInput {
  key?: string | number
  label?: string
  ok?: number | null
  total?: number | null
  rate?: number | null
  pending?: boolean
  future?: boolean
}

export interface AvailabilityLayoutOptions {
  width?: number
  height?: number
  gap?: number
  radius?: number
  pendingFrom?: number
  thresholds?: AvailabilityThresholds
  colors?: Partial<Record<AvailabilityLevel, string>>
}

export interface AvailabilitySegmentLayout {
  index: number
  key: string | number
  label: string
  x: number
  y: number
  width: number
  height: number
  radius: number
  ok: number | null
  total: number | null
  ratio: number | null
  rate: number | null
  level: AvailabilityLevel
  color: string
  fillOpacity: number
  stroke: string
  strokeStyle: 'solid' | 'dashed'
  pending: boolean
  future: boolean
}

export interface AvailabilitySummary {
  ok: number | null
  total: number | null
  hasCounts: boolean
  ratio: number | null
  rate: number | null
  level: AvailabilityLevel
  validBuckets: number
  bucketCount: number
}

export interface AvailabilityLayout {
  width: number
  height: number
  gap: number
  segments: AvailabilitySegmentLayout[]
  summary: AvailabilitySummary
}

/** Classifies a 0–100 availability percentage into four flat status tiers. */
export function classifyAvailability(
  rate: number | null | undefined,
  thresholds: AvailabilityThresholds = {},
): AvailabilityLevel {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return 'na'
  const up = thresholds.up ?? 99.95
  const high = thresholds.high ?? 90
  const degraded = thresholds.degraded ?? 40
  if (rate >= up) return 'up'
  if (rate >= high) return 'high'
  if (rate >= degraded) return 'degraded'
  return 'down'
}

/**
 * Computes availability bar segments and aggregate summary while preserving
 * explicit `ok` / `total` numerator and denominator counts.
 */
export function computeAvailabilityLayout(
  items: readonly (AvailabilityBucketInput | number | null)[],
  options: AvailabilityLayoutOptions = {},
): AvailabilityLayout {
  const width = Number.isFinite(options.width) && (options.width as number) > 0 ? (options.width as number) : 160
  const height = Number.isFinite(options.height) && (options.height as number) > 0 ? (options.height as number) : 16
  const gap = Number.isFinite(options.gap) && (options.gap as number) >= 0 ? (options.gap as number) : 1.5
  const radius = Number.isFinite(options.radius) && (options.radius as number) >= 0 ? (options.radius as number) : 1.5
  const pendingFrom = options.pendingFrom ?? Number.POSITIVE_INFINITY
  const palette: Record<AvailabilityLevel, string> = {
    ...AVAILABILITY_COLORS,
    ...options.colors,
  }

  const n = items.length
  const totalGap = n > 1 ? gap * (n - 1) : 0
  const segWidth = n > 0 ? Math.max(0, (width - totalGap) / n) : 0

  let sumOk = 0
  let sumTotal = 0
  let anyCounts = false
  let rateSum = 0
  let rateCount = 0
  let validBuckets = 0

  const segments: AvailabilitySegmentLayout[] = items.map((rawItem, index) => {
    const item: AvailabilityBucketInput = typeof rawItem === 'number' || rawItem === null
      ? { rate: rawItem }
      : rawItem
    const future = Boolean(item.future) || index > pendingFrom
    const pending = Boolean(item.pending) || index === pendingFrom || future

    let ok: number | null = null
    let total: number | null = null
    let ratio: number | null = null
    let rate: number | null = null

    const hasExplicitCounts =
      typeof item.total === 'number' && Number.isFinite(item.total) && item.total >= 0
      && typeof item.ok === 'number' && Number.isFinite(item.ok)

    if (hasExplicitCounts) {
      total = Math.max(0, item.total as number)
      ok = total > 0 ? Math.max(0, Math.min(total, item.ok as number)) : 0
      if (!future && total > 0) {
        ratio = ok / total
        rate = ratio * 100
        sumOk += ok
        sumTotal += total
        anyCounts = true
        validBuckets += 1
      }
    } else if (!future && typeof item.rate === 'number' && Number.isFinite(item.rate)) {
      rate = Math.max(0, Math.min(100, item.rate))
      ratio = rate / 100
      rateSum += rate
      rateCount += 1
      validBuckets += 1
    }

    const level = future ? 'na' : classifyAvailability(rate, options.thresholds)
    const color = palette[level]
    const x = index * (segWidth + gap)

    return {
      index,
      key: item.key ?? index,
      label: item.label ?? '',
      x,
      y: 0,
      width: segWidth,
      height,
      radius: Math.min(radius, segWidth / 2, height / 2),
      ok,
      total,
      ratio,
      rate,
      level,
      color,
      fillOpacity: pending ? 0.35 : 1,
      stroke: pending ? color : 'transparent',
      strokeStyle: pending ? 'dashed' : 'solid',
      pending,
      future,
    }
  })

  let summaryRatio: number | null = null
  let summaryRate: number | null = null
  if (anyCounts && sumTotal > 0) {
    summaryRatio = sumOk / sumTotal
    summaryRate = summaryRatio * 100
  } else if (rateCount > 0) {
    summaryRate = rateSum / rateCount
    summaryRatio = summaryRate / 100
  }

  return {
    width,
    height,
    gap,
    segments,
    summary: {
      ok: anyCounts ? sumOk : null,
      total: anyCounts ? sumTotal : null,
      hasCounts: anyCounts,
      ratio: summaryRatio,
      rate: summaryRate,
      level: classifyAvailability(summaryRate, options.thresholds),
      validBuckets,
      bucketCount: n,
    },
  }
}

export const WATERFALL_PALETTE = [
  'var(--lk-primary-600, #475569)',
  '#0ea5e9',
  '#f59e0b',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
] as const

export interface WaterfallSegmentInput {
  key: string
  label: string
  durationMs?: number | null
  startMs?: number | null
  color?: string
}

export interface WaterfallMarkerInput {
  key: string
  label: string
  offsetMs?: number | null
  /** Optional segment key whose `startMs` is the marker zero point (e.g. TTFT relative to upstream). */
  relativeTo?: string
  color?: string
  notApplicable?: boolean
  note?: string
}

export interface WaterfallLayoutOptions {
  minWidthPct?: number
}

export interface WaterfallSegmentLayout {
  key: string
  label: string
  color: string
  durationMs: number | null
  startMs: number
  offsetPct: number
  widthPct: number
  present: boolean
}

export interface WaterfallMarkerLayout {
  key: string
  label: string
  color: string
  offsetMs: number | null
  absoluteMs: number | null
  leadStartMs: number
  leadOffsetPct: number
  leadWidthPct: number
  markerPct: number | null
  notApplicable: boolean
  note?: string
}

export interface WaterfallAxisTick {
  position: number
  valueMs: number
}

export interface WaterfallLayout {
  segments: WaterfallSegmentLayout[]
  markers: WaterfallMarkerLayout[]
  totalMs: number
  scaleEndMs: number
  hasPhaseData: boolean
  hasData: boolean
  ticks: WaterfallAxisTick[]
}

function sanitizeDuration(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

/**
 * Computes sequential (or explicitly offset) latency waterfall segment percentages,
 * marker positions (such as TTFT), and adaptive axis ticks.
 */
export function computeWaterfallLayout(
  segments: readonly WaterfallSegmentInput[],
  options: WaterfallLayoutOptions & { markers?: readonly WaterfallMarkerInput[] } = {},
): WaterfallLayout {
  const minWidthPct = Number.isFinite(options.minWidthPct) && (options.minWidthPct as number) >= 0
    ? (options.minWidthPct as number)
    : 1.5

  let cursor = 0
  let totalMs = 0
  let maxEndMs = 0
  const startByKey = new Map<string, number>()

  const rawSegments = segments.map((seg, index) => {
    const durationMs = sanitizeDuration(seg.durationMs)
    const explicitStart = sanitizeDuration(seg.startMs)
    const startMs = explicitStart ?? cursor
    startByKey.set(seg.key, startMs)
    if (durationMs !== null) {
      totalMs += durationMs
      const endMs = startMs + durationMs
      if (endMs > maxEndMs) maxEndMs = endMs
      cursor = explicitStart !== null ? Math.max(cursor, endMs) : cursor + durationMs
    }
    return {
      key: seg.key,
      label: seg.label,
      color: seg.color ?? WATERFALL_PALETTE[index % WATERFALL_PALETTE.length]!,
      durationMs,
      startMs,
      present: durationMs !== null,
    }
  })

  const rawMarkers = (options.markers ?? []).map((marker) => {
    const offsetMs = sanitizeDuration(marker.offsetMs)
    const leadStartMs = marker.relativeTo ? (startByKey.get(marker.relativeTo) ?? 0) : 0
    const absoluteMs = offsetMs !== null ? leadStartMs + offsetMs : null
    if (absoluteMs !== null && absoluteMs > maxEndMs) maxEndMs = absoluteMs
    return {
      key: marker.key,
      label: marker.label,
      color: marker.color ?? '#f59e0b',
      offsetMs,
      absoluteMs,
      leadStartMs,
      notApplicable: Boolean(marker.notApplicable) && offsetMs === null,
      note: marker.note,
    }
  })

  const hasPhaseData = rawSegments.some((seg) => seg.present)
  const hasData = hasPhaseData || rawMarkers.some((marker) => marker.absoluteMs !== null)
  const scaleEndMs = Math.max(totalMs, maxEndMs, 1)

  const pct = (value: number): number => Math.min(100, Math.max(0, (value / scaleEndMs) * 100))

  const laidOutSegments: WaterfallSegmentLayout[] = rawSegments.map((seg) => {
    if (!seg.present) {
      return { ...seg, offsetPct: 0, widthPct: 0 }
    }
    const rawOffsetPct = pct(seg.startMs)
    const rawWidthPct = pct(seg.durationMs ?? 0)
    const widthPct = Math.min(100, Math.max(rawWidthPct, minWidthPct))
    const offsetPct = Math.min(rawOffsetPct, Math.max(0, 100 - widthPct))
    return {
      ...seg,
      offsetPct,
      widthPct,
    }
  })

  const laidOutMarkers: WaterfallMarkerLayout[] = rawMarkers.map((marker) => {
    if (marker.absoluteMs === null) {
      return {
        ...marker,
        leadOffsetPct: 0,
        leadWidthPct: 0,
        markerPct: null,
      }
    }
    const rawLeadOffsetPct = pct(marker.leadStartMs)
    const rawLeadWidthPct = pct(marker.absoluteMs - marker.leadStartMs)
    const leadWidthPct = Math.min(100, Math.max(rawLeadWidthPct, minWidthPct))
    const leadOffsetPct = Math.min(rawLeadOffsetPct, Math.max(0, 100 - leadWidthPct))
    return {
      ...marker,
      leadOffsetPct,
      leadWidthPct,
      markerPct: pct(marker.absoluteMs),
    }
  })

  const positions = !hasData ? [] : (scaleEndMs <= 4 ? [0, 1] : [0, 0.25, 0.5, 0.75, 1])
  const ticks: WaterfallAxisTick[] = positions.map((position) => ({
    position,
    valueMs: scaleEndMs * position,
  }))

  return {
    segments: laidOutSegments,
    markers: laidOutMarkers,
    totalMs,
    scaleEndMs,
    hasPhaseData,
    hasData,
    ticks,
  }
}

export type TimelineTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'alert' | 'err'

const TIMELINE_TONE_COLORS: Record<TimelineTone, string> = {
  neutral: 'var(--lk-ink-4, #94a3b8)',
  brand: 'var(--lk-primary-600, #475569)',
  ok: 'var(--lk-ok, #15803d)',
  warn: 'var(--lk-warn, #b45309)',
  alert: 'var(--lk-alert, #c2410c)',
  err: 'var(--lk-err, #b91c1c)',
}

export interface TimelineSegmentInput {
  key?: string | number
  label?: string
  start?: number | null
  end?: number | null
  value?: number | null
  tone?: TimelineTone
  color?: string
  opacity?: number
  borderColor?: string
  borderStyle?: 'solid' | 'dashed'
}

export interface TimelineLayoutOptions {
  width?: number
  height?: number
  gap?: number
  radius?: number
  maxValue?: number
  minSegmentHeight?: number
  minSegmentWidth?: number
  domainStart?: number
  domainEnd?: number
}

export interface TimelineSegmentLayout {
  index: number
  key: string | number
  label: string
  x: number
  y: number
  width: number
  height: number
  radius: number
  color: string
  opacity: number
  borderColor: string
  borderStyle: 'solid' | 'dashed'
  tone: TimelineTone
  value: number | null
  start: number | null
  end: number | null
}

export interface TimelineLayout {
  mode: 'equal' | 'time'
  width: number
  height: number
  segments: TimelineSegmentLayout[]
}

/**
 * Computes geometry for a compact event/status timeline strip.
 * Uses proportional time positioning when finite start/end bounds exist, otherwise equal-width slots.
 */
export function computeTimelineLayout(
  items: readonly TimelineSegmentInput[],
  options: TimelineLayoutOptions = {},
): TimelineLayout {
  const width = Number.isFinite(options.width) && (options.width as number) > 0 ? (options.width as number) : 160
  const height = Number.isFinite(options.height) && (options.height as number) > 0 ? (options.height as number) : 16
  const gap = Number.isFinite(options.gap) && (options.gap as number) >= 0 ? (options.gap as number) : 1.5
  const radius = Number.isFinite(options.radius) && (options.radius as number) >= 0 ? (options.radius as number) : 1.5
  const minSegH = Number.isFinite(options.minSegmentHeight) && (options.minSegmentHeight as number) > 0
    ? Math.min(height, options.minSegmentHeight as number)
    : Math.min(height, 1)
  const minSegW = Number.isFinite(options.minSegmentWidth) && (options.minSegmentWidth as number) > 0
    ? (options.minSegmentWidth as number)
    : 2

  if (items.length === 0) {
    return { mode: 'equal', width, height, segments: [] }
  }

  const timeBounds = items
    .filter((item) => typeof item.start === 'number' && Number.isFinite(item.start))
    .map((item) => {
      const start = item.start as number
      const end = typeof item.end === 'number' && Number.isFinite(item.end) && item.end >= start ? item.end : start
      return { start, end }
    })
  const hasExplicitDomain =
    typeof options.domainStart === 'number' && Number.isFinite(options.domainStart)
    && typeof options.domainEnd === 'number' && Number.isFinite(options.domainEnd)
    && options.domainEnd > options.domainStart
  const useTimeMode = timeBounds.length > 0 && (hasExplicitDomain || timeBounds.length === items.length)

  const domainStart = hasExplicitDomain
    ? (options.domainStart as number)
    : (timeBounds.length ? Math.min(...timeBounds.map((b) => b.start)) : 0)
  const rawDomainEnd = hasExplicitDomain
    ? (options.domainEnd as number)
    : (timeBounds.length ? Math.max(...timeBounds.map((b) => b.end)) : 1)
  const domainEnd = rawDomainEnd > domainStart ? rawDomainEnd : domainStart + 1
  const domainSpan = domainEnd - domainStart

  const positiveValues = items
    .map((item) => (typeof item.value === 'number' && Number.isFinite(item.value) && item.value > 0 ? item.value : 0))
  const maxVal = Math.max(
    Number.isFinite(options.maxValue) && (options.maxValue as number) > 0 ? (options.maxValue as number) : 0,
    ...positiveValues,
  )

  const totalGap = items.length > 1 ? gap * (items.length - 1) : 0
  const equalWidth = Math.max(0, (width - totalGap) / items.length)

  const segments: TimelineSegmentLayout[] = []
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]!
    const tone: TimelineTone = item.tone ?? 'neutral'
    const color = item.color ?? TIMELINE_TONE_COLORS[tone]
    const opacity = typeof item.opacity === 'number' && Number.isFinite(item.opacity)
      ? Math.max(0, Math.min(1, item.opacity))
      : 1
    const hasVal = typeof item.value === 'number' && Number.isFinite(item.value)
    const segH = hasVal
      ? (maxVal > 0 && (item.value as number) > 0
          ? Math.max(minSegH, Math.min(height, ((item.value as number) / maxVal) * height))
          : minSegH)
      : height
    const y = height - segH

    let x: number
    let segW: number
    let start: number | null = null
    let end: number | null = null

    if (useTimeMode && typeof item.start === 'number' && Number.isFinite(item.start)) {
      start = item.start
      end = typeof item.end === 'number' && Number.isFinite(item.end) && item.end >= item.start ? item.end : item.start
      const isOutOfBounds = end > start
        ? (end <= domainStart || start >= domainEnd)
        : (start < domainStart || start > domainEnd)
      if (isOutOfBounds) continue
      const startRatio = Math.max(0, Math.min(1, (start - domainStart) / domainSpan))
      const endRatio = Math.max(startRatio, Math.min(1, (end - domainStart) / domainSpan))
      segW = Math.min(width, Math.max(minSegW, (endRatio - startRatio) * width))
      x = Math.min(startRatio * width, Math.max(0, width - segW))
    } else {
      x = index * (equalWidth + gap)
      segW = equalWidth
    }

    segments.push({
      index,
      key: item.key ?? index,
      label: item.label ?? '',
      x,
      y,
      width: segW,
      height: segH,
      radius: Math.min(radius, segW / 2, segH / 2),
      color,
      opacity,
      borderColor: item.borderColor ?? 'transparent',
      borderStyle: item.borderStyle ?? 'solid',
      tone,
      value: hasVal ? (item.value as number) : null,
      start,
      end,
    })
  }

  return {
    mode: useTimeMode ? 'time' : 'equal',
    width,
    height,
    segments,
  }
}

export interface SparklinePoint {
  index: number
  x: number
  y: number
  value: number
}

export interface SparklineOptions {
  width?: number
  height?: number
  padding?: number
  min?: number
  max?: number
  nullMode?: 'break' | 'skip'
}

export interface SparklinePathResult {
  width: number
  height: number
  linePath: string
  areaPath: string
  pointsAttr: string
  points: SparklinePoint[]
  isolatedPoints: SparklinePoint[]
  min: number | null
  max: number | null
  isEmpty: boolean
  isSingle: boolean
  isFlat: boolean
}

/**
 * Computes SVG polyline, path, and closed area path strings for a compact sparkline.
 * Safely handles empty, single-point, flat, and non-finite inputs.
 */
export function computeSparklinePath(
  values: readonly (number | null | undefined)[],
  options: SparklineOptions = {},
): SparklinePathResult {
  const width = Number.isFinite(options.width) && (options.width as number) > 0 ? (options.width as number) : 64
  const height = Number.isFinite(options.height) && (options.height as number) > 0 ? (options.height as number) : 20
  const rawPad = Number.isFinite(options.padding) && (options.padding as number) >= 0 ? (options.padding as number) : 2
  const pad = Math.min(rawPad, Math.max(0, (height - 1) / 2))
  const nullMode = options.nullMode ?? 'break'

  const series: Array<{ index: number; value: number | null }> = nullMode === 'skip'
    ? values
        .map((v, index) => ({ index, value: typeof v === 'number' && Number.isFinite(v) ? v : null }))
        .filter((entry): entry is { index: number; value: number } => entry.value !== null)
    : values.map((v, index) => ({ index, value: typeof v === 'number' && Number.isFinite(v) ? v : null }))

  const finiteVals = series
    .map((entry) => entry.value)
    .filter((v): v is number => v !== null)

  if (finiteVals.length === 0) {
    return {
      width,
      height,
      linePath: '',
      areaPath: '',
      pointsAttr: '',
      points: [],
      isolatedPoints: [],
      min: null,
      max: null,
      isEmpty: true,
      isSingle: false,
      isFlat: false,
    }
  }

  const dataMin = Math.min(...finiteVals)
  const dataMax = Math.max(...finiteVals)
  const min = typeof options.min === 'number' && Number.isFinite(options.min) ? options.min : dataMin
  const max = typeof options.max === 'number' && Number.isFinite(options.max) ? options.max : dataMax
  const isFlat = !(max > min)
  const innerH = Math.max(0, height - pad * 2)
  const baselineY = height - pad
  const denomX = Math.max(1, series.length - 1)

  if (finiteVals.length === 1) {
    const single = series.find((entry) => entry.value !== null)!
    const x = series.length === 1 ? width / 2 : (series.indexOf(single) / denomX) * width
    const y = height / 2
    const pt: SparklinePoint = { index: single.index, x, y, value: single.value! }
    return {
      width,
      height,
      linePath: '',
      areaPath: '',
      pointsAttr: `${x.toFixed(1)},${y.toFixed(1)}`,
      points: [pt],
      isolatedPoints: [pt],
      min: dataMin,
      max: dataMax,
      isEmpty: false,
      isSingle: true,
      isFlat: true,
    }
  }

  const points: SparklinePoint[] = []
  const runs: SparklinePoint[][] = []
  let currentRun: SparklinePoint[] = []

  for (let i = 0; i < series.length; i += 1) {
    const entry = series[i]!
    if (entry.value === null) {
      if (currentRun.length > 0) {
        runs.push(currentRun)
        currentRun = []
      }
      continue
    }
    const x = (i / denomX) * width
    const y = isFlat
      ? height / 2
      : pad + (1 - Math.max(0, Math.min(1, (entry.value - min) / (max - min)))) * innerH
    const pt: SparklinePoint = { index: entry.index, x, y, value: entry.value }
    points.push(pt)
    currentRun.push(pt)
  }
  if (currentRun.length > 0) runs.push(currentRun)

  const lineSubpaths: string[] = []
  const areaSubpaths: string[] = []
  const isolatedPoints: SparklinePoint[] = []
  for (const run of runs) {
    if (run.length < 2) {
      if (run[0]) isolatedPoints.push(run[0])
      continue
    }
    const first = run[0]!
    const last = run[run.length - 1]!
    const coords = run.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    lineSubpaths.push(coords)
    areaSubpaths.push(`${coords} L${last.x.toFixed(1)} ${baselineY.toFixed(1)} L${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`)
  }

  return {
    width,
    height,
    linePath: lineSubpaths.join(' '),
    areaPath: areaSubpaths.join(' '),
    pointsAttr: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    points,
    isolatedPoints,
    min: dataMin,
    max: dataMax,
    isEmpty: false,
    isSingle: false,
    isFlat,
  }
}
