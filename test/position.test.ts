import { describe, expect, it } from 'bun:test'
import { measureNaturalHeight as coreMeasureNaturalHeight } from '../src/core/index.js'
import { computePopoverPosition, measureNaturalHeight } from '../src/core/position.js'

const vp = { width: 1024, height: 768 }
const panel = { width: 200, height: 180 }

describe('computePopoverPosition', () => {
  it('computes all four placements when space fits', () => {
    const a = { top: 300, left: 400, width: 100, height: 32 }
    expect(computePopoverPosition(a, panel, vp, { placement: 'bottom-start' })).toEqual({ top: 338, left: 400, placement: 'bottom-start', maxHeight: 422 })
    expect(computePopoverPosition(a, panel, vp, { placement: 'bottom-end' })).toEqual({ top: 338, left: 300, placement: 'bottom-end', maxHeight: 422 })
    expect(computePopoverPosition(a, panel, vp, { placement: 'top-start' })).toEqual({ top: 114, left: 400, placement: 'top-start', maxHeight: 286 })
    expect(computePopoverPosition(a, panel, vp, { placement: 'top-end' })).toEqual({ top: 114, left: 300, placement: 'top-end', maxHeight: 286 })
  })

  it('auto-flips on overflow only when opposite side has strictly more space', () => {
    expect(computePopoverPosition({ top: 680, left: 100, width: 80, height: 32 }, panel, vp, { placement: 'bottom-start' }))
      .toEqual({ top: 494, left: 100, placement: 'top-start', maxHeight: 666 })
    expect(computePopoverPosition({ top: 40, left: 100, width: 80, height: 32 }, panel, vp, { placement: 'top-end' }))
      .toEqual({ top: 78, left: 8, placement: 'bottom-end', maxHeight: 682 })
    expect(computePopoverPosition({ top: 120, left: 100, width: 80, height: 32 }, { width: 120, height: 260 }, { width: 400, height: 280 }))
      .toEqual({ top: 158, left: 100, placement: 'bottom-start', maxHeight: 114 })
  })

  it('clamps horizontally on narrow mobile viewports and keeps top >= padding', () => {
    const mobile = { width: 320, height: 480 }
    expect(computePopoverPosition({ top: 100, left: 260, width: 50, height: 32 }, panel, mobile, { placement: 'bottom-start' }))
      .toEqual({ top: 138, left: 112, placement: 'bottom-start', maxHeight: 334 })
    expect(computePopoverPosition({ top: 100, left: 20, width: 60, height: 32 }, { width: 360, height: 200 }, { width: 320, height: 220 }, { placement: 'top-start' }))
      .toEqual({ top: 8, left: 8, placement: 'top-start', maxHeight: 86 })
    expect(computePopoverPosition({ top: -100, left: 50, width: 80, height: 32 }, panel, { width: 800, height: 600 }))
      .toEqual({ top: 8, left: 50, placement: 'bottom-start', maxHeight: 584 })
    expect(computePopoverPosition({ top: 700, left: 50, width: 80, height: 32 }, panel, { width: 800, height: 600 }))
      .toEqual({ top: 412, left: 50, placement: 'top-start', maxHeight: 584 })
  })
})

describe('measureNaturalHeight', () => {
  it('computes unclipped height with vertical borders and falls back cleanly', () => {
    expect(coreMeasureNaturalHeight).toBe(measureNaturalHeight)
    expect(measureNaturalHeight(null, 120)).toBe(120)
    expect(measureNaturalHeight({ offsetHeight: 0, clientHeight: 0, scrollHeight: 0 } as HTMLElement, 88)).toBe(88)
    expect(measureNaturalHeight({ offsetHeight: 80, clientHeight: 78, scrollHeight: 220 } as HTMLElement, 100)).toBe(222)
    expect(measureNaturalHeight({ offsetHeight: 160, clientHeight: 158, scrollHeight: 120 } as HTMLElement, 100)).toBe(160)
    expect(measureNaturalHeight({ offsetHeight: 50, clientHeight: 60, scrollHeight: 90 } as HTMLElement, 100)).toBe(90)
  })
})
