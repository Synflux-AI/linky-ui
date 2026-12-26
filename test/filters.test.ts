import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanupDom, mountEl } from './_dom.js'
import {
  applyFilterAction, checkedFilterValues, equalFilterValues, resolveFilterValue, type FilterValue,
} from '../src/core/index.js'
import { mountActiveFilterBar, mountFilterSelect, type FilterSelectOptions } from '../src/dom/filters.js'

const options = [
  { value: 'a', label: '甲', keywords: 'alpha' },
  { value: 'b', label: '乙' },
  { value: 'c', label: '丙' },
]
const all = { values: [], negated: false }
const first = { values: ['a'], negated: false }
const exceptFirst = { values: ['a'], negated: true }

describe('filter drafts', () => {
  it('resolves pending empty only on commit and inverts the explicit set', () => {
    const pending = applyFilterAction(all, { type: 'invert' }, options)
    expect(checkedFilterValues(pending, options).size).toBe(0)
    expect(resolveFilterValue(pending)).toEqual(all)
    expect(applyFilterAction(pending, { type: 'invert' }, options)).toEqual(all)
    expect(applyFilterAction(pending, { type: 'toggle', value: 'a' }, options)).toEqual(first)
    expect(applyFilterAction(first, { type: 'invert' }, options)).toEqual(exceptFirst)
    expect(applyFilterAction(first, { type: 'toggle', value: 'a' }, options)).toBeNull()
    expect(applyFilterAction(exceptFirst, { type: 'toggle', value: 'a' }, options)).toEqual(all)
    expect(resolveFilterValue({ values: [''], negated: true })).toEqual(all)
  })

  it('collapses complete sets only when every candidate is present', () => {
    for (const negated of [true, false]) {
      const value = { values: ['a', 'b'], negated }
      const action = { type: 'toggle', value: 'c' } as const
      expect(applyFilterAction(value, action, options)).toEqual(all)
      expect(applyFilterAction(value, action, options, true)).toEqual({ values: ['a', 'b', 'c'], negated })
      const stale = { values: ['x', 'a'], negated }
      expect(applyFilterAction(stale, action, options)?.values).toEqual(['x', 'a', 'c'])
      expect(equalFilterValues(value, { values: ['b', 'a'], negated })).toBe(true)
    }
  })
})

const disposers: Array<() => void> = []
afterEach(() => cleanupDom(disposers))
function mount(overrides: Partial<FilterSelectOptions> = {}) {
  const host = mountEl()
  const changes: FilterValue[] = []
  const dispose = mountFilterSelect(host, {
    label: '来源', options, value: all, onChange: value => changes.push(value), ...overrides,
  })
  disposers.push(dispose)
  return { trigger: host.querySelector('button')!, changes, dispose }
}
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
const boxes = () => [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')]
const checked = () => boxes().map(box => box.checked)
const action = (text: string) => [...document.querySelectorAll('.lk-filter-panel button')]
  .find(node => node.textContent === text) as HTMLButtonElement
const key = (target: EventTarget, key: string, isComposing = false) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, isComposing }))

describe('native filter select', () => {
  it('checks all, batches exclusions and emits once before a synchronous remount', () => {
    const host = mountEl()
    const onChange = mock((value: FilterValue) => {
      expect(document.querySelector('.lk-filter-panel')).toBeNull()
      dispose()
      disposers.push(mountFilterSelect(host, { label: '来源', options, value, onChange }))
    })
    const dispose = mountFilterSelect(host, {
      label: '来源', options: [{ value: '', label: '全部' }, ...options], value: all, onChange,
    })
    disposers.push(dispose)
    const trigger = host.querySelector('button')!
    expect(trigger.textContent).toBe('全部来源')
    trigger.click()
    expect(checked()).toEqual([true, true, true])
    boxes()[0]!.click()
    boxes()[1]!.click()
    expect(checked()).toEqual([false, false, true])
    expect(trigger.textContent).toBe('排除 甲 +1')
    expect(onChange).not.toHaveBeenCalled()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    document.body.click()
    expect(onChange.mock.calls).toEqual([[{ values: ['a', 'b'], negated: true }]])
    expect(host.querySelector('button')!.textContent).toBe('排除 甲 +1')
  })

  it('edits from empty, preserves partial sets, and lets a row override the draft', () => {
    const { trigger, changes } = mount({ value: exceptFirst, variant: 'ghost', partialOptions: true })
    expect(trigger.classList.contains('lk-filter-select--ghost')).toBe(true)
    expect(trigger.querySelector('svg[data-icon="filter"]')).not.toBeNull()
    expect(trigger.hasAttribute('data-negated')).toBe(true)
    trigger.click()
    action('清空').click()
    expect(trigger.textContent).toBe('来源')
    expect(checked()).toEqual([false, false, false])
    boxes().forEach(box => box.click())
    expect(changes).toEqual([])
    trigger.click()
    expect(changes).toEqual([{ values: ['a', 'b', 'c'], negated: false }])
    trigger.click()
    action('反选').click()
    rows()[0]!.click()
    expect(changes.at(1)).toEqual(first)
    expect(document.activeElement).toBe(trigger)
    trigger.click()
    action('全选').click()
    key(trigger, 'Escape')
    expect(changes).toEqual([{ values: ['a', 'b', 'c'], negated: false }, first, all])
  })

  it('searches hidden keywords, keeps global semantics and clears stale keyboard targets', () => {
    const { trigger, changes } = mount({ searchable: true })
    key(trigger, 'ArrowDown')
    const search = document.querySelector<HTMLInputElement>('.lk-input')!
    expect(document.activeElement).toBe(search)
    search.value = 'ALPHA'
    search.dispatchEvent(new Event('input'))
    expect(rows().map(row => row.textContent)).toEqual(['甲'])
    boxes()[0]!.click()
    action('反选').click()
    search.value = 'missing'
    search.dispatchEvent(new Event('input'))
    expect(search.hasAttribute('aria-activedescendant')).toBe(false)
    key(search, 'Enter')
    key(search, 'Escape', true)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    key(search, 'Escape')
    expect(changes).toEqual([first])
    trigger.click()
    expect(document.querySelector<HTMLInputElement>('.lk-input')!.value).toBe('')
    expect(checked()).toEqual([true, false, false])
  })

  it('supports keyboard navigation, ignores reverted edits and silently disposes', () => {
    const { trigger, changes, dispose } = mount()
    key(trigger, 'Enter')
    key(trigger, 'End')
    key(trigger, ' ')
    expect(checked()).toEqual([true, true, false])
    key(trigger, ' ')
    key(trigger, 'Tab')
    expect(changes).toEqual([])
    key(trigger, 'ArrowDown')
    key(trigger, 'ArrowUp')
    key(trigger, 'Enter')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(changes).toEqual([{ values: ['c'], negated: false }])
    trigger.click()
    action('清空').click()
    dispose()
    key(window, 'Escape')
    trigger.click()
    expect(document.querySelector('.lk-filter-panel')).toBeNull()
    expect(changes).toHaveLength(1)
  })

  it('isolates Escape from outer dialogs and detaches stale handlers on reopen', () => {
    const { trigger, changes } = mount()
    trigger.click()
    const oldRow = rows()[1]!
    const outer = mock(() => {})
    document.addEventListener('keydown', outer, true)
    key(trigger, 'Escape')
    expect(outer).not.toHaveBeenCalled()
    key(trigger, 'Escape')
    document.removeEventListener('keydown', outer, true)
    expect(outer).toHaveBeenCalledTimes(1)
    trigger.click()
    boxes()[0]!.click()
    oldRow.click()
    expect(changes).toEqual([])
    trigger.click()
    expect(changes).toEqual([exceptFirst])
  })

  it('escapes clipped hosts, flips above, follows scroll and consumes the mobile click', () => {
    const { trigger, changes } = mount()
    let top = window.innerHeight - 40
    trigger.getBoundingClientRect = () => new window.DOMRect(window.innerWidth - 50, top, 42, 30)
    trigger.click()
    const panel = document.querySelector<HTMLElement>('.lk-filter-panel')!
    expect(panel.parentElement).toBe(document.body)
    expect(parseFloat(panel.style.top)).toBeLessThan(top)
    expect(parseFloat(panel.style.left) + parseFloat(panel.style.width)).toBeLessThan(window.innerWidth)
    top = 8
    trigger.parentElement!.dispatchEvent(new Event('scroll'))
    expect(parseFloat(panel.style.top)).toBe(42)
    boxes()[0]!.click()
    const scrim = document.querySelector<HTMLElement>('.lk-filter-scrim')!
    scrim.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(panel.isConnected).toBe(true)
    const bubbled = mock(() => {})
    document.body.addEventListener('click', bubbled)
    scrim.click()
    document.body.removeEventListener('click', bubbled)
    expect(bubbled).not.toHaveBeenCalled()
    expect(changes).toEqual([exceptFirst])
  })
})

it('renders text-only active filters, removes by key and clears multiple items', () => {
  const host = mountEl()
  const callbacks = { onRemove: mock((key: string) => {}), onClear: mock(() => {}) }
  const items = [
    { key: 'source', label: '来源', value: ['甲', '乙'], negated: false },
    { key: 'kind', label: '类型', value: ['<img>'], negated: true },
  ]
  const dispose = mountActiveFilterBar(host, { items, ...callbacks })
  expect(host.textContent).toBe('筛选来源甲、乙排除类型<img>清空')
  expect(host.querySelector('img')).toBeNull()
  host.querySelector<HTMLButtonElement>('[aria-label="移除排除类型筛选"]')!.click()
  host.querySelector<HTMLButtonElement>('.lk-filter-bar__clear')!.click()
  expect(callbacks.onRemove.mock.calls).toEqual([['kind']])
  expect(callbacks.onClear).toHaveBeenCalledTimes(1)
  dispose()
  const disposeSingle = mountActiveFilterBar(host, { items: items.slice(0, 1), ...callbacks })
  expect(host.querySelector('.lk-filter-bar__clear')).toBeNull()
  disposeSingle()
  mountActiveFilterBar(host, { items: [], ...callbacks })
  expect(host.childElementCount).toBe(0)
})
