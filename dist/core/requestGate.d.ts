export type RequestGate = <T>(task: () => Promise<T>, signal?: AbortSignal) => Promise<T>;
/**
 * Limits concurrent async tasks to `limit` in FIFO order with optional `AbortSignal` support.
 * Transfers slots synchronously on release to avoid transient concurrency overshoot.
 */
export declare function createRequestGate(limit: number): RequestGate;
