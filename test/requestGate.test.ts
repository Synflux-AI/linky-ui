import { describe, expect, it } from 'bun:test'
import { createRequestGate as createRequestGateFromBarrel } from '../src/core/index.js'
import { createRequestGate } from '../src/core/requestGate.js'

interface Deferred<T = void> {
  promise: Promise<T>
  resolve: (value: T | PromiseLike<T>) => void
  reject: (reason?: unknown) => void
}

function deferred<T = void>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flushMicrotasks(turns = 8): Promise<void> {
  for (let i = 0; i < turns; i += 1) await Promise.resolve()
}

describe('requestGate', () => {
  it('re-exports createRequestGate from @linky/ui/core barrel as a callable function', () => {
    expect(createRequestGateFromBarrel).toBe(createRequestGate)
    const gate = createRequestGate(2)
    expect(typeof gate).toBe('function')
  })

  it('enforces concurrency limit and executes queued tasks in strict FIFO order', async () => {
    const gate = createRequestGate(2)
    let active = 0
    let peak = 0
    const started: number[] = []
    const gates = [deferred(), deferred(), deferred(), deferred()]

    const tasks = gates.map((d, idx) =>
      gate(async () => {
        active += 1
        peak = Math.max(peak, active)
        started.push(idx)
        try {
          await d.promise
          return idx
        } finally {
          active -= 1
        }
      }),
    )

    expect(started).toEqual([0, 1])
    expect(peak).toBe(2)

    gates[0]!.resolve()
    await flushMicrotasks()
    expect(started).toEqual([0, 1, 2])
    expect(peak).toBe(2)

    gates[1]!.resolve()
    await flushMicrotasks()
    expect(started).toEqual([0, 1, 2, 3])
    expect(peak).toBe(2)

    gates[2]!.resolve()
    gates[3]!.resolve()
    expect(await Promise.all(tasks)).toEqual([0, 1, 2, 3])
    expect(active).toBe(0)
  })

  it('clamps non-positive and non-finite limits to 1', async () => {
    for (const rawLimit of [0, -3, Number.NaN, Number.POSITIVE_INFINITY, 0.8]) {
      const gate = createRequestGate(rawLimit)
      let active = 0
      let peak = 0
      const d1 = deferred()
      const d2 = deferred()
      const p1 = gate(async () => {
        active += 1
        peak = Math.max(peak, active)
        try {
          await d1.promise
        } finally {
          active -= 1
        }
      })
      const p2 = gate(async () => {
        active += 1
        peak = Math.max(peak, active)
        try {
          await d2.promise
        } finally {
          active -= 1
        }
      })
      expect(peak).toBe(1)
      d1.resolve()
      await p1
      d2.resolve()
      await p2
      expect(peak).toBe(1)
      expect(active).toBe(0)
    }
  })

  it('releases slots on both async rejection and synchronous throw', async () => {
    const gate = createRequestGate(1)
    await expect(gate(() => { throw new Error('sync boom') })).rejects.toThrow('sync boom')
    await expect(gate(async () => { throw new Error('async boom') })).rejects.toThrow('async boom')
    expect(await gate(async () => 'recovered')).toBe('recovered')
  })

  it('rejects immediately on pre-aborted AbortSignal without invoking task or consuming a slot', async () => {
    const gate = createRequestGate(1)
    const customReason = new Error('cancelled before entry')
    const ac = new AbortController()
    ac.abort(customReason)
    let called = false

    await expect(gate(async () => {
      called = true
      return 'nope'
    }, ac.signal)).rejects.toBe(customReason)
    expect(called).toBe(false)

    // Fallback when a signal-like object reports aborted=true with reason=undefined
    const fallbackSignal = {
      aborted: true,
      reason: undefined,
      addEventListener() {},
      removeEventListener() {},
    } as unknown as AbortSignal
    let fallbackErr: unknown
    try {
      await gate(async () => { called = true }, fallbackSignal)
    } catch (err) {
      fallbackErr = err
    }
    expect((fallbackErr as Error)?.name).toBe('AbortError')
    expect(called).toBe(false)
    expect(await gate(async () => 'still-free')).toBe('still-free')
  })

  it('removes queued task on abort, cleans up abort listener, and lets subsequent waiters run', async () => {
    const gate = createRequestGate(1)
    const d1 = deferred()
    const ac2 = new AbortController()
    let removedCount = 0
    const origRemove = ac2.signal.removeEventListener.bind(ac2.signal)
    ac2.signal.removeEventListener = ((type: string, listener: EventListenerOrEventListenerObject, opts?: boolean | EventListenerOptions) => {
      if (type === 'abort') removedCount += 1
      return origRemove(type, listener, opts)
    }) as typeof ac2.signal.removeEventListener

    const order: string[] = []
    const p1 = gate(async () => {
      order.push('t1-start')
      await d1.promise
      order.push('t1-end')
    })

    let t2Called = false
    const p2 = gate(async () => {
      t2Called = true
      order.push('t2')
    }, ac2.signal)

    const p3 = gate(async () => {
      order.push('t3')
      return 'ok-3'
    })

    const reason = new Error('dropped from queue')
    ac2.abort(reason)
    await expect(p2).rejects.toBe(reason)
    expect(t2Called).toBe(false)
    expect(removedCount).toBe(1)

    d1.resolve()
    await p1
    expect(await p3).toBe('ok-3')
    expect(order).toEqual(['t1-start', 't1-end', 't3'])
  })

  it('hands off slots synchronously so late arrivals cannot jump ahead or exceed the limit', async () => {
    const gate = createRequestGate(1)
    let active = 0
    let peak = 0
    const order: string[] = []
    const d1 = deferred()
    const d2 = deferred()

    const p1 = gate(async () => {
      active += 1
      peak = Math.max(peak, active)
      order.push('t1-start')
      try {
        await d1.promise
      } finally {
        active -= 1
      }
    })

    const p2 = gate(async () => {
      active += 1
      peak = Math.max(peak, active)
      order.push('t2-start')
      try {
        await d2.promise
      } finally {
        active -= 1
      }
    })

    let p3: Promise<void> | undefined
    const p1Then = p1.then(() => {
      // Immediately submit t3 as soon as t1 settles while t2 is already queued
      p3 = gate(async () => {
        active += 1
        peak = Math.max(peak, active)
        order.push('t3-start')
        active -= 1
      })
    })

    d1.resolve()
    await p1Then
    await flushMicrotasks()
    expect(order).toEqual(['t1-start', 't2-start'])
    expect(peak).toBe(1)

    d2.resolve()
    await p2
    await p3!
    expect(order).toEqual(['t1-start', 't2-start', 't3-start'])
    expect(peak).toBe(1)
    expect(active).toBe(0)
  })

  it('releases the slot if signal aborts between synchronous handoff and microtask resume', async () => {
    const gate = createRequestGate(1)
    const d1 = deferred()
    let t2Called = false
    const lateReason = new Error('late abort')
    let aborted = false
    let listener: (() => void) | null = null
    const syntheticSignal = {
      get aborted() { return aborted },
      get reason() { return aborted ? lateReason : undefined },
      addEventListener(_type: string, fn: () => void) { listener = fn },
      removeEventListener() {
        listener = null
        // Simulate abort flipping synchronously right after listener removal during handoff
        aborted = true
      },
    } as unknown as AbortSignal

    const p1 = gate(async () => { await d1.promise })
    const p2 = gate(async () => { t2Called = true }, syntheticSignal)
    const p3 = gate(async () => 't3-ran')

    d1.resolve()
    await p1
    await expect(p2).rejects.toBe(lateReason)
    expect(t2Called).toBe(false)
    expect(listener).toBeNull()
    expect(await p3).toBe('t3-ran')
  })

  it('does not release slots early when abort fires mid-execution (direct and queued handoff)', async () => {
    // 1. Direct acquisition
    const directGate = createRequestGate(1)
    const d1 = deferred()
    const ac1 = new AbortController()
    const directOrder: string[] = []
    let directActive = 0
    let directPeak = 0

    const dp1 = directGate(async () => {
      directActive += 1
      directPeak = Math.max(directPeak, directActive)
      directOrder.push('t1-start')
      try {
        await d1.promise
        directOrder.push('t1-end')
      } finally {
        directActive -= 1
      }
    }, ac1.signal)

    const dp2 = directGate(async () => {
      directActive += 1
      directPeak = Math.max(directPeak, directActive)
      directOrder.push('t2-start')
      directActive -= 1
    })

    ac1.abort(new Error('mid-flight direct abort'))
    await flushMicrotasks()
    expect(directOrder).toEqual(['t1-start'])
    expect(directPeak).toBe(1)

    d1.resolve()
    await Promise.all([dp1, dp2])
    expect(directOrder).toEqual(['t1-start', 't1-end', 't2-start'])
    expect(directPeak).toBe(1)

    // 2. Queued handoff acquisition
    const handoffGate = createRequestGate(1)
    const h1 = deferred()
    const h2 = deferred()
    const ac2 = new AbortController()
    const handoffOrder: string[] = []
    let handoffActive = 0
    let handoffPeak = 0

    const hp1 = handoffGate(async () => {
      handoffActive += 1
      handoffPeak = Math.max(handoffPeak, handoffActive)
      handoffOrder.push('t1-start')
      try {
        await h1.promise
        handoffOrder.push('t1-end')
      } finally {
        handoffActive -= 1
      }
    })

    const hp2 = handoffGate(async () => {
      handoffActive += 1
      handoffPeak = Math.max(handoffPeak, handoffActive)
      handoffOrder.push('t2-start')
      try {
        await h2.promise
        handoffOrder.push('t2-end')
      } finally {
        handoffActive -= 1
      }
    }, ac2.signal)

    const hp3 = handoffGate(async () => {
      handoffActive += 1
      handoffPeak = Math.max(handoffPeak, handoffActive)
      handoffOrder.push('t3-start')
      handoffActive -= 1
    })

    h1.resolve()
    await flushMicrotasks()
    expect(handoffOrder).toEqual(['t1-start', 't1-end', 't2-start'])

    ac2.abort(new Error('mid-flight handoff abort'))
    await flushMicrotasks()
    expect(handoffOrder).toEqual(['t1-start', 't1-end', 't2-start'])
    expect(handoffPeak).toBe(1)

    h2.resolve()
    await Promise.all([hp1, hp2, hp3])
    expect(handoffOrder).toEqual(['t1-start', 't1-end', 't2-start', 't2-end', 't3-start'])
    expect(handoffPeak).toBe(1)
  })
})
