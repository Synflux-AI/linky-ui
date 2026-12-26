import { toggleMultiSelectValue, type SelectOptionLike } from './select.js'

export type FilterOption = Pick<SelectOptionLike, 'value' | 'label' | 'keywords'>
export interface FilterValue {
  values: string[]
  negated: boolean
}

/** An empty value includes everything. Only an open editor can hold null (nothing checked yet). */
export type FilterDraft = FilterValue | null
export type FilterAction = { type: 'all' | 'invert' | 'clear' } | { type: 'pick' | 'toggle'; value: string }

export function resolveFilterValue(draft: FilterDraft): FilterValue {
  const values = [...new Set(draft?.values.filter(Boolean))]
  return { values, negated: values.length > 0 && !!draft?.negated }
}

export function equalFilterValues(a: FilterValue, b: FilterValue): boolean {
  const left = new Set(a.values)
  const right = new Set(b.values)
  return a.negated === b.negated && left.size === right.size && b.values.every(value => left.has(value))
}

export function checkedFilterValues(draft: FilterDraft, options: readonly FilterOption[]): Set<string> {
  const selected = new Set<string>()
  if (draft === null) return selected
  const values = new Set(draft.values)
  for (const { value } of options) {
    if (value && (!values.size || values.has(value) !== draft.negated)) selected.add(value)
  }
  return selected
}

/** Pass the full candidate list, even while searching. Inversion keeps the same explicit values. */
export function applyFilterAction(
  draft: FilterDraft,
  action: FilterAction,
  options: readonly FilterOption[],
  partialOptions = false,
): FilterDraft {
  const all: FilterValue = { values: [], negated: false }
  switch (action.type) {
    case 'all': return all
    case 'clear': return null
    case 'invert':
      if (!draft) return all
      return draft.values.length ? { values: draft.values, negated: !draft.negated } : null
    case 'pick': return action.value ? { values: [action.value], negated: false } : all
    case 'toggle': {
      if (!action.value) return draft
      const negated = draft !== null && (!draft.values.length || draft.negated)
      const values = toggleMultiSelectValue(draft?.values ?? [], action.value)
      if (!values.length) return negated ? all : null
      if (!partialOptions && options.length) {
        const selected = new Set(values)
        if (options.some(o => o.value) && options.every(o => !o.value || selected.has(o.value))) return all
      }
      return { values, negated }
    }
  }
}
