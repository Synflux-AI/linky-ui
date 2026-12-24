import { Window } from 'happy-dom'
import { resetOverlayStack } from '../src/core/overlayStack.js'

export const domWindow = new Window()

const globals: Record<string, unknown> = {
  window: domWindow,
  document: domWindow.document,
  navigator: domWindow.navigator,
  HTMLElement: domWindow.HTMLElement,
  SVGElement: domWindow.SVGElement,
  Element: domWindow.Element,
  Node: domWindow.Node,
  Event: domWindow.Event,
  MouseEvent: domWindow.MouseEvent,
  PointerEvent: (domWindow as unknown as { PointerEvent?: unknown }).PointerEvent ?? domWindow.MouseEvent,
  KeyboardEvent: domWindow.KeyboardEvent,
  CustomEvent: domWindow.CustomEvent,
  Comment: domWindow.Comment,
  Text: domWindow.Text,
  DocumentFragment: domWindow.DocumentFragment,
  MutationObserver: domWindow.MutationObserver,
}

for (const [key, value] of Object.entries(globals)) {
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
}

export function mountEl(): HTMLDivElement {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return el
}

export function cleanupDom(unmounts: Array<() => void>): void {
  while (unmounts.length > 0) unmounts.pop()?.()
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  resetOverlayStack()
}
