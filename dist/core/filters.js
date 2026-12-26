import { toggleMultiSelectValue } from './select.js';
export function resolveFilterValue(draft) {
    const values = [...new Set(draft?.values.filter(Boolean))];
    return { values, negated: values.length > 0 && !!draft?.negated };
}
export function equalFilterValues(a, b) {
    const left = new Set(a.values);
    const right = new Set(b.values);
    return a.negated === b.negated && left.size === right.size && b.values.every(value => left.has(value));
}
export function checkedFilterValues(draft, options) {
    const selected = new Set();
    if (draft === null)
        return selected;
    const values = new Set(draft.values);
    for (const { value } of options) {
        if (value && (!values.size || values.has(value) !== draft.negated))
            selected.add(value);
    }
    return selected;
}
/** Pass the full candidate list, even while searching. Inversion keeps the same explicit values. */
export function applyFilterAction(draft, action, options, partialOptions = false) {
    const all = { values: [], negated: false };
    switch (action.type) {
        case 'all': return all;
        case 'clear': return null;
        case 'invert':
            if (!draft)
                return all;
            return draft.values.length ? { values: draft.values, negated: !draft.negated } : null;
        case 'pick': return action.value ? { values: [action.value], negated: false } : all;
        case 'toggle': {
            if (!action.value)
                return draft;
            const negated = draft !== null && (!draft.values.length || draft.negated);
            const values = toggleMultiSelectValue(draft?.values ?? [], action.value);
            if (!values.length)
                return negated ? all : null;
            if (!partialOptions && options.length) {
                const selected = new Set(values);
                if (options.some(o => o.value) && options.every(o => !o.value || selected.has(o.value)))
                    return all;
            }
            return { values, negated };
        }
    }
}
