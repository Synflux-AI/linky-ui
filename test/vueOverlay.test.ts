import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { getOverlayStackDepth } from '../src/core/overlayStack.js'

const { createApp, h, nextTick, ref } = await import('vue')
const { LkConfirmDialog, LkDialog, LkDrawer } = await import('../src/vue/index.js')

const unmounts: Array<() => void> = []
function mount(render: () => ReturnType<typeof h>) {
  const root = mountEl()
  const app = createApp({ render })
  app.mount(root)
  const unmount = () => app.unmount()
  unmounts.push(unmount)
  return { root, unmount }
}

function dispatchPointer(el: Element, type: string, x: number, y: number) {
  const ev = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
  el.dispatchEvent(ev)
}

function dispatchEsc() {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}

afterEach(() => cleanupDom(unmounts))

describe('LkDialog, LkConfirmDialog, and LkDrawer', () => {
  it('teleports LkDialog, locks scroll, restores focus on close, and respects backdrop guard', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const open = ref(false)
    mount(() => h(LkDialog, {
      open: open.value, title: 'Edit Item', width: '500px',
      'onUpdate:open': (v: boolean) => { open.value = v },
    }, {
      default: () => h('p', 'Dialog body'),
      footer: () => h('span', 'Footer'),
    }))
    expect(document.body.querySelector('.lk-dialog')).toBeNull()

    open.value = true; await nextTick()
    const backdrop = document.body.querySelector('.lk-backdrop')!
    const dialog = document.body.querySelector('.lk-dialog') as HTMLElement
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.style.width).toBe('500px')
    expect(dialog.querySelector('svg')).not.toBeNull()
    expect(document.body.style.overflow).toBe('hidden')

    // Drag beyond 10px threshold keeps dialog open
    dispatchPointer(backdrop, 'pointerdown', 10, 10)
    dispatchPointer(backdrop, 'click', 30, 30)
    await nextTick()
    expect(open.value).toBe(true)

    // Pointer starting inside panel keeps dialog open
    dispatchPointer(dialog, 'pointerdown', 20, 20)
    dispatchPointer(backdrop, 'click', 20, 20)
    await nextTick()
    expect(open.value).toBe(true)

    // Valid backdrop click closes dialog and restores scroll + focus
    dispatchPointer(backdrop, 'pointerdown', 10, 10)
    dispatchPointer(backdrop, 'click', 14, 12)
    await nextTick()
    expect(open.value).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes only the topmost stacked overlay on Escape and cleans up on unmount', async () => {
    const drawerOpen = ref(true)
    const dialogOpen = ref(true)
    const { unmount } = mount(() => h('div', [
      h(LkDrawer, {
        open: drawerOpen.value, title: 'Details', size: 'wide', mobileFullScreen: true,
        'onUpdate:open': (v: boolean) => { drawerOpen.value = v },
      }, () => 'Drawer body'),
      h(LkDialog, {
        open: dialogOpen.value, title: 'Confirm',
        'onUpdate:open': (v: boolean) => { dialogOpen.value = v },
      }, () => 'Nested dialog'),
    ]))
    await nextTick()
    const drawer = document.body.querySelector('.lk-drawer') as HTMLElement
    expect(drawer.className).toContain('lk-drawer--wide')
    expect(drawer.className).toContain('lk-drawer--mobile-full')
    expect(getOverlayStackDepth()).toBe(2)
    expect(document.body.style.overflow).toBe('hidden')

    dispatchEsc(); await nextTick()
    expect(dialogOpen.value).toBe(false)
    expect(drawerOpen.value).toBe(true)
    expect(getOverlayStackDepth()).toBe(1)
    expect(document.body.style.overflow).toBe('hidden')

    // Unmounting while drawer is still open must release scroll lock and stack
    unmount()
    expect(getOverlayStackDepth()).toBe(0)
    expect(document.body.style.overflow).toBe('')
  })

  it('handles LkConfirmDialog danger, loading, confirm, and cancel', async () => {
    const open = ref(true)
    const loading = ref(false)
    const events: string[] = []
    mount(() => h(LkConfirmDialog, {
      open: open.value, title: 'Delete record', message: 'Cannot be undone',
      danger: true, loading: loading.value,
      'onUpdate:open': (v: boolean) => { open.value = v },
      onConfirm: () => events.push('confirm'),
      onCancel: () => events.push('cancel'),
    }))
    await nextTick()
    const buttons = document.body.querySelectorAll('.lk-dialog__footer button')
    expect(buttons[0]?.textContent).toBe('取消')
    expect(buttons[1]?.textContent).toBe('确认')
    expect(buttons[1]?.className).toContain('lk-btn--danger')
    ;(buttons[1] as HTMLButtonElement).click()
    expect(events).toEqual(['confirm'])

    loading.value = true; await nextTick()
    expect(document.body.querySelector('.lk-overlay-close')).toBeNull()
    expect((buttons[0] as HTMLButtonElement).disabled).toBe(true)
    const confirmBackdrop = document.body.querySelector('.lk-backdrop')!
    dispatchPointer(confirmBackdrop, 'pointerdown', 10, 10)
    dispatchPointer(confirmBackdrop, 'click', 10, 10)
    dispatchEsc(); await nextTick()
    expect(open.value).toBe(true)

    loading.value = false; await nextTick()
    ;(buttons[0] as HTMLButtonElement).click(); await nextTick()
    expect(open.value).toBe(false)
    expect(events).toEqual(['confirm', 'cancel'])
  })

  it('supports inline rendering when teleportTo is false', async () => {
    const { root } = mount(() => h(LkDialog, { open: true, title: 'Inline', teleportTo: false }, () => 'Inside root'))
    await nextTick()
    expect(root.querySelector('.lk-dialog')).not.toBeNull()
  })

  it('ignores Escape during IME composition', async () => {
    const drawerOpen = ref(true)
    const dialogOpen = ref(true)
    mount(() => h('div', [
      h(LkDrawer, {
        open: drawerOpen.value, title: 'Drawer',
        'onUpdate:open': (v: boolean) => { drawerOpen.value = v },
      }, () => 'Drawer body'),
      h(LkDialog, {
        open: dialogOpen.value, title: 'Dialog',
        'onUpdate:open': (v: boolean) => { dialogOpen.value = v },
      }, () => 'Dialog body'),
    ]))
    await nextTick()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 229, bubbles: true, cancelable: true }))
    await nextTick()
    expect(dialogOpen.value).toBe(true)
    expect(drawerOpen.value).toBe(true)

    dispatchEsc(); await nextTick()
    expect(dialogOpen.value).toBe(false)
    expect(drawerOpen.value).toBe(true)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 229, bubbles: true, cancelable: true }))
    await nextTick()
    expect(drawerOpen.value).toBe(true)

    dispatchEsc(); await nextTick()
    expect(drawerOpen.value).toBe(false)
  })

  it('preserves consumer aria-labelledby when #header slot is used and keeps default title binding', async () => {
    const { root } = mount(() => h('div', [
      h(LkDialog, { open: true, title: 'Ignored', 'aria-labelledby': 'custom-id', teleportTo: false }, {
        header: () => h('h2', { id: 'custom-id' }, 'Custom dialog'),
        default: () => 'Body',
      }),
      h(LkDrawer, { open: true, 'aria-labelledby': 'custom-drawer-id', teleportTo: false }, {
        header: () => h('h2', { id: 'custom-drawer-id' }, 'Custom drawer'),
        default: () => 'Body',
      }),
      h(LkDialog, { open: true, title: 'Default Title', teleportTo: false }, () => 'Default body'),
    ]))
    await nextTick()

    const dialogs = root.querySelectorAll('.lk-dialog')
    const drawer = root.querySelector('.lk-drawer')!
    expect(dialogs[0]?.getAttribute('aria-labelledby')).toBe('custom-id')
    expect(drawer.getAttribute('aria-labelledby')).toBe('custom-drawer-id')
    const defaultTitle = dialogs[1]?.querySelector('h2.lk-dialog__title')
    expect(defaultTitle?.id).toBeTruthy()
    expect(dialogs[1]?.getAttribute('aria-labelledby')).toBe(defaultTitle?.id)
  })

  it('locks backdrop click, Escape, and close button when busy on LkDialog and LkDrawer', async () => {
    const dialogOpen = ref(true)
    const dialogBusy = ref(true)
    const drawerOpen = ref(false)
    const drawerBusy = ref(true)
    const events: string[] = []
    mount(() => h('div', [
      h(LkDialog, {
        open: dialogOpen.value, busy: dialogBusy.value, title: 'Saving Dialog',
        'onUpdate:open': (v: boolean) => { dialogOpen.value = v; events.push(`d:${v}`) },
        onClose: () => events.push('d:close'),
      }, () => 'Saving'),
      h(LkDrawer, {
        open: drawerOpen.value, busy: drawerBusy.value, title: 'Saving Drawer',
        'onUpdate:open': (v: boolean) => { drawerOpen.value = v; events.push(`r:${v}`) },
        onClose: () => events.push('r:close'),
      }, () => 'Saving'),
    ]))
    await nextTick()

    expect(document.body.querySelector('.lk-overlay-close')).toBeNull()
    const dBackdrop = document.body.querySelector('.lk-backdrop')!
    dispatchPointer(dBackdrop, 'pointerdown', 5, 5)
    dispatchPointer(dBackdrop, 'click', 5, 5)
    dispatchEsc(); await nextTick()
    expect([dialogOpen.value, events]).toEqual([true, []])

    dialogBusy.value = false; await nextTick()
    expect(document.body.querySelector('.lk-overlay-close')).not.toBeNull()
    dispatchEsc(); await nextTick()
    expect([dialogOpen.value, events]).toEqual([false, ['d:false', 'd:close']])

    events.length = 0
    drawerOpen.value = true; await nextTick()
    expect(document.body.querySelector('.lk-overlay-close')).toBeNull()
    const rBackdrop = document.body.querySelector('.lk-drawer-backdrop')!
    dispatchPointer(rBackdrop, 'pointerdown', 5, 5)
    dispatchPointer(rBackdrop, 'click', 5, 5)
    dispatchEsc(); await nextTick()
    expect([drawerOpen.value, events]).toEqual([true, []])

    drawerBusy.value = false; await nextTick()
    expect(document.body.querySelector('.lk-overlay-close')).not.toBeNull()
    dispatchPointer(rBackdrop, 'pointerdown', 5, 5)
    dispatchPointer(rBackdrop, 'click', 5, 5)
    await nextTick()
    expect([drawerOpen.value, events]).toEqual([false, ['r:false', 'r:close']])
  })
})
