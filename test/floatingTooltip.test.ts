import { describe, expect, it } from 'bun:test'
import {
  DEFAULT_TOUCH_AUTO_DISMISS_MS,
  computeFloatingTooltipPosition,
  createTouchAutoDismiss,
} from '../src/core/charts/floatingTooltip.js'
import * as chartsCore from '../src/core/charts/index.js'
import * as core from '../src/core/index.js'

describe('floatingTooltip exports', () => {
  it('re-exports helpers from charts/index and core/index barrels', () => {
    expect(chartsCore.computeFloatingTooltipPosition).toBe(computeFloatingTooltipPosition)
    expect(chartsCore.createTouchAutoDismiss).toBe(createTouchAutoDismiss)
    expect(chartsCore.DEFAULT_TOUCH_AUTO_DISMISS_MS).toBe(2400)
    expect(core.computeFloatingTooltipPosition).toBe(computeFloatingTooltipPosition)
    expect(core.createTouchAutoDismiss).toBe(createTouchAutoDismiss)
    expect(DEFAULT_TOUCH_AUTO_DISMISS_MS).toBe(2400)
  })
})

describe('computeFloatingTooltipPosition', () => {
  it('centers horizontally, clamps left/right gutters, and places above by default', () => {
    expect(
      computeFloatingTooltipPosition(
        { left: 300, top: 200 },
        { width: 120, height: 60 },
        { width: 800, height: 600 },
      ),
    ).toEqual({ left: 240, top: 132, placement: 'above' })

    expect(
      computeFloatingTooltipPosition(
        { left: 10, top: 200 },
        { width: 120, height: 60 },
        { width: 800, height: 600 },
      ),
    ).toEqual({ left: 8, top: 132, placement: 'above' })

    expect(
      computeFloatingTooltipPosition(
        { left: 790, top: 200 },
        { width: 120, height: 60 },
        { width: 800, height: 600 },
      ),
    ).toEqual({ left: 672, top: 132, placement: 'above' })
  })

  it('flips between above and below when tight, respects anchor.bottom and flipWhenTight=false', () => {
    expect(
      computeFloatingTooltipPosition(
        { left: 200, top: 40, bottom: 72 },
        { width: 100, height: 80 },
        { width: 500, height: 400 },
        { gap: 8, gutter: 8, preferredPlacement: 'above' },
      ),
    ).toEqual({ left: 150, top: 80, placement: 'below' })

    expect(
      computeFloatingTooltipPosition(
        { left: 200, top: 360, bottom: 390 },
        { width: 100, height: 80 },
        { width: 500, height: 400 },
        { gap: 8, gutter: 8, preferredPlacement: 'below' },
      ),
    ).toEqual({ left: 150, top: 272, placement: 'above' })

    expect(
      computeFloatingTooltipPosition(
        { left: 200, top: 40, bottom: 72 },
        { width: 100, height: 80 },
        { width: 500, height: 400 },
        { gap: 8, gutter: 8, preferredPlacement: 'above', flipWhenTight: false },
      ),
    ).toEqual({ left: 150, top: 8, placement: 'above' })
  })
})

describe('createTouchAutoDismiss', () => {
  it('debounces scheduling, supports timer handle 0, clears cleanly, and prevents stale callbacks', () => {
    let nextHandle = 0 // intentionally test handle === 0
    const cleared: unknown[] = []
    const scheduled: Array<{ fn: () => void; ms: number; handle: number }> = []
    const dismissed: string[] = []

    const dismiss = createTouchAutoDismiss(undefined, {
      setTimeout: (fn, ms) => {
        const handle = nextHandle++
        scheduled.push({ fn, ms, handle })
        return handle
      },
      clearTimeout: (handle) => {
        cleared.push(handle)
      },
    })

    dismiss.schedule(() => dismissed.push('first'))
    expect(scheduled).toHaveLength(1)
    expect(scheduled[0]!.ms).toBe(2400)

    dismiss.schedule(() => dismissed.push('second'))
    expect(cleared).toEqual([0])
    expect(scheduled).toHaveLength(2)

    // Firing superseded callback must be a no-op
    scheduled[0]!.fn()
    expect(dismissed).toEqual([])

    dismiss.clear()
    expect(cleared).toEqual([0, 1])

    // Firing cleared callback must be a no-op
    scheduled[1]!.fn()
    expect(dismissed).toEqual([])

    // Fresh schedule fires normally
    dismiss.schedule(() => dismissed.push('third'))
    scheduled[2]!.fn()
    expect(dismissed).toEqual(['third'])
  })

  it('disables timer when delayMs <= 0 and falls back on non-finite delayMs', () => {
    let calls = 0
    const disabled = createTouchAutoDismiss(0, {
      setTimeout: () => {
        calls += 1
        return 1
      },
      clearTimeout: () => {},
    })
    disabled.schedule(() => {})
    expect(calls).toBe(0)

    const delays: number[] = []
    const fallback = createTouchAutoDismiss(Number.NaN, {
      setTimeout: (_fn, ms) => {
        delays.push(ms)
        return 1
      },
      clearTimeout: () => {},
    })
    fallback.schedule(() => {})
    expect(delays).toEqual([2400])
  })
})
