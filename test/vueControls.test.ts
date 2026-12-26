import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { getOverlayStackDepth, pushOverlay } from '../src/core/overlayStack.js'

const { Teleport, createApp, createSSRApp, defineComponent, h, nextTick, ref, transformVNodeArgs } = await import('vue')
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

const dispatchKey = (t: EventTarget, key: string, extra: KeyboardEventInit = {}) =>
  t.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }))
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
    const root = mount(() => h('div', [
      h(LkTimeRangeSegmented<'today' | '7d'>, {
        modelValue: range.value,
        mobileFill: true,
        options: [
          { value: 'today', label: '今天' },
          { value: '7d', label: '7天' },
        ],
        'onUpdate:modelValue': (v: 'today' | '7d') => { range.value = v },
      }, {
        option: ({ option }: { option: { label: string } }) => h('span', `[${option.label}]`),
      }),
      h(LkTimeRangeSegmented<'today' | '7d'>, {
        modelValue: range.value,
        size: 'lg',
        options: [
          { value: 'today', label: '今天' },
          { value: '7d', label: '7天' },
        ],
      }),
    ]))
    const segs = root.querySelectorAll('.lk-segmented.lk-time-range')
    const seg = segs[0]!
    expect(seg.className).toContain('lk-segmented--mobile-fill')
    expect(seg.getAttribute('aria-label')).toBe('时间范围')
    const btns = Array.from(seg.querySelectorAll('button'))
    expect(btns[0]?.textContent).toBe('[今天]')
    btns[1]?.click(); await nextTick()
    expect(range.value).toBe('7d')
    expect(segs[1]?.className).toContain('lk-segmented--lg')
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

  it('prevents recursive updates under stubbed Teleport and uses natural height for LkInfoTip', async () => {
    const warnings: string[] = []
    const origWarn = console.warn
    const origError = console.error
    const errors: string[] = []
    console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')) }
    console.error = (...args: unknown[]) => { errors.push(args.map(String).join(' ')) }
    const TeleportStub = defineComponent({
      name: 'TeleportStub',
      props: { to: { type: String, default: 'body' } },
      setup(_props, { slots }) {
        return () => h('div', { 'data-teleport-stub': 'true' }, slots.default?.())
      },
    })
    transformVNodeArgs((args) => {
      if (args[0] === Teleport) return [TeleportStub, args[1], args[2]]
      return args
    })
    const origH = Object.getOwnPropertyDescriptor(window, 'innerHeight')
    const origW = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 300 })
    try {
      const root = mount(() => h(LkInfoTip, { label: '说明', placement: 'bottom-start', points: ['一', '二'] }))
      const trigger = root.querySelector('[data-test="info-tip"]') as HTMLElement
      trigger.getBoundingClientRect = () => ({
        top: 180, left: 40, width: 18, height: 18, bottom: 198, right: 58, x: 40, y: 180, toJSON: () => ({}),
      })
      trigger.click()
      await nextTick()
      await nextTick()
      const panel = root.querySelector('[data-teleport-stub] [data-test="info-tip-content"]') as HTMLElement
      expect(panel).not.toBeNull()
      expect(panel.querySelectorAll('ol li').length).toBe(2)

      // Natural height 220 + 2px border (222) exceeds space below (90) and flips above anchor (space above 160).
      panel.getBoundingClientRect = () => ({
        top: 0, left: 0, width: 200, height: 80, bottom: 80, right: 200, x: 0, y: 0, toJSON: () => ({}),
      })
      for (const [k, v] of [['offsetHeight', 80], ['clientHeight', 78], ['scrollHeight', 220]] as const) {
        Object.defineProperty(panel, k, { configurable: true, value: v })
      }
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(panel.style.maxHeight).toBe('160px')
      expect(panel.style.top).toBe('12px')

      trigger.click()
      await nextTick()
      expect(root.querySelector('[data-test="info-tip-content"]')).toBeNull()
      expect(warnings.filter((w) => w.includes('Maximum recursive updates'))).toEqual([])
      expect(errors.filter((e) => e.includes('Maximum recursive updates'))).toEqual([])
    } finally {
      transformVNodeArgs()
      if (origH) Object.defineProperty(window, 'innerHeight', origH)
      if (origW) Object.defineProperty(window, 'innerWidth', origW)
      console.warn = origWarn
      console.error = origError
    }
  })

  it('supports v0.5.2 enhancements on LkStatCard, LkRefreshButton, LkActiveFilterBar, and LkLastUpdated', async () => {
    // LkStatCard: value-extra, value-tip, meta, inlineMeta, wrapValue, compact
    const statRoot = mount(() => h(LkStatCard, {
      label: '延迟',
      value: '128ms',
      compact: true,
      wrapValue: true,
      inlineMeta: true,
    }, {
      'value-extra': () => h('span', { class: 'extra-unit' }, 'P95'),
      'value-tip': () => h('span', { class: 'tip-icon' }, 'i'),
      meta: () => [h('span', 'Line 1'), h('span', 'Line 2')],
    }))
    const card = statRoot.querySelector('.lk-stat-card')!
    expect(card.className).toContain('lk-stat-card--compact')
    expect(card.querySelector('.lk-stat-card__value-row')?.className).toContain('lk-stat-card__value-row--wrap')
    expect(card.querySelector('.lk-stat-card__value')?.className).toContain('lk-stat-card__value--wrap')
    expect(card.querySelector('.lk-stat-card__value-extra .extra-unit')?.textContent).toBe('P95')
    expect(card.querySelector('.lk-stat-card__value-tip .tip-icon')?.textContent).toBe('i')
    expect(card.querySelector('.lk-stat-card__meta')?.className).toContain('lk-stat-card__meta--inline')
    expect(card.querySelectorAll('.lk-stat-card__meta span').length).toBe(2)

    // LkRefreshButton: .lk-refresh-btn__label, busy-change, exposed busy
    const loading = ref(false)
    const busyEvents: boolean[] = []
    const refreshRef = ref<{ busy: boolean } | null>(null)
    let resolveTask!: () => void
    const refreshRoot = mount(() => h(LkRefreshButton, {
      ref: refreshRef,
      loading: loading.value,
      label: '立即刷新',
      task: () => new Promise<void>((r) => { resolveTask = r }),
      onBusyChange: (b: boolean) => busyEvents.push(b),
    }))
    expect(refreshRoot.querySelector('.lk-refresh-btn__label')?.textContent).toBe('立即刷新')
    expect(refreshRef.value?.busy).toBe(false)
    ;(refreshRoot.querySelector('button') as HTMLButtonElement).click(); await nextTick()
    expect(refreshRef.value?.busy).toBe(true)
    expect(busyEvents).toEqual([true])
    resolveTask(); await Promise.resolve(); await nextTick()
    expect(refreshRef.value?.busy).toBe(false)
    expect(busyEvents).toEqual([true, false])
    loading.value = true; await nextTick()
    expect(busyEvents).toEqual([true, false, true])
    loading.value = false; await nextTick()
    expect(busyEvents).toEqual([true, false, true, false])

    // LkActiveFilterBar: #chip, #value, monospace code without native title
    const filterRoot = mount(() => h(LkActiveFilterBar, {
      items: [
        { key: 'model', label: '模型', value: 'Claude', code: 'claude-3-7' },
        { key: 'custom', label: '自定义', value: 'x' },
      ],
    }, {
      value: ({ text }: { text: string }) => h('strong', { class: 'custom-val' }, text),
    }))
    const codeEl = filterRoot.querySelector('.lk-filter-bar__chip-code') as HTMLElement
    expect(codeEl.tagName).toBe('CODE')
    expect(codeEl.textContent).toBe('claude-3-7')
    expect(codeEl.getAttribute('title')).toBeNull()
    expect(filterRoot.querySelector('.custom-val')?.textContent).toBe('Claude')

    const chipRoot = mount(() => h(LkActiveFilterBar, {
      items: [{ key: 'k', label: '标签', value: 'v', tone: 'brand' as const }],
    }, {
      chip: ({ displayLabel, valueText, remove }: { displayLabel: string; valueText: string; remove: () => void }) =>
        h('button', { type: 'button', class: 'custom-chip', onClick: remove }, `${displayLabel}=${valueText}`),
    }))
    expect(chipRoot.querySelector('.custom-chip')?.textContent).toBe('标签=v')

    // Minor-4: multi-node unkeyed #chip slot wrapped in keyed Fragment handles reorder/removal cleanly
    const multiItems = ref([
      { key: 'a', label: 'A', value: '1' },
      { key: 'b', label: 'B', value: '2' },
    ])
    const chipWarnings: string[] = []
    const origWarn2 = console.warn
    console.warn = (...args: unknown[]) => { chipWarnings.push(args.map(String).join(' ')) }
    try {
      const multiRoot = mount(() => h(LkActiveFilterBar, { items: multiItems.value }, {
        chip: ({ displayLabel, valueText, remove }: { displayLabel: string; valueText: string; remove: () => void }) => [
          h('span', { class: 'multi-label' }, `${displayLabel}:${valueText}`),
          h('button', { type: 'button', class: 'multi-rm', onClick: remove }, 'x'),
        ],
      }))
      expect(multiRoot.querySelectorAll('.multi-label').length).toBe(2)
      multiItems.value = [multiItems.value[1]!, multiItems.value[0]!]; await nextTick()
      expect(Array.from(multiRoot.querySelectorAll('.multi-label')).map((el) => el.textContent)).toEqual(['B:2', 'A:1'])
      multiItems.value = [multiItems.value[0]!]; await nextTick()
      expect(Array.from(multiRoot.querySelectorAll('.multi-label')).map((el) => el.textContent)).toEqual(['B:2'])
      expect(chipWarnings).toEqual([])
    } finally {
      console.warn = origWarn2
    }

    // LkLastUpdated: <time datetime>, block, #default, refreshMs polling & unmount cleanup
    const iso = '2026-05-15T03:55:00.000Z'
    const lastRoot = mount(() => h(LkLastUpdated, {
      value: iso,
      nowMs: FIXED_NOW_MS,
      relative: true,
      block: true,
    }, {
      default: ({ formatted }: { formatted: string }) => h('span', { class: 'extra-slot' }, `[${formatted}]`),
    }))
    const lastEl = lastRoot.querySelector('.lk-last-updated')!
    expect(lastEl.className).toContain('lk-last-updated--block')
    const timeEl = lastEl.querySelector('time.lk-last-updated__value')!
    expect(timeEl.getAttribute('datetime')).toBe(iso)
    expect(timeEl.getAttribute('title')).toBe('2026-05-15 11:55')
    expect(lastEl.querySelector('.extra-slot')?.textContent).toBe('[5 分钟前]')

    const origSetInterval = globalThis.setInterval
    const origClearInterval = globalThis.clearInterval
    let tickFn: (() => void) | null = null
    let clearedCount = 0
    const recordedDelays: Array<number | undefined> = []
    const origNow = Date.now
    let fakeNow = FIXED_NOW_MS
    Date.now = () => fakeNow
    globalThis.setInterval = ((fn: TimerHandler, ms?: number) => {
      tickFn = fn as () => void
      recordedDelays.push(ms)
      return 999 as unknown as ReturnType<typeof setInterval>
    }) as unknown as typeof globalThis.setInterval
    globalThis.clearInterval = ((id: ReturnType<typeof setInterval>) => {
      if ((id as unknown) === 999) {
        clearedCount += 1
        tickFn = null
      }
    }) as unknown as typeof globalThis.clearInterval
    try {
      const pollEl = mountEl()
      const pollApp = createApp({
        render: () => h(LkLastUpdated, {
          value: FIXED_NOW_MS - 30_000,
          relative: true,
          refreshMs: 1000,
        }),
      })
      pollApp.mount(pollEl)
      expect(pollEl.querySelector('time')?.textContent).toBe('刚刚')
      expect(tickFn).not.toBeNull()
      fakeNow = FIXED_NOW_MS + 90_000
      tickFn!()
      await nextTick()
      expect(pollEl.querySelector('time')?.textContent).toBe('2 分钟前')
      pollApp.unmount()
      expect(clearedCount).toBe(1)

      // Minor-5: refreshMs > 32-bit signed max is clamped to 2_147_483_647
      const clampEl = mountEl()
      const clampApp = createApp({
        render: () => h(LkLastUpdated, {
          value: FIXED_NOW_MS - 30_000,
          relative: true,
          refreshMs: 3_000_000_000,
        }),
      })
      clampApp.mount(clampEl)
      expect(recordedDelays).toEqual([1000, 2_147_483_647])
      clampApp.unmount()
      expect(clearedCount).toBe(2)
    } finally {
      Date.now = origNow
      globalThis.setInterval = origSetInterval
      globalThis.clearInterval = origClearInterval
    }
  })

  it('supports v0.5.3 enhancements on LkStatCard, LkLastUpdated, and LkInfoTip IME guard', async () => {
    // LkStatCard: dot, reserveMeta (empty & with slot), surface='danger-active'
    const statRoot = mount(() => h('div', [
      h(LkStatCard, {
        label: '错误数',
        value: 12,
        dot: '#b91c1c',
        reserveMeta: true,
        surface: 'danger-active',
      }),
      h(LkStatCard, {
        label: '成功数',
        value: 99,
        reserveMeta: true,
      }, {
        meta: () => h('span', '占比 99%'),
      }),
    ]))
    const cards = statRoot.querySelectorAll('.lk-stat-card')
    const dangerCard = cards[0]!
    expect(dangerCard.className).toContain('lk-stat-card--danger-active')
    const dot = dangerCard.querySelector('.lk-stat-card__dot') as HTMLElement
    expect(dot).not.toBeNull()
    expect(dot.getAttribute('aria-hidden')).toBe('true')
    expect(dot.style.background).toBe('#b91c1c')
    expect(dot.nextElementSibling?.className).toContain('lk-stat-card__value')
    const emptyMeta = dangerCard.querySelector('.lk-stat-card__meta')!
    expect(emptyMeta.className).toContain('lk-stat-card__meta--reserve')
    expect(emptyMeta.getAttribute('aria-hidden')).toBe('true')

    const populatedMeta = cards[1]!.querySelector('.lk-stat-card__meta')!
    expect(populatedMeta.className).toContain('lk-stat-card__meta--reserve')
    expect(populatedMeta.getAttribute('aria-hidden')).toBeNull()
    expect(populatedMeta.textContent).toBe('占比 99%')

    // LkLastUpdated: nativeTitle default true vs false
    const lastRoot = mount(() => h('div', [
      h(LkLastUpdated, { value: '2026-05-15T03:55:00.000Z' }),
      h(LkLastUpdated, { value: '2026-05-15T03:55:00.000Z', nativeTitle: false }),
    ]))
    const times = lastRoot.querySelectorAll('time.lk-last-updated__value')
    expect(times[0]?.getAttribute('title')).toBe('2026-05-15 11:55')
    expect(times[1]?.getAttribute('title')).toBeNull()

    // LkInfoTip: IME composition Escape does not dismiss open tip
    const tipRoot = mount(() => h(LkInfoTip, { label: 'IME', text: '内容' }))
    const trigger = tipRoot.querySelector('[data-test="info-tip"]') as HTMLElement
    trigger.click(); await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).not.toBeNull()

    dispatchKey(document.body, 'Escape', { isComposing: true })
    dispatchKey(document.body, 'Escape', { keyCode: 229 })
    await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).not.toBeNull()

    dispatchKey(document.body, 'Escape')
    await nextTick()
    expect(document.body.querySelector('[data-test="info-tip-content"]')).toBeNull()
  })

  it('shares a single relative clock interval across multiple LkLastUpdated instances with refreshMs=30000', async () => {
    const origSetInterval = globalThis.setInterval
    const origClearInterval = globalThis.clearInterval
    const origNow = Date.now
    let fakeNow = FIXED_NOW_MS
    let started = 0
    let cleared = 0
    let tickFn: (() => void) | null = null
    Date.now = () => fakeNow
    globalThis.setInterval = ((fn: TimerHandler, ms?: number) => {
      if (ms === 30_000) {
        started += 1
        tickFn = fn as () => void
        return 777 as unknown as ReturnType<typeof setInterval>
      }
      return origSetInterval(fn, ms)
    }) as unknown as typeof globalThis.setInterval
    globalThis.clearInterval = ((id: ReturnType<typeof setInterval>) => {
      if ((id as unknown) === 777) {
        cleared += 1
        tickFn = null
        return
      }
      origClearInterval(id)
    }) as unknown as typeof globalThis.clearInterval

    try {
      const el1 = mountEl()
      const el2 = mountEl()
      const app1 = createApp({
        render: () => h(LkLastUpdated, { value: FIXED_NOW_MS - 30_000, relative: true, refreshMs: 30_000 }),
      })
      const app2 = createApp({
        render: () => h(LkLastUpdated, { value: FIXED_NOW_MS - 120_000, relative: true, refreshMs: 30_000 }),
      })
      app1.mount(el1)
      app2.mount(el2)
      expect(started).toBe(1)
      expect(cleared).toBe(0)
      expect(el1.querySelector('time')?.textContent).toBe('刚刚')
      expect(el2.querySelector('time')?.textContent).toBe('2 分钟前')

      fakeNow = FIXED_NOW_MS + 90_000
      tickFn!()
      await nextTick()
      expect(el1.querySelector('time')?.textContent).toBe('2 分钟前')
      expect(el2.querySelector('time')?.textContent).toBe('3 分钟前')

      app1.unmount()
      expect(cleared).toBe(0)
      app2.unmount()
      expect(cleared).toBe(1)
    } finally {
      Date.now = origNow
      globalThis.setInterval = origSetInterval
      globalThis.clearInterval = origClearInterval
    }
  })
})
