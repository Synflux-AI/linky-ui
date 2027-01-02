import { h, type VNode } from 'vue'
import type { SortDirection } from '../core/sort.js'

function iconSvg(size: number, children: VNode[], extraClass?: string): VNode {
  return h('svg', {
    class: extraClass ? ['lk-icon', extraClass] : 'lk-icon',
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1.5,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }, children)
}

export function renderCloseIcon(size = 14): VNode {
  return iconSvg(size, [h('path', { d: 'M4 4l8 8M12 4l-8 8' })])
}

export function renderRefreshIcon(size = 12, extraClass?: string): VNode {
  return iconSvg(
    size,
    [h('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.61-3.89' }), h('path', { d: 'M13.5 2.5v3h-3' })],
    extraClass,
  )
}

export function renderCopyIcon(size = 14): VNode {
  return iconSvg(size, [
    h('rect', { x: 5.5, y: 5.5, width: 9, height: 9, rx: 1.5 }),
    h('path', { d: 'M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5' }),
  ])
}

export function renderCheckIcon(size = 14): VNode {
  return iconSvg(size, [h('path', { d: 'M3 8.5l3.2 3.2L13 4.5' })])
}

export function renderChevronLeftIcon(size = 14): VNode {
  return iconSvg(size, [h('path', { d: 'M10 3.5L5.5 8l4.5 4.5' })])
}

export function renderChevronRightIcon(size = 14): VNode {
  return iconSvg(size, [h('path', { d: 'M6 3.5L10.5 8 6 12.5' })])
}

export function renderChevronDownIcon(size = 14): VNode {
  return iconSvg(size, [h('path', { d: 'M3.5 6L8 10.5 12.5 6' })])
}

export function renderMoreHorizontalIcon(size = 14): VNode {
  return iconSvg(size, [
    h('circle', { cx: 3.5, cy: 8, r: 0.5, fill: 'currentColor' }),
    h('circle', { cx: 8, cy: 8, r: 0.5, fill: 'currentColor' }),
    h('circle', { cx: 12.5, cy: 8, r: 0.5, fill: 'currentColor' }),
  ])
}

export function renderSortIcon(direction: SortDirection, size = 12): VNode {
  if (direction === 'asc') {
    return iconSvg(size, [h('path', { d: 'M8 12.5v-9' }), h('path', { d: 'M4.5 7L8 3.5 11.5 7' })])
  }
  if (direction === 'desc') {
    return iconSvg(size, [h('path', { d: 'M8 3.5v9' }), h('path', { d: 'M4.5 9L8 12.5 11.5 9' })])
  }
  return iconSvg(size, [h('path', { d: 'M5 6.25L8 3.25l3 3' }), h('path', { d: 'M5 9.75L8 12.75l3-3' })])
}

export function renderInfoIcon(size = 14): VNode {
  return iconSvg(size, [
    h('circle', { cx: 8, cy: 8, r: 6 }),
    h('path', { d: 'M8 7.5v4' }),
    h('circle', { cx: 8, cy: 4.8, r: 0.4, fill: 'currentColor' }),
  ])
}

export function renderCalendarIcon(size = 14): VNode {
  return iconSvg(size, [
    h('rect', { x: 2, y: 3, width: 12, height: 11, rx: 1.5 }),
    h('path', { d: 'M5 1.5v3M11 1.5v3M2 6.5h12' }),
  ])
}

export function renderAppGridIcon(size = 16): VNode {
  const dots: VNode[] = []
  for (const cy of [3.5, 8, 12.5]) {
    for (const cx of [3.5, 8, 12.5]) {
      dots.push(h('circle', { cx, cy, r: 1.3 }))
    }
  }
  return h('svg', {
    class: 'lk-icon',
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'currentColor',
    'aria-hidden': 'true',
  }, dots)
}

export function renderSearchIcon(size = 14, extraClass?: string): VNode {
  return iconSvg(
    size,
    [h('circle', { cx: 7, cy: 7, r: 4.5 }), h('path', { d: 'M10.5 10.5L13.5 13.5' })],
    extraClass,
  )
}

export function renderExternalLinkIcon(size = 12, extraClass?: string): VNode {
  return iconSvg(
    size,
    [h('path', { d: 'M6 10l6-6' }), h('path', { d: 'M7.5 4H12v4.5' })],
    extraClass,
  )
}
