import { afterEach, expect, test } from 'bun:test'
import { cleanupDom, mountEl } from './_dom.js'
import { mountLogRangeControl } from '../src/dom/logRange.js'

const unmounts: Array<() => void> = []
afterEach(() => cleanupDom(unmounts))
const nowMs = Date.parse('2026-01-01T11:30:18+08:00')
function setup() {
  const changes: unknown[] = []
  unmounts.push(mountLogRangeControl(mountEl(), {
    groups: [[{ value: '6', label: '6h' }, { value: '24', label: '24h' }], [{ value: 'custom', label: '自定义' }]],
    value: '24', minMs: nowMs - 72 * 3600000, nowMs,
    startMs: nowMs - 86400000, endMs: nowMs,
    onChange: change => changes.push(change),
  }))
  return changes
}
const find = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!
const custom = '[data-range="custom"]'
const apply = '.lk-date-range__footer .lk-btn--primary'

test('presets, cancellation and disposal', () => {
  const changes = setup()
  find('[data-range="24"]').click()
  find('[data-range="6"]').click()
  find(custom).click()
  expect(document.querySelectorAll('.lk-date-range__cell')).toHaveLength(42)
  expect(find('[aria-label="2025-12-28"]').disabled).toBe(true)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  expect(document.activeElement).toBe(find(custom))
  find(custom).click()
  unmounts.pop()!()
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(changes).toEqual([{ preset: '6' }])
})

test('pick across year boundary, reject invalid clock and future, apply local seconds once', () => {
  const changes = setup()
  find(custom).click()
  find('[aria-label="2025-12-30"]').click()
  find('[aria-label="下个月"]').click()
  find('[aria-label="2026-01-01"]').click()
  const end = document.querySelector<HTMLInputElement>('[aria-label="结束时间"]')!
  for (const raw of ['25:77:99', '09:', '113019']) {
    end.value = raw
    end.dispatchEvent(new Event('input'))
    expect(find(apply).disabled).toBe(true)
  }
  end.value = '100003'
  end.dispatchEvent(new Event('input'))
  expect(end.value).toBe('10:00:03')
  find(apply).click()
  expect(changes).toEqual([{ startMs: nowMs - 2 * 86400000, endMs: Date.parse('2026-01-01T10:00:03+08:00') }])
  expect(document.querySelector('[role="dialog"]')).toBeNull()
})
