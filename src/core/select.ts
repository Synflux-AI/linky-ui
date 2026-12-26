export interface SelectOptionLike {
  label: string
  value: string
  keywords?: string
  disabled?: boolean
}

export type SelectActiveDirection = 'next' | 'prev' | 'first' | 'last'

export interface RectLike {
  top: number
  left: number
  width: number
  height: number
  bottom?: number
  right?: number
}

export interface SizeLike {
  width: number
  height: number
}

export interface MultiSelectSummaryOptions {
  placeholder?: string
  summaryPrefix?: string
  summaryOverride?: string
}

export interface SelectPanelPositionOptions {
  maxHeight?: number
  minWidth?: number
  maxWidth?: number
  edge?: number
  gap?: number
  estimatedHeight?: number
}

export type SelectPanelPlacement = 'below' | 'above'

export interface SelectPanelPosition {
  left: number
  top: number
  width: number
  maxHeight: number
  placement: SelectPanelPlacement
}

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function nonNegFiniteOr(value: number | undefined, fallback: number): number {
  const num = finiteOr(value, fallback)
  return num >= 0 ? num : fallback
}

/**
 * Filters select options by case-insensitive substring match on `label` or `keywords`.
 * Empty or whitespace-only queries return a shallow copy of the input list unchanged.
 */
export function filterSelectOptions<T extends SelectOptionLike>(options: readonly T[], query: string): T[] {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return options.slice()
  return options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(needle) ||
      (typeof opt.keywords === 'string' && opt.keywords.toLowerCase().includes(needle)),
  )
}

/**
 * Moves the active option index while skipping `disabled` options and wrapping around.
 * Returns `-1` when the list is empty or every option is disabled.
 */
export function moveActiveOptionIndex(
  options: readonly Pick<SelectOptionLike, 'disabled'>[],
  currentIndex: number,
  direction: SelectActiveDirection,
): number {
  const len = options.length
  if (len === 0) return -1
  if (direction === 'first') return options.findIndex((opt) => !opt.disabled)
  if (direction === 'last') {
    for (let i = len - 1; i >= 0; i -= 1) {
      if (!options[i]?.disabled) return i
    }
    return -1
  }
  const step = direction === 'next' ? 1 : -1
  const start =
    Number.isInteger(currentIndex) && currentIndex >= 0 && currentIndex < len
      ? currentIndex
      : direction === 'next'
        ? -1
        : 0
  for (let offset = 1; offset <= len; offset += 1) {
    const idx = (start + step * offset + len * 2) % len
    if (!options[idx]?.disabled) return idx
  }
  return -1
}

/** Toggles a single value in a multi-select value list without mutating the input. */
export function toggleMultiSelectValue(selected: readonly string[], value: string): string[] {
  if (selected.includes(value)) return selected.filter((item) => item !== value)
  return [...selected, value]
}

/**
 * Selects all non-disabled option values while preserving any existing values in order without duplicates.
 */
export function selectAllOptionValues(
  options: readonly SelectOptionLike[],
  current: readonly string[] = [],
): string[] {
  const result: string[] = []
  const seen = new Set<string>()
  for (const val of current) {
    if (!seen.has(val)) {
      seen.add(val)
      result.push(val)
    }
  }
  for (const opt of options) {
    if (!opt.disabled && !seen.has(opt.value)) {
      seen.add(opt.value)
      result.push(opt.value)
    }
  }
  return result
}

/**
 * Inverts ONLY the visible non-disabled options passed in `options`.
 * Already-selected values that are absent from `options` (e.g. hidden by a search filter)
 * or marked `disabled` in `options` are preserved untouched.
 */
export function invertOptionValues(
  options: readonly SelectOptionLike[],
  current: readonly string[],
): string[] {
  const enabledVisibleSet = new Set<string>()
  for (const opt of options) {
    if (!opt.disabled) enabledVisibleSet.add(opt.value)
  }

  const currentSet = new Set(current)
  const result: string[] = []
  const seen = new Set<string>()

  for (const val of current) {
    if (!enabledVisibleSet.has(val) && !seen.has(val)) {
      seen.add(val)
      result.push(val)
    }
  }
  for (const opt of options) {
    if (!opt.disabled && !currentSet.has(opt.value) && !seen.has(opt.value)) {
      seen.add(opt.value)
      result.push(opt.value)
    }
  }
  return result
}

/** Formats the trigger summary text for a multi-select control. */
export function formatMultiSelectSummary(
  selectedOptions: readonly Pick<SelectOptionLike, 'label'>[],
  options: MultiSelectSummaryOptions = {},
): string {
  if (typeof options.summaryOverride === 'string' && options.summaryOverride.length > 0) {
    return options.summaryOverride
  }
  if (selectedOptions.length === 0) {
    return options.placeholder ?? '请选择'
  }
  const firstLabel = selectedOptions[0]!.label
  const base =
    selectedOptions.length === 1 ? firstLabel : `${firstLabel} +${selectedOptions.length - 1}`
  const prefix = options.summaryPrefix
  if (!prefix) return base
  if (/[\s:：\u00b7/-]$/.test(prefix)) return `${prefix}${base}`
  return `${prefix} ${base}`
}

/**
 * Computes clamped floating panel coordinates for a select trigger.
 * Keeps panel width >= trigger width (capped by `maxWidth` and clamped to viewport),
 * flips above/below based on available vertical space, and clamps `maxHeight` within the visible side.
 */
export function computeSelectPanelPosition(
  triggerRect: RectLike,
  viewport: SizeLike,
  options: SelectPanelPositionOptions = {},
): SelectPanelPosition {
  const edge = nonNegFiniteOr(options.edge, 8)
  const gap = nonNegFiniteOr(options.gap, 4)
  const maxHeightCap = nonNegFiniteOr(options.maxHeight, 280)
  const minWidth = nonNegFiniteOr(options.minWidth, 0)
  const maxWidth =
    options.maxWidth === undefined
      ? Number.POSITIVE_INFINITY
      : typeof options.maxWidth === 'number' && options.maxWidth >= 0 && !Number.isNaN(options.maxWidth)
        ? options.maxWidth
        : Number.POSITIVE_INFINITY
  const estimatedHeight = nonNegFiniteOr(options.estimatedHeight, maxHeightCap)

  const vpWidth = Math.max(0, finiteOr(viewport.width, 0))
  const vpHeight = Math.max(0, finiteOr(viewport.height, 0))
  const availWidth = Math.max(0, vpWidth - edge * 2)
  const triggerWidth = Math.max(0, finiteOr(triggerRect.width, 0))
  const targetMinWidth = Math.min(minWidth, maxWidth)
  const desiredWidth = Math.min(Math.max(triggerWidth, targetMinWidth), maxWidth)
  const width = vpWidth > 0 ? Math.min(desiredWidth, availWidth) : desiredWidth

  const maxLeft = Math.max(edge, vpWidth - width - edge)
  const left = Math.min(Math.max(finiteOr(triggerRect.left, edge), edge), maxLeft)

  const triggerTop = finiteOr(triggerRect.top, edge)
  const triggerBottom =
    triggerRect.bottom !== undefined && Number.isFinite(triggerRect.bottom)
      ? triggerRect.bottom
      : triggerTop + Math.max(0, finiteOr(triggerRect.height, 0))

  const spaceBelow = Math.max(0, vpHeight - triggerBottom - gap - edge)
  const spaceAbove = Math.max(0, triggerTop - gap - edge)
  const neededHeight = Math.min(estimatedHeight, maxHeightCap)
  const placement: SelectPanelPlacement =
    spaceBelow < neededHeight && spaceAbove > spaceBelow ? 'above' : 'below'

  const availSideSpace = placement === 'below' ? spaceBelow : spaceAbove
  const maxViewportHeight = Math.max(0, vpHeight - edge * 2)
  const maxHeight = Math.max(0, Math.min(maxHeightCap, availSideSpace, maxViewportHeight))
  const effectiveHeight = Math.min(estimatedHeight, maxHeight)
  const rawTop =
    placement === 'below' ? triggerBottom + gap : triggerTop - gap - effectiveHeight
  const maxTop = Math.max(edge, vpHeight - effectiveHeight - edge)
  const top = Math.min(Math.max(rawTop, edge), maxTop)

  return { left, top, width, maxHeight, placement }
}
