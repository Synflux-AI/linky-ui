import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { createToastStore } from '../src/core/toast.js'
import { createVersionWatcher } from '../src/core/versionUpgrade.js'
import type { SortDirection } from '../src/core/sort.js'

const { createApp, createSSRApp, defineComponent, h, nextTick, ref } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const {
  LkBadge, LkButton, LkCopyButton, LkEmpty, LkInput, LkNotice,
  LkPagination, LkSegmented, LkSwitch, LkTableSortButton, LkTabs, LkToastHost, LkVersionBanner,
} = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
function mount(render: () => ReturnType<typeof h>) {
  const root = mountEl()
  const app = createApp({ render })
  app.mount(root)
  unmounts.push(() => app.unmount())
  return root
}

afterEach(() => cleanupDom(unmounts))

describe('Vue basic controls', () => {
  it('renders LkButton variants, sizes, icon mode, and loading state', () => {
    const root = mount(() => h('div', [
      h(LkButton, null, () => 'Default'),
      h(LkButton, { variant: 'primary' }, () => 'Primary'),
      h(LkButton, { variant: 'ghost', size: 'sm' }, () => 'Ghost'),
      h(LkButton, { variant: 'danger', loading: true }, () => 'Delete'),
      h(LkButton, { icon: true, loading: true, 'aria-label': 'Refresh' }, () => 'R'),
      h(LkButton, { icon: true, 'aria-label': 'Edit' }, () => 'E'),
      h(LkButton, { icon: true, variant: 'primary', 'aria-label': 'Add' }, () => '+'),
      h(LkButton, { icon: true, variant: 'secondary', 'aria-label': 'Copy' }, () => 'C'),
      h(LkButton, { icon: true, variant: 'danger', 'aria-label': 'Remove' }, () => 'X'),
      h(LkButton, { variant: 'danger-ghost' }, () => 'Sign out'),
      h(LkButton, { icon: true, variant: 'danger-ghost', 'aria-label': 'Trash' }, () => 'T'),
      h(LkButton, { variant: 'danger-quiet' }, () => 'Revoke'),
    ]))
    const btns = root.querySelectorAll('button')
    expect(btns[0]?.className).toContain('lk-btn--secondary')
    expect(btns[1]?.className).toContain('lk-btn--primary')
    expect(btns[2]?.className).toContain('lk-btn--ghost')
    expect(btns[2]?.className).toContain('lk-btn--sm')
    expect(btns[3]?.disabled).toBe(true)
    expect(btns[3]?.getAttribute('aria-busy')).toBe('true')
    expect(btns[3]?.querySelector('.lk-spinner')).not.toBeNull()
    expect(btns[4]?.className).toContain('lk-btn--icon')
    expect(btns[4]?.className).toContain('lk-btn--ghost')
    expect(btns[4]?.className).not.toContain('lk-btn--secondary')
    expect(btns[4]?.textContent).toBe('')
    expect(btns[4]?.querySelector('.lk-spinner')).not.toBeNull()
    expect(btns[5]?.className).toContain('lk-btn--icon')
    expect(btns[5]?.className).toContain('lk-btn--ghost')
    expect(btns[5]?.className).not.toContain('lk-btn--secondary')
    expect(btns[6]?.className).toContain('lk-btn--icon')
    expect(btns[6]?.className).toContain('lk-btn--primary')
    expect(btns[7]?.className).toContain('lk-btn--icon')
    expect(btns[7]?.className).toContain('lk-btn--secondary')
    expect(btns[8]?.className).toContain('lk-btn--icon')
    expect(btns[8]?.className).toContain('lk-btn--danger')
    expect(btns[9]?.className).toContain('lk-btn--danger-ghost')
    expect(btns[10]?.className).toContain('lk-btn--icon')
    expect(btns[10]?.className).toContain('lk-btn--danger-ghost')
    expect(btns[11]?.className).toContain('lk-btn--danger-quiet')
  })

  it('renders LkBadge tones without status dots', () => {
    const root = mount(() => h('div', [
      h(LkBadge, null, () => 'Neutral'),
      h(LkBadge, { tone: 'ok' }, () => 'Healthy'),
      h(LkBadge, { tone: 'outline' }, () => 'Draft'),
    ]))
    const badges = root.querySelectorAll('.lk-badge')
    expect(badges[0]?.className).toContain('lk-badge--neutral')
    expect(badges[1]?.className).toContain('lk-badge--ok')
    expect(badges[1]?.children.length).toBe(0)
    expect(badges[2]?.className).toContain('lk-badge--outline')
  })

  it('handles LkInput v-model, null values, invalid state, and anti-autofill toggle', async () => {
    const val = ref<string | number | null>(null)
    const ac = ref('off')
    const root = mount(() => h(LkInput, {
      modelValue: val.value, autocomplete: ac.value, invalid: true, placeholder: 'Name',
      'onUpdate:modelValue': (v: string) => { val.value = v },
    }))
    const input = root.querySelector('input')!
    expect(input.value).toBe('')
    expect(input.className).toContain('lk-input--invalid')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    for (const attr of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
      expect(input.hasAttribute(attr)).toBe(true)
    }
    input.value = 'alice'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    expect(val.value).toBe('alice')

    ac.value = 'email'
    await nextTick()
    for (const attr of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
      expect(input.hasAttribute(attr)).toBe(false)
    }
  })

  it('toggles LkSwitch and respects disabled', async () => {
    const on = ref(false)
    const disabled = ref(false)
    const root = mount(() => h(LkSwitch, {
      modelValue: on.value, disabled: disabled.value, label: 'Enable alerts',
      'onUpdate:modelValue': (v: boolean) => { on.value = v },
    }))
    const btn = root.querySelector('button')!
    expect(btn.getAttribute('role')).toBe('switch')
    expect(btn.getAttribute('aria-checked')).toBe('false')
    btn.click(); await nextTick()
    expect(on.value).toBe(true)
    expect(btn.getAttribute('aria-checked')).toBe('true')
    expect(btn.className).toContain('is-checked')
    disabled.value = true; await nextTick()
    btn.click(); await nextTick()
    expect(on.value).toBe(true)
  })

  it('supports LkSegmented default, plain, and disabled options', async () => {
    const tab = ref<string | number>('a')
    const root = mount(() => h(LkSegmented, {
      modelValue: tab.value, plain: true, ariaLabel: 'Range',
      options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C', disabled: true }],
      'onUpdate:modelValue': (v: string | number) => { tab.value = v },
    }))
    const wrap = root.querySelector('.lk-segmented')!
    expect(wrap.className).toContain('lk-segmented--plain')
    const items = root.querySelectorAll('button')
    expect(items[0]?.getAttribute('aria-pressed')).toBe('true')
    items[2]?.click(); await nextTick()
    expect(tab.value).toBe('a')
    items[1]?.click(); await nextTick()
    expect(tab.value).toBe('b')
    expect(items[1]?.className).toContain('is-active')
  })

  it('renders LkNotice tones with appropriate aria roles', () => {
    const root = mount(() => h('div', [
      h(LkNotice, { tone: 'warn', title: 'Notice' }, () => 'Body text'),
      h(LkNotice, { tone: 'err' }, () => 'Error text'),
      h(LkNotice, { tone: 'ok' }, () => 'Success text'),
    ]))
    const notices = root.querySelectorAll('.lk-notice')
    expect(notices[0]?.getAttribute('role')).toBe('status')
    expect(notices[0]?.querySelector('.lk-notice__title')?.textContent).toBe('Notice')
    expect(notices[1]?.getAttribute('role')).toBe('alert')
    expect(notices[2]?.getAttribute('role')).toBe('status')
    expect(notices[2]?.className).toContain('lk-notice--ok')
  })
})

describe('LkToastHost and LkVersionBanner', () => {
  it('reacts to store updates, store swap, dismiss, and unsubscribes on unmount', async () => {
    const storeA = createToastStore({ defaultDurationMs: 0 })
    const storeB = createToastStore({ defaultDurationMs: 0 })
    const active = ref(storeA)
    const root = mountEl()
    const app = createApp({ render: () => h(LkToastHost, { store: active.value, teleportTo: false }) })
    app.mount(root)

    storeA.ok('Saved'); await nextTick()
    expect(root.querySelector('.lk-toast--ok .lk-toast__message')?.textContent).toBe('Saved')
    ;(root.querySelector('.lk-toast__close') as HTMLButtonElement).click(); await nextTick()
    expect(root.querySelectorAll('.lk-toast').length).toBe(0)

    storeB.err('Failed')
    active.value = storeB; await nextTick()
    expect(root.querySelector('.lk-toast--err')?.getAttribute('role')).toBe('alert')

    app.unmount()
    expect(() => storeB.info('After unmount')).not.toThrow()
  })

  it('supports watcher-driven and controlled LkVersionBanner modes', async () => {
    let reloads = 0
    const watcher = createVersionWatcher({
      currentVersion: '1.0.0', win: null, doc: null,
      onReload: () => { reloads += 1 },
      fetchFn: async () => ({ ok: true, json: async () => ({ version: '1.1.0' }) }),
    })
    const events: string[] = []
    const root = mount(() => h('div', [
      h(LkVersionBanner, { watcher, isAdmin: true, onRefresh: () => events.push('w-refresh'), onDismiss: () => events.push('w-dismiss') }),
      h(LkVersionBanner, { hasUpdate: true, latestVersion: '2.0.0', isAdmin: false, dismissible: false, onRefresh: () => events.push('c-refresh') }),
    ]))
    expect(root.querySelectorAll('.lk-version-bar').length).toBe(1)
    expect(root.querySelector('.lk-version-bar__text')?.textContent).toBe('页面已升级，刷新后生效')
    expect(root.querySelector('.lk-version-bar__dismiss')).toBeNull()

    await watcher.checkNow(true); await nextTick()
    const bars = root.querySelectorAll('.lk-version-bar')
    expect(bars.length).toBe(2)
    expect(bars[0]?.querySelector('.lk-version-bar__text')?.textContent).toBe('发现新版本 v1.1.0，刷新后生效')
    ;(bars[0]?.querySelector('.lk-version-bar__action') as HTMLButtonElement).click()
    expect(reloads).toBe(1)
    ;(bars[0]?.querySelector('.lk-version-bar__dismiss') as HTMLButtonElement).click(); await nextTick()
    expect(root.querySelectorAll('.lk-version-bar').length).toBe(1)
    ;(root.querySelector('.lk-version-bar__action') as HTMLButtonElement).click()
    expect(events).toEqual(['w-refresh', 'w-dismiss', 'c-refresh'])
  })
})

describe('v0.4.0 PR1 lightweight Vue components', () => {
  it('supports LkTabs counts, roving tabindex, and keyboard navigation skipping disabled items', async () => {
    const active = ref<string | number>('a')
    const root = mount(() => h(LkTabs, {
      modelValue: active.value,
      ariaLabel: 'Sections',
      items: [
        { value: 'a', label: 'Overview', count: 0 },
        { value: 'b', label: 'Disabled', disabled: true },
        { value: 'c', label: 'Logs', count: 12 },
      ],
      'onUpdate:modelValue': (v: string | number) => { active.value = v },
    }))
    const list = root.querySelector('[role="tablist"]')!
    const tabs = Array.from(list.querySelectorAll('[role="tab"]')) as HTMLButtonElement[]
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true')
    expect(tabs[0]?.tabIndex).toBe(0)
    expect(tabs[0]?.querySelector('.lk-tabs__count')?.textContent).toBe('0')
    expect(tabs[2]?.tabIndex).toBe(-1)

    tabs[1]?.click(); await nextTick()
    expect(active.value).toBe('a')
    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('c')
    expect(document.activeElement).toBe(tabs[2]!)
    tabs[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('a')
    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('c')
    tabs[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('a')
    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    await nextTick()
    expect(active.value).toBe('c')
  })

  it('renders LkEmpty title, description, dashed state, and slots', () => {
    const root = mount(() => h(LkEmpty, {
      title: 'No data', description: 'Try adjusting filters', dashed: true,
    }, {
      icon: () => h('svg', { viewBox: '0 0 16 16' }),
      default: () => h('span', 'Extra'),
      action: () => h(LkButton, { size: 'sm' }, () => 'Reset'),
    }))
    const el = root.querySelector('.lk-empty')!
    expect(el.className).toContain('lk-empty--dashed')
    expect(el.querySelector('.lk-empty__icon svg')).not.toBeNull()
    expect(el.querySelector('.lk-empty__title')?.textContent).toBe('No data')
    expect(el.querySelector('.lk-empty__desc')?.textContent).toBe('Try adjusting filters')
    expect(el.textContent).toContain('Extra')
    expect(el.querySelector('.lk-empty__action button')?.textContent).toBe('Reset')
  })

  it('handles LkPagination navigation and clamps edge cases', async () => {
    const page = ref(1)
    const total = ref(25)
    const pageSize = ref(10)
    const showTotal = ref(true)
    const root = mount(() => h(LkPagination, {
      page: page.value, pageSize: pageSize.value, total: total.value, showTotal: showTotal.value,
      'onUpdate:page': (p: number) => { page.value = p },
    }))
    const btns = () => root.querySelectorAll('button')
    expect(root.querySelector('.lk-pagination__info')?.textContent).toBe('共 25 条第 1 / 3 页')
    expect(btns()[0]?.disabled).toBe(true)
    expect(btns()[0]?.querySelector('svg')).not.toBeNull()
    btns()[1]?.click(); await nextTick()
    expect(page.value).toBe(2)
    page.value = 99; await nextTick()
    expect(root.querySelector('.lk-pagination__info')?.textContent).toContain('第 3 / 3 页')
    expect(btns()[1]?.disabled).toBe(true)

    total.value = 0; pageSize.value = 0; page.value = -5; showTotal.value = false; await nextTick()
    expect(root.querySelector('.lk-pagination__info')?.textContent).toBe('第 1 / 1 页')
    expect(btns()[0]?.disabled).toBe(true)
    expect(btns()[1]?.disabled).toBe(true)

    total.value = 25; pageSize.value = 0.5; page.value = 1; showTotal.value = true; await nextTick()
    expect(root.querySelector('.lk-pagination__info')?.textContent).toBe('共 25 条第 1 / 25 页')
    total.value = 0; pageSize.value = 0.5; page.value = 1; await nextTick()
    expect(root.querySelector('.lk-pagination__info')?.textContent).toBe('共 0 条第 1 / 1 页')
  })

  it('handles LkCopyButton copy, rapid re-clicks, reset, unmount cleanup, error, and icon mode', async () => {
    const origClip = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const origExec = (document as { execCommand?: unknown }).execCommand
    let writeImpl: (text: string) => Promise<void> = async () => {}
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (t: string) => writeImpl(t) },
    })
    ;(document as { execCommand?: unknown }).execCommand = () => false
    try {
      const events: string[] = []
      const root = mount(() => h('div', [
        h(LkCopyButton, { text: 'abc', label: '复制密钥', resetMs: 25, onCopied: (t: string) => events.push(`ok:${t}`), onError: () => events.push('err') }),
        h(LkCopyButton, { text: 'xyz', icon: true, 'aria-label': 'Copy id', resetMs: 25 }),
      ]))
      const [btn, iconBtn] = Array.from(root.querySelectorAll('button')) as HTMLButtonElement[]
      expect(iconBtn?.getAttribute('aria-label')).toBe('Copy id')
      iconBtn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(iconBtn!.getAttribute('aria-label')).toBe('已复制')
      await new Promise((r) => setTimeout(r, 35)); await nextTick()
      expect(iconBtn!.getAttribute('aria-label')).toBe('Copy id')
      btn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(btn!.textContent).toBe('已复制')
      expect(events).toEqual(['ok:abc'])
      await new Promise((r) => setTimeout(r, 35)); await nextTick()
      expect(btn!.textContent).toBe('复制密钥')

      // Rapid re-click: slow first write must be superseded by fast second write
      let resolveFirst!: () => void
      let calls = 0
      writeImpl = () => {
        calls += 1
        return calls === 1 ? new Promise<void>((r) => { resolveFirst = r }) : Promise.resolve()
      }
      events.length = 0
      btn!.click()
      btn!.click()
      await new Promise((r) => setTimeout(r, 5)); await nextTick()
      resolveFirst()
      await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(events).toEqual(['ok:abc'])

      // Error state
      writeImpl = async () => { throw new Error('denied') }
      events.length = 0
      btn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(events).toEqual(['err'])
      expect(btn!.textContent).toBe('复制密钥')

      // Unmount while copy promise is pending must not emit or throw
      let resolveUnmount!: () => void
      writeImpl = () => new Promise<void>((r) => { resolveUnmount = r })
      const lateEvents: string[] = []
      const el = mountEl()
      const app = createApp({ render: () => h(LkCopyButton, { text: 'late', onCopied: () => lateEvents.push('ok') }) })
      app.mount(el)
      el.querySelector('button')!.click()
      app.unmount()
      resolveUnmount()
      await new Promise((r) => setTimeout(r, 5))
      expect(lateEvents).toEqual([])

      // Synchronous unmount inside @copied must not schedule a reset timer
      writeImpl = async () => {}
      const origSetTimeout = globalThis.setTimeout
      let scheduledResetTimers = 0
      globalThis.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        scheduledResetTimers += 1
        return origSetTimeout(fn, ms, ...args)
      }) as typeof globalThis.setTimeout
      try {
        const el2 = mountEl()
        const app2 = createApp({
          render: () => h(LkCopyButton, { text: 'sync', resetMs: 1800, onCopied: () => app2.unmount() }),
        })
        app2.mount(el2)
        el2.querySelector('button')!.click()
        await new Promise((r) => origSetTimeout(r, 5))
        expect(scheduledResetTimers).toBe(0)
      } finally {
        globalThis.setTimeout = origSetTimeout
      }
    } finally {
      if (origClip) Object.defineProperty(navigator, 'clipboard', origClip)
      else delete (navigator as { clipboard?: unknown }).clipboard
      ;(document as { execCommand?: unknown }).execCommand = origExec
    }
  })

  it('renders LkTableSortButton states, aria-labels, SVG paths, right alignment, and disabled guard', async () => {
    const dir = ref<SortDirection>(null)
    const clicks: number[] = []
    const disabled = ref(false)
    const root = mount(() => h(LkTableSortButton, {
      label: 'Cost', direction: dir.value, align: 'right', disabled: disabled.value,
      onClick: () => clicks.push(1),
    }))
    const btn = root.querySelector('button')!
    expect(btn.className).toContain('lk-sort-btn--right')
    expect(btn.className).not.toContain('lk-sort-btn--active')
    expect(btn.getAttribute('aria-label')).toBe('Cost，未排序')
    const pathNone = btn.querySelector('svg')!.innerHTML

    dir.value = 'desc'; await nextTick()
    expect(btn.className).toContain('lk-sort-btn--active')
    expect(btn.getAttribute('aria-label')).toBe('Cost，当前降序')
    const pathDesc = btn.querySelector('svg')!.innerHTML

    dir.value = 'asc'; await nextTick()
    expect(btn.getAttribute('aria-label')).toBe('Cost，当前升序')
    const pathAsc = btn.querySelector('svg')!.innerHTML
    expect(new Set([pathNone, pathDesc, pathAsc]).size).toBe(3)

    btn.click()
    expect(clicks.length).toBe(1)
    disabled.value = true; await nextTick()
    btn.click()
    expect(clicks.length).toBe(1)

    const slotRoot = mount(() => h('div', [
      h(LkTableSortButton, { direction: 'desc' }, () => 'Cost'),
      h(LkTableSortButton, { label: 'Cost', direction: 'desc', 'aria-label': 'Custom sort' }),
    ]))
    const [slotBtn, customAriaBtn] = Array.from(slotRoot.querySelectorAll('button')) as HTMLButtonElement[]
    expect(slotBtn?.getAttribute('aria-label')).toBeNull()
    expect(slotBtn?.textContent).toBe('Cost')
    expect(customAriaBtn?.getAttribute('aria-label')).toBe('Custom sort')
  })

  it('renders LkCopyButton #copied slot in non-icon mode and keeps icon mode aria-label unchanged', async () => {
    const origClip = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const origExec = (document as { execCommand?: unknown }).execCommand
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    })
    ;(document as { execCommand?: unknown }).execCommand = () => false
    try {
      const root = mount(() => h('div', [
        h(LkCopyButton, { text: 'token', copiedLabel: 'Ignored text', resetMs: 25 }, {
          default: () => 'Copy key',
          copied: () => h('span', { class: 'custom-copied' }, 'Copied slot'),
        }),
        h(LkCopyButton, { text: 'id', icon: true, copiedLabel: 'Done', 'aria-label': 'Copy ID', resetMs: 25 }, {
          copied: () => h('span', { class: 'should-not-render' }, 'Hidden'),
        }),
      ]))
      const [btn, iconBtn] = Array.from(root.querySelectorAll('button')) as HTMLButtonElement[]
      expect(btn?.textContent).toBe('Copy key')
      btn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(btn!.querySelector('svg')).not.toBeNull()
      expect(btn!.querySelector('.custom-copied')?.textContent).toBe('Copied slot')
      expect(btn!.textContent).not.toContain('Ignored text')
      await new Promise((r) => setTimeout(r, 35)); await nextTick()
      expect(btn!.querySelector('.custom-copied')).toBeNull()
      expect(btn!.textContent).toBe('Copy key')

      iconBtn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(iconBtn!.getAttribute('aria-label')).toBe('Done')
      expect(iconBtn!.querySelector('.should-not-render')).toBeNull()
      expect(iconBtn!.querySelector('svg')).not.toBeNull()
    } finally {
      if (origClip) Object.defineProperty(navigator, 'clipboard', origClip)
      else delete (navigator as { clipboard?: unknown }).clipboard
      ;(document as { execCommand?: unknown }).execCommand = origExec
    }
  })

  it('SSR-renders all 5 new components cleanly with renderToString', async () => {
    const App = defineComponent({
      render: () => h('div', [
        h(LkTabs, { modelValue: 'a', items: [{ value: 'a', label: 'A', count: 3 }] }),
        h(LkEmpty, { title: 'Empty', description: 'Desc' }, { action: () => h(LkButton, null, () => 'Go') }),
        h(LkPagination, { page: 2, pageSize: 10, total: 30 }),
        h(LkCopyButton, { text: 'abc', label: 'Copy' }),
        h(LkTableSortButton, { label: 'Tokens', direction: 'desc' }),
      ]),
    })
    const html = await renderToString(createSSRApp(App))
    for (const token of ['lk-tabs__count', 'lk-empty__title', 'lk-pagination__actions', 'lk-btn', 'lk-sort-btn--active', '<svg']) {
      expect(html).toContain(token)
    }
  })

  it('supports v0.5.2 enhancements on LkTableSortButton, LkCopyButton, and LkPagination', async () => {
    // LkTableSortButton: center, pill, #icon slot
    const sortRoot = mount(() => h('div', [
      h(LkTableSortButton, { label: 'Rate', direction: 'asc', align: 'center', pill: true }, {
        icon: ({ direction }: { direction: SortDirection }) => h('span', { class: 'custom-sort-icon' }, direction ?? 'none'),
      }),
    ]))
    const sortBtn = sortRoot.querySelector('button')!
    expect(sortBtn.className).toContain('lk-sort-btn--center')
    expect(sortBtn.className).toContain('lk-sort-btn--pill')
    expect(sortBtn.className).toContain('lk-sort-btn--active')
    expect(sortBtn.querySelector('.custom-sort-icon')?.textContent).toBe('asc')

    // LkCopyButton: .is-copied, copied-change, exposed copied ref, #icon slot
    const origClip = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const origExec = (document as { execCommand?: unknown }).execCommand
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    })
    ;(document as { execCommand?: unknown }).execCommand = () => false
    try {
      const changes: boolean[] = []
      const copyRef = ref<{ copied: boolean } | null>(null)
      const copyRoot = mount(() => h('div', [
        h(LkCopyButton, {
          ref: copyRef,
          text: 'secret',
          label: '复制',
          resetMs: 25,
          onCopiedChange: (v: boolean) => changes.push(v),
        }, {
          icon: ({ copied }: { copied: boolean }) => h('span', { class: 'copy-icon-slot' }, copied ? 'OK' : 'CP'),
        }),
        h(LkCopyButton, { text: 'id', icon: true, resetMs: 25 }, {
          icon: ({ copied }: { copied: boolean }) => h('span', { class: 'icon-only-slot' }, copied ? 'Y' : 'N'),
        }),
      ]))
      const [btn, iconBtn] = Array.from(copyRoot.querySelectorAll('button')) as HTMLButtonElement[]
      expect(btn?.className).toContain('lk-copy-btn')
      expect(btn?.className).not.toContain('is-copied')
      expect(btn?.querySelector('.copy-icon-slot')?.textContent).toBe('CP')
      expect(iconBtn?.querySelector('.icon-only-slot')?.textContent).toBe('N')
      expect(copyRef.value?.copied).toBe(false)

      btn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(btn!.className).toContain('is-copied')
      expect(btn!.querySelector('.copy-icon-slot')?.textContent).toBe('OK')
      expect(copyRef.value?.copied).toBe(true)
      expect(changes).toEqual([true])

      await new Promise((r) => setTimeout(r, 35)); await nextTick()
      expect(btn!.className).not.toContain('is-copied')
      expect(copyRef.value?.copied).toBe(false)
      expect(changes).toEqual([true, false])

      iconBtn!.click(); await new Promise((r) => setTimeout(r, 5)); await nextTick()
      expect(iconBtn!.querySelector('.icon-only-slot')?.textContent).toBe('Y')
      expect(iconBtn!.className).toContain('is-copied')
    } finally {
      if (origClip) Object.defineProperty(navigator, 'clipboard', origClip)
      else delete (navigator as { clipboard?: unknown }).clipboard
      ;(document as { execCommand?: unknown }).execCommand = origExec
    }

    // LkPagination: optional total, hasNext, showJump, showPageSize, pageSizeOptions, labels, testIdPrefix
    const page = ref(2)
    const pageSize = ref(20)
    const hasNext = ref(false)
    const total = ref<number | undefined>(undefined)
    const pageEvents: number[] = []
    const sizeEvents: number[] = []
    const pagerRoot = mount(() => h(LkPagination, {
      page: page.value,
      pageSize: pageSize.value,
      total: total.value,
      hasNext: hasNext.value,
      showPageSize: true,
      pageSizeOptions: [50, 10, 20, 20],
      showJump: true,
      prevLabel: '上一页',
      nextLabel: '下一页',
      testIdPrefix: 'logs-pager',
      'onUpdate:page': (p: number) => { pageEvents.push(p); page.value = p },
      'onUpdate:pageSize': (s: number) => { sizeEvents.push(s); pageSize.value = s },
    }))
    expect(pagerRoot.querySelector('[data-test="logs-pager"]')).not.toBeNull()
    expect(pagerRoot.querySelector('[data-test="logs-pager-total"]')).toBeNull()
    expect(pagerRoot.querySelector('[data-test="logs-pager-page"]')?.textContent).toBe('第 2 页')
    const prevBtn = pagerRoot.querySelector('[data-test="logs-pager-prev"]') as HTMLButtonElement
    const nextBtn = pagerRoot.querySelector('[data-test="logs-pager-next"]') as HTMLButtonElement
    expect(prevBtn.textContent).toContain('上一页')
    expect(prevBtn.disabled).toBe(false)
    expect(nextBtn.textContent).toContain('下一页')
    expect(nextBtn.disabled).toBe(true)

    const sizeSelect = pagerRoot.querySelector('[data-test="logs-pager-page-size"]') as HTMLSelectElement
    expect(Array.from(sizeSelect.options).map((o) => o.value)).toEqual(['10', '20', '50'])
    sizeSelect.value = '50'
    sizeSelect.dispatchEvent(new Event('change')); await nextTick()
    expect(sizeEvents).toEqual([50])

    total.value = 120; page.value = 1; await nextTick()
    expect(pagerRoot.querySelector('[data-test="logs-pager-total"]')?.textContent).toBe('共 120 条')
    expect(pagerRoot.querySelector('[data-test="logs-pager-page"]')?.textContent).toBe('第 1 / 3 页')
    const jumpInput = pagerRoot.querySelector('[data-test="logs-pager-jump-input"]') as HTMLInputElement
    const jumpBtn = pagerRoot.querySelector('[data-test="logs-pager-jump-btn"]') as HTMLButtonElement
    jumpInput.value = 'abc'
    jumpInput.dispatchEvent(new Event('input')); await nextTick()
    jumpBtn.click(); await nextTick()
    expect(pageEvents).toEqual([])
    jumpInput.value = '99'
    jumpInput.dispatchEvent(new Event('input')); await nextTick()
    jumpInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await nextTick()
    expect(pageEvents).toEqual([3])
    expect(jumpInput.value).toBe('')
    jumpInput.value = '0'
    jumpInput.dispatchEvent(new Event('input')); await nextTick()
    jumpBtn.click(); await nextTick()
    expect(pageEvents).toEqual([3, 1])

    const sizeLabelRoot = mount(() => h(LkPagination, { page: 1, pageSize: 25, total: 10, showPageSize: true }))
    expect(sizeLabelRoot.querySelector('.lk-pagination__page-size')?.textContent).toBe('每页 25 条')

    // Minor-1: SSR renders selected attribute on active page-size option
    const ssrPagerHtml = await renderToString(createSSRApp(defineComponent({
      render: () => h(LkPagination, { page: 1, pageSize: 20, total: 100, showPageSize: true, pageSizeOptions: [10, 20, 50] }),
    })))
    expect(ssrPagerHtml).toContain('<option value="20" selected>20 条/页</option>')
    expect(ssrPagerHtml).toContain('<option value="10">10 条/页</option>')

    // Minor-2: unknown-total single page disables jump; unsafe integer input is ignored
    const singleUnknownRoot = mount(() => h(LkPagination, { page: 1, pageSize: 20, hasNext: false, showJump: true, testIdPrefix: 'u1' }))
    expect((singleUnknownRoot.querySelector('[data-test="u1-jump-input"]') as HTMLInputElement).disabled).toBe(true)
    expect((singleUnknownRoot.querySelector('[data-test="u1-jump-btn"]') as HTMLButtonElement).disabled).toBe(true)

    const unsafeEvents: number[] = []
    const unsafeRoot = mount(() => h(LkPagination, {
      page: 1, pageSize: 20, hasNext: true, showJump: true, testIdPrefix: 'u2',
      'onUpdate:page': (p: number) => unsafeEvents.push(p),
    }))
    const unsafeInput = unsafeRoot.querySelector('[data-test="u2-jump-input"]') as HTMLInputElement
    const unsafeBtn = unsafeRoot.querySelector('[data-test="u2-jump-btn"]') as HTMLButtonElement
    unsafeInput.value = '99999999999999999999'
    unsafeInput.dispatchEvent(new Event('input')); await nextTick()
    unsafeBtn.click(); await nextTick()
    expect(unsafeEvents).toEqual([])
  })

  it('supports v0.5.3 enhancements on LkPagination, LkTableSortButton, LkSegmented, and LkInput', async () => {
    // LkPagination: totalPages without total, jumpOnBlur, #summary slot, IME Enter guard
    const page = ref(2)
    const totalPages = ref(4)
    const jumpOnBlur = ref(true)
    const pageEvents: number[] = []
    const pagerRoot = mount(() => h(LkPagination, {
      page: page.value,
      pageSize: 20,
      totalPages: totalPages.value,
      showJump: true,
      jumpOnBlur: jumpOnBlur.value,
      testIdPrefix: 'tp',
      'onUpdate:page': (p: number) => { pageEvents.push(p); page.value = p },
    }))
    expect(pagerRoot.querySelector('[data-test="tp-total"]')).toBeNull()
    expect(pagerRoot.querySelector('[data-test="tp-page"]')?.textContent).toBe('第 2 / 4 页')
    const nextBtn = pagerRoot.querySelector('[data-test="tp-next"]') as HTMLButtonElement
    expect(nextBtn.disabled).toBe(false)

    const jumpInput = pagerRoot.querySelector('[data-test="tp-jump-input"]') as HTMLInputElement
    jumpInput.value = '99'
    jumpInput.dispatchEvent(new Event('input')); await nextTick()
    jumpInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }))
    jumpInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true }))
    await nextTick()
    expect(pageEvents).toEqual([])

    jumpInput.dispatchEvent(new Event('blur')); await nextTick()
    expect(pageEvents).toEqual([4])
    expect(nextBtn.disabled).toBe(true)

    jumpOnBlur.value = false; await nextTick()
    jumpInput.value = '1'
    jumpInput.dispatchEvent(new Event('input')); await nextTick()
    jumpInput.dispatchEvent(new Event('blur')); await nextTick()
    expect(pageEvents).toEqual([4])

    totalPages.value = 0; page.value = 3; await nextTick()
    expect(pagerRoot.querySelector('[data-test="tp-page"]')?.textContent).toBe('第 1 / 1 页')
    expect((pagerRoot.querySelector('[data-test="tp-next"]') as HTMLButtonElement).disabled).toBe(true)
    expect((pagerRoot.querySelector('[data-test="tp-jump-btn"]') as HTMLButtonElement).disabled).toBe(true)

    // B1 regression: fractional totalPages in (0, 1) clamps to 1 (never 0 / 0)
    totalPages.value = 0.5; page.value = 2; await nextTick()
    expect(pagerRoot.querySelector('[data-test="tp-page"]')?.textContent).toBe('第 1 / 1 页')
    expect((pagerRoot.querySelector('[data-test="tp-prev"]') as HTMLButtonElement).disabled).toBe(true)
    expect((pagerRoot.querySelector('[data-test="tp-next"]') as HTMLButtonElement).disabled).toBe(true)
    expect((pagerRoot.querySelector('[data-test="tp-jump-btn"]') as HTMLButtonElement).disabled).toBe(true)

    let fracSummaryPayload: unknown = null
    const fracSummaryRoot = mount(() => h(LkPagination, {
      page: 2, pageSize: 20, totalPages: 0.5,
    }, {
      summary: (slotProps: { page: number; totalPages: number | undefined; pageSize: number; total: number | undefined }) => {
        fracSummaryPayload = slotProps
        return h('span', { class: 'frac-summary' }, `${slotProps.page}/${slotProps.totalPages}`)
      },
    }))
    expect(fracSummaryRoot.querySelector('.frac-summary')?.textContent).toBe('1/1')
    expect(fracSummaryPayload).toEqual({ page: 1, totalPages: 1, pageSize: 20, total: undefined })

    // B1 regression: total takes precedence over totalPages when both are provided
    let bothSummaryPayload: unknown = null
    const bothRoot = mount(() => h(LkPagination, {
      page: 2, pageSize: 15, total: 50, totalPages: 99, testIdPrefix: 'both',
    }, {
      summary: (slotProps: { page: number; totalPages: number | undefined; pageSize: number; total: number | undefined }) => {
        bothSummaryPayload = slotProps
        return h('span', { class: 'both-summary' }, `共 ${slotProps.total} 条 第 ${slotProps.page} / ${slotProps.totalPages} 页`)
      },
    }))
    expect(bothRoot.querySelector('.both-summary')?.textContent).toBe('共 50 条 第 2 / 4 页')
    expect(bothSummaryPayload).toEqual({ page: 2, totalPages: 4, pageSize: 15, total: 50 })

    const bothDefaultRoot = mount(() => h(LkPagination, {
      page: 2, pageSize: 15, total: 50, totalPages: 99, testIdPrefix: 'bothd',
    }))
    expect(bothDefaultRoot.querySelector('[data-test="bothd-total"]')?.textContent).toBe('共 50 条')
    expect(bothDefaultRoot.querySelector('[data-test="bothd-page"]')?.textContent).toBe('第 2 / 4 页')

    let summaryPayload: unknown = null
    const summaryRoot = mount(() => h(LkPagination, {
      page: 2, pageSize: 15, total: 50,
    }, {
      summary: (slotProps: { page: number; totalPages: number | undefined; pageSize: number; total: number | undefined }) => {
        summaryPayload = slotProps
        return h('span', { class: 'custom-summary' }, `Page ${slotProps.page} of ${slotProps.totalPages} (${slotProps.total})`)
      },
    }))
    expect(summaryRoot.querySelector('.custom-summary')?.textContent).toBe('Page 2 of 4 (50)')
    expect(summaryRoot.querySelector('.lk-pagination__info')?.textContent).toBe('Page 2 of 4 (50)')
    expect(summaryPayload).toEqual({ page: 2, totalPages: 4, pageSize: 15, total: 50 })

    // LkTableSortButton: iconPosition ('end' | 'start' | 'auto') and block
    const sortRoot = mount(() => h('div', [
      h(LkTableSortButton, { label: 'End', direction: null, align: 'right' }),
      h(LkTableSortButton, { label: 'Start', direction: 'desc', align: 'left', iconPosition: 'start' }),
      h(LkTableSortButton, { label: 'AutoRight', direction: 'asc', align: 'right', iconPosition: 'auto', block: true }),
      h(LkTableSortButton, { label: 'AutoLeft', direction: null, align: 'left', iconPosition: 'auto' }),
      h(LkTableSortButton, { label: 'AutoCenter', direction: null, align: 'center', iconPosition: 'auto' }),
    ]))
    const sortBtns = Array.from(sortRoot.querySelectorAll('button')) as HTMLButtonElement[]
    const isIconFirst = (btn: HTMLButtonElement) => btn.firstChild?.nodeName.toLowerCase() === 'svg'
    expect(isIconFirst(sortBtns[0]!)).toBe(false)
    expect(isIconFirst(sortBtns[1]!)).toBe(true)
    expect(isIconFirst(sortBtns[2]!)).toBe(true)
    expect(sortBtns[2]!.className).toContain('lk-sort-btn--block')
    expect(isIconFirst(sortBtns[3]!)).toBe(false)
    expect(isIconFirst(sortBtns[4]!)).toBe(false)

    // LkSegmented: size='lg' and option tone='danger' in default & plain modes
    const segRoot = mount(() => h('div', [
      h(LkSegmented, {
        modelValue: 'err',
        size: 'lg',
        options: [
          { value: 'all', label: 'All' },
          { value: 'err', label: 'Errors', tone: 'danger' },
        ],
      }),
      h(LkSegmented, {
        modelValue: 'err',
        plain: true,
        options: [
          { value: 'all', label: 'All' },
          { value: 'err', label: 'Errors', tone: 'danger' },
        ],
      }),
    ]))
    const segWraps = segRoot.querySelectorAll('.lk-segmented')
    expect(segWraps[0]?.className).toContain('lk-segmented--lg')
    expect(segWraps[0]?.querySelectorAll('.lk-segmented__item')[1]?.className).toContain('lk-segmented__item--danger')
    expect(segWraps[1]?.className).toContain('lk-segmented--plain')
    expect(segWraps[1]?.querySelectorAll('.lk-segmented__item')[1]?.className).toContain('lk-segmented__item--danger')

    // LkInput: disablePasswordManagers 3-way behavior (undefined compat / false opt-out / true helper)
    const ac = ref('off')
    const pm = ref<boolean | undefined>(undefined)
    const inputRoot = mount(() => h(LkInput, {
      modelValue: '',
      autocomplete: ac.value,
      disablePasswordManagers: pm.value,
    }))
    const input = inputRoot.querySelector('input')!
    expect(input.getAttribute('data-1p-ignore')).toBe('true')
    expect(input.getAttribute('data-lpignore')).toBe('true')
    expect(input.getAttribute('data-bwignore')).toBe('true')
    expect(input.getAttribute('data-form-type')).toBe('other')

    ac.value = 'email'; await nextTick()
    for (const attr of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
      expect(input.hasAttribute(attr)).toBe(false)
    }

    ac.value = 'off'; pm.value = false; await nextTick()
    for (const attr of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
      expect(input.hasAttribute(attr)).toBe(false)
    }

    pm.value = true; await nextTick()
    expect(input.getAttribute('data-1p-ignore')).toBe('')
    expect(input.getAttribute('data-lpignore')).toBe('true')
    expect(input.getAttribute('data-bwignore')).toBe('')
    expect(input.getAttribute('data-form-type')).toBe('other')

    for (const nonCred of ['', 'OFF']) {
      ac.value = nonCred; await nextTick()
      expect(input.hasAttribute('data-1p-ignore')).toBe(true)
    }
    for (const cred of ['current-password', 'email', 'username']) {
      ac.value = cred; await nextTick()
      for (const attr of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
        expect(input.hasAttribute(attr)).toBe(false)
      }
    }
  })
})
