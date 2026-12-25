export type ToastTone = 'info' | 'ok' | 'warn' | 'err';
export interface ToastItem {
    id: string;
    message: string;
    tone: ToastTone;
    durationMs: number;
    createdAt: number;
    dedupeKey?: string;
}
export interface ToastPushInput {
    id?: string;
    message: string;
    tone?: ToastTone;
    durationMs?: number;
    dedupeKey?: string;
}
export type ToastShorthandOptions = Omit<ToastPushInput, 'message' | 'tone'>;
export interface ToastStoreOptions {
    defaultDurationMs?: number;
    durations?: Partial<Record<ToastTone, number>>;
    maxItems?: number;
    now?: () => number;
    setTimer?: (fn: () => void, ms: number) => unknown;
    clearTimer?: (handle: unknown) => void;
}
export interface ToastStore {
    push(input: string | ToastPushInput): string;
    show(input: string | ToastPushInput): string;
    info(message: string, durationOrOptions?: number | ToastShorthandOptions): string;
    ok(message: string, durationOrOptions?: number | ToastShorthandOptions): string;
    warn(message: string, durationOrOptions?: number | ToastShorthandOptions): string;
    err(message: string, durationOrOptions?: number | ToastShorthandOptions): string;
    dismiss(id: string): void;
    clear(): void;
    getItems(): readonly ToastItem[];
    subscribe(fn: (items: readonly ToastItem[]) => void): () => void;
}
/** Framework-agnostic toast queue with bounded eviction and injectable timers. */
export declare function createToastStore(options?: ToastStoreOptions): ToastStore;
