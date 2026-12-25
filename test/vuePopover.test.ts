import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { getOverlayStackDepth, pushOverlay } from '../src/core/overlayStack.js'

const { createApp, createSSRApp, defineComponent, h, nextTick, ref } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const { LkButton, LkDialog, LkDrawer, LkRowActionsMenu, LkSelect } = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
function mount(render: () => ReturnType<typeof h>) {
  const root = mountEl()
  const app = createApp({ render })
  app.mount(root)
  const unmount = () => app.unmount()
  unmounts.push(unmount)
  return { root, unmount }
}
const dispatchKey = (t: EventTarget, key: string, extra: KeyboardEventInit = {}) =>
  t.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }))
const dispatchPointerDown = (t: EventTarget) =>
  t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
const mockRect = (el: Element, r: { top: number; left: number; width: number; height: number }) => {
  el.getBoundingClientRect = () => ({ ...r, bottom: r.top + r.height, right: r.left + r.width, x: r.left, y: r.top, toJSON: () => ({}) })
}

const selectOptions = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
  { value: 'd', label: 'Delta', disabled: true },
]
const menuItems = [
  { key: 'edit', label: 'Edit', dividerBefore: true },
  { key: 'dup', label: 'Duplicate', disabled: true },
  { key: 'del', label: 'Delete', danger: true, dividerBefore: true },
]

afterEach(() => cleanupDom(unmounts))

describe('LkSelect', () => {
  it('handles open, select, ARIA state, attrs forwarding, disabled skipping, and check icon', async () => {
    const val = ref<string | null>(null)
    const changes: string[] = []
    const { root } = mount(() => h(LkSelect, {
      modelValue: val.value, options: selectOptions, placeholder: 'Pick one', size: 'sm',
      class: 'custom-select', style: { marginTop: '4px' },
      id: 'select-field', 'aria-label': 'Choose item', 'data-testid': 'my-select',
      'onUpdate:modelValue': (v: string) => { val.value = v },
      onChange: (v: string) => changes.push(v),
    }))
    const host = root.querySelector('.lk-select-host') as HTMLSpanElement
    const trigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
    expect(host.className).toContain('custom-select')
    expect(host.style.marginTop).toBe('4px')
    expect(trigger.className).toContain('lk-select--sm')
    expect(trigger.className).not.toContain('custom-select')
    expect(trigger.id).toBe('select-field')
    expect(trigger.getAttribute('aria-label')).toBe('Choose item')
    expect(trigger.getAttribute('data-testid')).toBe('my-select')
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-controls')).toBeNull()
    expect(trigger.querySelector('.lk-select__placeholder')?.textContent).toBe('Pick one')
    expect(trigger.querySelector('.lk-select__caret svg')).not.toBeNull()

    trigger.click(); await nextTick()
    const panel = document.body.querySelector('[role="listbox"]') as HTMLElement
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
    const opts = Array.from(panel.querySelectorAll('[role="option"]')) as HTMLElement[]
    expect(opts.length).toBe(4)
    expect(opts[1]?.getAttribute('aria-disabled')).toBe('true')

    opts[1]!.click(); await nextTick()
    expect(val.value).toBeNull()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

    opts[2]!.click(); await nextTick()
    expect([val.value, changes, trigger.querySelector('.lk-select__label')?.textContent]).toEqual(['c', ['c'], 'Gamma'])
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)

    trigger.click(); await nextTick()
    const opts2 = Array.from(document.body.querySelectorAll('[role="option"]')) as HTMLElement[]
    expect(opts2[2]?.getAttribute('aria-selected')).toBe('true')
    expect(opts2[2]?.className).toContain('lk-option--selected')
    expect(opts2[2]?.querySelector('svg')).not.toBeNull()
    opts2[2]!.click(); await nextTick()
    expect(changes).toEqual(['c'])
  })

  it('supports keyboard navigation skipping disabled options, Enter/Space, and Tab close', async () => {
    const val = ref<string | null>(null)
    const { root } = mount(() => h(LkSelect, {
      modelValue: val.value, options: selectOptions, 'onUpdate:modelValue': (v: string) => { val.value = v },
    }))
    const trigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
    trigger.focus()
    const optId = () => trigger.getAttribute('aria-activedescendant')

    dispatchKey(trigger, 'ArrowDown'); await nextTick(); expect(optId()?.endsWith('-opt-0')).toBe(true)
    dispatchKey(trigger, 'ArrowDown'); await nextTick(); expect(optId()?.endsWith('-opt-2')).toBe(true)
    dispatchKey(trigger, 'ArrowDown'); await nextTick(); expect(optId()?.endsWith('-opt-0')).toBe(true)
    dispatchKey(trigger, 'ArrowUp'); await nextTick(); expect(optId()?.endsWith('-opt-2')).toBe(true)
    dispatchKey(trigger, 'Home'); await nextTick(); expect(optId()?.endsWith('-opt-0')).toBe(true)
    dispatchKey(trigger, 'End'); await nextTick(); expect(optId()?.endsWith('-opt-2')).toBe(true)
    dispatchKey(trigger, 'Enter'); await nextTick()
    expect(val.value).toBe('c')
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)

    dispatchKey(trigger, ' '); await nextTick()
    const listbox = document.body.querySelector('[role="listbox"]') as HTMLElement
    expect(listbox).not.toBeNull()
    listbox.focus()
    dispatchKey(listbox, 'Tab'); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('positions on initial open, ignores internal scroll, and flips with natural height', async () => {
    const origW = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    const origH = Object.getOwnPropertyDescriptor(window, 'innerHeight')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 })
    try {
      const { root } = mount(() => h('div', [
        h(LkSelect, { modelValue: 'a', options: selectOptions }),
        h(LkRowActionsMenu, { items: menuItems }),
      ]))
      const trigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
      const menuTrigger = root.querySelector('button[aria-haspopup="menu"]') as HTMLButtonElement
      let anchorTop = 100
      let rectCalls = 0
      trigger.getBoundingClientRect = () => {
        rectCalls += 1
        return { top: anchorTop, left: 120, width: 180, height: 32, bottom: anchorTop + 32, right: 300, x: 120, y: anchorTop, toJSON: () => ({}) }
      }
      mockRect(menuTrigger, { top: 100, left: 120, width: 180, height: 32 })

      trigger.click(); await nextTick()
      let panel = document.body.querySelector('[role="listbox"]') as HTMLElement
      expect([panel.style.top, panel.style.left, panel.style.minWidth, panel.style.maxHeight]).toEqual(['138px', '120px', '180px', '254px'])
      dispatchKey(panel, 'Escape'); await nextTick()

      dispatchKey(trigger, 'ArrowDown'); await nextTick()
      panel = document.body.querySelector('[role="listbox"]') as HTMLElement
      expect([panel.style.top, panel.style.left, panel.style.minWidth, panel.style.maxHeight]).toEqual(['138px', '120px', '180px', '254px'])

      const callsAfterOpen = rectCalls
      panel.dispatchEvent(new Event('scroll', { bubbles: false }))
      panel.querySelector('[role="option"]')!.dispatchEvent(new Event('scroll', { bubbles: false }))
      await nextTick()
      expect(rectCalls).toBe(callsAfterOpen)

      mockRect(panel, { top: 0, left: 0, width: 120, height: 120 })
      for (const [k, v] of [['offsetHeight', 120], ['clientHeight', 118], ['scrollHeight', 240]] as const) {
        Object.defineProperty(panel, k, { configurable: true, value: v })
      }
      anchorTop = 340
      document.dispatchEvent(new Event('scroll', { bubbles: false })); await nextTick()
      expect([panel.style.top, panel.style.maxHeight]).toEqual(['92px', '326px'])

      menuTrigger.click(); await nextTick()
      const menuPanel = document.body.querySelector('[role="menu"]') as HTMLElement
      expect([menuPanel.style.top, menuPanel.style.left, menuPanel.style.maxHeight]).toEqual(['138px', '300px', '254px'])
    } finally {
      if (origW) Object.defineProperty(window, 'innerWidth', origW)
      if (origH) Object.defineProperty(window, 'innerHeight', origH)
    }
  })

  it('clamps activeIndex and clears stale aria-activedescendant on in-place options mutation', async () => {
    const opts = ref([{ value: 'a', label: 'A', disabled: false }, { value: 'b', label: 'B', disabled: false }, { value: 'c', label: 'C', disabled: false }])
    const { root } = mount(() => h(LkSelect, { modelValue: null, options: opts.value }))
    const trigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
    trigger.focus()
    dispatchKey(trigger, 'ArrowDown'); await nextTick()
    dispatchKey(trigger, 'End'); await nextTick()
    expect(trigger.getAttribute('aria-activedescendant')?.endsWith('-opt-2')).toBe(true)

    opts.value.pop(); await nextTick()
    expect(trigger.getAttribute('aria-activedescendant')?.endsWith('-opt-0')).toBe(true)

    opts.value[0]!.disabled = true; await nextTick()
    expect(trigger.getAttribute('aria-activedescendant')?.endsWith('-opt-1')).toBe(true)

    opts.value[1]!.disabled = true; await nextTick()
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull()
  })

  it('supports block prop and splits class/style onto single-root host wrapper', async () => {
    const { root } = mount(() => h(LkSelect, {
      modelValue: 'a', options: selectOptions, block: true,
      class: 'field-select', style: { marginBottom: '8px' },
      id: 'org-select', 'aria-label': 'Organization',
    }))
    const host = root.firstElementChild as HTMLElement
    const trigger = host.querySelector('button[role="combobox"]') as HTMLButtonElement
    expect(host.tagName).toBe('SPAN')
    expect(host.className).toContain('lk-select-host')
    expect(host.className).toContain('lk-select-host--block')
    expect(host.className).toContain('field-select')
    expect(host.style.marginBottom).toBe('8px')
    expect(trigger.className).not.toContain('lk-select-host--block')
    expect(trigger.className).not.toContain('field-select')
    expect(trigger.id).toBe('org-select')
    expect(trigger.getAttribute('aria-label')).toBe('Organization')
    expect(trigger.style.marginBottom).toBe('')
  })
})

describe('LkRowActionsMenu', () => {
  it('renders default trigger, dividers (skipping index 0), danger item, disabled guard, and select emit', async () => {
    const selected: string[] = []
    const { root } = mount(() => h(LkRowActionsMenu, {
      items: menuItems, label: 'Row actions', id: 'row-menu-btn',
      class: 'menu-host-cls', style: { marginLeft: '6px' }, 'data-testid': 'row-menu',
      onSelect: (k: string) => selected.push(k),
    }))
    const host = root.firstElementChild as HTMLElement
    const trigger = root.querySelector('button') as HTMLButtonElement
    expect(host.tagName).toBe('SPAN')
    expect(host.className).toContain('lk-row-actions-host')
    expect(host.className).toContain('menu-host-cls')
    expect(host.style.marginLeft).toBe('6px')
    expect(trigger.className).not.toContain('menu-host-cls')
    expect(trigger.id).toBe('row-menu-btn')
    expect(trigger.className).toContain('lk-btn--icon')
    expect(trigger.className).toContain('lk-btn--ghost')
    expect(trigger.className).toContain('lk-btn--sm')
    expect(trigger.getAttribute('aria-label')).toBe('Row actions')
    expect(trigger.getAttribute('data-testid')).toBe('row-menu')
    expect(trigger.querySelector('svg')).not.toBeNull()

    trigger.click(); await nextTick()
    const panel = document.body.querySelector('[role="menu"]') as HTMLElement
    expect(panel.querySelectorAll('[role="separator"].lk-menu__divider').length).toBe(1)
    const items = Array.from(panel.querySelectorAll('[role="menuitem"]')) as HTMLButtonElement[]
    expect(items.length).toBe(3)
    expect(items[2]?.className).toContain('lk-menu__item--danger')
    expect(items[2]?.className).not.toContain('lk-menu__item--active')

    items[1]!.click(); await nextTick()
    expect(selected).toEqual([])
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull()

    items[2]!.click(); await nextTick()
    expect(selected).toEqual(['del'])
    expect(document.body.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('supports keyboard nav and custom #trigger scoped slot', async () => {
    const selected: string[] = []
    const { root } = mount(() => h(LkRowActionsMenu, {
      items: menuItems, class: 'custom-wrap', style: { marginRight: '4px' },
      'data-trigger': 'yes', onSelect: (k: string) => selected.push(k),
    }, {
      trigger: ({ open, toggle, disabled }: { open: boolean; toggle: () => void; disabled: boolean }) =>
        h(LkButton, { size: 'sm', disabled, 'data-open': String(open), onClick: toggle }, () => 'Actions'),
    }))
    const host = root.firstElementChild as HTMLElement
    const triggerWrap = host.querySelector('[data-trigger="yes"]') as HTMLElement
    const btn = root.querySelector('.custom-wrap button') as HTMLButtonElement
    expect(host.className).toContain('lk-row-actions-host')
    expect(host.className).toContain('custom-wrap')
    expect(host.style.marginRight).toBe('4px')
    expect(triggerWrap.className).not.toContain('custom-wrap')
    expect(btn.getAttribute('data-open')).toBe('false')
    btn.focus()

    dispatchKey(btn, 'ArrowDown'); await nextTick()
    expect(btn.getAttribute('data-open')).toBe('true')
    const items = () => Array.from(document.body.querySelectorAll('[role="menuitem"]')) as HTMLButtonElement[]
    expect(document.activeElement).toBe(items()[0]!)
    dispatchKey(items()[0]!, 'ArrowDown'); await nextTick(); expect(document.activeElement).toBe(items()[2]!)
    dispatchKey(items()[2]!, 'Home'); await nextTick(); expect(document.activeElement).toBe(items()[0]!)
    dispatchKey(items()[0]!, 'End'); await nextTick(); expect(document.activeElement).toBe(items()[2]!)
    dispatchKey(items()[2]!, 'ArrowUp'); await nextTick(); expect(document.activeElement).toBe(items()[0]!)
    dispatchKey(items()[0]!, 'Enter'); await nextTick()
    expect(selected).toEqual(['edit'])
    expect(document.activeElement).toBe(btn)

    dispatchKey(btn, ' '); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull()
    dispatchKey(items()[0]!, 'Tab'); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()
  })

  it('recovers focus to menu panel on in-place items mutation while open', async () => {
    const items = ref([{ key: 'a', label: 'A', disabled: false }, { key: 'b', label: 'B', disabled: false }, { key: 'c', label: 'C', disabled: false }])
    const { root } = mount(() => h(LkRowActionsMenu, { items: items.value }))
    const trigger = root.querySelector('button') as HTMLButtonElement
    trigger.focus()
    dispatchKey(trigger, 'ArrowDown'); await nextTick()
    const menu = () => document.body.querySelector('[role="menu"]') as HTMLElement
    const btns = () => Array.from(menu().querySelectorAll('[role="menuitem"]')) as HTMLButtonElement[]
    dispatchKey(btns()[0]!, 'End'); await nextTick()
    expect(document.activeElement).toBe(btns()[2]!)

    items.value.pop(); await nextTick()
    expect(document.activeElement).toBe(menu())
    expect(menu().querySelector('.lk-menu__item--active')).toBeNull()
    dispatchKey(menu(), 'ArrowDown'); await nextTick()
    expect(document.activeElement).toBe(btns()[0]!)

    dispatchKey(btns()[0]!, 'ArrowDown'); await nextTick()
    items.value[1]!.disabled = true; await nextTick()
    expect(document.activeElement).toBe(menu())
    expect(menu().querySelector('.lk-menu__item--active')).toBeNull()
    dispatchKey(menu(), 'ArrowDown'); await nextTick()
    expect(document.activeElement).toBe(btns()[0]!)
  })
})

describe('Popover isolation, lifecycle, cleanup, and SSR', () => {
  it('isolates Escape inside LkDialog and LkDrawer and keeps enclosing overlay open', async () => {
    const dialogOpen = ref(true)
    const drawerOpen = ref(false)
    mount(() => h('div', [
      h(LkDialog, { open: dialogOpen.value, title: 'Dialog', 'onUpdate:open': (v: boolean) => { dialogOpen.value = v } },
        () => h(LkSelect, { modelValue: 'a', options: selectOptions })),
      h(LkDrawer, { open: drawerOpen.value, title: 'Drawer', 'onUpdate:open': (v: boolean) => { drawerOpen.value = v } },
        () => h(LkRowActionsMenu, { items: menuItems })),
    ]))
    await nextTick()

    const dialogBackdrop = document.body.querySelector('.lk-backdrop') as HTMLElement
    const selectTrigger = document.body.querySelector('button[role="combobox"]') as HTMLButtonElement
    selectTrigger.click(); await nextTick()
    const selectPanel = document.body.querySelector('[role="listbox"]') as HTMLElement
    expect(Number(selectPanel.style.zIndex)).toBeGreaterThan(Number(dialogBackdrop.style.zIndex || 0))

    dispatchKey(selectPanel, 'Escape', { isComposing: true })
    dispatchKey(selectPanel, 'Escape', { keyCode: 229 })
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    expect(dialogOpen.value).toBe(true)

    dispatchKey(selectPanel, 'Escape'); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    expect([dialogOpen.value, getOverlayStackDepth()]).toEqual([true, 1])
    expect(document.activeElement).toBe(selectTrigger)
    dispatchKey(document.body, 'Escape'); await nextTick()
    expect(dialogOpen.value).toBe(false)

    drawerOpen.value = true; await nextTick()
    const drawerPanel = document.body.querySelector('.lk-drawer') as HTMLElement
    const menuTrigger = drawerPanel.querySelector('button[aria-haspopup="menu"]') as HTMLButtonElement
    menuTrigger.click(); await nextTick()
    const menuPanel = document.body.querySelector('[role="menu"]') as HTMLElement
    expect(Number(menuPanel.style.zIndex)).toBeGreaterThan(Number(drawerPanel.style.zIndex || 0))

    dispatchKey(menuPanel, 'Escape'); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()
    expect([drawerOpen.value, getOverlayStackDepth()]).toEqual([true, 1])
    expect(document.activeElement).toBe(menuTrigger)
    dispatchKey(document.body, 'Escape'); await nextTick()
    expect(drawerOpen.value).toBe(false)
  })

  it('handles outside pointerdown, subscribeOverlayOpen auto-dismiss, reactive disabled, and unmount cleanup', async () => {
    const disabled = ref(false)
    const { root, unmount } = mount(() => h('div', [
      h(LkSelect, { modelValue: 'a', options: selectOptions, disabled: disabled.value }),
      h(LkRowActionsMenu, { items: menuItems, disabled: disabled.value }),
      h('button', { class: 'outside-btn' }, 'Outside'),
    ]))
    const selectTrigger = root.querySelector('button[role="combobox"]') as HTMLButtonElement
    const menuTrigger = root.querySelector('button[aria-haspopup="menu"]') as HTMLButtonElement
    const outside = root.querySelector('.outside-btn') as HTMLButtonElement

    selectTrigger.click(); await nextTick()
    dispatchPointerDown(document.body.querySelector('[role="listbox"]')!); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    dispatchPointerDown(outside); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()

    menuTrigger.click(); await nextTick()
    dispatchPointerDown(document.body.querySelector('[role="menu"]')!); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull()
    dispatchPointerDown(outside); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()

    selectTrigger.click(); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    menuTrigger.click(); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    const menuPanel = document.body.querySelector('[role="menu"]') as HTMLElement
    expect(menuPanel).not.toBeNull()
    dispatchKey(menuPanel, 'Escape'); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement).toBe(menuTrigger)

    selectTrigger.click(); await nextTick()
    pushOverlay('modal-test', 'dialog'); await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    menuTrigger.click(); await nextTick()
    pushOverlay('modal-test-2', 'dialog'); await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()

    selectTrigger.click(); await nextTick()
    disabled.value = true; await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    disabled.value = false; await nextTick()
    menuTrigger.click(); await nextTick()
    disabled.value = true; await nextTick()
    expect(document.body.querySelector('[role="menu"]')).toBeNull()

    disabled.value = false; await nextTick()
    menuTrigger.click(); await nextTick()
    unmount()
    expect(() => {
      dispatchKey(document.body, 'Escape')
      dispatchPointerDown(document.body)
      window.dispatchEvent(new Event('resize'))
      document.dispatchEvent(new Event('scroll'))
      pushOverlay('after-unmount', 'dialog')
    }).not.toThrow()
  })

  it('SSR-renders LkSelect and LkRowActionsMenu cleanly with renderToString', async () => {
    const App = defineComponent({
      render: () => h('div', [
        h(LkSelect, { modelValue: null, options: selectOptions, placeholder: 'Choose', block: true }),
        h(LkSelect, { modelValue: 'c', options: selectOptions }),
        h(LkRowActionsMenu, { items: menuItems, label: 'More' }),
        h(LkRowActionsMenu, { items: menuItems }, {
          trigger: ({ toggle }: { toggle: () => void }) => h('button', { type: 'button', onClick: toggle }, 'Custom'),
        }),
      ]),
    })
    const html = await renderToString(createSSRApp(App))
    for (const token of ['lk-select-host', 'lk-select-host--block', 'lk-select', 'lk-select__placeholder', 'Choose', 'Gamma', 'role="combobox"', 'lk-row-actions-host', 'aria-label="More"', 'Custom', '<svg']) {
      expect(html).toContain(token)
    }
  })
})
