import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'

const { createApp, createSSRApp, defineComponent, h, nextTick, ref } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const chartsEntry = await import('../src/vue/charts.js')
const vueIndex = await import('../src/vue/index.js')
const { LkDialog } = await import('../src/vue/LkDialog.js')
const { LkDrawer } = await import('../src/vue/LkDrawer.js')

const {
  LkBubbleChart,
  LkStackedBarChart,
  LkAvailabilityBars,
  LkLatencyWaterfall,
  LkTimelineStrip,
  LkSparkline,
} = chartsEntry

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

afterEach(() => cleanupDom(unmounts))

describe('Vue chart exports', () => {
  it('re-exports the exact 6 chart components from @linky/ui/vue', () => {
    expect(vueIndex.LkBubbleChart).toBe(LkBubbleChart)
    expect(vueIndex.LkStackedBarChart).toBe(LkStackedBarChart)
    expect(vueIndex.LkAvailabilityBars).toBe(LkAvailabilityBars)
    expect(vueIndex.LkLatencyWaterfall).toBe(LkLatencyWaterfall)
    expect(vueIndex.LkTimelineStrip).toBe(LkTimelineStrip)
    expect(vueIndex.LkSparkline).toBe(LkSparkline)
  })
})

describe('LkBubbleChart', () => {
  const sampleItems = [
    { key: 'm1', label: 'model-alpha', x: 12, y: 4.5, size: 1000, tone: 'danger' as const },
    { key: 'm2', label: 'model-beta', x: 3.2, y: 0.8, size: 400, tone: 'neutral' as const },
    { key: 'm3', label: 'model-gamma', x: 6.5, y: 2.1, size: 250, tone: 'warn' as const },
  ]

  it('enforces the click-inspect-only redline and keeps remaining bubbles visible on include/exclude', async () => {
    const focusEvents: Array<string | null> = []
    const filterEvents: Array<{ action: string; key: string | null }> = []
    const selectedKey = ref<string | null>(null)
    const selectionMode = ref<'include' | 'exclude' | null>(null)

    const root = mount(() => h(LkBubbleChart, {
      items: sampleItems,
      mode: 'quadrant',
      xLabel: 'P95',
      yLabel: '错误率',
      xReference: 10,
      yReference: 3,
      xReferenceLabel: '10s',
      yReferenceLabel: '3%',
      quadrantLabels: { topRight: '慢且高错', bottomLeft: '健康区' },
      selectedKey: selectedKey.value,
      selectionMode: selectionMode.value,
      formatX: (v) => `${v}s`,
      formatY: (v) => `${v}%`,
      onFocus: (key) => { focusEvents.push(key) },
      onFilter: (payload) => { filterEvents.push({ action: payload.action, key: payload.key }) },
      'onUpdate:selectedKey': (k) => { selectedKey.value = k },
      'onUpdate:selectionMode': (m) => { selectionMode.value = m },
    }))

    expect(root.querySelector('[data-test="lk-bubble-ref-x"]')).not.toBeNull()
    expect(root.querySelector('[data-test="lk-bubble-ref-y"]')).not.toBeNull()
    expect(root.querySelectorAll('[data-test="lk-bubble-node"]')).toHaveLength(3)
    expect(root.querySelector('[data-test="lk-bubble-placeholder"]')).not.toBeNull()

    // Click bubble -> ONLY opens detail & emits focus, NEVER emits filter.
    const node1 = root.querySelector('[data-test="lk-bubble-node"][data-key="m1"]') as HTMLElement
    node1.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(focusEvents).toEqual(['m1'])
    expect(filterEvents).toEqual([])
    expect(selectedKey.value).toBeNull()
    expect(root.querySelector('[data-test="lk-bubble-detail"]')?.textContent).toContain('model-alpha')

    // Click explicit "仅看" button -> emits include; ALL 3 bubbles stay rendered in DOM.
    ;(root.querySelector('[data-test="lk-bubble-action-include"]') as HTMLButtonElement).click()
    await nextTick()
    expect(filterEvents).toEqual([{ action: 'include', key: 'm1' }])
    expect(selectedKey.value).toBe('m1')
    expect(selectionMode.value).toBe('include')
    const nodesAfterInclude = Array.from(root.querySelectorAll('[data-test="lk-bubble-node"]'))
    expect(nodesAfterInclude).toHaveLength(3)
    expect(root.querySelector('[data-test="lk-bubble-node"][data-key="m2"]')?.classList.contains('lk-chart-bubble__node--dimmed')).toBe(true)

    // Click explicit "排除" button -> emits exclude; dashed stroke on excluded bubble, others un-dimmed.
    ;(root.querySelector('[data-test="lk-bubble-action-exclude"]') as HTMLButtonElement).click()
    await nextTick()
    expect(filterEvents[1]).toEqual({ action: 'exclude', key: 'm1' })
    expect(selectionMode.value).toBe('exclude')
    expect(root.querySelector('[data-test="lk-bubble-node"][data-key="m1"] circle')?.getAttribute('stroke-dasharray')).toBe('3 2')
    expect(root.querySelector('[data-test="lk-bubble-node"][data-key="m2"]')?.classList.contains('lk-chart-bubble__node--dimmed')).toBe(false)

    // Click explicit "恢复" button -> clears filter cleanly.
    ;(root.querySelector('[data-test="lk-bubble-action-clear"]') as HTMLButtonElement).click()
    await nextTick()
    expect(filterEvents[2]).toEqual({ action: 'clear', key: null })
    expect(selectedKey.value).toBeNull()
    expect(selectionMode.value).toBeNull()

    // Keyboard Enter/Space toggles inspection ONLY, Escape clears inspection.
    node1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    expect(focusEvents[focusEvents.length - 1]).toBeNull()
    expect(filterEvents).toHaveLength(3)
    node1.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    await nextTick()
    expect(focusEvents[focusEvents.length - 1]).toBe('m1')
    node1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()
    expect(focusEvents[focusEvents.length - 1]).toBeNull()
  })

  it('supports Escape isolation inside LkDialog and renders empty/loading/error states', async () => {
    const dialogOpen = ref(true)
    mount(() => h(LkDialog, { open: dialogOpen.value, title: 'Chart Dialog', 'onUpdate:open': (v: boolean) => { dialogOpen.value = v } }, {
      default: () => h(LkBubbleChart, { items: sampleItems }),
    }))
    await nextTick()
    const node = document.body.querySelector('[data-test="lk-bubble-node"]') as HTMLElement
    node.focus()
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bubble-detail"]')?.textContent).toContain('model-alpha')

    dispatchKey(node, 'Escape')
    await nextTick()
    expect(dialogOpen.value).toBe(true)

    const emptyRoot = mount(() => h(LkBubbleChart, { items: [], emptyText: '无气泡样本' }))
    expect(emptyRoot.querySelector('[data-test="lk-bubble-empty"]')?.textContent).toBe('无气泡样本')
    const loadingRoot = mount(() => h(LkBubbleChart, { items: [], loading: true, loadingText: '加载气泡中' }))
    expect(loadingRoot.querySelector('[data-test="lk-bubble-loading"]')?.textContent).toBe('加载气泡中')
    const errorRoot = mount(() => h(LkBubbleChart, { items: sampleItems, error: '请求失败' }))
    expect(errorRoot.querySelector('[data-test="lk-bubble-error"]')?.textContent).toBe('请求失败')
    expect(errorRoot.querySelector('[data-test="lk-bubble-svg"]')).toBeNull()
  })

  it('focuses bubble node when clicked via hit halo so Escape stays isolated inside LkDrawer', async () => {
    const drawerOpen = ref(true)
    const focusEvents: Array<string | null> = []
    mount(() => h(LkDrawer, { open: drawerOpen.value, title: 'Bubble Drawer', 'onUpdate:open': (v: boolean) => { drawerOpen.value = v } }, {
      default: () => h(LkBubbleChart, {
        items: sampleItems,
        onFocus: (key) => { focusEvents.push(key) },
      }),
    }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bubble-svg"]')?.getAttribute('role')).toBe('group')

    const hit = document.body.querySelector('.lk-chart-bubble__hit') as SVGElement
    hit.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bubble-detail"]')?.textContent).toContain('model-alpha')
    expect(document.activeElement?.getAttribute('data-test')).toBe('lk-bubble-node')

    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(true)
    expect(focusEvents[focusEvents.length - 1]).toBeNull()

    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(false)
  })
})

describe('LkStackedBarChart', () => {
  const buckets = [
    { key: '2026-09-12', label: '09/12', segments: { alpha: 10, beta: 5 } },
    { key: '2026-09-13', label: '09/13', segments: { alpha: 8, beta: 12 } },
    { key: '2026-09-14', label: '09/14', future: true },
  ]

  it('renders overlay lines, interactive legend highlight/mute/reset, and isolated floating tooltip', async () => {
    const dialogOpen = ref(true)
    const legendEvents: Array<[string, boolean]> = []
    const root = mount(() => h(LkDialog, { open: dialogOpen.value, title: 'Bar Dialog', 'onUpdate:open': (v: boolean) => { dialogOpen.value = v } }, {
      default: () => h(LkStackedBarChart, {
        buckets,
        width: 520,
        height: 200,
        overlayLines: [
          { key: 'prev', label: '上期', axis: 'left', dash: '6 4', points: [9, 14] },
          { key: 'err', label: '错误率', axis: 'right', points: [0.05, 0.12] },
        ],
        seriesLabels: { alpha: '模型 A', beta: '模型 B' },
        'onLegend-toggle': (key: string, hidden: boolean) => { legendEvents.push([key, hidden]) },
      }),
    }))
    await nextTick()
    void root

    expect(document.body.querySelectorAll('[data-test="lk-bar-weekend"]')).toHaveLength(2)
    expect(document.body.querySelectorAll('[data-test="lk-bar-overlay-line"]')).toHaveLength(2)

    // Legend hover highlights; click mutes; reset restores.
    const legendItems = Array.from(document.body.querySelectorAll('[data-test="lk-bar-legend-item"]')) as HTMLButtonElement[]
    legendItems[0]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-segment"][data-series="beta"]')?.classList.contains('lk-chart-bar__segment--dimmed')).toBe(true)
    legendItems[0]!.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }))
    legendItems[0]!.click()
    await nextTick()
    expect(legendEvents).toEqual([['alpha', true]])
    const resetBtn = document.body.querySelector('[data-test="lk-bar-legend-reset"]') as HTMLButtonElement
    expect(resetBtn).not.toBeNull()
    resetBtn.click()
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-legend-reset"]')).toBeNull()

    // Click column pins floating tooltip; internal scroll does not close it.
    const cols = Array.from(document.body.querySelectorAll('[data-test="lk-bar-column"]')) as HTMLElement[]
    cols[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    const tip = document.body.querySelector('[data-test="lk-bar-tooltip"]') as HTMLElement
    expect(tip).not.toBeNull()
    expect(tip.textContent).toContain('2026-09-12')

    tip.dispatchEvent(new Event('scroll', { bubbles: false }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()

    // Escape closes tooltip ONLY and keeps LkDialog open.
    dispatchKey(cols[0]!, 'Escape')
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    expect(dialogOpen.value).toBe(true)

    // Hover + outside pointerdown closes tooltip.
    cols[1]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()
    dispatchPointerDown(document.body)
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
  })

  it('renders empty, loading, and error states cleanly', () => {
    expect(mount(() => h(LkStackedBarChart, { buckets: [] })).querySelector('[data-test="lk-bar-empty"]')).not.toBeNull()
    expect(mount(() => h(LkStackedBarChart, { buckets: [], loading: true })).querySelector('[data-test="lk-bar-loading"]')).not.toBeNull()
    expect(mount(() => h(LkStackedBarChart, { buckets, error: '失败' })).querySelector('[data-test="lk-bar-error"]')?.textContent).toBe('失败')
  })

  it('clears legend highlight on mute and closes stale tooltips on shrink/error inside LkDrawer', async () => {
    const drawerOpen = ref(true)
    const reactiveBuckets = ref(buckets)
    const reactiveError = ref<string | undefined>(undefined)

    mount(() => h(LkDrawer, { open: drawerOpen.value, title: 'Bar Drawer', 'onUpdate:open': (v: boolean) => { drawerOpen.value = v } }, {
      default: () => h(LkStackedBarChart, {
        buckets: reactiveBuckets.value,
        error: reactiveError.value,
        width: 520,
        height: 200,
      }),
    }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-svg"]')?.getAttribute('role')).toBe('group')

    // Hover/focus alpha then mute it; remaining visible beta segments MUST NOT remain dimmed.
    const legendAlpha = document.body.querySelector('[data-test="lk-bar-legend-item"][data-series="alpha"]') as HTMLButtonElement
    legendAlpha.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    legendAlpha.focus()
    await nextTick()
    legendAlpha.click()
    await nextTick()
    const betaSegs = Array.from(document.body.querySelectorAll('[data-test="lk-bar-segment"][data-series="beta"]'))
    expect(betaSegs.length).toBeGreaterThan(0)
    expect(betaSegs.every((el) => !el.classList.contains('lk-chart-bar__segment--dimmed'))).toBe(true)

    // Pin tooltip on bar index 1, then shrink buckets to 1 item; Escape must close LkDrawer.
    const col1 = document.body.querySelector('[data-test="lk-bar-column"][data-index="1"]') as HTMLElement
    col1.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()

    reactiveBuckets.value = [buckets[0]!]
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()

    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(false)

    // Reopen, open tooltip, transition to error state; Escape must still close drawer immediately.
    drawerOpen.value = true
    reactiveBuckets.value = buckets
    await nextTick()
    ;(document.body.querySelector('[data-test="lk-bar-column"][data-index="0"]') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()
    reactiveError.value = 'boom'
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(false)
  })

  it('keeps activeIndex intact when floatingTooltip is false or toggled off and emits clean hover-bucket nulls', async () => {
    // 1. floatingTooltip: false — hover/focus keeps focus rect & dimming, exact hover events with no leading null.
    const eventsOff: Array<[string | null, number | null]> = []
    const rootOff = mount(() => h(LkStackedBarChart, {
      buckets,
      width: 520,
      height: 200,
      floatingTooltip: false,
      'onHover-bucket': (key: string | null, idx: number | null) => { eventsOff.push([key, idx]) },
    }))
    const svgOff = rootOff.querySelector('[data-test="lk-bar-svg"]') as SVGElement
    const col0Off = rootOff.querySelector('[data-test="lk-bar-column"][data-index="0"]') as HTMLElement
    const col1Off = rootOff.querySelector('[data-test="lk-bar-column"][data-index="1"]') as HTMLElement
    col0Off.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(eventsOff).toEqual([['2026-09-12', 0]])
    expect(rootOff.querySelector('.lk-chart-bar__focus')).not.toBeNull()
    expect(col1Off.querySelector('.lk-chart-bar__segment')?.classList.contains('lk-chart-bar__segment--dimmed')).toBe(true)
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()

    svgOff.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
    expect(eventsOff).toEqual([['2026-09-12', 0], [null, null]])
    expect(rootOff.querySelector('.lk-chart-bar__focus')).toBeNull()

    col0Off.dispatchEvent(new Event('focus', { bubbles: false }))
    await nextTick()
    expect(eventsOff).toEqual([['2026-09-12', 0], [null, null], ['2026-09-12', 0]])
    col0Off.dispatchEvent(new Event('blur', { bubbles: false }))
    await nextTick()
    expect(eventsOff).toEqual([['2026-09-12', 0], [null, null], ['2026-09-12', 0], [null, null]])

    // 2. floatingTooltip: true — mouseleave & blur emit [null, null] cleanly exactly once.
    const eventsOn: Array<[string | null, number | null]> = []
    const rootOn = mount(() => h(LkStackedBarChart, {
      buckets,
      width: 520,
      height: 200,
      floatingTooltip: true,
      'onHover-bucket': (key: string | null, idx: number | null) => { eventsOn.push([key, idx]) },
    }))
    const svgOn = rootOn.querySelector('[data-test="lk-bar-svg"]') as SVGElement
    const col0On = rootOn.querySelector('[data-test="lk-bar-column"][data-index="0"]') as HTMLElement
    const col1On = rootOn.querySelector('[data-test="lk-bar-column"][data-index="1"]') as HTMLElement
    col0On.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    svgOn.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    col1On.dispatchEvent(new Event('focus', { bubbles: false }))
    await nextTick()
    col1On.dispatchEvent(new Event('blur', { bubbles: false }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    expect(eventsOn).toEqual([['2026-09-12', 0], [null, null], ['2026-09-13', 1], [null, null]])

    // 3. Toggling floatingTooltip true -> false closes tooltip & releases Escape without clearing activeIndex.
    const drawerOpen = ref(true)
    const floating = ref(true)
    const eventsToggle: Array<[string | null, number | null]> = []
    mount(() => h(LkDrawer, { open: drawerOpen.value, title: 'Toggle Tooltip Drawer', 'onUpdate:open': (v: boolean) => { drawerOpen.value = v } }, {
      default: () => h(LkStackedBarChart, {
        buckets,
        width: 520,
        height: 200,
        floatingTooltip: floating.value,
        'onHover-bucket': (key: string | null, idx: number | null) => { eventsToggle.push([key, idx]) },
      }),
    }))
    await nextTick()
    const drawerCol0 = document.body.querySelector('.lk-drawer [data-test="lk-bar-column"][data-index="0"]') as HTMLElement
    drawerCol0.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()
    expect(document.body.querySelector('.lk-drawer .lk-chart-bar__focus')).not.toBeNull()

    floating.value = false
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    expect(document.body.querySelector('.lk-drawer .lk-chart-bar__focus')).not.toBeNull()
    expect(eventsToggle).toEqual([['2026-09-12', 0]])

    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(false)
  })

  it('clears activeIndex, dimming, and emits hover-bucket(null, null) when clicking the pinned tooltip close button', async () => {
    const hoverEvents: Array<[string | null, number | null]> = []
    const root = mount(() => h(LkStackedBarChart, {
      buckets,
      width: 520,
      height: 200,
      'onHover-bucket': (key: string | null, idx: number | null) => { hoverEvents.push([key, idx]) },
    }))
    const col0 = root.querySelector('[data-test="lk-bar-column"][data-index="0"]') as HTMLElement
    const col1 = root.querySelector('[data-test="lk-bar-column"][data-index="1"]') as HTMLElement
    col0.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).not.toBeNull()
    expect(root.querySelector('.lk-chart-bar__focus')).not.toBeNull()
    expect(col1.querySelector('.lk-chart-bar__segment')?.classList.contains('lk-chart-bar__segment--dimmed')).toBe(true)

    const closeBtn = document.body.querySelector('[data-test="lk-bar-tooltip-close"]') as HTMLButtonElement
    closeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-bar-tooltip"]')).toBeNull()
    expect(root.querySelector('.lk-chart-bar__focus')).toBeNull()
    expect(col1.querySelectorAll('.lk-chart-bar__segment--dimmed')).toHaveLength(0)
    expect(hoverEvents).toEqual([['2026-09-12', 0], [null, null]])
  })
})

describe('LkAvailabilityBars, LkLatencyWaterfall, LkTimelineStrip, LkSparkline', () => {
  it('renders LkAvailabilityBars with explicit numerator/denominator summary and hover tooltip', async () => {
    const hovered: Array<number | null> = []
    const root = mount(() => h(LkAvailabilityBars, {
      items: [
        { key: 'a', label: '10:00', ok: 19, total: 20 },
        { key: 'b', label: '11:00', ok: 20, total: 20 },
        { key: 'c', label: '12:00', ok: 0, total: 0 },
      ],
      pendingFrom: 2,
      onHover: (idx) => { hovered.push(idx) },
    }))
    expect(root.querySelector('[data-test="lk-avail-counts"]')?.textContent).toBe('(39/40)')
    const bars = Array.from(root.querySelectorAll('[data-test="lk-avail-bar"]')) as HTMLElement[]
    expect(bars[2]?.getAttribute('stroke-dasharray')).toBe('2 1.5')

    bars[0]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(hovered).toEqual([0])
    const tip = document.body.querySelector('[data-test="lk-avail-tooltip"]') as HTMLElement
    expect(tip).not.toBeNull()
    expect(tip.textContent).toContain('19/20')

    dispatchKey(bars[0]!, 'Escape')
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-avail-tooltip"]')).toBeNull()
    expect(mount(() => h(LkAvailabilityBars, { items: [] })).querySelector('[data-test="lk-avail-empty"]')).not.toBeNull()

    // Shrinking items while tooltip is open must close tooltip so Escape still closes enclosing LkDrawer.
    const drawerOpen = ref(true)
    const availItems = ref([
      { key: 'a', label: '10:00', ok: 10, total: 10 },
      { key: 'b', label: '11:00', ok: 9, total: 10 },
      { key: 'c', label: '12:00', ok: 8, total: 10 },
    ])
    mount(() => h(LkDrawer, { open: drawerOpen.value, title: 'Avail Drawer', 'onUpdate:open': (v: boolean) => { drawerOpen.value = v } }, {
      default: () => h(LkAvailabilityBars, { items: availItems.value }),
    }))
    await nextTick()
    const bar2 = document.body.querySelector('.lk-drawer [data-test="lk-avail-bar"][data-index="2"]') as HTMLElement
    bar2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-avail-tooltip"]')).not.toBeNull()
    availItems.value = [availItems.value[0]!]
    await nextTick()
    expect(document.body.querySelector('[data-test="lk-avail-tooltip"]')).toBeNull()
    dispatchKey(window, 'Escape')
    await nextTick()
    expect(drawerOpen.value).toBe(false)
  })

  it('renders LkLatencyWaterfall rows, 0ms valid state, TTFT N/A, compact variant, and empty state', () => {
    const root = mount(() => h(LkLatencyWaterfall, {
      segments: [
        { key: 'auth', label: '鉴权', durationMs: 0 },
        { key: 'upstream', label: '上游', durationMs: 400 },
      ],
      markers: [{ key: 'ttft', label: 'TTFT', offsetMs: null, relativeTo: 'upstream', notApplicable: true }],
    }))
    expect(root.querySelector('[data-waterfall-phase="auth"]')?.textContent).toContain('<1ms')
    expect(root.querySelector('[data-test="lk-waterfall-marker-value-ttft"]')?.textContent).toBe('不适用')
    expect(root.querySelector('[data-test="lk-waterfall-total"]')?.textContent).toContain('400ms')

    const compact = mount(() => h(LkLatencyWaterfall, {
      variant: 'compact',
      segments: [{ key: 'a', label: 'A', durationMs: 50 }, { key: 'b', label: 'B', durationMs: 150 }],
      markers: [{ key: 'ttft', label: 'TTFT', offsetMs: 100 }],
    }))
    expect(compact.querySelectorAll('[data-test="lk-waterfall-segment"]')).toHaveLength(2)
    expect(compact.querySelector('[data-test="lk-waterfall-marker"]')).not.toBeNull()

    expect(mount(() => h(LkLatencyWaterfall, { segments: [] })).querySelector('[data-test="lk-waterfall-empty"]')).not.toBeNull()

    const trailingZero = mount(() => h(LkLatencyWaterfall, {
      segments: [{ key: 'up', label: '上游', durationMs: 400 }, { key: 'res', label: '响应', durationMs: 0 }],
    }))
    const resRect = trailingZero.querySelector('[data-waterfall-phase="res"] [data-test="lk-waterfall-segment"]') as SVGElement
    expect(Number(resRect.getAttribute('x')) + Number(resRect.getAttribute('width'))).toBeLessThanOrEqual(100)
  })

  it('renders LkTimelineStrip equal/time modes and LkSparkline area/single/empty states', async () => {
    const hovered: Array<number | null> = []
    const root = mount(() => h(LkTimelineStrip, {
      items: [
        { key: 'oob-pre', start: -50, end: -10, tone: 'neutral' },
        { key: 'e1', start: 0, end: 30, tone: 'ok' },
        { key: 'e2', start: 50, end: 80, tone: 'err', value: 10 },
        { key: 'oob-post', start: 120, end: 150, tone: 'neutral' },
      ],
      domainStart: 0,
      domainEnd: 100,
      onHover: (idx) => { hovered.push(idx) },
    }))
    const stripSvg = root.querySelector('[data-test="lk-timeline-strip"]')!
    expect(stripSvg.getAttribute('data-mode')).toBe('time')
    expect(stripSvg.getAttribute('role')).toBe('group')
    expect(root.querySelectorAll('[data-test="lk-timeline-segment"]')).toHaveLength(2)
    const seg0 = root.querySelector('[data-test="lk-timeline-segment"]') as HTMLElement
    seg0.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
    await nextTick()
    expect(hovered).toEqual([1])
    seg0.dispatchEvent(new Event('focus', { bubbles: false }))
    await nextTick()
    seg0.dispatchEvent(new Event('blur', { bubbles: false }))
    await nextTick()
    expect(hovered).toEqual([1, 1, null])
    expect(mount(() => h(LkTimelineStrip, { items: [] })).querySelector('[data-test="lk-timeline-empty"]')).not.toBeNull()

    const spark = mount(() => h(LkSparkline, { values: [1, 4, 2, 6], showArea: true, showEndDot: true }))
    expect(spark.querySelector('[data-test="lk-sparkline-line"]')).not.toBeNull()
    expect(spark.querySelector('[data-test="lk-sparkline-area"]')).not.toBeNull()
    expect(spark.querySelector('[data-test="lk-sparkline-dot"]')).not.toBeNull()

    const isolatedSpark = mount(() => h(LkSparkline, { values: [1, Number.NaN, 2, Number.POSITIVE_INFINITY, 3], nullMode: 'break' }))
    expect(isolatedSpark.querySelectorAll('[data-test="lk-sparkline-dot"]')).toHaveLength(3)

    const single = mount(() => h(LkSparkline, { values: [9] }))
    expect(single.querySelector('[data-test="lk-sparkline-dot"]')).not.toBeNull()
    expect(mount(() => h(LkSparkline, { values: [] })).querySelector('[data-test="lk-sparkline-empty"]')).not.toBeNull()
  })

  it('auto-dismisses LkTimelineStrip touch hover after 2400ms and clears timers on mouseleave/unmount', async () => {
    const origSetTimeout = globalThis.setTimeout
    const origClearTimeout = globalThis.clearTimeout
    const scheduled: Array<{ id: number; fn: () => void; ms: number | undefined }> = []
    const clearedIds: number[] = []
    let nextId = 1
    globalThis.setTimeout = ((fn: TimerHandler, ms?: number) => {
      const id = nextId++
      scheduled.push({ id, fn: fn as () => void, ms })
      return id as unknown as ReturnType<typeof setTimeout>
    }) as unknown as typeof globalThis.setTimeout
    globalThis.clearTimeout = ((id: ReturnType<typeof setTimeout>) => {
      clearedIds.push(id as unknown as number)
    }) as unknown as typeof globalThis.clearTimeout

    try {
      const hovered: Array<number | null> = []
      const el = mountEl()
      const app = createApp({
        render: () => h(LkTimelineStrip, {
          items: [{ key: 't1', tone: 'ok' }, { key: 't2', tone: 'warn' }],
          onHover: (idx) => { hovered.push(idx) },
        }),
      })
      app.mount(el)
      const seg0 = el.querySelector('[data-test="lk-timeline-segment"]') as SVGElement
      const fireTouch = () => {
        const ev = new Event('pointerdown', { bubbles: true })
        Object.defineProperty(ev, 'pointerType', { value: 'touch' })
        seg0.dispatchEvent(ev)
      }

      fireTouch()
      expect(scheduled).toHaveLength(1)
      expect(scheduled[0]!.ms).toBe(2400)
      scheduled[0]!.fn()
      await nextTick()
      expect(hovered).toEqual([0, null])

      fireTouch()
      expect(scheduled).toHaveLength(2)
      el.querySelector('.lk-chart-timeline')!.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
      expect(clearedIds).toContain(scheduled[1]!.id)

      fireTouch()
      expect(scheduled).toHaveLength(3)
      app.unmount()
      expect(clearedIds).toContain(scheduled[2]!.id)
    } finally {
      globalThis.setTimeout = origSetTimeout
      globalThis.clearTimeout = origClearTimeout
    }
  })
})

describe('Truly DOM-less SSR safety', () => {
  it('renders all 6 chart components via renderToString with window/document undefined', async () => {
    const keys = ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Element', 'Node', 'ResizeObserver'] as const
    const saved = new Map<string, PropertyDescriptor | undefined>()
    for (const key of keys) {
      saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
      try {
        delete (globalThis as Record<string, unknown>)[key]
      } catch {
        Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: undefined })
      }
    }
    try {
      expect(typeof window).toBe('undefined')
      expect(typeof document).toBe('undefined')

      const App = defineComponent({
        render: () => h('div', [
          h(LkBubbleChart, {
            items: [
              { key: 'a', label: 'A', x: 10, y: 20, size: 100 },
              { key: 'b', label: 'B', x: 25, y: 12, size: 50 },
            ],
            mode: 'quadrant',
            xReference: 15,
            yReference: 15,
          }),
          h(LkStackedBarChart, {
            buckets: [{ key: '2026-09-12', label: '09/12', segments: { a: 5, b: 10 } }],
            overlayLines: [{ key: 'r', label: 'R', axis: 'right', points: [0.5] }],
          }),
          h(LkAvailabilityBars, {
            items: [{ key: '1', label: '10:00', ok: 9, total: 10 }],
          }),
          h(LkLatencyWaterfall, {
            segments: [{ key: 'auth', label: 'Auth', durationMs: 120 }],
            markers: [{ key: 'ttft', label: 'TTFT', offsetMs: 60 }],
          }),
          h(LkTimelineStrip, {
            items: [{ key: 't1', tone: 'ok' }, { key: 't2', tone: 'warn' }],
          }),
          h(LkSparkline, { values: [1, 3, 2, 4], showArea: true }),
        ]),
      })

      const html = await renderToString(createSSRApp(App))
      for (const token of [
        'lk-bubble-svg',
        'lk-bar-svg',
        'lk-avail-counts',
        'lk-latency-waterfall',
        'lk-timeline-strip',
        'lk-sparkline-area',
      ]) {
        expect(html).toContain(token)
      }
      expect(html).toContain('(9/10)')
    } finally {
      for (const [key, desc] of saved) {
        if (desc) Object.defineProperty(globalThis, key, desc)
      }
    }
  })
})
