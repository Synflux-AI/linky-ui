export interface ComparisonOption<T extends string = string> {
    label: string;
    value: T;
}
export interface ComparisonGeometryOptions {
    /** Default width (rem) for short option labels. */
    baseWidthRem?: number;
    /** Width (rem) for option labels longer than `wideThreshold`. */
    wideWidthRem?: number;
    /** Label length above which `wideWidthRem` is used. */
    wideThreshold?: number;
    /** Exposed peek width (rem) of the adjacent option while collapsed. */
    peekRem?: number;
    /** Total horizontal border + padding width (px) around the track. */
    chromePx?: number;
}
export interface ComparisonGeometry {
    activeIndex: number;
    isLast: boolean;
    peekSide: 'left' | 'right';
    optionWidthsRem: number[];
    collapsedRem: number;
    totalRem: number;
    cssVars: {
        '--lk-compare-collapsed': string;
        '--lk-compare-expanded': string;
        '--lk-compare-track': string;
        '--lk-compare-shift': string;
    };
}
export interface ResolveComparisonClickInput<T extends string = string> {
    options: readonly ComparisonOption<T>[];
    currentValue: T;
    clickedValue?: string | null;
    isHoverExpanded: boolean;
}
/** Estimates a single comparison switch option width in rem from its label length. */
export declare function estimateComparisonOptionWidthRem(option: ComparisonOption<string>, config?: ComparisonGeometryOptions): number;
/**
 * Computes collapsed/expanded width, track width, and horizontal shift CSS variables
 * for a sliding comparison switch. Collapsing keeps the active option visible with an
 * adjacent option peeking on the right (or left when the last option is active).
 */
export declare function computeComparisonGeometry<T extends string>(options: readonly ComparisonOption<T>[], modelValue: T, config?: ComparisonGeometryOptions): ComparisonGeometry;
/** Cycles to the next option value, wrapping from the last option back to the first. */
export declare function nextComparisonValue<T extends string>(options: readonly ComparisonOption<T>[], currentValue: T): T;
/**
 * Resolves a click interaction: when pointer-hover expanded, picks the clicked option
 * directly (keeping the current value if re-clicked); otherwise (touch or keyboard)
 * cycles to the next option.
 */
export declare function resolveComparisonClick<T extends string>(input: ResolveComparisonClickInput<T>): T;
/** SSR-safe check for whether the switch is expanded via a hover-capable pointer. */
export declare function isElementHoverExpanded(el?: {
    matches?: (selector: string) => boolean;
} | null, win?: {
    matchMedia?: (query: string) => {
        matches: boolean;
    };
} | null): boolean;
