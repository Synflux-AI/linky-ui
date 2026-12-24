import { h } from 'vue';
export function renderCloseIcon(size = 14) {
    return h('svg', {
        class: 'lk-icon', viewBox: '0 0 16 16', width: size, height: size,
        fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'aria-hidden': 'true',
    }, [h('path', { d: 'M4 4l8 8M12 4l-8 8' })]);
}
export function renderRefreshIcon(size = 12) {
    return h('svg', {
        class: 'lk-icon', viewBox: '0 0 16 16', width: size, height: size,
        fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
    }, [h('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.61-3.89' }), h('path', { d: 'M13.5 2.5v3h-3' })]);
}
