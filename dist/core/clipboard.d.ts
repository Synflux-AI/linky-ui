export interface ClipboardLike {
    writeText?(text: string): Promise<void>;
}
export interface ClipboardNavigatorLike {
    clipboard?: ClipboardLike | null;
}
export interface ClipboardTextareaLike {
    value: string;
    readOnly?: boolean;
    style?: {
        position?: string;
        top?: string;
        left?: string;
        opacity?: string;
        pointerEvents?: string;
    };
    setAttribute?(name: string, value: string): void;
    focus?(options?: {
        preventScroll?: boolean;
    }): void;
    select?(): void;
    setSelectionRange?(start: number, end: number): void;
    remove?(): void;
}
export interface ClipboardBodyLike {
    appendChild?(node: ClipboardTextareaLike): unknown;
    removeChild?(node: ClipboardTextareaLike): unknown;
}
export interface ClipboardDocumentLike {
    body?: ClipboardBodyLike | null;
    activeElement?: unknown;
    createElement?(tagName: 'textarea'): ClipboardTextareaLike;
    execCommand?(commandId: string): boolean;
}
export interface CopyTextOptions {
    navigator?: ClipboardNavigatorLike | null;
    doc?: ClipboardDocumentLike | Document | null;
}
/**
 * Copies text using `navigator.clipboard.writeText`, falling back to a temporary
 * readonly `<textarea>` and `execCommand('copy')`. SSR-safe and never throws.
 */
export declare function copyText(text: string, options?: CopyTextOptions): Promise<boolean>;
