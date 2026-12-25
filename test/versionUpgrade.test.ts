import { describe, expect, it, spyOn } from 'bun:test'
import {
  createVersionWatcher,
  formatVersionBannerText,
  installChunkRecovery,
  readMetaVersion,
  type VersionDocumentLike,
  type VersionStorageLike,
  type VersionWindowLike,
} from '../src/core/versionUpgrade.js'

function mockWindow() {
  const listeners = new Map<string, Set<(event: unknown) => void>>()
  const intervals = new Map<number, () => void>()
  let reloads = 0
  let seq = 0
  const win: VersionWindowLike = {
    location: { reload: () => { reloads += 1 } },
    addEventListener: (t, fn) => { (listeners.get(t) ?? listeners.set(t, new Set()).get(t)!).add(fn) },
    removeEventListener: (t, fn) => { listeners.get(t)?.delete(fn) },
    setInterval: (fn) => { intervals.set(++seq, fn); return seq },
    clearInterval: (h) => { intervals.delete(h as number) },
  }
  return {
    win,
    get reloads() { return reloads },
    get intervalCount() { return intervals.size },
    listenerCount: (t: string) => listeners.get(t)?.size ?? 0,
    dispatch: (t: string, ev: unknown) => { for (const fn of [...(listeners.get(t) ?? [])]) fn(ev) },
    tick: () => { for (const fn of [...intervals.values()]) fn() },
  }
}

function mockDoc(metaVersion: string | null = null) {
  const listeners = new Set<() => void>()
  let visibilityState = 'visible'
  const doc: VersionDocumentLike = {
    get visibilityState() { return visibilityState },
    querySelector: (s) => s === 'meta[name="app-version"]' && metaVersion !== null
      ? { getAttribute: (n) => (n === 'content' ? metaVersion : null) }
      : null,
    addEventListener: (t, fn) => { if (t === 'visibilitychange') listeners.add(fn) },
    removeEventListener: (t, fn) => { if (t === 'visibilitychange') listeners.delete(fn) },
  }
  return {
    doc,
    get listenerCount() { return listeners.size },
    setVisibility: (next: string) => { visibilityState = next; for (const fn of [...listeners]) fn() },
  }
}

describe('versionUpgrade helpers', () => {
  it('formats banner copy by role and reads meta app-version safely', () => {
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: '0.12.1' })).toBe('发现新版本 v0.12.1，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: 'v0.12.1' })).toBe('发现新版本 v0.12.1，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: '  ' })).toBe('页面已升级，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: null })).toBe('页面已升级，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: false, latestVersion: '0.12.1' })).toBe('页面已升级，刷新后生效')
    expect(readMetaVersion(null)).toBeNull()
    expect(readMetaVersion(mockDoc(null).doc)).toBeNull()
    expect(readMetaVersion(mockDoc('  v1.2.3  ').doc)).toBe('v1.2.3')
  })
})

describe('createVersionWatcher', () => {
  it('deduplicates in-flight fetches, ignores errors, and resets dismiss on newer version', async () => {
    let calls = 0
    let resolveNext!: (res: { ok: boolean; json: () => Promise<unknown> }) => void
    const watcher = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null,
      fetchFn: () => { calls += 1; return new Promise((resolve) => { resolveNext = resolve }) },
    })
    const seen: string[] = []
    const unsub = watcher.subscribe((s) => seen.push(`${s.latestVersion}:${s.dismissed}`))

    const p1 = watcher.checkNow(true)
    const p2 = watcher.checkNow(true)
    expect(calls).toBe(1)
    resolveNext({ ok: true, json: async () => ({ version: '1.1.0' }) })
    expect(await Promise.all([p1, p2])).toEqual([true, true])

    watcher.dismiss()
    expect(watcher.getState().dismissed).toBe(true)
    const same = watcher.checkNow(true)
    resolveNext({ ok: true, json: async () => ({ version: '1.1.0' }) })
    await same
    expect(watcher.getState().dismissed).toBe(true)

    const nonOk = watcher.checkNow(true)
    resolveNext({ ok: false, json: async () => ({ version: '1.2.0' }) })
    await nonOk
    const badJson = watcher.checkNow(true)
    resolveNext({ ok: true, json: async () => { throw new SyntaxError('bad') } })
    await badJson
    expect(watcher.getState().latestVersion).toBe('1.1.0')

    const newer = watcher.checkNow(true)
    resolveNext({ ok: true, json: async () => ({ version: '1.2.0' }) })
    await newer
    expect(watcher.getState()).toMatchObject({ latestVersion: '1.2.0', hasUpdate: true, dismissed: false })
    unsub()
    expect(seen).toEqual(['1.1.0:false', '1.1.0:true', '1.2.0:false'])

    const offline = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null,
      fetchFn: async () => { throw new Error('offline') },
    })
    expect(await offline.checkNow(true)).toBe(false)
  })

  it('throttles visibility checks, manages lifecycle, and no-ops in SSR', async () => {
    let ts = 10_000
    let calls = 0
    const w = mockWindow()
    const d = mockDoc('1.0.0')
    const watcher = createVersionWatcher({
      win: w.win, doc: d.doc, now: () => ts,
      fetchFn: async () => { calls += 1; return { ok: true, json: async () => ({ version: '1.0.0' }) } },
    })

    const flush = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve() }
    watcher.start(); watcher.start()
    expect([w.intervalCount, d.listenerCount, w.listenerCount('focus')]).toEqual([1, 1, 1])
    await watcher.checkNow(false)
    ts += 30_000; d.setVisibility('visible'); await flush()
    expect(calls).toBe(1)
    w.dispatch('focus', {}); await flush()
    expect(calls).toBe(1)
    ts += 30_000; w.dispatch('focus', {}); await flush()
    expect(calls).toBe(2)
    w.tick(); await flush()
    expect(calls).toBe(2)
    ts += 60_000; w.tick(); await flush()
    expect(calls).toBe(3)
    w.dispatch('focus', {}); await flush()
    d.setVisibility('visible'); await flush()
    expect(calls).toBe(3)
    watcher.reload()
    expect(w.reloads).toBe(1)
    watcher.stop()
    expect([w.intervalCount, d.listenerCount, w.listenerCount('focus')]).toEqual([0, 0, 0])

    const intervalSpy = spyOn(globalThis, 'setInterval')
    try {
      const ssr = createVersionWatcher({ win: null, doc: null })
      const ssrVer = createVersionWatcher({ currentVersion: '1.0.0', win: null, doc: null, fetchFn: async () => ({ ok: true, json: async () => ({ version: '1.0.0' }) }) })
      expect(await ssr.checkNow(true)).toBe(false)
      ssr.start(); ssrVer.start(); ssr.reload(); ssr.stop(); ssrVer.stop()
      expect(intervalSpy).not.toHaveBeenCalled()
    } finally {
      intervalSpy.mockRestore()
    }
  })

  it('skips periodic polling when hidden without bumping lastCheckAt and shares throttle', async () => {
    let ts = 10_000
    let calls = 0
    const w = mockWindow()
    const d = mockDoc('1.0.0')
    const watcher = createVersionWatcher({
      win: w.win, doc: d.doc, now: () => ts, visibilityThrottleMs: 60_000,
      fetchFn: async () => { calls += 1; return { ok: true, json: async () => ({ version: '1.0.0' }) } },
    })
    const flush = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve() }

    watcher.start()
    d.setVisibility('hidden')
    w.tick(); await flush()
    expect(calls).toBe(0)

    ts += 10_000
    d.setVisibility('visible'); await flush()
    expect(calls).toBe(1)

    // After throttle window expires while hidden, tick must not fetch or bump lastCheckAt
    d.setVisibility('hidden')
    ts += 60_000
    w.tick(); await flush()
    expect(calls).toBe(1)

    ts += 1_000
    d.setVisibility('visible'); await flush()
    expect(calls).toBe(2)

    // poll, focus, and visibilitychange share visibilityThrottleMs; checkNow(true) stays forced
    w.tick(); await flush()
    w.dispatch('focus', {}); await flush()
    d.setVisibility('visible'); await flush()
    expect(calls).toBe(2)

    await watcher.checkNow(true)
    expect(calls).toBe(3)
    watcher.stop()
  })
})

describe('installChunkRecovery', () => {
  it('guards preload errors and chunk rejections with cooldown and safe storage fallback', () => {
    let ts = 100_000
    const w = mockWindow()
    const store = new Map<string, string>()
    const storage: VersionStorageLike = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v) } }
    const stop = installChunkRecovery({ win: w.win, storage, cooldownMs: 10_000, now: () => ts })

    let p1 = false; let p2 = false
    w.dispatch('vite:preloadError', { preventDefault: () => { p1 = true } })
    ts += 5_000
    w.dispatch('vite:preloadError', { preventDefault: () => { p2 = true } })
    expect([p1, p2, w.reloads]).toEqual([true, false, 1])

    ts += 5_000
    w.dispatch('unhandledrejection', { reason: new Error('unrelated') })
    expect(w.reloads).toBe(1)
    for (const msg of [
      'Failed to fetch dynamically imported module: /a.js',
      'Importing a module script failed.',
      'error loading dynamically imported module: /x.js',
      'Loading chunk 9 failed.',
    ]) {
      w.dispatch('unhandledrejection', { reason: { message: msg } })
      ts += 10_000
    }
    expect(w.reloads).toBe(5)
    stop()
    expect([w.listenerCount('vite:preloadError'), w.listenerCount('unhandledrejection')]).toEqual([0, 0])

    const bw = mockWindow()
    const broken: VersionStorageLike = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
    const stopBroken = installChunkRecovery({ win: bw.win, storage: broken, now: () => ts })
    bw.dispatch('vite:preloadError', {}); bw.dispatch('vite:preloadError', {})
    expect(bw.reloads).toBe(1)
    stopBroken()
    expect(() => installChunkRecovery({ win: null })()).not.toThrow()
  })
})
