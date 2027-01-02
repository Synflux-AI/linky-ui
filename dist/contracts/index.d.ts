import type { UiLintRuleId } from '../core/lint.js';
export type UiContractCategory = 'control' | 'chart';
export type UiContractId = 'tabs' | 'segmented' | 'time-range-segmented' | 'comparison-switch' | 'date-range-popover' | 'range-page-header' | 'active-filter-bar' | 'stat-card' | 'info-tip' | 'refresh-button' | 'last-updated' | 'async-overlay-dialog-drawer' | 'select' | 'filter-select' | 'row-actions-menu' | 'hover-tip' | 'anchored-confirm' | 'drawer-content' | 'button' | 'input' | 'badge' | 'switch' | 'notice' | 'empty-state' | 'pagination' | 'copy-button' | 'table-sort-button' | 'toast' | 'version-banner' | 'table' | 'choice-group' | 'file-upload' | 'code-block' | 'entity-card' | 'app-switcher' | 'bubble-quadrant' | 'stacked-bar' | 'availability-bars' | 'latency-waterfall' | 'timeline-strip' | 'sparkline';
export interface UiContract {
    readonly id: UiContractId;
    readonly category: UiContractCategory;
    readonly title: string;
    readonly cssPrimitives: readonly string[];
    readonly coreModules: readonly string[];
    /** Empty when the pattern has no packaged Vue wrapper. */
    readonly vueComponent: string | readonly string[];
    readonly dom?: {
        module: string;
        mount: string;
    };
    readonly invariants: readonly string[];
    readonly redlineRules: readonly UiLintRuleId[];
    readonly docPath: string;
}
/** Machine-verified registry of Agent-Native assembly contracts for @linky/ui v0.8.0. */
export declare const LINKY_UI_CONTRACTS: readonly UiContract[];
export declare function getUiContract(id: UiContractId): UiContract;
export declare function getUiContract(id: string): UiContract | undefined;
