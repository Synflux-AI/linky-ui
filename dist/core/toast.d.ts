export type ToastTone = 'info' | 'ok' | 'warn' | 'err';
export interface ToastItem {
    id: string;
    message: string;
    tone: ToastTone;
    durationMs: number;
    createdAt: number;
}
export interface ToastPushInput {
    id?: string;
    message: string;
    tone?: ToastTone;
    durationMs?: number;
}
export interface ToastStoreOptions {
    defaultDurationMs?: number;
    maxItems?: number;
    now?: () => number;
    setTimer?: (fn: () => void, ms: number) => unknown;
    clearTimer?: (handle: unknown) => void;
}
export interface ToastStore {
    push(input: string | ToastPushInput): string;
    info(message: string, durationMs?: number): string;
    ok(message: string, durationMs?: number): string;
    warn(message: string, durationMs?: number): string;
    err(message: string, durationMs?: number): string;
    dismiss(id: string): void;
    clear(): void;
    getItems(): readonly ToastItem[];
    subscribe(fn: (items: readonly ToastItem[]) => void): () => void;
}
/** Framework-agnostic toast queue with bounded eviction and injectable timers. */
export declare function createToastStore(options?: ToastStoreOptions): ToastStore;
