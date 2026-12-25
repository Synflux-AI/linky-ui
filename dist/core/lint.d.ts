export type UiLintRuleId = 'no-emoji' | 'no-pure-black' | 'no-single-side-accent-border' | 'no-rounded-full-refresh' | 'no-status-dot-pill' | 'no-gradient-glow' | 'no-brand-hex-leak';
export declare const ALL_UI_LINT_RULES: readonly UiLintRuleId[];
export type UiLintSeverity = 'error' | 'warn';
export type UiLintPathMatcher = string | RegExp | ((filePath: string) => boolean);
export interface UiLintOptions {
    /** Rule IDs to skip entirely. */
    disabledRules?: readonly UiLintRuleId[];
    /** Enables `no-brand-hex-leak` checks for custom-brand/multi-brand consumers. */
    multiBrand?: boolean;
    /** Paths to skip (predicate, RegExp, simple glob, or substring match). */
    excludePaths?: readonly UiLintPathMatcher[];
    /** Optional per-rule severity overrides (defaults to `'error'`). */
    severities?: Partial<Record<UiLintRuleId, UiLintSeverity>>;
}
export interface UiLintFileInput {
    filePath: string;
    content: string;
}
export interface UiLintViolation {
    ruleId: UiLintRuleId;
    severity: UiLintSeverity;
    filePath: string;
    line: number;
    column: number;
    match: string;
    message: string;
    lineText: string;
}
/** Lints a single source string against @linky/ui deterministic design redlines. */
export declare function lintUiSource(content: string, filePath: string, options?: UiLintOptions): UiLintViolation[];
/** Lints multiple files in order and returns the combined violation list. */
export declare function lintUiFiles(files: ReadonlyArray<UiLintFileInput>, options?: UiLintOptions): UiLintViolation[];
/** Formats lint violations into a concise, deterministic human-readable report. */
export declare function formatUiLintReport(violations: readonly UiLintViolation[]): string;
