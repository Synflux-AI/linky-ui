import { describe, expect, it } from 'bun:test'
import {
  DEFAULT_RELATIVE_CLOCK_INTERVAL_MS,
  createSharedClock,
  formatTimeDisplayModel,
  getRelativeClockNow,
  subscribeRelativeClock,
  type LocalDateParts,
} from '../src/core/clock.js'
import * as core from '../src/core/index.js'

describe('createSharedClock & singleton', () => {
  it('re-exports clock helpers from core barrel', () => {
    expect(core.createSharedClock).toBe(createSharedClock)
    expect(core.subscribeRelativeClock).toBe(subscribeRelativeClock)
    expect(core.getRelativeClockNow).toBe(getRelativeClockNow)
    expect(core.formatTimeDisplayModel).toBe(formatTimeDisplayModel)
    expect(core.DEFAULT_RELATIVE_CLOCK_INTERVAL_MS).toBe(30_000)
    expect(DEFAULT_RELATIVE_CLOCK_INTERVAL_MS).toBe(30_000)
  })

  it('starts one interval on first subscribe, supports handle 0, idempotent unsubscribe, and restarts after draining', () => {
    let nowMs = 1_000
    let startCalls = 0
    const cleared: unknown[] = []
    const delays: number[] = []
    const callbacks: Array<() => void> = []
    let nextHandle = 0 // intentionally test handle === 0

    const clock = createSharedClock({
      intervalMs: 15_000,
      now: () => nowMs,
      setInterval: (fn, ms) => {
        startCalls += 1
        delays.push(ms)
        callbacks.push(fn)
        return nextHandle++
      },
      clearInterval: (handle) => {
        cleared.push(handle)
      },
    })

    expect(clock.subscriberCount()).toBe(0)
    expect(startCalls).toBe(0)
    expect(clock.getNow()).toBe(1_000)

    const seenA: number[] = []
    const seenB: number[] = []
    const unsubA = clock.subscribe((ts) => seenA.push(ts))
    const unsubB = clock.subscribe((ts) => seenB.push(ts))
    expect(clock.subscriberCount()).toBe(2)
    expect(startCalls).toBe(1)
    expect(delays).toEqual([15_000])

    nowMs = 16_000
    callbacks[0]!()
    expect(seenA).toEqual([16_000])
    expect(seenB).toEqual([16_000])

    unsubA()
    unsubA() // idempotent
    expect(clock.subscriberCount()).toBe(1)
    expect(cleared).toEqual([])

    unsubB()
    expect(clock.subscriberCount()).toBe(0)
    expect(cleared).toEqual([0])

    const seenC: number[] = []
    const unsubC = clock.subscribe((ts) => seenC.push(ts))
    expect(startCalls).toBe(2)
    nowMs = 31_000
    callbacks[1]!()
    expect(seenC).toEqual([31_000])
    unsubC()
    expect(cleared).toEqual([0, 1])
  })

  it('skips listeners unsubscribed mid-tick and sanitizes invalid/oversized intervalMs', () => {
    const seen: string[] = []
    const delays: number[] = []
    const clock = createSharedClock({
      intervalMs: 5_000_000_000,
      now: () => 500,
      setInterval: (_fn, ms) => {
        delays.push(ms)
        return 1
      },
      clearInterval: () => {},
    })

    let unsub2: () => void = () => {}
    const unsub1 = clock.subscribe(() => {
      seen.push('first')
      unsub2()
    })
    unsub2 = clock.subscribe(() => {
      seen.push('second')
    })

    clock.tick()
    expect(seen).toEqual(['first'])
    expect(delays).toEqual([2_147_483_647])
    unsub1()

    const fallbackDelays: number[] = []
    const fallbackClock = createSharedClock({
      intervalMs: 0,
      setInterval: (_fn, ms) => {
        fallbackDelays.push(ms)
        return 2
      },
      clearInterval: () => {},
    })
    const off = fallbackClock.subscribe(() => {})
    expect(fallbackDelays).toEqual([30_000])
    off()
  })

  it('isolates subscriber exceptions during tick so remaining listeners still run', () => {
    const received: string[] = []
    const clock = createSharedClock({
      now: () => 2_500,
      setInterval: () => 1,
      clearInterval: () => {},
    })

    const off1 = clock.subscribe(() => {
      received.push('first')
      throw new Error('listener boom')
    })
    const off2 = clock.subscribe((ts) => {
      received.push(`second:${ts}`)
    })

    expect(() => clock.tick()).not.toThrow()
    expect(received).toEqual(['first', 'second:2500'])
    off1()
    off2()
  })

  it('tracks duplicate subscriptions of the same function reference with unique handles', () => {
    let nowMs = 1_000
    let clears = 0
    const received: number[] = []
    const sharedListener = (ts: number) => {
      received.push(ts)
    }

    const clock = createSharedClock({
      now: () => nowMs,
      setInterval: () => 9,
      clearInterval: () => {
        clears += 1
      },
    })

    const off1 = clock.subscribe(sharedListener)
    const off2 = clock.subscribe(sharedListener)
    expect(clock.subscriberCount()).toBe(2)

    off1()
    off1() // idempotent; must not remove off2
    expect(clock.subscriberCount()).toBe(1)
    expect(clears).toBe(0)

    nowMs = 2_000
    clock.tick()
    expect(received).toEqual([2_000])

    off2()
    expect(clock.subscriberCount()).toBe(0)
    expect(clears).toBe(1)
  })

  it('exposes SSR-safe subscribeRelativeClock singleton without leaking timers', () => {
    const origSet = globalThis.setInterval
    const origClear = globalThis.clearInterval
    const delays: Array<number | undefined> = []
    let clears = 0
    globalThis.setInterval = ((_fn: TimerHandler, ms?: number) => {
      delays.push(ms)
      return 42 as unknown as ReturnType<typeof setInterval>
    }) as unknown as typeof globalThis.setInterval
    globalThis.clearInterval = ((id: ReturnType<typeof setInterval>) => {
      if ((id as unknown) === 42) clears += 1
    }) as unknown as typeof globalThis.clearInterval

    try {
      const off1 = subscribeRelativeClock(() => {})
      const off2 = subscribeRelativeClock(() => {})
      expect(delays).toEqual([30_000])
      expect(typeof getRelativeClockNow()).toBe('number')
      off1()
      expect(clears).toBe(0)
      off2()
      expect(clears).toBe(1)
    } finally {
      globalThis.setInterval = origSet
      globalThis.clearInterval = origClear
    }
  })
})

describe('formatTimeDisplayModel', () => {
  const INSTANT = '2026-05-15T04:05:09.000Z' // 2026-05-15 12:05:09 UTC+8
  const NOW_MS = Date.parse('2026-05-15T04:10:09.000Z')

  it('handles null, undefined, blank, and invalid dates safely', () => {
    for (const input of [null, undefined, '', '   ', 'not-a-date', Number.NaN]) {
      const model = formatTimeDisplayModel(input, { empty: 'N/A' })
      expect(model).toEqual({
        valid: false,
        text: 'N/A',
        absoluteText: '',
        dateText: '',
        relativeText: '',
        localDetailText: '',
        businessDetailText: '',
        isoText: '',
        isBusinessZone: false,
        showZoneHelp: false,
        zoneLabel: '',
        localOffsetMinutes: null,
      })
    }
    expect(formatTimeDisplayModel(null).text).toBe('—')
  })

  it('formats datetime, date, and relative modes with seconds and custom formatRelativeFn', () => {
    const shanghaiParts = (): LocalDateParts => ({
      year: 2026, month: 5, day: 15, hour: 12, minute: 5, second: 9, offsetMinutes: 480,
    })

    const dt = formatTimeDisplayModel(INSTANT, { nowMs: NOW_MS, localPartsFn: shanghaiParts })
    expect(dt.valid).toBe(true)
    expect(dt.text).toBe('2026-05-15 12:05')
    expect(dt.absoluteText).toBe('2026-05-15 12:05')
    expect(dt.dateText).toBe('2026-05-15')
    expect(dt.relativeText).toBe('5 分钟前')
    expect(dt.businessDetailText).toBe('2026-05-15 12:05:09 UTC+8')
    expect(dt.localDetailText).toBe('2026-05-15 12:05:09 UTC+8')
    expect(dt.isoText).toBe(INSTANT)
    expect(dt.isBusinessZone).toBe(true)
    expect(dt.showZoneHelp).toBe(false)
    expect(dt.zoneLabel).toBe('')
    expect(dt.localOffsetMinutes).toBe(480)

    const dateMode = formatTimeDisplayModel(INSTANT, {
      mode: 'date',
      seconds: true,
      nowMs: NOW_MS,
      showZoneLabel: true,
      localPartsFn: shanghaiParts,
    })
    expect(dateMode.text).toBe('2026-05-15')
    expect(dateMode.absoluteText).toBe('2026-05-15 12:05:09')
    expect(dateMode.zoneLabel).toBe('UTC+8')

    const relMode = formatTimeDisplayModel(INSTANT, {
      mode: 'relative',
      nowMs: NOW_MS,
      formatRelativeFn: (iso, now) => `${iso}@${now}`,
      localPartsFn: shanghaiParts,
    })
    expect(relMode.text).toBe(`${INSTANT}@${NOW_MS}`)
    expect(relMode.relativeText).toBe(`${INSTANT}@${NOW_MS}`)

    const futureRel = formatTimeDisplayModel(INSTANT, {
      mode: 'relative',
      nowMs: Date.parse('2026-05-15T04:00:09.000Z'),
      localPartsFn: shanghaiParts,
    })
    expect(futureRel.text).toBe('5 分钟后')
  })

  it('computes dual-timezone details deterministically across UTC-5, UTC (0 not -0), and UTC+5:30', () => {
    const ny = formatTimeDisplayModel(INSTANT, {
      nowMs: NOW_MS,
      localPartsFn: () => ({
        year: 2026, month: 5, day: 15, hour: 0, minute: 5, second: 9, offsetMinutes: -300,
      }),
    })
    expect(ny.isBusinessZone).toBe(false)
    expect(ny.showZoneHelp).toBe(true)
    expect(ny.zoneLabel).toBe('UTC+8')
    expect(ny.localOffsetMinutes).toBe(-300)
    expect(ny.localDetailText).toBe('2026-05-15 00:05:09 UTC-5')
    expect(ny.businessDetailText).toBe('2026-05-15 12:05:09 UTC+8')

    const utc = formatTimeDisplayModel(INSTANT, {
      nowMs: NOW_MS,
      showZoneLabel: false,
      localPartsFn: () => ({
        year: 2026, month: 5, day: 15, hour: 4, minute: 5, second: 9, offsetMinutes: -0,
      }),
    })
    expect(Object.is(utc.localOffsetMinutes, 0)).toBe(true)
    expect(utc.localDetailText).toBe('2026-05-15 04:05:09 UTC')
    expect(utc.showZoneHelp).toBe(true)
    expect(utc.zoneLabel).toBe('')

    const india = formatTimeDisplayModel(INSTANT, {
      nowMs: NOW_MS,
      businessOffsetMinutes: 330,
      localPartsFn: () => ({
        year: 2026, month: 5, day: 15, hour: 9, minute: 35, second: 9, offsetMinutes: 330,
      }),
    })
    expect(india.isBusinessZone).toBe(true)
    expect(india.businessDetailText).toBe('2026-05-15 09:35:09 UTC+5:30')
    expect(india.absoluteText).toBe('2026-05-15 09:35')
    expect(india.localDetailText).toBe('2026-05-15 09:35:09 UTC+5:30')
  })
})
