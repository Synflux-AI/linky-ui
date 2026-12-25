import { describe, expect, it, spyOn } from 'bun:test'
import {
  createVersionWatcher,
  formatVersionBannerText,
  installChunkRecovery,
  isDevVersion,
  normalizeVersion,
  readMetaVersion,
  type ChunkReloadBlockReason,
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
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: 'V0.12.1' })).toBe('发现新版本 v0.12.1，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: 'vv0.12.1' })).toBe('发现新版本 v0.12.1，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: '  ' })).toBe('页面已升级，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: true, latestVersion: null })).toBe('页面已升级，刷新后生效')
    expect(formatVersionBannerText({ isAdmin: false, latestVersion: '0.12.1' })).toBe('页面已升级，刷新后生效')
    expect(readMetaVersion(null)).toBeNull()
    expect(readMetaVersion(mockDoc(null).doc)).toBeNull()
    expect(readMetaVersion(mockDoc('  v1.2.3  ').doc)).toBe('v1.2.3')
  })

  it('normalizes versions and identifies dev placeholder versions', () => {
    expect(normalizeVersion(' v0.4.106 ')).toBe('0.4.106')
    expect(normalizeVersion('V1.2.3')).toBe('1.2.3')
    expect(normalizeVersion('vv1.2.3')).toBe('v1.2.3')
    expect(normalizeVersion('1.2.3')).toBe('1.2.3')
    for (const empty of ['', '   ', 'v', 'V', null, undefined, 123, {}]) {
      expect(normalizeVersion(empty)).toBe('')
    }

    for (const devVal of ['', '  ', null, undefined, 'dev', 'DEV', ' development ', '0.0.0-dev', 'v0.0.0-dev', 'V0.0.0-DEV']) {
      expect(isDevVersion(devVal)).toBe(true)
    }
    for (const releaseVal of ['0.4.1', 'v1.2.3', '1.0.0-rc.1']) {
      expect(isDevVersion(releaseVal)).toBe(false)
    }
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

  it('short-circuits non-forced checks while update banner is visible without bumping lastCheckAt', async () => {
    let ts = 10_000
    let calls = 0
    let latest = '1.1.0'
    const watcher = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null, now: () => ts, visibilityThrottleMs: 60_000,
      fetchFn: async () => { calls += 1; return { ok: true, json: async () => ({ version: latest }) } },
    })

    expect(await watcher.checkNow(false)).toBe(true)
    expect(calls).toBe(1)
    expect(watcher.getState()).toMatchObject({ latestVersion: '1.1.0', hasUpdate: true, dismissed: false })

    // Banner visible: non-forced check past throttle must not fetch or bump lastCheckAt
    ts += 120_000
    expect(await watcher.checkNow(false)).toBe(true)
    expect(calls).toBe(1)

    // Forced check still runs while banner is visible
    latest = '1.2.0'
    expect(await watcher.checkNow(true)).toBe(true)
    expect(calls).toBe(2)
    expect(watcher.getState().latestVersion).toBe('1.2.0')

    // Advancing past throttle then skipping while visible still leaves lastCheckAt stale on dismiss
    ts += 60_000
    expect(await watcher.checkNow(false)).toBe(true)
    expect(calls).toBe(2)
    watcher.dismiss()
    ts += 1_000
    expect(await watcher.checkNow(false)).toBe(true)
    expect(calls).toBe(3)
  })

  it('ignores non-JSON content-type responses by default while keeping headerless mocks working', async () => {
    const makeHeaders = (contentType: string | null) => ({
      get: (name: string) => (name.toLowerCase() === 'content-type' ? contentType : null),
    })
    let jsonCalls = 0
    let response: { ok: boolean; headers?: { get(name: string): string | null }; json: () => Promise<unknown> } = {
      ok: true,
      headers: makeHeaders('text/html; charset=utf-8'),
      json: async () => { jsonCalls += 1; return { version: '2.0.0' } },
    }
    const watcher = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null,
      fetchFn: async () => response,
    })

    expect(await watcher.checkNow(true)).toBe(false)
    expect(jsonCalls).toBe(0)

    for (const nonJson of ['', 'application/jsonp', 'application/jsonp; charset=utf-8']) {
      response = {
        ok: true,
        headers: makeHeaders(nonJson),
        json: async () => { jsonCalls += 1; return { version: '2.0.0' } },
      }
      expect(await watcher.checkNow(true)).toBe(false)
      expect(jsonCalls).toBe(0)
    }

    response = {
      ok: true,
      headers: makeHeaders('application/vnd.custom+json'),
      json: async () => { jsonCalls += 1; return { version: '1.1.0' } },
    }
    expect(await watcher.checkNow(true)).toBe(true)
    expect([jsonCalls, watcher.getState().latestVersion]).toEqual([1, '1.1.0'])

    response = {
      ok: true,
      headers: makeHeaders('application/json; charset=utf-8'),
      json: async () => { jsonCalls += 1; return { version: '1.2.0' } },
    }
    expect(await watcher.checkNow(true)).toBe(true)
    expect([jsonCalls, watcher.getState().latestVersion]).toEqual([2, '1.2.0'])

    response = {
      ok: true,
      headers: makeHeaders(null),
      json: async () => { jsonCalls += 1; return { version: '1.3.0' } },
    }
    expect(await watcher.checkNow(true)).toBe(true)
    expect([jsonCalls, watcher.getState().latestVersion]).toEqual([3, '1.3.0'])

    response = {
      ok: true,
      json: async () => { jsonCalls += 1; return { version: '1.4.0' } },
    }
    expect(await watcher.checkNow(true)).toBe(true)
    expect([jsonCalls, watcher.getState().latestVersion]).toEqual([4, '1.4.0'])

    const permissive = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null, allowNonJsonContentType: true,
      fetchFn: async () => ({
        ok: true,
        headers: makeHeaders('text/plain'),
        json: async () => ({ version: '2.0.0' }),
      }),
    })
    expect(await permissive.checkNow(true)).toBe(true)
    expect(permissive.getState().latestVersion).toBe('2.0.0')
  })

  it('normalizes version comparisons and ignores dev versions by default', async () => {
    let remote = '1.2.3'
    const parity = createVersionWatcher({
      currentVersion: 'v1.2.3', win: null, doc: null,
      fetchFn: async () => ({ ok: true, json: async () => ({ version: remote }) }),
    })
    expect(await parity.checkNow(true)).toBe(false)
    expect(parity.getState().hasUpdate).toBe(false)

    remote = 'V1.2.3'
    expect(await parity.checkNow(true)).toBe(false)

    remote = '1.3.0'
    expect(await parity.checkNow(true)).toBe(true)
    parity.dismiss()
    expect(parity.getState().dismissed).toBe(true)

    remote = 'v1.3.0'
    expect(await parity.checkNow(true)).toBe(true)
    expect(parity.getState().dismissed).toBe(true)

    for (const devVer of ['dev', '0.0.0-dev', 'development']) {
      let devCalls = 0
      const w = mockWindow()
      const d = mockDoc(devVer)
      const devWatcher = createVersionWatcher({
        win: w.win, doc: d.doc,
        fetchFn: async () => { devCalls += 1; return { ok: true, json: async () => ({ version: '1.0.0' }) } },
      })
      devWatcher.start()
      expect([w.intervalCount, d.listenerCount, w.listenerCount('focus')]).toEqual([0, 0, 0])
      expect(await devWatcher.checkNow(true)).toBe(false)
      expect(devCalls).toBe(0)
    }

    let prodRemote = 'dev'
    const prodWatcher = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null,
      fetchFn: async () => ({ ok: true, json: async () => ({ version: prodRemote }) }),
    })
    expect(await prodWatcher.checkNow(true)).toBe(false)
    expect(prodWatcher.getState()).toMatchObject({ latestVersion: null, hasUpdate: false })
    prodRemote = '0.0.0-dev'
    expect(await prodWatcher.checkNow(true)).toBe(false)
    expect(prodWatcher.getState()).toMatchObject({ latestVersion: null, hasUpdate: false })

    const explicitDev = createVersionWatcher({
      currentVersion: 'dev', ignoreDev: false, win: null, doc: null,
      fetchFn: async () => ({ ok: true, json: async () => ({ version: '1.0.0' }) }),
    })
    expect(await explicitDev.checkNow(true)).toBe(true)
    expect(explicitDev.getState()).toMatchObject({ latestVersion: '1.0.0', hasUpdate: true })

    const explicitRemoteDev = createVersionWatcher({
      currentVersion: '1.0.0', ignoreDev: false, win: null, doc: null,
      fetchFn: async () => ({ ok: true, json: async () => ({ version: 'dev' }) }),
    })
    expect(await explicitRemoteDev.checkNow(true)).toBe(true)
    expect(explicitRemoteDev.getState()).toMatchObject({ latestVersion: 'dev', hasUpdate: true })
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

  it('does not poison cooldown when blocked by draft and reports cooldown afterwards', () => {
    let ts = 50_000
    let hasDraft = true
    const w = mockWindow()
    const store = new Map<string, string>()
    const blocked: ChunkReloadBlockReason[] = []
    const storage: VersionStorageLike = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v) } }
    const stop = installChunkRecovery({
      win: w.win, storage, cooldownMs: 10_000, now: () => ts,
      canReload: () => !hasDraft,
      onReloadBlocked: (reason) => blocked.push(reason),
    })

    let p1 = false; let p2 = false; let p3 = false; let p4 = false
    w.dispatch('vite:preloadError', { preventDefault: () => { p1 = true } })
    ts += 1_000
    w.dispatch('vite:preloadError', { preventDefault: () => { p2 = true } })
    expect([p1, p2, w.reloads, store.size, blocked]).toEqual([false, false, 0, 0, ['draft', 'draft']])

    hasDraft = false
    ts += 1_000
    w.dispatch('vite:preloadError', { preventDefault: () => { p3 = true } })
    expect([p3, w.reloads, store.get('lk:chunk-reload-at')]).toEqual([true, 1, String(ts)])

    ts += 1_000
    w.dispatch('vite:preloadError', { preventDefault: () => { p4 = true } })
    expect([p4, w.reloads, blocked]).toEqual([false, 1, ['draft', 'draft', 'cooldown']])
    stop()
  })

  it('blocks reload when requireStorageLock is true and storage write fails or is absent', () => {
    let ts = 200_000
    let failWrite = true
    const w = mockWindow()
    const store = new Map<string, string>()
    const blocked: ChunkReloadBlockReason[] = []
    const storage: VersionStorageLike = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => { if (failWrite) throw new Error('quota'); store.set(k, v) },
    }
    const stop = installChunkRecovery({
      win: w.win, storage, cooldownMs: 10_000, now: () => ts,
      requireStorageLock: true,
      onReloadBlocked: (reason) => blocked.push(reason),
    })

    let p1 = false; let p2 = false
    w.dispatch('vite:preloadError', { preventDefault: () => { p1 = true } })
    expect([p1, w.reloads, blocked]).toEqual([false, 0, ['storage']])

    // memoryLastReload must not have been set, so recovering storage within 10s allows reload
    failWrite = false
    ts += 2_000
    w.dispatch('vite:preloadError', { preventDefault: () => { p2 = true } })
    expect([p2, w.reloads, store.get('lk:chunk-reload-at')]).toEqual([true, 1, String(ts)])
    stop()

    const noStorageWin = mockWindow()
    const noStorageBlocked: ChunkReloadBlockReason[] = []
    let pNull = false
    const stopNull = installChunkRecovery({
      win: noStorageWin.win, storage: null, now: () => ts,
      requireStorageLock: true,
      onReloadBlocked: (reason) => noStorageBlocked.push(reason),
    })
    noStorageWin.dispatch('vite:preloadError', { preventDefault: () => { pNull = true } })
    expect([pNull, noStorageWin.reloads, noStorageBlocked]).toEqual([false, 0, ['storage']])
    stopNull()
  })

  it('blocks reload when storage.getItem throws under requireStorageLock without calling setItem', () => {
    let ts = 300_000
    let failRead = true
    let hasDraft = true
    let setCalls = 0
    const w = mockWindow()
    const store = new Map<string, string>()
    const blocked: ChunkReloadBlockReason[] = []
    const storage: VersionStorageLike = {
      getItem: (k) => { if (failRead) throw new Error('read-denied'); return store.get(k) ?? null },
      setItem: (k, v) => { setCalls += 1; store.set(k, v) },
    }
    const stop = installChunkRecovery({
      win: w.win, storage, cooldownMs: 10_000, now: () => ts,
      canReload: () => !hasDraft,
      requireStorageLock: true,
      onReloadBlocked: (reason) => blocked.push(reason),
    })

    let pDraft = false; let pReadFail = false; let pRecovered = false
    w.dispatch('vite:preloadError', { preventDefault: () => { pDraft = true } })
    expect([pDraft, setCalls, w.reloads, blocked]).toEqual([false, 0, 0, ['draft']])

    hasDraft = false
    ts += 1_000
    w.dispatch('vite:preloadError', { preventDefault: () => { pReadFail = true } })
    expect([pReadFail, setCalls, w.reloads, blocked]).toEqual([false, 0, 0, ['draft', 'storage']])

    failRead = false
    ts += 1_000
    w.dispatch('vite:preloadError', { preventDefault: () => { pRecovered = true } })
    expect([pRecovered, setCalls, w.reloads, store.get('lk:chunk-reload-at')]).toEqual([true, 1, 1, String(ts)])
    stop()
  })

  it('applies canReload and requireStorageLock guards to unhandledrejection chunk errors', () => {
    let ts = 400_000
    let hasDraft = true
    let failRead = true
    let setCalls = 0
    const w = mockWindow()
    const store = new Map<string, string>()
    const blocked: ChunkReloadBlockReason[] = []
    const chunkEvent = { reason: new Error('Failed to fetch dynamically imported module: /chunk.js') }
    const storage: VersionStorageLike = {
      getItem: (k) => { if (failRead) throw new Error('read-denied'); return store.get(k) ?? null },
      setItem: (k, v) => { setCalls += 1; store.set(k, v) },
    }
    const stop = installChunkRecovery({
      win: w.win, storage, cooldownMs: 10_000, now: () => ts,
      canReload: () => !hasDraft,
      requireStorageLock: true,
      onReloadBlocked: (reason) => blocked.push(reason),
    })

    w.dispatch('unhandledrejection', chunkEvent)
    expect([setCalls, w.reloads, blocked]).toEqual([0, 0, ['draft']])

    hasDraft = false
    ts += 1_000
    w.dispatch('unhandledrejection', chunkEvent)
    expect([setCalls, w.reloads, blocked]).toEqual([0, 0, ['draft', 'storage']])

    failRead = false
    ts += 1_000
    w.dispatch('unhandledrejection', chunkEvent)
    expect([setCalls, w.reloads, store.get('lk:chunk-reload-at')]).toEqual([1, 1, String(ts)])

    ts += 1_000
    w.dispatch('unhandledrejection', chunkEvent)
    expect([w.reloads, blocked]).toEqual([1, ['draft', 'storage', 'cooldown']])
    stop()
  })

  it('evaluates canReload before cooldown and storage checks', () => {
    let ts = 500_000
    let hasDraft = false
    let getCalls = 0
    let setCalls = 0
    const w = mockWindow()
    const store = new Map<string, string>()
    const blocked: ChunkReloadBlockReason[] = []
    const chunkEvent = { reason: new Error('Failed to fetch dynamically imported module: /chunk.js') }
    const storage: VersionStorageLike = {
      getItem: (k) => { getCalls += 1; return store.get(k) ?? null },
      setItem: (k, v) => { setCalls += 1; store.set(k, v) },
    }
    const stop = installChunkRecovery({
      win: w.win, storage, cooldownMs: 10_000, now: () => ts,
      canReload: () => !hasDraft,
      onReloadBlocked: (reason) => blocked.push(reason),
    })

    let pInitial = false
    w.dispatch('vite:preloadError', { preventDefault: () => { pInitial = true } })
    expect([pInitial, w.reloads, getCalls, setCalls]).toEqual([true, 1, 1, 1])

    // Inside the 10s cooldown window with a draft open, draft must win without touching storage
    hasDraft = true
    ts += 2_000
    let pDraftInCooldown = false
    w.dispatch('vite:preloadError', { preventDefault: () => { pDraftInCooldown = true } })
    w.dispatch('unhandledrejection', chunkEvent)
    expect([pDraftInCooldown, w.reloads, getCalls, setCalls, blocked]).toEqual([false, 1, 1, 1, ['draft', 'draft']])

    // Once draft closes while still inside cooldown, cooldown is reported normally
    hasDraft = false
    ts += 1_000
    let pCooldown = false
    w.dispatch('vite:preloadError', { preventDefault: () => { pCooldown = true } })
    expect([pCooldown, w.reloads, getCalls, setCalls, blocked]).toEqual([false, 1, 2, 1, ['draft', 'draft', 'cooldown']])
    stop()

    // Omitting canReload still reports cooldown cleanly
    const plainWin = mockWindow()
    const plainBlocked: ChunkReloadBlockReason[] = []
    const stopPlain = installChunkRecovery({
      win: plainWin.win, storage: null, cooldownMs: 10_000, now: () => ts,
      onReloadBlocked: (reason) => plainBlocked.push(reason),
    })
    plainWin.dispatch('vite:preloadError', {})
    ts += 1_000
    plainWin.dispatch('vite:preloadError', {})
    expect([plainWin.reloads, plainBlocked]).toEqual([1, ['cooldown']])
    stopPlain()
  })
})
