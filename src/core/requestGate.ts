export type RequestGate = <T>(task: () => Promise<T>, signal?: AbortSignal) => Promise<T>

interface QueueEntry {
  grant: () => boolean
}

function getAbortReason(signal: AbortSignal): unknown {
  if (signal.reason !== undefined) return signal.reason
  if (typeof DOMException === 'function') {
    return new DOMException('The operation was aborted.', 'AbortError')
  }
  const err = new Error('The operation was aborted.')
  err.name = 'AbortError'
  return err
}

/**
 * Limits concurrent async tasks to `limit` in FIFO order with optional `AbortSignal` support.
 * Transfers slots synchronously on release to avoid transient concurrency overshoot.
 */
export function createRequestGate(limit: number): RequestGate {
  const maxConcurrent = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 1
  const queue: QueueEntry[] = []
  let active = 0

  const waitForSlot = (signal?: AbortSignal): Promise<void> =>
    new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(getAbortReason(signal))
        return
      }

      let settled = false
      const entry: QueueEntry = {
        grant: () => {
          if (settled) return false
          settled = true
          if (signal) signal.removeEventListener('abort', onAbort)
          if (signal?.aborted) {
            reject(getAbortReason(signal))
            return false
          }
          resolve()
          return true
        },
      }

      const onAbort = () => {
        if (settled) return
        settled = true
        const idx = queue.indexOf(entry)
        if (idx !== -1) queue.splice(idx, 1)
        if (signal) signal.removeEventListener('abort', onAbort)
        reject(getAbortReason(signal!))
      }

      queue.push(entry)
      if (signal) signal.addEventListener('abort', onAbort, { once: true })
    })

  const release = (): void => {
    while (queue.length > 0) {
      const next = queue.shift()!
      if (next.grant()) return
    }
    active -= 1
  }

  return async function gate<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    if (signal?.aborted) throw getAbortReason(signal)
    if (active < maxConcurrent) {
      active += 1
    } else {
      await waitForSlot(signal)
    }

    try {
      if (signal?.aborted) throw getAbortReason(signal)
      return await task()
    } finally {
      release()
    }
  }
}
