import { type FilterOption, type FilterValue } from '../core/filters.js';
export interface FilterSelectOptions {
    label: string;
    options: FilterOption[];
    value: FilterValue;
    variant?: 'control' | 'ghost';
    searchable?: boolean;
    partialOptions?: boolean;
    onChange: (value: FilterValue) => void;
}
export interface ActiveFilterBarOptions {
    items: {
        key: string;
        label: string;
        value: string[];
        negated: boolean;
    }[];
    onRemove: (key: string) => void;
    onClear: () => void;
}
export declare function mountActiveFilterBar(host: HTMLElement, options: ActiveFilterBarOptions): () => void;
export declare function mountFilterSelect(host: HTMLElement, options: FilterSelectOptions): () => void;
