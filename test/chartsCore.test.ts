import { describe, expect, it } from 'bun:test'
import {
  AVAILABILITY_COLORS,
  CHART_SERIES_PALETTE,
  WATERFALL_PALETTE,
  applyBubbleFilterAction,
  barSegmentPath,
  buildBubbleScales,
  buildQuadrantScales,
  classifyAvailability,
  clearBubbleFocus,
  computeAvailabilityLayout,
  computeComparisonSeries,
  computeMedian,
  computeSparklinePath,
  computeStackedBarLayout,
  computeTimelineLayout,
  computeTrendBuckets,
  computeWaterfallLayout,
  createBubbleFocusState,
  formatTrendBucketLabel,
  getBubbleFilterActions,
  getBubbleVisualState,
  getComparisonLineMeta,
  getNextBubbleFilterAction,
  getTrendBucketKey,
  getTrendBucketWeekday,
  isWeekendTrendBucket,
  niceAxisMax,
  placeBubbleLabels,
  placeQuadrantLabels,
  rankStackedSeries,
  reconcileBubbleFocus,
  shiftToCurrentBucketKey,
  toggleBubbleFocus,
} from '../src/core/charts/index.js'
import * as coreBarrel from '../src/core/index.js'

const PLOT = { left: 50, top: 24, width: 600, height: 280 }

describe('@linky/ui/core/charts exports', () => {
  it('re-exports chart engines from @linky/ui/core barrel', () => {
    expect(coreBarrel.buildBubbleScales).toBe(buildBubbleScales)
    expect(coreBarrel.placeQuadrantLabels).toBe(placeQuadrantLabels)
    expect(coreBarrel.computeStackedBarLayout).toBe(computeStackedBarLayout)
    expect(coreBarrel.computeTrendBuckets).toBe(computeTrendBuckets)
    expect(coreBarrel.computeComparisonSeries).toBe(computeComparisonSeries)
    expect(coreBarrel.computeAvailabilityLayout).toBe(computeAvailabilityLayout)
    expect(coreBarrel.computeWaterfallLayout).toBe(computeWaterfallLayout)
    expect(coreBarrel.computeTimelineLayout).toBe(computeTimelineLayout)
    expect(coreBarrel.computeSparklinePath).toBe(computeSparklinePath)
  })

  it('uses neutral-first brand-free palettes', () => {
    for (const color of [...CHART_SERIES_PALETTE, ...WATERFALL_PALETTE, ...Object.values(AVAILABILITY_COLORS)]) {
      expect(color).not.toMatch(/#(?:f0f1fa|dee1f4|bdc3e8|979fdb|6c78cc|4f5ec2|3e4ebc|3745a6|313d90|293378|20275a)/i)
    }
  })
})

describe('bubble & quadrant scales', () => {
  it('computes exact medians and ignores non-finite values', () => {
    expect(computeMedian([])).toBeNull()
    expect(computeMedian([Number.NaN, Number.POSITIVE_INFINITY, null, undefined])).toBeNull()
    expect(computeMedian([10])).toBe(10)
    expect(computeMedian([30, 10, 20])).toBe(20)
    expect(computeMedian([40, 10, 30, 20])).toBe(25)
  })

  it('handles empty, single, zero, equal-value, negative, and non-finite series cleanly', () => {
    const empty = buildBubbleScales([], PLOT, { includeMedian: true })
    expect(empty.xRef).toBeNull()
    expect(empty.yRef).toBeNull()
    expect(Number.isFinite(empty.x.at(0))).toBe(true)
    expect(Number.isFinite(empty.y.at(0))).toBe(true)
    expect(empty.radius.at(100)).toBe(empty.radius.minRadius)

    const single = buildBubbleScales([{ x: 5, y: 12, size: 100 }], PLOT, { includeMedian: true })
    expect(single.xRef).toBe(5)
    expect(single.yRef).toBe(12)
    expect(single.x.domain[1]).toBeGreaterThan(single.x.domain[0])
    expect(single.y.domain[1]).toBeGreaterThan(single.y.domain[0])
    expect(single.radius.at(100)).toBe(single.radius.maxRadius)

    const allZero = buildBubbleScales([{ x: 0, y: 0, size: 0 }, { x: 0, y: 0, size: 0 }], PLOT)
    expect(allZero.x.domain[1]).toBeGreaterThan(allZero.x.domain[0])
    expect(allZero.radius.at(0)).toBe(allZero.radius.minRadius)

    const equal = buildBubbleScales([{ x: 4, y: 8, size: 50 }, { x: 4, y: 8, size: 50 }], PLOT, {
      x: { min: 4 },
      y: { min: 8 },
    })
    expect(equal.x.domain[1]).toBeGreaterThan(equal.x.domain[0])
    expect(equal.y.domain[1]).toBeGreaterThan(equal.y.domain[0])

    const inverted1 = buildBubbleScales([], PLOT, { x: { min: 10, max: 5 }, y: { min: 10, max: 2 } })
    expect(inverted1.x.domain).toEqual([5, 10])
    expect(inverted1.y.domain).toEqual([2, 10])
    const sameExplicit = buildBubbleScales([], PLOT, { x: { min: 10, max: 10 } })
    expect(sameExplicit.x.domain[1]).toBeGreaterThan(sameExplicit.x.domain[0])

    const mixed = buildBubbleScales(
      [
        { x: -10, y: -5, size: -3 },
        { x: Number.NaN, y: Number.POSITIVE_INFINITY, size: Number.NaN },
        { x: 20, y: 15, size: 400 },
        { x: null, y: undefined, size: null },
      ],
      PLOT,
      { minRadius: 6, maxRadius: 22 },
    )
    expect(Number.isFinite(mixed.x.at(-10))).toBe(true)
    expect(Number.isFinite(mixed.x.at(Number.NaN))).toBe(true)
    expect(mixed.radius.at(-3)).toBe(6)
    expect(mixed.radius.at(Number.NaN)).toBe(6)
    expect(mixed.radius.at(100)).toBeCloseTo(14, 5)
    expect(mixed.radius.at(400)).toBe(22)
    expect(mixed.radius.at(99999)).toBe(22)
  })

  it('supports log, mean-log, and quadrant threshold scales', () => {
    const logScales = buildBubbleScales(
      [
        { x: 0, y: 0, size: 10 },
        { x: 10, y: 5, size: 50 },
        { x: 1000, y: 200, size: 100 },
      ],
      PLOT,
      { x: { mode: 'mean-log' }, y: { mode: 'log' }, includeMedian: true },
    )
    expect(logScales.x.at(0)).toBeCloseTo(PLOT.left, 5)
    expect(logScales.y.at(0)).toBeCloseTo(PLOT.top + PLOT.height, 5)
    expect(logScales.x.at(1000)).toBeGreaterThan(logScales.x.at(10))
    expect(logScales.y.at(200)).toBeLessThan(logScales.y.at(5))
    expect(logScales.x.ticks[0]).toBe(0)

    const quad = buildQuadrantScales(
      [
        { x: 3, y: 1.5, size: 100 },
        { x: 30, y: 12, size: 500 },
      ],
      PLOT,
      { xThreshold: 10, yThreshold: 3 },
    )
    expect(quad.xThreshold).toBe(10)
    expect(quad.yThreshold).toBe(3)
    expect(quad.xThresholdCoord).toBeCloseTo(quad.x.at(10), 5)
    expect(quad.yThresholdCoord).toBeCloseTo(quad.y.at(3), 5)
    expect(quad.x.at(30)).toBeGreaterThan(quad.xThresholdCoord!)
    expect(quad.y.at(12)).toBeLessThan(quad.yThresholdCoord!)
  })
})

describe('bubble & quadrant label collision avoidance', () => {
  it('keeps placed labels strictly inside plot bounds without overlapping bubbles or each other', () => {
    const nodes = [
      { key: 'a', label: 'alpha-very-long-model-identifier-12345', cx: 180, cy: 140, r: 16, weight: 500, tone: 'danger' as const },
      { key: 'b', label: 'beta', cx: 205, cy: 142, r: 14, weight: 450, tone: 'warn' as const },
      { key: 'c', label: 'gamma', cx: 192, cy: 168, r: 12, weight: 400 },
      { key: 'd', label: 'edge-left', cx: 62, cy: 40, r: 10, weight: 300 },
      { key: 'e', label: 'edge-right', cx: 638, cy: 290, r: 10, weight: 200 },
      { key: 'bad', label: 'nan-node', cx: Number.NaN, cy: 100, r: 10, weight: 9999 },
    ]
    const placed = placeQuadrantLabels(nodes, PLOT, { maxLabels: 5, maxChars: 18 })
    const validNodes = nodes.filter((n) => Number.isFinite(n.cx))
    expect(placed.some((p) => p.key === 'bad')).toBe(false)
    expect(placed[0]?.key).toBe('a')
    expect(placed[0]?.text.endsWith('…')).toBe(true)

    for (const lbl of placed) {
      expect(lbl.box.x1).toBeGreaterThanOrEqual(PLOT.left + 3)
      expect(lbl.box.x2).toBeLessThanOrEqual(PLOT.left + PLOT.width - 3)
      expect(lbl.box.y1).toBeGreaterThanOrEqual(PLOT.top + 3)
      expect(lbl.box.y2).toBeLessThanOrEqual(PLOT.top + PLOT.height - 3)

      for (const bn of validNodes) {
        const nearX = Math.max(lbl.box.x1, Math.min(bn.cx, lbl.box.x2))
        const nearY = Math.max(lbl.box.y1, Math.min(bn.cy, lbl.box.y2))
        const dist = Math.hypot(bn.cx - nearX, bn.cy - nearY)
        expect(dist).toBeGreaterThanOrEqual(bn.r)
      }
    }

    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        const a = placed[i]!.box
        const b = placed[j]!.box
        const disjoint = a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2
        expect(disjoint).toBe(true)
      }
    }

    const repeat = placeBubbleLabels(nodes, PLOT, { maxLabels: 5, maxChars: 18, corners: [122, 68, 62, 82] })
    expect(repeat).toEqual(placed)
  })
})

describe('bubble focus & filter redline state machine', () => {
  it('enforces that clicking/toggling a bubble only inspects and never mutates filters', () => {
    const s0 = createBubbleFocusState()
    expect(s0).toEqual({ focusedKey: null, filter: { key: null, mode: null } })

    const s1 = toggleBubbleFocus(s0, 'model-a')
    expect(s1.focusedKey).toBe('model-a')
    expect(s1.filter).toEqual({ key: null, mode: null })

    const s2 = toggleBubbleFocus(s1, 'model-a')
    expect(s2.focusedKey).toBeNull()
    expect(s2.filter).toEqual({ key: null, mode: null })

    const filtered = applyBubbleFilterAction(s1, 'include', 'model-a')
    expect(filtered.filter).toEqual({ key: 'model-a', mode: 'include' })
    expect(getBubbleVisualState(filtered, 'model-a')).toMatchObject({
      isFocused: true,
      isFiltered: true,
      isIncluded: true,
      isExcluded: false,
      isDimmed: false,
      isVisible: true,
      strokeDashed: false,
    })
    // Remaining bubbles MUST remain visible when one item is included.
    expect(getBubbleVisualState(filtered, 'model-b')).toMatchObject({
      isFocused: false,
      isFiltered: false,
      isDimmed: true,
      isVisible: true,
      strokeDashed: false,
    })

    // Switching inspection focus must NOT change the active filter.
    const inspectedOther = toggleBubbleFocus(filtered, 'model-b')
    expect(inspectedOther.focusedKey).toBe('model-b')
    expect(inspectedOther.filter).toEqual({ key: 'model-a', mode: 'include' })
    expect(getBubbleVisualState(inspectedOther, 'model-b').isDimmed).toBe(false)

    const excluded = applyBubbleFilterAction(filtered, 'exclude', 'model-a')
    expect(excluded.filter).toEqual({ key: 'model-a', mode: 'exclude' })
    expect(getBubbleVisualState(excluded, 'model-a')).toMatchObject({
      isExcluded: true,
      isVisible: true,
      strokeDashed: true,
    })
    expect(getBubbleVisualState(excluded, 'model-b')).toMatchObject({
      isDimmed: false,
      isVisible: true,
    })

    expect(getBubbleFilterActions(excluded.filter, 'model-a').map((a) => [a.action, a.label, a.active, a.disabled])).toEqual([
      ['include', '仅看', false, false],
      ['exclude', '排除', true, false],
      ['clear', '恢复', false, false],
    ])
    expect(getNextBubbleFilterAction(s0.filter, 'model-a').action).toBe('include')
    expect(getNextBubbleFilterAction(filtered.filter, 'model-a').action).toBe('exclude')
    expect(getNextBubbleFilterAction(excluded.filter, 'model-a').action).toBe('clear')

    const cleared = applyBubbleFilterAction(excluded, 'clear')
    expect(cleared.filter).toEqual({ key: null, mode: null })
    expect(clearBubbleFocus(cleared).focusedKey).toBeNull()
    expect(reconcileBubbleFocus(excluded, ['model-b', 'model-c'])).toEqual({
      focusedKey: null,
      filter: { key: 'model-a', mode: 'exclude' },
    })
    expect(reconcileBubbleFocus(excluded, [])).toBe(excluded)
  })
})

describe('stacked bar layout engine', () => {
  it('computes niceAxisMax cleanly for zero, normal, integer, subnormal, and huge values', () => {
    expect(niceAxisMax(0)).toBe(1)
    expect(niceAxisMax(-5)).toBe(1)
    expect(niceAxisMax(Number.NaN)).toBe(1)
    expect(niceAxisMax(0, { integer: true })).toBe(4)
    expect(niceAxisMax(5, { integer: true })).toBe(8)
    expect(niceAxisMax(565)).toBe(600)
    expect(niceAxisMax(5e-324)).toBeGreaterThan(0)
    expect(Number.isFinite(niceAxisMax(Number.MAX_VALUE))).toBe(true)
    expect(niceAxisMax(Number.MAX_VALUE, { steps: 3, integer: true })).toBe(Number.MAX_VALUE)
    expect(barSegmentPath(10, 20, 12, 30, 2)).toContain('A2,2 0 0 1')
  })

  it('ranks series, computes stacked geometry, handles muting/future/weekend/negatives and overlay lines', () => {
    const empty = computeStackedBarLayout([])
    expect(empty.columns).toEqual([])
    expect(empty.totals).toEqual([])
    expect(empty.yTicks).toHaveLength(5)

    const buckets: Array<{ key: string; label: string; future?: boolean; segments?: Record<string, number> }> = [
      { key: '2026-09-12', label: '09/12', segments: { alpha: 10, beta: 5, gamma: 2, otherAgg: 1 } },
      { key: '2026-09-13', label: '09/13', segments: { alpha: -4, beta: 8, gamma: Number.NaN } },
      { key: '2026-09-14', label: '09/14', future: true, segments: { alpha: 99 } },
    ]
    const ranked = rankStackedSeries(buckets, { maxLegend: 1, aggregateKeys: ['otherAgg'] })
    expect(ranked.entries.map((e) => e.key)).toEqual(['beta', 'otherAgg', 'Other'])

    const layout = computeStackedBarLayout(buckets, {
      width: 480,
      height: 200,
      maxLegend: 2,
      aggregateKeys: ['otherAgg'],
      rightAxisAutoScale: true,
      overlayLines: [
        { key: 'prev', label: '上期', axis: 'left', points: [12, null, 20, 999] },
        { key: 'rate', label: '错误率', axis: 'right', points: [0.015, null, 0.018] },
      ],
    })
    expect(layout.columns[0]?.weekend).toBe(true)
    expect(layout.columns[1]?.weekend).toBe(true)
    expect(layout.columns[2]?.future).toBe(true)
    expect(layout.columns[2]?.total).toBe(0)
    expect(layout.totals).toEqual([18, 8, 0])
    expect(layout.hasRightAxis).toBe(true)
    expect(layout.rightAxisMax).toBe(0.02)
    expect(layout.overlayLines[0]?.nodes).toHaveLength(3)
    expect(layout.overlayLines[0]?.path).toContain('M')
    expect(layout.overlayLines[1]?.nodes[0]?.showDot).toBe(true)

    const muted = computeStackedBarLayout(buckets, {
      width: 480,
      height: 200,
      hiddenKeys: ['alpha'],
    })
    expect(muted.totals).toEqual([8, 8, 0])
  })

  it('handles explicit Other series consistently without color mismatch or duplicate legend entries', () => {
    const noOverflow = computeStackedBarLayout(
      [{ key: '2026-09-12', label: '09/12', segments: { alpha: 10, Other: 5 } }],
      { width: 400, height: 180, maxLegend: 8 },
    )
    const otherLegendNoOv = noOverflow.legend.find((e) => e.key === 'Other')
    const otherSegNoOv = noOverflow.columns[0]?.segments.find((s) => s.key === 'Other')
    expect(noOverflow.legend.filter((e) => e.key === 'Other')).toHaveLength(1)
    expect(otherLegendNoOv?.color).toBe('#94a3b8')
    expect(otherSegNoOv?.color).toBe(otherLegendNoOv?.color)

    const withOverflow = computeStackedBarLayout(
      [{ key: '2026-09-12', label: '09/12', segments: { alpha: 10, beta: 8, Other: 5 } }],
      { width: 400, height: 180, maxLegend: 1, aggregateKeys: ['Other'] },
    )
    const otherEntries = withOverflow.legend.filter((e) => e.key === 'Other')
    const otherSegOv = withOverflow.columns[0]?.segments.find((s) => s.key === 'Other')
    expect(otherEntries).toHaveLength(1)
    expect(otherEntries[0]?.total).toBe(13)
    expect(otherSegOv?.value).toBe(13)
    expect(otherSegOv?.color).toBe(otherEntries[0]?.color)

    const withOverflowNoAgg = computeStackedBarLayout(
      [{ key: '2026-09-12', label: '09/12', segments: { alpha: 10, beta: 8, Other: 5 } }],
      { width: 400, height: 180, maxLegend: 1 },
    )
    expect(withOverflowNoAgg.legend.filter((e) => e.key === 'Other')).toHaveLength(1)
    expect(withOverflowNoAgg.legend.find((e) => e.key === 'Other')?.total).toBe(13)
  })

  it('preserves strict weak ordering for seriesOrder across reordered keys, high-volume unordered keys, overflow, and all key permutations', () => {
    const order = ['平台', '渠道', '客户侧'] as const

    const reordered = rankStackedSeries(
      [{ key: '2026-09-12', label: '09/12', segments: { 乙: 6, 平台: 1, 渠道: 300, 客户侧: 50, 甲: 4 } }],
      { seriesOrder: order },
    )
    expect(reordered.keys).toEqual(['平台', '渠道', '客户侧', '乙', '甲'])

    const highVolUnordered = rankStackedSeries(
      [{ key: '2026-09-12', label: '09/12', segments: { 乙: 500, 平台: 1, 渠道: 300, 客户侧: 50, 甲: 4 } }],
      { seriesOrder: order },
    )
    expect(highVolUnordered.keys).toEqual(['平台', '渠道', '客户侧', '乙', '甲'])

    const overflow = rankStackedSeries(
      [{ key: '2026-09-12', label: '09/12', segments: { 平台: 1, 渠道: 2, 客户侧: 3, x1: 10, x2: 20, x3: 30, x4: 40, x5: 50, x6: 60 } }],
      { maxLegend: 4, seriesOrder: order },
    )
    expect(overflow.keys).toEqual(['平台', '渠道', '客户侧', 'x6', 'Other'])
    expect(overflow.entries.find((e) => e.key === 'Other')?.total).toBe(150)

    const permute = <T,>(items: readonly T[]): T[][] => {
      if (items.length <= 1) return [[...items]]
      const out: T[][] = []
      for (let i = 0; i < items.length; i += 1) {
        const rest = [...items.slice(0, i), ...items.slice(i + 1)]
        for (const tail of permute(rest)) out.push([items[i]!, ...tail])
      }
      return out
    }

    const entries: Array<[string, number]> = [['平台', 1], ['渠道', 300], ['客户侧', 50], ['乙', 500], ['甲', 4]]
    const allPerms = permute(entries)
    expect(allPerms).toHaveLength(120)
    for (const perm of allPerms) {
      const res = rankStackedSeries(
        [{ key: '2026-09-12', label: '09/12', segments: Object.fromEntries(perm) }],
        { seriesOrder: order },
      )
      expect(res.keys).toEqual(['平台', '渠道', '客户侧', '乙', '甲'])
    }

    const overflowOrders: Array<Array<[string, number]>> = [
      [['x6', 60], ['x5', 50], ['x4', 40], ['x3', 30], ['x2', 20], ['x1', 10], ['客户侧', 3], ['渠道', 2], ['平台', 1]],
      [['x6', 60], ['平台', 1], ['x5', 50], ['渠道', 2], ['x4', 40], ['客户侧', 3], ['x3', 30], ['x2', 20], ['x1', 10]],
    ]
    for (const ord of overflowOrders) {
      const res = rankStackedSeries(
        [{ key: '2026-09-12', label: '09/12', segments: Object.fromEntries(ord) }],
        { maxLegend: 4, seriesOrder: order },
      )
      expect(res.keys).toEqual(['平台', '渠道', '客户侧', 'x6', 'Other'])
    }
  })
})

describe('UTC+8 trend buckets and period-over-period comparison', () => {
  it('generates timezone-invariant UTC+8 buckets across presets and edge cases', () => {
    const midnightCross = new Date('2026-06-08T17:30:00Z') // 2026-06-09 01:30 +08:00
    expect(getTrendBucketKey(midnightCross, 'day')).toBe('2026-06-09')
    expect(getTrendBucketKey(midnightCross, 'hour')).toBe('2026-06-09 01:00')
    expect(getTrendBucketKey(midnightCross, 'minute')).toBe('2026-06-09 01:30')
    expect(formatTrendBucketLabel('2026-06-09', 'day')).toBe('06/09')
    expect(formatTrendBucketLabel('2026-06-09 01:30', 'minute')).toBe('01:30')
    expect(getTrendBucketWeekday('2026-09-12')).toBe('周六')
    expect(isWeekendTrendBucket('2026-09-12')).toBe(true)
    expect(isWeekendTrendBucket('2026-09-12 12:00')).toBe(false)

    const today = computeTrendBuckets({ range: 'today', now: midnightCross })
    expect(today.keys).toEqual(['2026-06-09 00:00', '2026-06-09 01:00'])

    const todayFull = computeTrendBuckets({ range: 'today', now: midnightCross, completePeriod: true })
    expect(todayFull.keys).toHaveLength(24)
    expect(todayFull.future.slice(0, 2).every((v) => !v)).toBe(true)
    expect(todayFull.future.slice(2).every(Boolean)).toBe(true)

    const exactHour = new Date('2026-06-23T06:00:00Z') // 14:00 +08:00
    expect(computeTrendBuckets({ range: '24h', now: exactHour }).keys).toHaveLength(24)
    const midHour = new Date('2026-06-23T06:37:00Z') // 14:37 +08:00
    expect(computeTrendBuckets({ range: '24h', now: midHour }).keys).toHaveLength(25)

    const monthFull = computeTrendBuckets({ range: 'this-month', now: midHour, completePeriod: true })
    expect(monthFull.keys).toHaveLength(30)
    expect(monthFull.future[22]).toBe(false)
    expect(monthFull.future[23]).toBe(true)

    const invalid = computeTrendBuckets({
      range: 'custom',
      start: '2026-06-10T00:00:00Z',
      end: '2026-06-01T00:00:00Z',
    })
    expect(invalid.keys).toEqual([])

    // Exact UTC+8 midnight (2027-01-01 00:00:00+08:00) must still yield the current-day bucket.
    const newYearMidnight = '2026-12-31T16:00:00Z'
    expect(computeTrendBuckets({ range: 'this-month', now: newYearMidnight }).keys).toEqual(['2027-01-01'])
    expect(computeTrendBuckets({ range: 'this-month', now: newYearMidnight, granularity: 'day' }).keys).toEqual(['2027-01-01'])
    expect(computeTrendBuckets({ range: 'today', now: newYearMidnight, granularity: 'day' }).keys).toEqual(['2027-01-01'])
    expect(computeTrendBuckets({ range: 'this-month', now: newYearMidnight, granularity: 'hour' }).keys).toEqual(['2027-01-01 00:00'])
    const midMonthMidnight = '2026-06-22T16:00:00Z' // 2026-06-23 00:00+08:00
    const midKeys = computeTrendBuckets({ range: 'this-month', now: midMonthMidnight, granularity: 'day' }).keys
    expect(midKeys).toHaveLength(23)
    expect(midKeys[22]).toBe('2026-06-23')
  })

  it('aligns comparison series across yesterday, previous-week, previous-month, and previous-period', () => {
    expect(shiftToCurrentBucketKey('2026-10-27T01:30:00Z', 'yesterday', 'hour')).toBe('2026-10-28 09:00')
    expect(shiftToCurrentBucketKey('2026-10-21T01:30:00Z', 'previous-week', 'day')).toBe('2026-10-28')
    expect(shiftToCurrentBucketKey('2026-08-31T04:00:00Z', 'previous-month', 'day')).toBe('2026-09-30')
    expect(getComparisonLineMeta('yesterday', 'yesterday').label).toBe('前日同期')
    expect(getComparisonLineMeta('previous-week', '7d').label).toBe('前 7 天')

    const monthRes = computeComparisonSeries({
      currentKeys: ['2026-09-29', '2026-09-30'],
      granularity: 'day',
      mode: 'previous-month',
      aggregate: 'sum',
      previousPoints: [
        { key: '2026-08-30', value: 10 },
        { key: '2026-08-31', value: 5 },
        { key: '2026-08-29', value: 7 },
        { key: '2026-08-30', value: Number.NaN },
      ],
    })
    expect(monthRes.values).toEqual([7, 15])
    expect(monthRes.matchedCount).toBe(2)

    const avgRes = computeComparisonSeries({
      currentKeys: ['2026-09-30'],
      granularity: 'day',
      mode: 'previous-month',
      aggregate: 'avg',
      previousPoints: [
        { key: '2026-08-30', value: 10 },
        { key: '2026-08-31', value: 20 },
      ],
    })
    expect(avgRes.values).toEqual([15])

    const prevPeriod = computeComparisonSeries({
      currentKeys: ['2026-06-11', '2026-06-12'],
      granularity: 'day',
      mode: 'previous-period',
      previousPoints: [
        { key: '2026-06-09', value: 3 },
        { key: '2026-06-10', value: 8 },
      ],
    })
    expect(prevPeriod.values).toEqual([3, 8])
  })
})

describe('monitor mini-chart geometry', () => {
  it('preserves explicit ok/total numerator and denominator in availability layouts', () => {
    expect(classifyAvailability(99.95)).toBe('up')
    expect(classifyAvailability(95)).toBe('high')
    expect(classifyAvailability(50)).toBe('degraded')
    expect(classifyAvailability(20)).toBe('down')
    expect(classifyAvailability(null)).toBe('na')

    const layout = computeAvailabilityLayout(
      [
        { key: 'a', label: '10:00', ok: 100, total: 100 },
        { key: 'b', label: '11:00', ok: 1, total: 2 },
        { key: 'c', label: '12:00', ok: 0, total: 0 },
        { key: 'd', label: '13:00', ok: 10, total: 10 },
      ],
      { pendingFrom: 3, width: 120, height: 16 },
    )
    expect(layout.segments[0]).toMatchObject({ ok: 100, total: 100, rate: 100, level: 'up' })
    expect(layout.segments[1]).toMatchObject({ ok: 1, total: 2, rate: 50, level: 'degraded' })
    expect(layout.segments[2]).toMatchObject({ ok: 0, total: 0, rate: null, level: 'na' })
    expect(layout.segments[3]).toMatchObject({ pending: true, strokeStyle: 'dashed' })
    // Aggregate preserves exact counts: (100 + 1 + 10) / (100 + 2 + 10) = 111 / 112
    expect(layout.summary.hasCounts).toBe(true)
    expect(layout.summary.ok).toBe(111)
    expect(layout.summary.total).toBe(112)
    expect(layout.summary.rate).toBeCloseTo((111 / 112) * 100, 5)
  })

  it('computes waterfall offsets, 0ms validity, missing phases, and marker axis expansion', () => {
    const basic = computeWaterfallLayout(
      [
        { key: 'auth', label: '鉴权', durationMs: 100 },
        { key: 'routing', label: '路由', durationMs: 100 },
        { key: 'upstream', label: '上游', durationMs: 700 },
        { key: 'response', label: '响应', durationMs: 100 },
      ],
      { markers: [{ key: 'ttft', label: 'TTFT', offsetMs: 300, relativeTo: 'upstream' }] },
    )
    expect(basic.totalMs).toBe(1000)
    expect(basic.segments[2]).toMatchObject({ offsetPct: 20, widthPct: 70, present: true })
    expect(basic.markers[0]?.markerPct).toBeCloseTo(50, 5)

    const expanded = computeWaterfallLayout(
      [
        { key: 'auth', label: '鉴权', durationMs: 100 },
        { key: 'routing', label: '路由', durationMs: 100 },
        { key: 'upstream', label: '上游', durationMs: 100 },
        { key: 'response', label: '响应', durationMs: null },
      ],
      { markers: [{ key: 'ttft', label: 'TTFT', offsetMs: 300, relativeTo: 'upstream' }] },
    )
    expect(expanded.scaleEndMs).toBe(500)
    expect(expanded.markers[0]?.markerPct).toBeCloseTo(100, 5)
    expect(expanded.segments[2]?.offsetPct).toBeCloseTo(40, 5)

    const allZero = computeWaterfallLayout([{ key: 'a', label: 'A', durationMs: 0 }])
    expect(allZero.hasPhaseData).toBe(true)
    expect(allZero.ticks).toHaveLength(2)

    const empty = computeWaterfallLayout([{ key: 'a', label: 'A', durationMs: null }])
    expect(empty.hasData).toBe(false)
    expect(empty.ticks).toEqual([])

    const trailingZero = computeWaterfallLayout([
      { key: 'upstream', label: '上游', durationMs: 400 },
      { key: 'response', label: '响应', durationMs: 0 },
    ])
    expect(trailingZero.segments[1]?.present).toBe(true)
    expect(trailingZero.segments[1]!.widthPct).toBeGreaterThan(0)
    expect(trailingZero.segments[1]!.offsetPct + trailingZero.segments[1]!.widthPct).toBeLessThanOrEqual(100)
  })

  it('computes equal-width and time-indexed timeline strips', () => {
    expect(computeTimelineLayout([]).segments).toEqual([])

    const equal = computeTimelineLayout(
      [
        { key: 'a', tone: 'ok', value: 5 },
        { key: 'b', tone: 'err', value: 10, borderStyle: 'dashed', borderColor: '#b91c1c' },
      ],
      { width: 100, height: 20, gap: 4 },
    )
    expect(equal.mode).toBe('equal')
    expect(equal.segments[0]?.height).toBeCloseTo(10, 5)
    expect(equal.segments[1]?.height).toBeCloseTo(20, 5)

    const timed = computeTimelineLayout(
      [
        { key: 'e1', start: 0, end: 25, tone: 'brand' },
        { key: 'e2', start: 50, end: 50, tone: 'warn' },
      ],
      { width: 100, height: 12, domainStart: 0, domainEnd: 100, minSegmentWidth: 3 },
    )
    expect(timed.mode).toBe('time')
    expect(timed.segments[0]?.x).toBeCloseTo(0, 5)
    expect(timed.segments[0]?.width).toBeCloseTo(25, 5)
    expect(timed.segments[1]?.x).toBeCloseTo(50, 5)
    expect(timed.segments[1]?.width).toBe(3)

    const clipped = computeTimelineLayout(
      [
        { key: 'before', start: -50, end: -10, tone: 'neutral' },
        { key: 'beforeEdge', start: -50, end: 0, tone: 'neutral' },
        { key: 'inside', start: 20, end: 40, tone: 'ok' },
        { key: 'afterEdge', start: 100, end: 150, tone: 'neutral' },
        { key: 'after', start: 120, end: 150, tone: 'neutral' },
      ],
      { width: 100, height: 12, domainStart: 0, domainEnd: 100, minSegmentWidth: 3 },
    )
    expect(clipped.segments.map((s) => s.key)).toEqual(['inside'])
    for (const seg of clipped.segments) {
      expect(seg.x).toBeGreaterThanOrEqual(0)
      expect(seg.x + seg.width).toBeLessThanOrEqual(100)
    }
  })

  it('computes sparkline paths cleanly across empty, single, flat, and gapped inputs', () => {
    expect(computeSparklinePath([]).isEmpty).toBe(true)
    expect(computeSparklinePath([Number.NaN, null, undefined]).isEmpty).toBe(true)

    const single = computeSparklinePath([42], { width: 60, height: 20 })
    expect(single).toMatchObject({ isEmpty: false, isSingle: true, isFlat: true, linePath: '', areaPath: '' })
    expect(single.points[0]?.x).toBe(30)
    expect(single.points[0]?.y).toBe(10)

    const flat = computeSparklinePath([5, 5, 5], { width: 60, height: 20 })
    expect(flat.isFlat).toBe(true)
    expect(flat.isSingle).toBe(false)
    expect(flat.points.every((p) => p.y === 10)).toBe(true)
    expect(flat.linePath).toContain('M0.0 10.0')
    expect(flat.areaPath).toContain('Z')

    const broken = computeSparklinePath([1, 5, null, 2, 8], { width: 80, height: 20, nullMode: 'break' })
    expect((broken.linePath.match(/M/g) ?? []).length).toBe(2)

    const skipped = computeSparklinePath([1, 5, null, 2, 8], { width: 80, height: 20, nullMode: 'skip' })
    expect((skipped.linePath.match(/M/g) ?? []).length).toBe(1)

    const allIsolated = computeSparklinePath([1, Number.NaN, 2, Number.POSITIVE_INFINITY, 3], { nullMode: 'break' })
    expect(allIsolated.isEmpty).toBe(false)
    expect(allIsolated.linePath).toBe('')
    expect(allIsolated.isolatedPoints).toHaveLength(3)
  })
})
