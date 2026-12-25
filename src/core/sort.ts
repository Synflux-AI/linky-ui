export type SortDir = 'desc' | 'asc'
export type SortDirection = SortDir | null

export interface SortState<K extends string = string> {
  key: K | null
  dir: SortDir
}

/** Cycles sort state in a three-step sequence: defaultDir -> opposite -> none. */
export function cycleSortState<K extends string>(
  current: SortState<K>,
  clickedKey: K,
  defaultDir: SortDir = 'desc',
): SortState<K> {
  if (current.key !== clickedKey) {
    return { key: clickedKey, dir: defaultDir }
  }
  if (current.dir === defaultDir) {
    return { key: clickedKey, dir: defaultDir === 'desc' ? 'asc' : 'desc' }
  }
  return { key: null, dir: defaultDir }
}

/** Returns the active sort direction for `key`, or `null` when unsorted/inactive. */
export function getSortDirection<K extends string>(
  state: SortState<K>,
  key: K,
): SortDirection {
  return state.key === key ? state.dir : null
}
