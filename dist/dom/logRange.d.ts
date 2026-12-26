export interface LogRangeOptions {
    groups: readonly (readonly {
        value: string;
        label: string;
    }[])[];
    value: string;
    startMs: number;
    endMs: number;
    minMs: number;
    nowMs: number;
    onChange: (selection: {
        preset: string;
    } | {
        startMs: number;
        endMs: number;
    }) => void;
}
/** Controlled log range selector. Pass UTC epoch milliseconds and remount after committing a selection. */
export declare function mountLogRangeControl(host: HTMLElement, options: LogRangeOptions): () => void;
