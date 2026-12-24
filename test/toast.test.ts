import { describe, expect, it } from 'bun:test'
import { createToastStore } from '../src/core/toast.js'

function fakeTimers() {
  let seq = 0
  const active = new Map<number, () => void>()
  const delays: number[] = []
  const cleared: number[] = []
  return {
    active,
    delays,
    cleared,
    setTimer: (fn: () => void, ms: number) => { active.set(++seq, fn); delays.push(ms); return seq },
    clearTimer: (h: unknown) => { const id = h as number; if (active.delete(id)) cleared.push(id) },
    fire: (id: number) => { const fn = active.get(id); active.delete(id); fn?.() },
  }
}

describe('createToastStore', () => {
  it('supports push, tone shorthands, maxItems eviction, timers, sticky items, and subscribe', () => {
    const timers = fakeTimers()
    const store = createToastStore({ defaultDurationMs: 1000, maxItems: 2, now: () => 123, ...timers })
    const counts: number[] = []
    const unsub = store.subscribe((items) => counts.push(items.length))
    expect(Object.isFrozen(store.getItems())).toBe(true)
    expect(store.getItems()).toBe(store.getItems())

    const a = store.push('plain')
    store.info('info')
    store.ok('saved')
    store.warn('careful')
    unsub()
    store.err('failed')

    expect(a.length).toBeGreaterThan(0)
    expect(store.getItems().map((i) => i.tone)).toEqual(['warn', 'err'])
    expect(Object.isFrozen(store.getItems())).toBe(true)
    expect(Object.isFrozen(store.getItems()[0]!)).toBe(true)
    expect(store.getItems()[0]?.createdAt).toBe(123)
    expect(timers.cleared).toHaveLength(3)
    expect(counts).toEqual([1, 2, 2, 2])

    store.clear()
    expect(timers.active.size).toBe(0)
    expect(store.getItems()).toEqual([])
    expect(Object.isFrozen(store.getItems())).toBe(true)

    const sticky = store.info('pinned', 0)
    expect(timers.active.size).toBe(0)
    const transient = store.ok('temp', 500)
    timers.fire(Array.from(timers.active.keys())[0]!)
    expect(store.getItems().map((i) => i.id)).toEqual([sticky])

    const manual = store.warn('manual')
    store.dismiss(manual)
    expect(timers.active.size).toBe(0)
    expect(store.getItems().map((i) => i.id)).toEqual([sticky])
    expect(transient).not.toBe(sticky)
  })

  it('sanitizes non-finite/negative durationMs and NaN maxItems', () => {
    const timers = fakeTimers()
    const store = createToastStore({ defaultDurationMs: 1000, maxItems: Number.NaN, ...timers })
    store.info('inf', Number.POSITIVE_INFINITY)
    store.info('neg', -50)
    expect(timers.active.size).toBe(0)
    expect(store.getItems().map((i) => i.durationMs)).toEqual([0, 0])
    store.info('nan', Number.NaN)
    store.info('huge', 9_999_999_999)
    store.info('five', 100)
    store.info('six', 100)
    expect(store.getItems()).toHaveLength(5)
    expect(timers.delays).toEqual([1000, 2_147_483_647, 100, 100])
  })
})
