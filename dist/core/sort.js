/** Cycles sort state in a three-step sequence: defaultDir -> opposite -> none. */
export function cycleSortState(current, clickedKey, defaultDir = 'desc') {
    if (current.key !== clickedKey) {
        return { key: clickedKey, dir: defaultDir };
    }
    if (current.dir === defaultDir) {
        return { key: clickedKey, dir: defaultDir === 'desc' ? 'asc' : 'desc' };
    }
    return { key: null, dir: defaultDir };
}
/** Returns the active sort direction for `key`, or `null` when unsorted/inactive. */
export function getSortDirection(state, key) {
    return state.key === key ? state.dir : null;
}
