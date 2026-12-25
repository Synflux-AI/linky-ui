export interface VersionManifest {
  version: string
  commit?: string
  builtAt?: string
}

export interface VersionState {
  currentVersion: string | null
  latestVersion: string | null
  hasUpdate: boolean
  dismissed: boolean
}

export interface VersionBannerTextOptions {
  isAdmin: boolean
  latestVersion?: string | null
}

export interface VersionDocumentLike {
  visibilityState?: string
  querySelector?: (selector: string) => { getAttribute(name: string): string | null } | null
  addEventListener?: (type: string, listener: () => void) => void
  removeEventListener?: (type: string, listener: () => void) => void
}

export interface VersionWindowLike {
  location?: { reload?: () => void }
  addEventListener?: (type: string, listener: (event: unknown) => void) => void
  removeEventListener?: (type: string, listener: (event: unknown) => void) => void
  setInterval?: (fn: () => void, ms: number) => unknown
  clearInterval?: (handle: unknown) => void
}

export type ChunkReloadBlockReason = 'draft' | 'storage' | 'cooldown'

export interface VersionFetchResponseLike {
  ok: boolean
  headers?: { get(name: string): string | null }
  json: () => Promise<unknown>
}

export type VersionFetchFn = (
  input: string,
  init?: { cache?: RequestCache },
) => Promise<VersionFetchResponseLike>

export interface VersionStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface VersionWatcherOptions {
  currentVersion?: string | null
  url?: string
  pollIntervalMs?: number
  visibilityThrottleMs?: number
  allowNonJsonContentType?: boolean
  fetchFn?: VersionFetchFn
  now?: () => number
  onReload?: () => void
  win?: VersionWindowLike | null
  doc?: VersionDocumentLike | null
}

export interface VersionWatcher {
  start(): void
  stop(): void
  checkNow(force?: boolean): Promise<boolean>
  dismiss(): void
  reload(): void
  getState(): VersionState
  subscribe(fn: (state: VersionState) => void): () => void
}

export interface ChunkRecoveryOptions {
  cooldownMs?: number
  storageKey?: string
  now?: () => number
  win?: VersionWindowLike | null
  storage?: VersionStorageLike | null
  onReload?: () => void
  canReload?: () => boolean
  requireStorageLock?: boolean
  onReloadBlocked?: (reason: ChunkReloadBlockReason) => void
}

const CHUNK_ERROR_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk/i

const trimVersion = (value: string | null | undefined): string | null => {
  const s = typeof value === 'string' ? value.trim() : ''
  return s.length > 0 ? s : null
}

const resolveDoc = (doc?: VersionDocumentLike | null): VersionDocumentLike | null =>
  doc === undefined ? (typeof document !== 'undefined' ? document : null) : doc

const resolveWin = (win?: VersionWindowLike | null): VersionWindowLike | null =>
  win === undefined ? (typeof window !== 'undefined' ? (window as unknown as VersionWindowLike) : null) : win

/** Formats upgrade banner copy with version detail restricted to admins. */
export function formatVersionBannerText({ isAdmin, latestVersion }: VersionBannerTextOptions): string {
  if (isAdmin) {
    const normalized = trimVersion(latestVersion)?.replace(/^[vV]+/, '') ?? ''
    if (normalized) return `发现新版本 v${normalized}，刷新后生效`
  }
  return '页面已升级，刷新后生效'
}

/** Reads `<meta name="app-version">` trimmed content, or `null` outside a matching DOM. */
export function readMetaVersion(doc?: VersionDocumentLike | null): string | null {
  return trimVersion(resolveDoc(doc)?.querySelector?.('meta[name="app-version"]')?.getAttribute('content'))
}

/** Polls a version manifest and notifies subscribers when a different version is deployed. */
export function createVersionWatcher(options: VersionWatcherOptions = {}): VersionWatcher {
  const doc = resolveDoc(options.doc)
  const win = resolveWin(options.win)
  const currentVersion = options.currentVersion === undefined ? readMetaVersion(doc) : trimVersion(options.currentVersion)
  const url = options.url ?? '/version.json'
  const pollIntervalMs = options.pollIntervalMs ?? 300_000
  const visibilityThrottleMs = options.visibilityThrottleMs ?? 60_000
  const allowNonJsonContentType = options.allowNonJsonContentType ?? false
  const fetchImpl: VersionFetchFn | undefined =
    options.fetchFn ?? (typeof fetch !== 'undefined' ? (input, init) => globalThis.fetch(input, init) : undefined)
  const now = options.now ?? (() => Date.now())
  const onReload = options.onReload ?? (() => win?.location?.reload?.())

  let state: VersionState = { currentVersion, latestVersion: null, hasUpdate: false, dismissed: false }
  const listeners = new Set<(next: VersionState) => void>()
  let clearTimerFn: (() => void) | null = null
  let inFlight: Promise<boolean> | null = null
  let lastCheckAt: number | null = null
  let started = false

  const emit = () => {
    const snapshot = { ...state }
    for (const listener of [...listeners]) listener(snapshot)
  }

  const onVisibilityChange = () => {
    if (doc?.visibilityState !== 'hidden') void checkNow(false)
  }
  const onFocus = () => {
    void checkNow(false)
  }
  const onPoll = () => {
    if (doc?.visibilityState === 'hidden') return
    void checkNow(false)
  }

  async function runCheck(): Promise<boolean> {
    if (!fetchImpl || !state.currentVersion) return false
    try {
      const res = await fetchImpl(url, { cache: 'no-store' })
      if (!res.ok) return state.hasUpdate
      if (!allowNonJsonContentType && res.headers) {
        const contentType = res.headers.get('content-type')
        if (contentType !== null) {
          const mediaType = (contentType.split(';', 1)[0] ?? '').trim()
          if (!/^(?:application\/json|.+\+json)$/i.test(mediaType)) {
            return state.hasUpdate
          }
        }
      }
      const fetched = trimVersion(((await res.json()) as Partial<VersionManifest> | null)?.version)
      if (!fetched) return state.hasUpdate
      const hasUpdate = fetched !== state.currentVersion
      const dismissed = hasUpdate && state.latestVersion === fetched ? state.dismissed : false
      if (fetched !== state.latestVersion || hasUpdate !== state.hasUpdate || dismissed !== state.dismissed) {
        state = { ...state, latestVersion: fetched, hasUpdate, dismissed }
        emit()
      }
      return state.hasUpdate
    } catch {
      return state.hasUpdate
    }
  }

  function checkNow(force = false): Promise<boolean> {
    if (!state.currentVersion || !fetchImpl) return Promise.resolve(false)
    if (inFlight) return inFlight
    if (!force && state.hasUpdate && !state.dismissed) {
      return Promise.resolve(true)
    }
    const ts = now()
    if (!force && lastCheckAt !== null && ts - lastCheckAt < visibilityThrottleMs) {
      return Promise.resolve(state.hasUpdate)
    }
    lastCheckAt = ts
    inFlight = runCheck().finally(() => { inFlight = null })
    return inFlight
  }

  return {
    start() {
      if (started || !state.currentVersion || !fetchImpl || (!win && !doc)) return
      started = true
      if (win && pollIntervalMs > 0) {
        if (win.setInterval) {
          const handle = win.setInterval(onPoll, pollIntervalMs)
          clearTimerFn = () => {
            if (win.clearInterval) win.clearInterval(handle)
            else globalThis.clearInterval(handle as ReturnType<typeof setInterval>)
          }
        } else {
          const handle = globalThis.setInterval(onPoll, pollIntervalMs)
          clearTimerFn = () => { globalThis.clearInterval(handle) }
        }
      }
      doc?.addEventListener?.('visibilitychange', onVisibilityChange)
      win?.addEventListener?.('focus', onFocus)
    },
    stop() {
      if (!started) return
      started = false
      clearTimerFn?.()
      clearTimerFn = null
      doc?.removeEventListener?.('visibilitychange', onVisibilityChange)
      win?.removeEventListener?.('focus', onFocus)
    },
    checkNow,
    dismiss() {
      if (!state.hasUpdate || state.dismissed) return
      state = { ...state, dismissed: true }
      emit()
    },
    reload: () => onReload(),
    getState: () => ({ ...state }),
    subscribe(fn) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
  }
}

/** Reloads once on stale dynamic-import chunk failures with a cooldown guard. */
export function installChunkRecovery(options: ChunkRecoveryOptions = {}): () => void {
  const win = resolveWin(options.win)
  if (!win?.addEventListener) return () => {}

  const cooldownMs = options.cooldownMs ?? 10_000
  const storageKey = options.storageKey ?? 'lk:chunk-reload-at'
  const now = options.now ?? (() => Date.now())
  let storage: VersionStorageLike | null = options.storage ?? null
  if (options.storage === undefined) {
    try { storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null } catch { storage = null }
  }
  const onReload = options.onReload ?? (() => win.location?.reload?.())
  const { canReload, onReloadBlocked } = options
  const requireStorageLock = options.requireStorageLock ?? false
  let memoryLastReload: number | null = null

  const triggerReload = (preventDefault?: () => void) => {
    const ts = now()
    let last = memoryLastReload
    let storageReadFailed = false
    if (storage) {
      try {
        const stored = Number(storage.getItem(storageKey))
        if (Number.isFinite(stored) && stored > 0) last = last === null ? stored : Math.max(last, stored)
      } catch {
        storageReadFailed = true
      }
    }
    if (last !== null && ts - last < cooldownMs) {
      onReloadBlocked?.('cooldown')
      return
    }
    if (canReload?.() === false) {
      onReloadBlocked?.('draft')
      return
    }
    if (requireStorageLock && (!storage || storageReadFailed)) {
      onReloadBlocked?.('storage')
      return
    }
    let wroteStorage = false
    if (storage) {
      try {
        storage.setItem(storageKey, String(ts))
        wroteStorage = true
      } catch {
        // Ignore storage write errors unless requireStorageLock is enabled.
      }
    }
    if (requireStorageLock && !wroteStorage) {
      onReloadBlocked?.('storage')
      return
    }
    memoryLastReload = ts
    preventDefault?.()
    onReload()
  }

  const onPreloadError = (event: unknown) => {
    const prevent = event && typeof event === 'object' ? (event as { preventDefault?: () => void }).preventDefault : undefined
    triggerReload(typeof prevent === 'function' ? () => prevent.call(event) : undefined)
  }

  const onUnhandledRejection = (event: unknown) => {
    const reason = event && typeof event === 'object' ? (event as { reason?: unknown }).reason : undefined
    const msg = typeof reason === 'string'
      ? reason
      : reason && typeof reason === 'object' && 'message' in reason
        ? String((reason as { message?: unknown }).message ?? '')
        : ''
    if (CHUNK_ERROR_RE.test(msg)) triggerReload()
  }

  win.addEventListener('vite:preloadError', onPreloadError)
  win.addEventListener('unhandledrejection', onUnhandledRejection)
  return () => {
    win.removeEventListener?.('vite:preloadError', onPreloadError)
    win.removeEventListener?.('unhandledrejection', onUnhandledRejection)
  }
}
