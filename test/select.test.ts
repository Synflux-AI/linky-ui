import { describe, expect, it } from 'bun:test'
import * as core from '../src/core/index.js'
import {
  computeSelectPanelPosition,
  filterSelectOptions,
  formatMultiSelectSummary,
  invertOptionValues,
  moveActiveOptionIndex,
  selectAllOptionValues,
  toggleMultiSelectValue,
  type SelectOptionLike,
} from '../src/core/select.js'

const options: SelectOptionLike[] = [
  { value: 'a', label: 'Alpha', keywords: 'first one' },
  { value: 'b', label: 'Beta', disabled: true, keywords: 'second' },
  { value: 'c', label: 'Gamma', keywords: 'third greek' },
  { value: 'd', label: 'Delta', disabled: true },
]

describe('select core barrel & filtering', () => {
  it('re-exports select helpers from core barrel', () => {
    expect(core.filterSelectOptions).toBe(filterSelectOptions)
    expect(core.moveActiveOptionIndex).toBe(moveActiveOptionIndex)
    expect(core.toggleMultiSelectValue).toBe(toggleMultiSelectValue)
    expect(core.selectAllOptionValues).toBe(selectAllOptionValues)
    expect(core.invertOptionValues).toBe(invertOptionValues)
    expect(core.formatMultiSelectSummary).toBe(formatMultiSelectSummary)
    expect(core.computeSelectPanelPosition).toBe(computeSelectPanelPosition)
  })

  it('filters options case-insensitively by label or keywords and preserves list on empty query', () => {
    expect(filterSelectOptions(options, '')).toEqual(options)
    expect(filterSelectOptions(options, '   ')).toEqual(options)
    expect(filterSelectOptions(options, 'GAM').map((o) => o.value)).toEqual(['c'])
    expect(filterSelectOptions(options, 'ONE').map((o) => o.value)).toEqual(['a'])
    expect(filterSelectOptions(options, 'Greek').map((o) => o.value)).toEqual(['c'])
    expect(filterSelectOptions(options, 'zzz')).toEqual([])
  })
})

describe('moveActiveOptionIndex', () => {
  it('skips disabled options, wraps cyclically, and returns -1 for empty/all-disabled lists', () => {
    expect(moveActiveOptionIndex([], 0, 'next')).toBe(-1)
    expect(moveActiveOptionIndex([{ disabled: true }, { disabled: true }], 0, 'next')).toBe(-1)
    expect(moveActiveOptionIndex(options, -1, 'first')).toBe(0)
    expect(moveActiveOptionIndex(options, -1, 'last')).toBe(2)
    expect(moveActiveOptionIndex(options, -1, 'next')).toBe(0)
    expect(moveActiveOptionIndex(options, 0, 'next')).toBe(2)
    expect(moveActiveOptionIndex(options, 2, 'next')).toBe(0)
    expect(moveActiveOptionIndex(options, 0, 'prev')).toBe(2)
    expect(moveActiveOptionIndex(options, 2, 'prev')).toBe(0)
    expect(moveActiveOptionIndex(options, -1, 'prev')).toBe(2)
  })
})

describe('multi-select operations & summary', () => {
  it('toggles values immutably and selects all non-disabled options without duplicates', () => {
    const initial = ['a', 'x']
    expect(toggleMultiSelectValue(initial, 'c')).toEqual(['a', 'x', 'c'])
    expect(toggleMultiSelectValue(initial, 'a')).toEqual(['x'])
    expect(initial).toEqual(['a', 'x'])

    expect(selectAllOptionValues(options, ['x', 'a', 'x'])).toEqual(['x', 'a', 'c'])
    expect(selectAllOptionValues(options)).toEqual(['a', 'c'])
  })

  it('inverts ONLY visible non-disabled options while preserving hidden and disabled selections', () => {
    const current = ['hidden-1', 'b', 'a'] // 'hidden-1' not in options, 'b' disabled, 'a' enabled
    const once = invertOptionValues(options, current)
    expect(once).toEqual(['hidden-1', 'b', 'c'])

    const twice = invertOptionValues(options, once)
    expect(twice).toEqual(['hidden-1', 'b', 'a'])

    // Filtered view containing only 'c' must leave 'a' and 'b' untouched
    const filtered = options.filter((o) => o.value === 'c')
    expect(invertOptionValues(filtered, ['a', 'b'])).toEqual(['a', 'b', 'c'])
    expect(invertOptionValues(filtered, ['a', 'b', 'c'])).toEqual(['a', 'b'])
  })

  it('formats multi-select summary for empty, single, multiple, prefix, and override cases', () => {
    expect(formatMultiSelectSummary([])).toBe('请选择')
    expect(formatMultiSelectSummary([], { placeholder: 'Pick' })).toBe('Pick')
    expect(formatMultiSelectSummary([{ label: 'Alpha' }])).toBe('Alpha')
    expect(formatMultiSelectSummary([{ label: 'Alpha' }, { label: 'Gamma' }, { label: 'Delta' }])).toBe('Alpha +2')
    expect(formatMultiSelectSummary([{ label: 'Alpha' }, { label: 'Gamma' }], { summaryPrefix: '模型' })).toBe('模型 Alpha +1')
    expect(formatMultiSelectSummary([{ label: 'Alpha' }, { label: 'Gamma' }], { summaryPrefix: '模型:' })).toBe('模型:Alpha +1')
    expect(formatMultiSelectSummary([{ label: 'Alpha' }], { summaryOverride: '全部模型' })).toBe('全部模型')
  })
})

describe('computeSelectPanelPosition', () => {
  it('places panel below trigger when space fits and keeps width >= trigger width', () => {
    expect(
      computeSelectPanelPosition(
        { top: 100, left: 120, width: 180, height: 32 },
        { width: 1024, height: 768 },
      ),
    ).toEqual({
      left: 120,
      top: 136,
      width: 180,
      maxHeight: 280,
      placement: 'below',
    })
  })

  it('flips above trigger when below space is tighter than needed height', () => {
    expect(
      computeSelectPanelPosition(
        { top: 340, left: 50, width: 160, height: 32 },
        { width: 800, height: 400 },
        { maxHeight: 240, estimatedHeight: 200, gap: 6, edge: 8 },
      ),
    ).toEqual({
      left: 50,
      top: 134,
      width: 160,
      maxHeight: 240,
      placement: 'above',
    })
  })

  it('clamps horizontally, respects minWidth/maxWidth, and fits narrow mobile viewports', () => {
    expect(
      computeSelectPanelPosition(
        { top: 80, left: 260, width: 80, height: 32 },
        { width: 320, height: 480 },
        { minWidth: 240, edge: 8 },
      ),
    ).toEqual({
      left: 72,
      top: 116,
      width: 240,
      maxHeight: 280,
      placement: 'below',
    })

    // Panel larger than narrow viewport clamps width to viewport - 2*edge
    expect(
      computeSelectPanelPosition(
        { top: 80, left: -20, width: 400, height: 32 },
        { width: 300, height: 220 },
        { minWidth: 360, maxWidth: 320, edge: 10, gap: 4 },
      ),
    ).toEqual({
      left: 10,
      top: 116,
      width: 280,
      maxHeight: 94,
      placement: 'below',
    })
  })

  it('caps panel width with maxWidth when viewport > triggerWidth > maxWidth and handles ultra-narrow viewports smoothly', () => {
    expect(
      computeSelectPanelPosition(
        { top: 80, left: 20, width: 420, height: 32 },
        { width: 1024, height: 768 },
        { maxWidth: 300 },
      ),
    ).toEqual({
      left: 20,
      top: 116,
      width: 300,
      maxHeight: 280,
      placement: 'below',
    })

    expect(
      computeSelectPanelPosition(
        { top: 80, left: 20, width: 420, height: 32 },
        { width: 1024, height: 768 },
        { minWidth: 200, maxWidth: 300 },
      ),
    ).toEqual({
      left: 20,
      top: 116,
      width: 300,
      maxHeight: 280,
      placement: 'below',
    })

    expect(
      computeSelectPanelPosition(
        { top: 80, left: 20, width: 120, height: 32 },
        { width: 12, height: 400 },
        { edge: 8 },
      ).width,
    ).toBe(0)
    expect(
      computeSelectPanelPosition(
        { top: 80, left: 20, width: 120, height: 32 },
        { width: 20, height: 400 },
        { edge: 8 },
      ).width,
    ).toBe(4)
    expect(
      computeSelectPanelPosition(
        { top: 80, left: 20, width: 120, height: 32 },
        { width: 0, height: 400 },
        { edge: 8 },
      ).width,
    ).toBe(120)
  })
})
