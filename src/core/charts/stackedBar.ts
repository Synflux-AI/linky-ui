import { OTHER_COLOR } from '../paletteNeutral.js'
import type { ChartPlotRect } from './bubble.js'
import { isWeekendTrendBucket } from './trends.js'

/** Brand-free neutral-first chart palette (reads `--lk-primary-600` when provided). */
export const CHART_SERIES_PALETTE = [
  'var(--lk-primary-600, #475569)',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
] as const

const NICE_STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const
const RIGHT_AXIS_TOPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1] as const

export interface StackedBarBucketInput {
  key: string
  label: string
  total?: number
  future?: boolean
  segments?: Record<string, number>
}

export interface StackedOverlayLineInput {
  key: string
  label: string
  points: readonly (number | null | undefined)[]
  axis?: 'left' | 'right'
  color?: string
  opacity?: number
  dash?: string
  strokeWidth?: number
}

export interface StackedBarPadding {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export interface StackedBarLayoutOptions {
  width?: number
  height?: number
  padding?: StackedBarPadding
  maxLegend?: number
  palette?: readonly string[]
  colorMap?: Record<string, string>
  barColor?: string
  seriesOrder?: readonly string[]
  aggregateKeys?: readonly string[]
  hiddenKeys?: readonly string[]
  otherKey?: string
  integerTicks?: boolean
  barRadius?: number
  maxBarWidth?: number
  barWidthRatio?: number
  minLabelGap?: number
  highlightWeekends?: boolean
  overlayLines?: readonly StackedOverlayLineInput[]
  rightAxisAutoScale?: boolean
}

export interface StackedBarLegendEntry {
  key: string
  color: string
  total: number
  hidden: boolean
  isAggregate: boolean
}

export interface StackedBarSegmentLayout {
  key: string
  value: number
  y: number
  height: number
  color: string
  path: string
}

export interface StackedBarColumnLayout {
  index: number
  key: string
  label: string
  slotX: number
  slotCx: number
  barX: number
  barWidth: number
  total: number
  rawTotal: number
  segments: StackedBarSegmentLayout[]
  empty: boolean
  future: boolean
  weekend: boolean
  showLabel: boolean
}

export interface StackedAxisTick {
  value: number
  y: number
}

export interface StackedRightAxisTick {
  ratio: number
  value: number
  y: number
}

export interface StackedOverlayNode {
  index: number
  x: number
  y: number
  value: number
  showDot: boolean
}

export interface StackedOverlayLineLayout {
  key: string
  label: string
  axis: 'left' | 'right'
  color: string
  opacity: number
  dash?: string
  strokeWidth: number
  path: string
  nodes: Array<StackedOverlayNode | null>
}

export interface StackedBarLayout {
  width: number
  height: number
  plot: ChartPlotRect
  slotWidth: number
  barWidth: number
  niceMax: number
  yTicks: StackedAxisTick[]
  hasRightAxis: boolean
  rightAxisMax: number
  rightAxisTicks: StackedRightAxisTick[]
  legend: StackedBarLegendEntry[]
  columns: StackedBarColumnLayout[]
  totals: number[]
  overlayLines: StackedOverlayLineLayout[]
}

function nonNeg(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * Generates a top-corners-only rounded SVG bar path so stacked segments sit flush
 * without gaps at their shared horizontal edges.
 */
export function barSegmentPath(x: number, y: number, w: number, h: number, radius: number): string {
  const safeW = Math.max(0, Number.isFinite(w) ? w : 0)
  const safeH = Math.max(0, Number.isFinite(h) ? h : 0)
  const r = Math.max(0, Math.min(Number.isFinite(radius) ? radius : 0, safeH, safeW / 2))
  const bottom = y + safeH
  return `M${x},${bottom}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + safeW - r}A${r},${r} 0 0 1 ${x + safeW},${y + r}V${bottom}Z`
}

/**
 * Computes a tight nice ceiling for a 4-interval vertical axis (1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10).
 * Safely handles zero, negative, non-finite, subnormal, and near-MAX_VALUE inputs.
 */
export function niceAxisMax(
  maxValue: number,
  options: { steps?: number; integer?: boolean } = {},
): number {
  const steps = Math.max(1, Math.floor(options.steps ?? 4))
  if (!Number.isFinite(maxValue) || maxValue <= 0) return options.integer ? steps : 1
  const rawStep = maxValue / steps
  if (rawStep === 0) return Number((maxValue * steps).toPrecision(12)) || maxValue

  if (options.integer) {
    const unit = Math.max(1, 10 ** Math.floor(Math.log10(rawStep)))
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const scaledUnit = unit * 10 ** attempt
      for (const s of NICE_STEPS) {
        const candidateStep = Number((s * scaledUnit).toPrecision(12))
        if (Number.isInteger(candidateStep) && candidateStep >= rawStep) {
          const total = candidateStep * steps
          if (Number.isFinite(total)) return total
        }
      }
    }
    const fallback = Math.ceil(rawStep) * steps
    return Number.isFinite(fallback) ? fallback : maxValue
  }

  let exp = Math.floor(Math.log10(rawStep))
  let unit = 10 ** exp
  if (unit === 0) {
    exp += 1
    unit = 10 ** exp
  }
  for (let attempt = 0; attempt < 3; attempt += 1) {
    for (const s of NICE_STEPS) {
      const candidate = Number((s * unit * steps).toPrecision(12))
      if (Number.isFinite(candidate) && candidate >= maxValue) return candidate
    }
    exp += 1
    unit = 10 ** exp
  }
  return maxValue
}

/**
 * Ranks stacked series keys by non-negative total descending, respecting explicit ordering
 * and placing aggregate keys (plus overflow `otherKey`) at the end.
 */
export function rankStackedSeries(
  buckets: readonly StackedBarBucketInput[],
  options: {
    maxLegend?: number
    palette?: readonly string[]
    colorMap?: Record<string, string>
    seriesOrder?: readonly string[]
    aggregateKeys?: readonly string[]
    otherKey?: string
    hiddenKeys?: readonly string[]
  } = {},
): { keys: string[]; colorOf: (key: string) => string; entries: StackedBarLegendEntry[] } {
  const maxLegend = Math.max(0, Math.floor(options.maxLegend ?? 8))
  const otherKey = options.otherKey ?? 'Other'
  const palette = options.palette && options.palette.length > 0 ? options.palette : CHART_SERIES_PALETTE
  const aggregateSet = new Set(options.aggregateKeys ?? [])
  const hiddenSet = new Set(options.hiddenKeys ?? [])

  const totals = new Map<string, number>()
  for (const bucket of buckets) {
    if (bucket.future || !bucket.segments) continue
    for (const [key, raw] of Object.entries(bucket.segments)) {
      const val = nonNeg(raw)
      if (val > 0 || !totals.has(key)) {
        totals.set(key, (totals.get(key) ?? 0) + val)
      }
    }
  }

  const fixedIndex = (key: string): number => {
    const idx = options.seriesOrder?.indexOf(key) ?? -1
    return idx < 0 ? Number.POSITIVE_INFINITY : idx
  }

  const hasExplicitOther = totals.has(otherKey)
  const explicitOtherTotal = totals.get(otherKey) ?? 0
  const aggregates = [...totals.keys()].filter((key) => key !== otherKey && aggregateSet.has(key))
  const ranked = [...totals.entries()]
    .filter(([key]) => key !== otherKey && !aggregateSet.has(key))
    .sort((a, b) => {
      const orderDiff = fixedIndex(a[0]) - fixedIndex(b[0])
      if (Number.isFinite(orderDiff) && orderDiff !== 0) return orderDiff
      return b[1] - a[1] || a[0].localeCompare(b[0])
    })

  const top = ranked.slice(0, maxLegend)
  const overflow = ranked.slice(maxLegend)
  const overflowTotal = overflow.reduce((sum, [, val]) => sum + val, 0)
  const assigned = new Map<string, string>()
  top.forEach(([key], i) => {
    assigned.set(key, palette[i % palette.length] ?? OTHER_COLOR)
  })

  const colorOf = (key: string): string => options.colorMap?.[key] ?? assigned.get(key) ?? OTHER_COLOR
  const entries: StackedBarLegendEntry[] = top.map(([key, total]) => ({
    key,
    color: colorOf(key),
    total,
    hidden: hiddenSet.has(key),
    isAggregate: false,
  }))
  for (const key of aggregates) {
    entries.push({
      key,
      color: colorOf(key),
      total: totals.get(key) ?? 0,
      hidden: hiddenSet.has(key),
      isAggregate: true,
    })
  }
  const combinedOtherTotal = explicitOtherTotal + overflowTotal
  if (hasExplicitOther || overflow.length > 0) {
    entries.push({
      key: otherKey,
      color: options.colorMap?.[otherKey] ?? OTHER_COLOR,
      total: combinedOtherTotal,
      hidden: hiddenSet.has(otherKey),
      isAggregate: true,
    })
  }

  return {
    keys: entries.map((e) => e.key),
    colorOf,
    entries,
  }
}

/**
 * Computes pure stacked bar geometry, nice Y ticks, column totals, weekend shading flags,
 * and optional left/right-axis overlay trend lines.
 */
export function computeStackedBarLayout(
  buckets: readonly StackedBarBucketInput[],
  options: StackedBarLayoutOptions = {},
): StackedBarLayout {
  const width = Number.isFinite(options.width) && (options.width as number) > 0 ? (options.width as number) : 640
  const height = Number.isFinite(options.height) && (options.height as number) > 0 ? (options.height as number) : 200
  const otherKey = options.otherKey ?? 'Other'
  const barRadius = Number.isFinite(options.barRadius) && (options.barRadius as number) >= 0 ? (options.barRadius as number) : 2
  const maxBarWidth = Number.isFinite(options.maxBarWidth) && (options.maxBarWidth as number) > 0 ? (options.maxBarWidth as number) : 28
  const barWidthRatio = Number.isFinite(options.barWidthRatio) && (options.barWidthRatio as number) > 0
    ? Math.min(1, options.barWidthRatio as number)
    : 0.7
  const minLabelGap = Number.isFinite(options.minLabelGap) && (options.minLabelGap as number) >= 0
    ? (options.minLabelGap as number)
    : 40
  const highlightWeekends = options.highlightWeekends ?? true
  const hiddenSet = new Set(options.hiddenKeys ?? [])
  const aggregateSet = new Set(options.aggregateKeys ?? [])

  const rawOverlay = options.overlayLines ?? []
  const overlaySlices = rawOverlay.map((line) => ({
    line,
    axis: line.axis ?? 'left',
    points: line.points.slice(0, buckets.length),
  }))
  const hasRightAxis = overlaySlices.some(
    (entry) => entry.axis === 'right' && entry.points.some((v) => typeof v === 'number' && Number.isFinite(v)),
  )

  const padLeft = options.padding?.left ?? 48
  const padRight = options.padding?.right ?? (hasRightAxis ? 38 : 12)
  const padTop = options.padding?.top ?? 12
  const padBottom = options.padding?.bottom ?? 26
  const plot: ChartPlotRect = {
    left: padLeft,
    top: padTop,
    width: Math.max(0, width - padLeft - padRight),
    height: Math.max(0, height - padTop - padBottom),
  }

  const ranked = rankStackedSeries(buckets, {
    maxLegend: options.maxLegend,
    palette: options.palette,
    colorMap: options.colorMap,
    seriesOrder: options.seriesOrder,
    aggregateKeys: options.aggregateKeys,
    otherKey,
    hiddenKeys: options.hiddenKeys,
  })
  const hasBreakdown = buckets.some((b) => b.segments && Object.keys(b.segments).length > 0)
  const primaryBarColor = options.barColor ?? options.palette?.[0] ?? CHART_SERIES_PALETTE[0]
  const knownTopKeys = new Set(ranked.entries.filter((entry) => entry.key !== otherKey).map((entry) => entry.key))

  const visibleSegmentsPerBucket = buckets.map((bucket) => {
    if (bucket.future) return [] as Array<{ key: string; value: number; color: string }>
    if (!hasBreakdown || !bucket.segments) {
      const value = nonNeg(bucket.total)
      if (value <= 0 || hiddenSet.has('__single__')) return []
      return [{ key: '__single__', value, color: primaryBarColor }]
    }
    const segs: Array<{ key: string; value: number; color: string }> = []
    let overflowSum = 0
    for (const [key, raw] of Object.entries(bucket.segments)) {
      const value = nonNeg(raw)
      if (value <= 0) continue
      if (knownTopKeys.has(key)) {
        if (!hiddenSet.has(key)) segs.push({ key, value, color: ranked.colorOf(key) })
      } else {
        overflowSum += value
      }
    }
    segs.sort((a, b) => Number(aggregateSet.has(a.key)) - Number(aggregateSet.has(b.key)) || b.value - a.value)
    if (overflowSum > 0 && !hiddenSet.has(otherKey)) {
      segs.push({ key: otherKey, value: overflowSum, color: options.colorMap?.[otherKey] ?? OTHER_COLOR })
    }
    return segs
  })

  const totals = visibleSegmentsPerBucket.map((segs) => segs.reduce((sum, s) => sum + s.value, 0))
  const barMax = totals.length ? Math.max(...totals) : 0
  let leftOverlayMax = 0
  for (const entry of overlaySlices) {
    if (entry.axis !== 'left') continue
    for (const raw of entry.points) {
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > leftOverlayMax) leftOverlayMax = raw
    }
  }
  const niceMax = niceAxisMax(Math.max(barMax, leftOverlayMax), { steps: 4, integer: options.integerTicks })
  const yTicks: StackedAxisTick[] = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    value: Number((t * niceMax).toPrecision(12)),
    y: plot.top + plot.height - t * plot.height,
  }))

  let rightAxisMax = 1
  if (hasRightAxis && options.rightAxisAutoScale) {
    let maxRatio = 0
    for (const entry of overlaySlices) {
      if (entry.axis !== 'right') continue
      for (const raw of entry.points) {
        if (typeof raw === 'number' && Number.isFinite(raw)) {
          maxRatio = Math.max(maxRatio, Math.max(0, Math.min(1, raw)))
        }
      }
    }
    rightAxisMax = RIGHT_AXIS_TOPS.find((top) => maxRatio <= top) ?? 1
  }
  const rightAxisTicks: StackedRightAxisTick[] = hasRightAxis
    ? [0, 0.5, 1].map((ratio) => ({
        ratio,
        value: Number((ratio * rightAxisMax).toPrecision(12)),
        y: plot.top + plot.height - ratio * plot.height,
      }))
    : []

  const n = buckets.length
  const slotWidth = n > 0 ? plot.width / n : plot.width
  const barWidth = Math.max(0, Math.min(maxBarWidth, slotWidth * barWidthRatio))
  const maxLabels = Math.max(1, Math.min(10, Math.floor(Math.max(0, plot.width) / Math.max(1, minLabelGap))))
  const cadence = Math.max(1, Math.ceil(n / maxLabels))

  const columns: StackedBarColumnLayout[] = buckets.map((bucket, index) => {
    const slotX = plot.left + slotWidth * index
    const slotCx = slotX + slotWidth * 0.5
    const barX = slotCx - barWidth / 2
    const visibleSegs = visibleSegmentsPerBucket[index] ?? []
    const visibleTotal = totals[index] ?? 0
    const rawTotal = bucket.future
      ? 0
      : (hasBreakdown && bucket.segments
          ? Object.values(bucket.segments).reduce((sum, raw) => sum + nonNeg(raw), 0)
          : nonNeg(bucket.total))

    let yCursor = plot.top + plot.height
    const segments: StackedBarSegmentLayout[] = visibleSegs.map((seg, segIdx) => {
      const ratio = niceMax > 0 ? seg.value / niceMax : 0
      const segHeight = seg.value > 0 && plot.height > 0 ? Math.max(1, ratio * plot.height) : 0
      yCursor -= segHeight
      const radius = segIdx === visibleSegs.length - 1 ? barRadius : 0
      return {
        key: seg.key,
        value: seg.value,
        y: yCursor,
        height: segHeight,
        color: seg.color,
        path: barSegmentPath(barX, yCursor, barWidth, segHeight, radius),
      }
    })

    const showLabel = index === n - 1 || (index % cadence === 0 && (n - 1 - index) * slotWidth >= minLabelGap)
    return {
      index,
      key: bucket.key,
      label: bucket.label,
      slotX,
      slotCx,
      barX,
      barWidth,
      total: visibleTotal,
      rawTotal,
      segments,
      empty: segments.length === 0 && visibleTotal === 0,
      future: Boolean(bucket.future),
      weekend: highlightWeekends && isWeekendTrendBucket(bucket.key),
      showLabel,
    }
  })

  const overlayLines: StackedOverlayLineLayout[] = overlaySlices.map(({ line, axis, points }) => {
    const rawNodes: Array<{ index: number; x: number; y: number; value: number } | null> = buckets.map((_, idx) => {
      const val = points[idx]
      if (typeof val !== 'number' || !Number.isFinite(val)) return null
      const x = plot.left + slotWidth * (idx + 0.5)
      if (axis === 'right') {
        const clamped = Math.max(0, Math.min(1, val))
        const y = plot.top + plot.height - (clamped / rightAxisMax) * plot.height
        return { index: idx, x, y, value: clamped }
      }
      const clamped = Math.max(0, val)
      const y = plot.top + plot.height - (niceMax > 0 ? clamped / niceMax : 0) * plot.height
      return { index: idx, x, y, value: clamped }
    })

    let path = ''
    let penDown = false
    for (const node of rawNodes) {
      if (!node) {
        penDown = false
        continue
      }
      path += `${penDown ? 'L' : 'M'}${node.x.toFixed(1)} ${node.y.toFixed(1)} `
      penDown = true
    }

    const nodes: Array<StackedOverlayNode | null> = rawNodes.map((node, idx) => {
      if (!node) return null
      const isolated = rawNodes[idx - 1] == null && rawNodes[idx + 1] == null
      return { ...node, showDot: slotWidth >= 8 || isolated }
    })

    return {
      key: line.key,
      label: line.label,
      axis,
      color: line.color ?? (axis === 'right' ? '#f59e0b' : 'var(--lk-ink-3, #64748b)'),
      opacity: typeof line.opacity === 'number' && Number.isFinite(line.opacity) ? line.opacity : 1,
      dash: line.dash,
      strokeWidth: typeof line.strokeWidth === 'number' && Number.isFinite(line.strokeWidth) && line.strokeWidth > 0
        ? line.strokeWidth
        : 1.5,
      path: path.trim(),
      nodes,
    }
  })

  return {
    width,
    height,
    plot,
    slotWidth,
    barWidth,
    niceMax,
    yTicks,
    hasRightAxis,
    rightAxisMax,
    rightAxisTicks,
    legend: ranked.entries,
    columns,
    totals,
    overlayLines,
  }
}
