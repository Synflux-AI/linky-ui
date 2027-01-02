import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import type { AppSwitcherCatalog, AppSwitcherItem } from '../src/core/appSwitcher.js'

const { createApp, createSSRApp, h, nextTick } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const { LkAppSwitcher } = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
function mount(render: () => ReturnType<typeof h>) {
  const root = mountEl()
  const app = createApp({ render })
  app.mount(root)
  const unmount = () => app.unmount()
  unmounts.push(unmount)
  return { root, unmount }
}

const catalog: AppSwitcherCatalog = {
  groups: [
    { id: 'workspace', title: 'Workspace' },
    { id: 'ops', title: 'Operations' },
  ],
  items: [
    {
      id: 'mail',
      name: 'Mail',
      url: 'https://mail.example.com',
      host: 'mail.example.com',
      groupId: 'workspace',
      icon: {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        elements: [{ tag: 'circle', attrs: { cx: 12, cy: 12, r: 8 } }],
      },
    },
    {
      id: 'brand',
      name: 'Brand App',
      url: 'https://brand.example.com',
      host: 'brand.example.com',
      groupId: 'workspace',
      icon: {
        viewBox: '0 0 24 24',
        elements: [
          { tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20, rx: 5, fill: '#2563eb' } },
          { tag: 'circle', attrs: { cx: 12, cy: 12, r: 4, fill: '#ffffff' } },
        ],
      },
    },
    {
      id: 'ops',
      name: 'Ops Console',
      url: 'https://ops.example.com',
      host: 'ops.example.com',
      groupId: 'ops',
      openInNewTab: true,
    },
  ],
  portalUrl: 'https://portal.example.com',
  portalLabel: 'Portal Home',
}

afterEach(() => cleanupDom(unmounts))

describe('LkAppSwitcher', () => {
  it('splits host and trigger attrs, renders SSR cleanly, filters, emits events, and supports slots', async () => {
    const ssrHtml = await renderToString(createSSRApp({
      render: () => h(LkAppSwitcher, { catalog, label: 'Switch Apps' }),
    }))
    expect(ssrHtml).toContain('lk-app-switcher-host')
    expect(ssrHtml).toContain('Switch Apps')

    const selected: string[] = []
    const openStates: boolean[] = []
    const { root } = mount(() => h(LkAppSwitcher, {
      catalog,
      currentUrl: 'https://mail.example.com/',
      class: 'custom-host',
      style: { marginLeft: '4px' },
      id: 'app-switch-btn',
      'data-testid': 'app-switch',
      onSelect: (item) => selected.push(item.id),
      'onOpen-change': (state) => openStates.push(state),
    }, {
      icon: ({ item }: { item: AppSwitcherItem }) => h('span', { class: 'custom-icon' }, item.id),
    }))

    const host = root.querySelector('.lk-app-switcher-host') as HTMLElement
    const trigger = root.querySelector('button.lk-app-switcher__trigger') as HTMLButtonElement
    expect(host.className).toContain('custom-host')
    expect(host.style.marginLeft).toBe('4px')
    expect(trigger.id).toBe('app-switch-btn')
    expect(trigger.getAttribute('data-testid')).toBe('app-switch')

    trigger.click()
    await nextTick()
    expect(openStates).toEqual([true])

    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    expect(panel).not.toBeNull()
    expect(panel.querySelectorAll('.custom-icon')).toHaveLength(3)
    expect(panel.querySelector('.lk-app-switcher__item--current')?.getAttribute('data-app-id')).toBe('mail')
    expect(panel.querySelector('.lk-app-switcher__footer-link')?.getAttribute('href')).toBe('https://portal.example.com/')

    const input = panel.querySelector('.lk-app-switcher__search-input') as HTMLInputElement
    input.value = 'ops'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(1)

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await nextTick()
    expect(panel.querySelector('.lk-app-switcher__item--active')?.getAttribute('data-app-id')).toBe('ops')

    // Click current item after clearing search.
    const clearBtn = panel.querySelector('.lk-app-switcher__search-clear') as HTMLButtonElement
    clearBtn.click()
    await nextTick()
    ;(panel.querySelector('.lk-app-switcher__item--current') as HTMLAnchorElement).click()
    await nextTick()
    expect(selected).toEqual(['mail'])
    expect(openStates).toEqual([true, false])
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()
  })

  it('supports custom #trigger slot, lazy loadCatalog retry, Escape isolation, and outside click', async () => {
    let calls = 0
    const { root } = mount(() => h(LkAppSwitcher, {
      loadCatalog: async () => {
        calls += 1
        if (calls === 1) throw new Error('network error')
        return catalog
      },
    }, {
      trigger: ({ open, toggle }: { open: boolean; toggle: () => void }) => h('button', {
        type: 'button',
        class: 'custom-trigger',
        'data-open': String(open),
        onClick: toggle,
      }, 'Apps'),
    }))

    const customTrigger = root.querySelector('.custom-trigger') as HTMLButtonElement
    customTrigger.click()
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()

    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    expect(panel.querySelector('[role="alert"]')).not.toBeNull()
    ;(panel.querySelector('[role="alert"] button') as HTMLButtonElement).click()
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(3)

    const items = Array.from(panel.querySelectorAll('.lk-app-switcher__item')) as HTMLAnchorElement[]
    const mailIconWrap = items[0]?.querySelector('.lk-app-switcher__item-icon') as HTMLElement
    const brandIconWrap = items[1]?.querySelector('.lk-app-switcher__item-icon') as HTMLElement
    const fallbackIconWrap = items[2]?.querySelector('.lk-app-switcher__item-icon') as HTMLElement
    expect(mailIconWrap.classList.contains('lk-app-switcher__item-icon--bare')).toBe(false)
    expect(mailIconWrap.querySelector('svg')?.getAttribute('width')).toBe('18')
    expect(brandIconWrap.classList.contains('lk-app-switcher__item-icon--bare')).toBe(true)
    expect(brandIconWrap.querySelector('svg')?.getAttribute('width')).toBe('26')
    expect(brandIconWrap.querySelector('svg')?.getAttribute('height')).toBe('26')
    expect(fallbackIconWrap.classList.contains('lk-app-switcher__item-icon--bare')).toBe(false)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    customTrigger.click()
    await nextTick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()
  })

  it('supports searchable:false focus/Enter, scrim pointerdown guard, and style-free #trigger SSR', async () => {
    const ssrTrigger = await renderToString(createSSRApp({
      render: () => h(LkAppSwitcher, { catalog }, {
        trigger: () => h('button', { type: 'button' }, 'Apps'),
      }),
    }))
    expect(ssrTrigger).toContain('lk-app-switcher__trigger-wrap')
    expect(ssrTrigger).not.toContain('style=')

    const selected: string[] = []
    const { root } = mount(() => h(LkAppSwitcher, {
      catalog,
      searchable: false,
      currentAppId: 'mail',
      onSelect: (item: AppSwitcherItem) => selected.push(item.id),
    }))

    const trigger = root.querySelector('button.lk-app-switcher__trigger') as HTMLButtonElement
    trigger.click()
    await nextTick()

    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    const scrim = document.body.querySelector('.lk-app-switcher__scrim') as HTMLElement
    const links = Array.from(panel.querySelectorAll('.lk-app-switcher__item')) as HTMLAnchorElement[]

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.activeElement).toBe(links[0]!)

    // Scrim pointerdown keeps panel open; click closes it.
    scrim.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.lk-app-switcher__panel')).not.toBeNull()

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    expect(selected).toEqual(['mail'])
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    trigger.click()
    await nextTick()
    const scrim2 = document.body.querySelector('.lk-app-switcher__scrim') as HTMLElement
    scrim2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.lk-app-switcher__panel')).not.toBeNull()
    scrim2.click()
    await nextTick()
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()
  })
})
