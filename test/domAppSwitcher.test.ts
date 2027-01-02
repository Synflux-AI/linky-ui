import { cleanupDom, mountEl } from './_dom.js'
import { afterEach, describe, expect, it } from 'bun:test'
import { getOverlayStackDepth, popOverlay, pushOverlay } from '../src/core/overlayStack.js'
import { mountAppSwitcher } from '../src/dom/appSwitcher.js'
import type { AppSwitcherCatalog } from '../src/core/appSwitcher.js'

const unmounts: Array<() => void> = []

const testCatalog: AppSwitcherCatalog = {
  groups: [
    { id: 'workspace', title: 'Workspace' },
    { id: 'ops', title: 'Operations' },
  ],
  items: [
    {
      id: 'mail',
      name: 'Mail Workspace',
      url: 'https://mail.example.com',
      host: 'mail.example.com',
      groupId: 'workspace',
      icon: {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        elements: [{ tag: 'rect', attrs: { x: 3, y: 5, width: 18, height: 14, rx: 2 } }],
      },
    },
    {
      id: 'crm',
      name: 'CRM Suite',
      url: 'https://crm.example.com',
      host: 'crm.example.com',
      groupId: 'workspace',
      icon: {
        viewBox: '0 0 24 24',
        elements: [{ tag: 'script', attrs: {} } as never],
      },
    },
    {
      id: 'monitor',
      name: 'Status Monitor',
      url: 'https://status.example.com',
      host: 'status.example.com',
      groupId: 'ops',
      openInNewTab: true,
    },
  ],
  portalUrl: 'https://portal.example.com',
  portalLabel: 'Open Portal',
}

afterEach(() => cleanupDom(unmounts))

describe('mountAppSwitcher', () => {
  it('opens popover, highlights current app, renders safe SVG nodes, filters, and navigates with keyboard', () => {
    const host = mountEl()
    const selected: string[] = []
    const openStates: boolean[] = []
    const dispose = mountAppSwitcher(host, {
      catalog: testCatalog,
      currentUrl: 'https://mail.example.com/inbox',
      onSelect: (item) => selected.push(item.id),
      onOpenChange: (state) => openStates.push(state),
    })
    unmounts.push(dispose)

    const trigger = host.querySelector('button.lk-app-switcher__trigger') as HTMLButtonElement
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.click()
    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    expect(panel).not.toBeNull()
    expect(panel.getAttribute('role')).toBe('dialog')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
    expect(openStates).toEqual([true])

    const items = Array.from(panel.querySelectorAll('.lk-app-switcher__item')) as HTMLAnchorElement[]
    expect(items).toHaveLength(3)
    expect(items[0]?.getAttribute('aria-current')).toBe('page')
    expect(items[0]?.classList.contains('lk-app-switcher__item--current')).toBe(true)
    expect(items[2]?.getAttribute('target')).toBe('_blank')
    expect(items[2]?.getAttribute('rel')).toBe('noopener noreferrer')

    // Invalid script SVG spec must never inject a <script> tag; falls back to safe icon.
    expect(panel.querySelector('script')).toBeNull()
    expect(items[1]?.querySelector('.lk-app-switcher__item-icon svg')).not.toBeNull()

    const footerLink = panel.querySelector('.lk-app-switcher__footer-link') as HTMLAnchorElement
    expect(footerLink.getAttribute('href')).toBe('https://portal.example.com/')
    expect(footerLink.textContent).toContain('Open Portal')

    const input = panel.querySelector('.lk-app-switcher__search-input') as HTMLInputElement
    input.value = 'status'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(1)

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(panel.querySelector('.lk-app-switcher__item--active')?.getAttribute('data-app-id')).toBe('monitor')

    input.value = 'missing-xyz'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(0)
    const clearBtn = panel.querySelector('.lk-app-switcher__state button') as HTMLButtonElement
    clearBtn.click()
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(3)

    // Plain click on current item prevents navigation, calls onSelect, and closes cleanly.
    const currentItem = panel.querySelector('.lk-app-switcher__item--current') as HTMLAnchorElement
    currentItem.click()
    expect(selected).toEqual(['mail'])
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()
    expect(openStates).toEqual([true, false])
  })

  it('supports lazy loading, error retry, Escape isolation, IME guard, outside click, and teardown', async () => {
    const host = mountEl()
    let attempt = 0
    const dispose = mountAppSwitcher(host, {
      loadCatalog: async () => {
        attempt += 1
        if (attempt === 1) throw new Error('boom')
        return testCatalog
      },
      currentAppId: 'crm',
    })
    unmounts.push(dispose)

    const trigger = host.querySelector('button.lk-app-switcher__trigger') as HTMLButtonElement
    trigger.click()
    await new Promise((r) => setTimeout(r, 10))
    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    expect(panel.querySelector('[role="alert"]')).not.toBeNull()

    const retryBtn = panel.querySelector('[role="alert"] button') as HTMLButtonElement
    retryBtn.click()
    await new Promise((r) => setTimeout(r, 10))
    expect(panel.querySelectorAll('.lk-app-switcher__item')).toHaveLength(3)

    // Opening a new parent overlay auto-dismisses the open switcher.
    pushOverlay('parent-dialog', 'dialog')
    expect(getOverlayStackDepth()).toBe(1)
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    // Reopen inside the parent overlay: IME Escape must not close; normal Escape isolates from parent.
    let parentSawEscape = false
    const onBubbleEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') parentSawEscape = true }
    document.addEventListener('keydown', onBubbleEscape)
    trigger.click()
    expect(document.body.querySelector('.lk-app-switcher__panel')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }))
    expect(document.body.querySelector('.lk-app-switcher__panel')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()
    expect(getOverlayStackDepth()).toBe(1)
    expect(parentSawEscape).toBe(false)
    document.removeEventListener('keydown', onBubbleEscape)
    popOverlay('parent-dialog')

    // Reopen and close via outside pointerdown and scrim click.
    trigger.click()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    // Scrim pointerdown must not close early (prevents click-through); click dismisses cleanly.
    trigger.click()
    const scrim = document.body.querySelector('.lk-app-switcher__scrim') as HTMLElement
    scrim.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
    expect(document.body.querySelector('.lk-app-switcher__panel')).not.toBeNull()
    scrim.click()
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    dispose()
    expect(host.children).toHaveLength(0)
  })

  it('moves focus and activates with Enter when searchable is false or after focusing a link', () => {
    const host = mountEl()
    const selected: string[] = []
    const dispose = mountAppSwitcher(host, {
      catalog: testCatalog,
      searchable: false,
      currentAppId: 'mail',
      onSelect: (item) => selected.push(item.id),
    })
    unmounts.push(dispose)

    const trigger = host.querySelector('button.lk-app-switcher__trigger') as HTMLButtonElement
    trigger.click()
    const panel = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    const links = Array.from(panel.querySelectorAll('.lk-app-switcher__item')) as HTMLAnchorElement[]

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(links[0]!)
    expect(links[0]?.classList.contains('lk-app-switcher__item--active')).toBe(true)

    links[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(links[1]!)

    links[0]!.focus()
    links[0]!.click()
    expect(selected).toEqual(['mail'])
    expect(document.body.querySelector('.lk-app-switcher__panel')).toBeNull()

    // Reopen and verify Enter on panel container activates highlighted link too.
    trigger.click()
    const panel2 = document.body.querySelector('.lk-app-switcher__panel') as HTMLElement
    panel2.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    panel2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(selected).toEqual(['mail', 'mail'])
  })
})
