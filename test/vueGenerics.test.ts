import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import type { Component } from 'vue'

const { createApp, h, nextTick, ref } = await import('vue')
const {
  LkComparisonSwitch,
  LkCopyButton,
  LkRefreshButton,
  LkSegmented,
  LkSelect,
  LkTabs,
  LkTimeRangeSegmented,
} = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
afterEach(() => cleanupDom(unmounts))

// Compile-time checks only; never invoked because components are runtime DefineComponent objects.
function _genericTypeChecks() {
  const _asComponents: Component[] = [LkTabs, LkSegmented, LkSelect, LkComparisonSwitch, LkTimeRangeSegmented]
  void _asComponents

  const tab = ref<'all' | 'active'>('all')
  LkTabs({
    modelValue: tab.value,
    items: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: 'all' | 'active' = v
      tab.value = next
    },
  })
  LkTabs<'all' | 'active'>({
    modelValue: tab.value,
    items: [{ value: 'all', label: 'All' }] as const,
    // @ts-expect-error mismatched callback parameter type
    'onUpdate:modelValue': (_v: number) => {},
  })

  const numTab = ref<1 | 2>(1)
  LkTabs({
    modelValue: numTab.value,
    items: [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: 1 | 2 = v
      numTab.value = next
    },
  })

  const plainTab = ref<string | number>('x')
  LkTabs({
    modelValue: plainTab.value,
    items: [{ value: 'x', label: 'X' }],
    'onUpdate:modelValue': (v) => { plainTab.value = v },
  })

  const range = ref<'24h' | '7d' | '30d'>('24h')
  LkSegmented({
    modelValue: range.value,
    size: 'lg',
    options: [
      { value: '24h', label: '24h' },
      { value: '7d', label: '7d' },
      { value: '30d', label: '30d', tone: 'danger' },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: '24h' | '7d' | '30d' = v
      range.value = next
    },
  })
  LkSegmented<'24h' | '7d' | '30d'>({
    modelValue: range.value,
    options: [{ value: '24h', label: '24h' }] as const,
    // @ts-expect-error mismatched callback parameter type
    'onUpdate:modelValue': (_v: 'invalid') => {},
  })

  const numSeg = ref<1 | 2>(1)
  LkSegmented({
    modelValue: numSeg.value,
    options: [{ value: 1, label: '1' }, { value: 2, label: '2' }] as const,
    'onUpdate:modelValue': (v) => {
      const next: 1 | 2 = v
      numSeg.value = next
    },
  })

  const plainSeg = ref<string | number>('a')
  LkSegmented({
    modelValue: plainSeg.value,
    options: [{ value: 'a', label: 'A' }],
    'onUpdate:modelValue': (v) => { plainSeg.value = v },
  })

  const status = ref<'all' | 'active'>('all')
  LkSelect({
    modelValue: status.value,
    options: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
    ] as const,
    block: true,
    id: 'status-select',
    'aria-label': 'Status',
    'data-testid': 'status',
    class: 'status-wrap',
    style: { width: '100%' },
    'onUpdate:modelValue': (v) => {
      const next: 'all' | 'active' = v
      status.value = next
    },
    onChange: (v) => {
      const next: 'all' | 'active' = v
      status.value = next
    },
  })

  const nullableStatus = ref<'all' | 'active' | null>(null)
  LkSelect({
    modelValue: nullableStatus.value,
    options: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: 'all' | 'active' = v
      nullableStatus.value = next
    },
  })
  LkSelect<'all' | 'active'>({
    modelValue: nullableStatus.value,
    options: [{ value: 'all', label: 'All' }] as const,
    // @ts-expect-error mismatched callback parameter type
    onChange: (_v: 'other') => {},
  })

  const plainSelect = ref<string | null>(null)
  LkSelect({
    modelValue: plainSelect.value,
    options: [{ value: 'a', label: 'A' }],
    'onUpdate:modelValue': (v) => { plainSelect.value = v },
    onChange: (v) => { plainSelect.value = v },
  })

  const compare = ref<'none' | 'yesterday'>('none')
  LkComparisonSwitch({
    modelValue: compare.value,
    options: [
      { value: 'none', label: '关闭对比' },
      { value: 'yesterday', label: '较昨日' },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: 'none' | 'yesterday' = v
      compare.value = next
    },
  })
  LkComparisonSwitch<'none' | 'yesterday'>({
    modelValue: compare.value,
    options: [{ value: 'none', label: '关闭对比' }] as const,
    // @ts-expect-error mismatched callback parameter type
    'onUpdate:modelValue': (_v: 'invalid') => {},
  })

  const tr = ref<'today' | '7d'>('today')
  LkTimeRangeSegmented({
    modelValue: tr.value,
    size: 'lg',
    mobileFill: true,
    asTabs: true,
    options: [
      { value: 'today', label: '今天', testId: 'tr-today' },
      { value: '7d', label: '7天', dividerBefore: true, attrs: { 'aria-label': '7天' } },
    ] as const,
    'onUpdate:modelValue': (v) => {
      const next: 'today' | '7d' = v
      tr.value = next
    },
  })

  const _refreshInstance = {} as InstanceType<typeof LkRefreshButton>
  const _refreshBusy: boolean = _refreshInstance.busy
  // @ts-expect-error internal render helper must not leak onto public instance
  void _refreshInstance.renderView
  void _refreshBusy

  const _copyInstance = {} as InstanceType<typeof LkCopyButton>
  const _copyCopied: boolean = _copyInstance.copied
  // @ts-expect-error internal render helper must not leak onto public instance
  void _copyInstance.renderView
  void _copyCopied
}
void _genericTypeChecks

describe('Vue generic components', () => {
  it('mounts union-typed LkTabs, LkSegmented, and LkSelect cleanly at runtime', async () => {
    type TabKey = 'all' | 'active'
    type RangeKey = 1 | 2
    const tab = ref<TabKey>('all')
    const seg = ref<RangeKey>(1)
    const status = ref<TabKey | null>('all')

    const root = mountEl()
    const app = createApp({
      render: () => h('div', [
        h(LkTabs<TabKey>, {
          modelValue: tab.value,
          items: [{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }],
          'onUpdate:modelValue': (v) => { tab.value = v },
        }),
        h(LkSegmented<RangeKey>, {
          modelValue: seg.value,
          options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }],
          'onUpdate:modelValue': (v) => { seg.value = v },
        }),
        h(LkSelect<TabKey>, {
          modelValue: status.value,
          options: [{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }],
          block: true,
          'onUpdate:modelValue': (v) => { status.value = v },
        }),
      ]),
    })
    app.mount(root)
    unmounts.push(() => app.unmount())

    const tabs = Array.from(root.querySelectorAll('[role="tab"]')) as HTMLButtonElement[]
    tabs[1]!.click(); await nextTick()
    expect(tab.value).toBe('active')

    const segs = Array.from(root.querySelectorAll('.lk-segmented__item')) as HTMLButtonElement[]
    segs[1]!.click(); await nextTick()
    expect(seg.value).toBe(2)

    const selectTrigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
    selectTrigger.click(); await nextTick()
    const opts = Array.from(document.body.querySelectorAll('[role="option"]')) as HTMLElement[]
    opts[1]!.click(); await nextTick()
    expect(status.value).toBe('active')
  })
})
