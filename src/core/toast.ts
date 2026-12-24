export type ToastTone = 'info' | 'ok' | 'warn' | 'err'

export interface ToastItem {
  id: string
  message: string
  tone: ToastTone
  durationMs: number
  createdAt: number
}

export interface ToastPushInput {
  id?: string
  message: string
  tone?: ToastTone
  durationMs?: number
}

export interface ToastStoreOptions {
  defaultDurationMs?: number
  maxItems?: number
  now?: () => number
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (handle: unknown) => void
}

export interface ToastStore {
  push(input: string | ToastPushInput): string
  info(message: string, durationMs?: number): string
  ok(message: string, durationMs?: number): string
  warn(message: string, durationMs?: number): string
  err(message: string, durationMs?: number): string
  dismiss(id: string): void
  clear(): void
  getItems(): readonly ToastItem[]
  subscribe(fn: (items: readonly ToastItem[]) => void): () => void
}

/** Framework-agnostic toast queue with bounded eviction and injectable timers. */
export function createToastStore(options: ToastStoreOptions = {}): ToastStore {
  const defaultDurationMs = options.defaultDurationMs ?? 3500
  const maxItems = Math.max(1, Math.floor(options.maxItems ?? 5))
  const now = options.now ?? (() => Date.now())
  const setTimer = options.setTimer ?? ((fn, ms) => globalThis.setTimeout(fn, ms))
  const clearTimer = options.clearTimer ?? ((h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>))

  let seq = 0
  let items: ToastItem[] = []
  const timers = new Map<string, unknown>()
  const listeners = new Set<(next: readonly ToastItem[]) => void>()

  const emit = () => {
    for (const listener of [...listeners]) listener(items)
  }

  const cancelTimer = (id: string) => {
    const handle = timers.get(id)
    if (handle === undefined) return
    timers.delete(id)
    clearTimer(handle)
  }

  const dismiss = (id: string): void => {
    cancelTimer(id)
    const next = items.filter((item) => item.id !== id)
    if (next.length === items.length) return
    items = next
    emit()
  }

  const push = (input: string | ToastPushInput): string => {
    const data: ToastPushInput = typeof input === 'string' ? { message: input } : input
    const id = data.id ?? `lk-toast-${++seq}`
    const durationMs = data.durationMs ?? defaultDurationMs
    cancelTimer(id)
    const next = items.filter((item) => item.id !== id)
    while (next.length >= maxItems) {
      const evicted = next.shift()
      if (evicted) cancelTimer(evicted.id)
    }
    next.push({ id, message: data.message, tone: data.tone ?? 'info', durationMs, createdAt: now() })
    items = next
    if (durationMs > 0) timers.set(id, setTimer(() => dismiss(id), durationMs))
    emit()
    return id
  }

  return {
    push,
    info: (message, durationMs) => push({ message, tone: 'info', durationMs }),
    ok: (message, durationMs) => push({ message, tone: 'ok', durationMs }),
    warn: (message, durationMs) => push({ message, tone: 'warn', durationMs }),
    err: (message, durationMs) => push({ message, tone: 'err', durationMs }),
    dismiss,
    clear() {
      for (const handle of timers.values()) clearTimer(handle)
      timers.clear()
      if (items.length === 0) return
      items = []
      emit()
    },
    getItems: () => items,
    subscribe(fn) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
  }
}
