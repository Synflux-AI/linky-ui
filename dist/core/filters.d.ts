import { type SelectOptionLike } from './select.js';
export type FilterOption = Pick<SelectOptionLike, 'value' | 'label' | 'keywords'>;
export interface FilterValue {
    values: string[];
    negated: boolean;
}
/** An empty value includes everything. Only an open editor can hold null (nothing checked yet). */
export type FilterDraft = FilterValue | null;
export type FilterAction = {
    type: 'all' | 'invert' | 'clear';
} | {
    type: 'pick' | 'toggle';
    value: string;
};
export declare function resolveFilterValue(draft: FilterDraft): FilterValue;
export declare function equalFilterValues(a: FilterValue, b: FilterValue): boolean;
export declare function checkedFilterValues(draft: FilterDraft, options: readonly FilterOption[]): Set<string>;
/** Pass the full candidate list, even while searching. Inversion keeps the same explicit values. */
export declare function applyFilterAction(draft: FilterDraft, action: FilterAction, options: readonly FilterOption[], partialOptions?: boolean): FilterDraft;
