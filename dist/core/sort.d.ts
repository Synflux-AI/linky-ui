export type SortDir = 'desc' | 'asc';
export type SortDirection = SortDir | null;
export interface SortState<K extends string = string> {
    key: K | null;
    dir: SortDir;
}
/** Cycles sort state in a three-step sequence: defaultDir -> opposite -> none. */
export declare function cycleSortState<K extends string>(current: SortState<K>, clickedKey: K, defaultDir?: SortDir): SortState<K>;
/** Returns the active sort direction for `key`, or `null` when unsorted/inactive. */
export declare function getSortDirection<K extends string>(state: SortState<K>, key: K): SortDirection;
