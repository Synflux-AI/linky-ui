import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { getOverlayStackDepth, pushOverlay } from '../src/core/overlayStack.js'

const { createApp, createSSRApp, defineComponent, h, nextTick, ref } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const {
  LkActiveFilterBar,
  LkComparisonSwitch,
  LkDateRangePopover,
  LkDialog,
  LkInfoTip,
  LkLastUpdated,
  LkRangePageHeader,
  LkRefreshButton,
  LkSegmented,
  LkStatCard,
  LkTabs,
  LkTimeRangeSegmented,
} = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
function mount(render: () => ReturnType<typeof h>) {
  const root = mountEl()
  const app = createApp({ render })
  app.mount(root)
  unmounts.push(() => app.unmount())
  return root
}

const dispatchKey = (t: EventTarget, key: string) =>
  t.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const dispatchPointerDown = (t: EventTarget) =>
  t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))

const FIXED_NOW_MS = Date.parse('2026-05-15T04:00:00.000Z') // 2026-05-15 12:00 +08:00

afterEach(() => cleanupDom(unmounts))

describe('Enhanced LkTabs and LkSegmented', () => {
  it('renders LkTabs dividers (skipping index 0), testId, #option, and #after slots', async () => {
    const active = ref<'a' | 'b'>('a')
    const root = mount(() => h(LkTabs<'a' | 'b'>, {
      modelValue: active.value,
      items: [
        { value: 'a', label: 'Alpha', dividerBefore: true, testId: 'tab-a' },
        { value: 'b', label: 'Beta', dividerBefore: true, testId: 'tab-b' },
      ],
      'onUpdate:modelValue': (v: 'a' | 'b') => { active.value = v },
    }, {
      option: ({ item, active: isActive }: { item: { label: string }; active: boolean }) => h('span', `${item.label}:${isActive ? 'on' : 'off'}`),
      after: () => h('span', { class: 'after-note' }, 'Info'),
    }))

    expect(root.querySelectorAll('[data-test="tab-divider"]').length).toBe(1)
    const tabs = Array.from(root.querySelectorAll('[role="tab"]')) as HTMLButtonElement[]
    expect(tabs[0]?.getAttribute('data-test')).toBe('tab-a')
    expect(tabs[0]?.textContent).toBe('Alpha:on')
    expect(tabs[1]?.textContent).toBe('Beta:off')
    expect(root.querySelector('.lk-tabs__after .after-note')?.textContent).toBe('Info')

    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('b')
    expect(document.activeElement).toBe(tabs[1]!)
  })

  it('supports LkSegmented dividers, testId, attrs, asTabs, mobileFill, and #option slot', async () => {
    const val = ref<'d' | 'w' | 'm'>('d')
    const root = mount(() => h(LkSegmented<'d' | 'w' | 'm'>, {
      modelValue: val.value,
      asTabs: true,
      mobileFill: true,
      options: [
        { value: 'd', label: 'Day', testId: 'seg-d', attrs: { 'aria-expanded': 'false' } },
        { value: 'w', label: 'Week', dividerBefore: true, disabled: true },
        { value: 'm', label: 'Month', testId: 'seg-m' },
      ],
      'onUpdate:modelValue': (v: 'd' | 'w' | 'm') => { val.value = v },
    }, {
      option: ({ option, active }: { option: { label: string }; active: boolean }) => h('span', `${option.label}${active ? '*' : ''}`),
    }))

    const wrap = root.querySelector('.lk-segmented')!
    expect(wrap.getAttribute('role')).toBe('tablist')
    expect(wrap.className).toContain('lk-segmented--mobile-fill')
    expect(wrap.querySelectorAll('.lk-segmented__divider').length).toBe(1)

    const items = Array.from(wrap.querySelectorAll('[role="tab"]')) as HTMLButtonElement[]
    expect(items[0]?.getAttribute('aria-selected')).toBe('true')
    expect(items[0]?.getAttribute('aria-pressed')).toBeNull()
    expect(items[0]?.getAttribute('aria-expanded')).toBe('false')
    expect(items[0]?.getAttribute('data-test')).toBe('seg-d')
    expect(items[0]?.textContent).toBe('Day*')

    items[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await nextTick()
    expect(val.value).toBe('m')
    expect(document.activeElement).toBe(items[2]!)
  })
})

describe('LkComparisonSwitch and LkTimeRangeSegmented', () => {
  it('renders comparison switch geometry and resolves non-hover and hover clicks', async () => {
    const mode = ref<'none' | 'yesterday' | 'last_week'>('yesterday')
    const root = mount(() => h(LkComparisonSwitch<'none' | 'yesterday' | 'last_week'>, {
      modelValue: mode.value,
      options: [
        { value: 'none', label: '关闭对比' },
        { value: 'yesterday', label: '较昨日' },
        { value: 'last_week', label: '较上周' },
      ],
      'onUpdate:modelValue': (v: 'none' | 'yesterday' | 'last_week') => { mode.value = v },
    }))
    const btn = root.querySelector('button.lk-compare-switch') as HTMLButtonElement
    expect(btn.style.getPropertyValue('--lk-compare-collapsed')).toBe('6rem')
    expect(btn.style.getPropertyValue('--lk-compare-shift')).toBe('-4.5rem')
    expect(btn.querySelector('.lk-compare-switch__viewport')?.className).toContain('--peek-right')

    ;(btn.querySelector('[data-value="none"]') as HTMLElement).click()
    await nextTick()
    expect(mode.value).toBe('last_week')
    expect(btn.querySelector('.lk-compare-switch__viewport')?.className).toContain('--peek-left')

    const origMatchMedia = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q === '(hover: hover)' })) as unknown as typeof window.matchMedia
    const origMatches = btn.matches.bind(btn)
    btn.matches = ((sel: string) => sel === ':hover' || origMatches(sel)) as typeof btn.matches
    try {
      ;(btn.querySelector('[data-value="none"]') as HTMLElement).click()
      await nextTick()
      expect(mode.value).toBe('none')
    } finally {
      window.matchMedia = origMatchMedia
      btn.matches = origMatches
    }
  })

  it('wraps LkSegmented in LkTimeRangeSegmented with compact class and #option slot', async () => {
    const range = ref<'today' | '7d'>('today')
    const root = mount(() => h(LkTimeRangeSegmented<'today' | '7d'>, {
      modelValue: range.value,
      mobileFill: true,
      options: [
        { value: 'today', label: '今天' },
        { value: '7d', label: '7天' },
      ],
      'onUpdate:modelValue': (v: 'today' | '7d') => { range.value = v },
    }, {
      option: ({ option }: { option: { label: string } }) => h('span', `[${option.label}]`),
    }))
    const seg = root.querySelector('.lk-segmented.lk-time-range.lk-segmented--mobile-fill')!
    expect(seg.getAttribute('aria-label')).toBe('时间范围')
    const btns = Array.from(seg.querySelectorAll('button'))
    expect(btns[0]?.textContent).toBe('[今天]')
    btns[1]?.click(); await nextTick()
    expect(range.value).toBe('7d')
  })
})

describe('LkDateRangePopover', () => {
  it('supports presets, two-click date selection, validation lock, apply/cancel, and Esc isolation', async () => {
    const range = ref({ start: '2026-05-10', end: '2026-05-12' })
    const dialogOpen = ref(true)
    const cancels: number[] = []
    mount(() => h(LkDialog, {
      open: dialogOpen.value,
      title: 'Filter',
      'onUpdate:open': (v: boolean) => { dialogOpen.value = v },
    }, () => h(LkDateRangePopover, {
      modelValue: range.value,
      presets: ['today', '7d'],
      maxDays: 7,
      nowMs: FIXED_NOW_MS,
      'onUpdate:modelValue': (v: { start: string; end: string }) => { range.value = v },
      onCancel: () => cancels.push(1),
    })))
    await nextTick()

    const trigger = document.body.querySelector('button.lk-date-range__trigger') as HTMLButtonElement
    trigger.click(); await nextTick()
    const panel = document.body.querySelector('.lk-date-range__panel') as HTMLElement
    expect(panel).not.toBeNull()

    ;(panel.querySelector('[data-date="2026-05-01"]') as HTMLButtonElement).click(); await nextTick()
    ;(panel.querySelector('[data-date="2026-05-15"]') as HTMLButtonElement).click(); await nextTick()
    const applyBtn = panel.querySelector('[data-action="apply"]') as HTMLButtonElement
    expect(applyBtn.disabled).toBe(true)
    expect(panel.querySelector('[role="alert"]')?.textContent).toContain('7 天上限')

    ;(panel.querySelector('[data-preset="7d"]') as HTMLButtonElement).click(); await nextTick()
    expect(applyBtn.disabled).toBe(false)
    applyBtn.click(); await nextTick()
    expect(range.value).toEqual({ start: '2026-05-09', end: '2026-05-15' })
    expect(document.body.querySelector('.lk-date-range__panel')).toBeNull()

    trigger.click(); await nextTick()
    dispatchKey(document.body.querySelector('.lk-date-range__panel')!, 'Escape'); await nextTick()
    expect(document.body.querySelector('.lk-date-range__panel')).toBeNull()
    expect(dialogOpen.value).toBe(true)
    expect(getOverlayStackDepth()).toBe(1)
    expect(cancels.length).toBe(1)

    trigger.click(); await nextTick()
    dispatchPointerDown(document.body)
    await nextTick()
    expect(document.body.querySelector('.lk-date-range__panel')).toBeNull()
  })
})

describe('Header, filter bar, stat card, info tip, refresh, and last updated', () => {
  it('renders LkRangePageHeader and LkActiveFilterBar without dot-pills', async () => {
    const items = ref([
      { key: 'model', label: '模型', value: 'gpt-4o', tone: 'brand' as const },
      { key: 'status', label: '错误', value: ['500', '502'], negated: true },
    ])
    const removed: string[] = []
    let cleared = 0
    const root = mount(() => h('div', [
      h(LkRangePageHeader, { title: '用量总览', subtitle: '按天汇总', timezone: 'UTC+8' }, {
        controls: () => h('span', { class: 'ctrl-slot' }, 'Controls'),
      }),
      h(LkActiveFilterBar, {
        items: items.value,
        onRemove: (k: string) => removed.push(k),
        onClear: () => { cleared += 1 },
      }, () => '列表仅筛选当前页'),
    ]))

    expect(root.querySelector('.lk-range-header__title')?.textContent).toBe('用量总览')
    expect(root.querySelector('.lk-range-header__tz')?.textContent).toBe('UTC+8')
    expect(root.querySelector('.lk-range-header__controls .ctrl-slot')?.textContent).toBe('Controls')

    const chips = root.querySelectorAll('[data-test="active-filter-chip"]')
    expect(chips.length).toBe(2)
    expect(chips[0]?.className).toContain('lk-filter-bar__chip--brand')
    expect(chips[1]?.className).toContain('lk-filter-bar__chip--danger')
    ;(chips[0]?.querySelector('button') as HTMLButtonElement).click()
    ;(root.querySelector('[data-test="active-filters-clear"]') as HTMLButtonElement).click()
    expect(removed).toEqual(['model'])
    expect(cleared).toBe(1)

    items.value = []; await nextTick()
    expect(root.querySelector('[data-test="active-filters"]')).toBeNull()
  })

  it('renders LkStatCard tones, slots, dense and embedded states', () => {
    const root = mount(() => h(LkStatCard, {
      label: '成功率',
      value: '99.8%',
      delta: '+0.2%',
      subtext: '较昨日',
      tone: 'ok',
      deltaTone: 'ok',
      dense: true,
    }, {
      tooltip: () => h('span', { class: 'tip-slot' }, 'i'),
    }))
    const card = root.querySelector('.lk-stat-card')!
    expect(card.className).toContain('lk-stat-card--dense')
    expect(card.querySelector('.lk-stat-card__value')?.className).toContain('lk-stat-card__tone--ok')
    expect(card.querySelector('.lk-stat-card__delta')?.textContent).toBe('+0.2%')
    expect(card.querySelector('.tip-slot')?.textContent).toBe('i')
  })

  it('opens LkInfoTip on click/hover/key, isolates Esc inside LkDialog, and closes on overlay open', async () => {
    const dialogOpen = ref(true)
    mount(() => h(LkDialog, {
      open: dialogOpen.value,
      title: 'Settings',
      'onUpdate:open': (v: boolean) => { dialogOpen.value = v },
    }, () => h('label', [
      '说明',
      h(LkInfoTip, { label: '字段说明', points: ['第一条', '第二条'] }),
    ])))
    await nextTick()

    const trigger = document.body.querySelector('[data-test="info-tip"]') as HTMLElement
    expect(trigger.tagName).toBe('SPAN')
    expect(trigger.getAttribute('role')).toBe('button')
    trigger.click(); await nextTick()

    const panel = document.body.querySelector('[data-test="info-tip-content"]') as HTMLElement
    expect(panel.querySelectorAll('ol li').length).toBe(2)

    dispatchKey(panel, 'Escape'); await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).toBeNull()
    expect(dialogOpen.value).toBe(true)

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).not.toBeNull()
    pushOverlay('other-dialog', 'dialog'); await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).toBeNull()
  })

  it('manages LkRefreshButton loading guard and LkLastUpdated formatting', async () => {
    let resolveTask!: () => void
    let calls = 0
    const task = () => new Promise<void>((resolve) => {
      calls += 1
      resolveTask = resolve
    })
    const refreshes: number[] = []
    const root = mount(() => h('div', [
      h(LkRefreshButton, { task, size: 'sm', onRefresh: () => refreshes.push(1) }),
      h(LkLastUpdated, {
        value: FIXED_NOW_MS - 5 * 60_000,
        nowMs: FIXED_NOW_MS,
        relative: true,
        showRefresh: true,
        onRefresh: () => refreshes.push(2),
      }),
      h(LkLastUpdated, { value: null }),
    ]))

    const btn = root.querySelector('button.lk-refresh-btn') as HTMLButtonElement
    expect(btn.className).toContain('lk-btn--sm')
    btn.click(); await nextTick()
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('aria-busy')).toBe('true')
    expect(btn.querySelector('.lk-icon--spin')).not.toBeNull()
    btn.click(); await nextTick()
    expect(calls).toBe(1)

    resolveTask()
    await Promise.resolve()
    await nextTick()
    expect(btn.disabled).toBe(false)

    const updated = root.querySelectorAll('.lk-last-updated')
    expect(updated[0]?.querySelector('.lk-last-updated__value')?.textContent).toBe('5 分钟前')
    expect(updated[0]?.querySelector('.lk-last-updated__value')?.getAttribute('title')).toBe('2026-05-15 11:55')
    ;(updated[0]?.querySelector('button.lk-refresh-btn') as HTMLButtonElement).click()
    expect(refreshes).toEqual([1, 2])
    expect(updated[1]?.querySelector('.lk-last-updated__empty')?.textContent).toBe('尚未采集')
  })

  it('SSR-renders all new controls cleanly with renderToString', async () => {
    const App = defineComponent({
      render: () => h('div', [
        h(LkRangePageHeader, { title: 'SSR Header', timezone: 'UTC+8' }, {
          controls: () => h(LkTimeRangeSegmented, {
            modelValue: '7d',
            options: [{ value: 'today', label: '今天' }, { value: '7d', label: '7天' }],
          }),
        }),
        h(LkComparisonSwitch, {
          modelValue: 'yesterday',
          options: [{ value: 'none', label: '关闭对比' }, { value: 'yesterday', label: '较昨日' }],
        }),
        h(LkDateRangePopover, { modelValue: { start: '2026-05-01', end: '2026-05-07' } }),
        h(LkActiveFilterBar, { items: [{ key: 'k', label: '节点', value: 'hk' }] }),
        h(LkStatCard, { label: '请求数', value: 1234, delta: '+5%' }),
        h(LkInfoTip, { label: '提示', text: '帮助文本' }),
        h(LkRefreshButton, { label: '刷新' }),
        h(LkLastUpdated, { value: FIXED_NOW_MS, showRefresh: true }),
      ]),
    })
    const html = await renderToString(createSSRApp(App))
    for (const token of [
      'lk-range-header',
      'lk-time-range',
      'lk-compare-switch',
      'lk-date-range-host',
      'lk-filter-bar',
      'lk-stat-card',
      'lk-info-tip',
      'lk-refresh-btn',
      'lk-last-updated',
    ]) {
      expect(html).toContain(token)
    }
  })

  it('covers blind-review regressions for Segmented attrs, ComparisonSwitch fallback, DateRangePopover trigger/role, and InfoTip scroll/focus', async () => {
    const segVal = ref<'a' | 'b'>('a')
    const compareVal = ref('missing' as string)
    const warnings: string[] = []
    const origWarn = console.warn
    console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')) }
    try {
      const root = mount(() => h('div', [
        h(LkSegmented<'a' | 'b'>, {
          modelValue: segVal.value,
          options: [
            { value: 'a', label: 'A', attrs: { 'data-test': 'from-attrs', onClick: 'bad()', onclick: 'bad2()' } },
            { value: 'b', label: 'B' },
          ],
          'onUpdate:modelValue': (v: 'a' | 'b') => { segVal.value = v },
        }),
        h(LkComparisonSwitch, {
          modelValue: compareVal.value,
          options: [
            { value: 'none', label: '关闭对比' },
            { value: 'yesterday', label: '较昨日' },
          ],
          'onUpdate:modelValue': (v: string) => { compareVal.value = v },
        }),
        h(LkDateRangePopover, {
          modelValue: { start: '2026-05-10', end: '2026-05-12' },
          'data-testid': 'custom-range-wrap',
          nowMs: FIXED_NOW_MS,
        }, {
          trigger: ({ toggle }: { toggle: () => void }) => h('button', { type: 'button', onClick: toggle }, 'Open'),
        }),
      ]))

      const segBtn = root.querySelector('.lk-segmented__item') as HTMLButtonElement
      expect(segBtn.getAttribute('data-test')).toBe('from-attrs')
      expect(segBtn.getAttribute('onclick')).toBeNull()
      ;(root.querySelectorAll('.lk-segmented__item')[1] as HTMLButtonElement).click()
      await nextTick()
      expect(segVal.value).toBe('b')
      expect(warnings.filter((w) => w.includes('callWithAsyncErrorHandling'))).toEqual([])

      const cmpBtn = root.querySelector('button.lk-compare-switch') as HTMLButtonElement
      expect(cmpBtn.getAttribute('aria-label')).toBe('趋势对比：关闭对比，切换为较昨日')
      cmpBtn.click()
      await nextTick()
      expect(compareVal.value).toBe('yesterday')

      const wrap = root.querySelector('.lk-date-range__trigger-wrap') as HTMLElement
      expect(wrap.getAttribute('data-testid')).toBe('custom-range-wrap')
      ;(wrap.querySelector('button') as HTMLButtonElement).click()
      await nextTick()
      const grid = document.body.querySelector('.lk-date-range__grid') as HTMLElement
      expect(grid.getAttribute('role')).toBe('group')
      dispatchKey(grid, 'Escape')
      await nextTick()
      expect(document.body.querySelector('.lk-date-range__panel')).toBeNull()
    } finally {
      console.warn = origWarn
    }

    const tipRoot = mount(() => h(LkInfoTip, { label: '滚动说明', text: '内容' }, {
      default: () => h('a', { href: '#doc', class: 'tip-link' }, '文档'),
    }))
    const tipTrigger = tipRoot.querySelector('[data-test="info-tip"]') as HTMLElement
    tipTrigger.click()
    await nextTick()
    const tipPanel = document.body.querySelector('[data-test="info-tip-content"]') as HTMLElement
    let rectCalls = 0
    tipTrigger.getBoundingClientRect = () => {
      rectCalls += 1
      return { top: 100, left: 100, width: 18, height: 18, bottom: 118, right: 118, x: 100, y: 100, toJSON: () => ({}) }
    }
    tipPanel.dispatchEvent(new Event('scroll', { bubbles: false }))
    await nextTick()
    expect(rectCalls).toBe(0)

    const link = tipPanel.querySelector('.tip-link') as HTMLAnchorElement
    link.focus()
    dispatchKey(link, 'Escape')
    await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).toBeNull()
    expect(document.activeElement).toBe(tipTrigger)
  })
})
