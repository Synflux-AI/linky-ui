import { computed, defineComponent, h, mergeProps, onBeforeUnmount, ref, watch, } from 'vue';
import { applyBubbleFilterAction, buildBubbleScales, buildQuadrantScales, clearBubbleFocus, createBubbleFocusState, getBubbleFilterActions, getBubbleVisualState, placeBubbleLabels, placeQuadrantLabels, reconcileBubbleFocus, toggleBubbleFocus, } from '../core/charts/bubble.js';
import { isImeComposing } from '../core/overlayStack.js';
import { useChartTooltip } from './_chartTooltip.js';
import { maybeTeleport } from './_overlay.js';
import { resolveElement } from './_popover.js';
const DEFAULT_PLOT_PADDING = { left: 56, top: 24, right: 22, bottom: 42 };
function defaultFormatNumber(value) {
    if (!Number.isFinite(value))
        return '—';
    if (Math.abs(value) >= 1000)
        return Math.round(value).toLocaleString('en-US');
    if (Number.isInteger(value))
        return String(value);
    return value.toFixed(Math.abs(value) < 1 ? 3 : 1).replace(/\.?0+$/, '');
}
function toneColors(tone) {
    if (tone === 'danger') {
        return { stroke: '#dc2626', fill: 'rgba(220, 38, 38, 0.16)' };
    }
    if (tone === 'warn') {
        return { stroke: '#d97706', fill: 'rgba(217, 119, 6, 0.16)' };
    }
    return {
        stroke: 'var(--lk-primary-600, #475569)',
        fill: 'rgba(100, 116, 139, 0.16)',
    };
}
function canUseHoverPointer(event) {
    if (event.pointerType !== 'mouse')
        return false;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(hover: hover)').matches;
    }
    return true;
}
export const LkBubbleChart = defineComponent({
    name: 'LkBubbleChart',
    inheritAttrs: false,
    props: {
        items: { type: Array, required: true },
        mode: { type: String, default: 'bubble' },
        width: { type: Number, default: 920 },
        height: { type: Number, default: 320 },
        minWidth: { type: Number, default: 560 },
        xLabel: { type: String, default: undefined },
        yLabel: { type: String, default: undefined },
        xScaleMode: { type: String, default: undefined },
        yScaleMode: { type: String, default: undefined },
        xScaleOptions: { type: Object, default: undefined },
        yScaleOptions: { type: Object, default: undefined },
        xReference: { type: Number, default: undefined },
        yReference: { type: Number, default: undefined },
        xReferenceLabel: { type: String, default: undefined },
        yReferenceLabel: { type: String, default: undefined },
        showMedianLines: { type: Boolean, default: false },
        quadrantLabels: { type: Object, default: undefined },
        formatX: { type: Function, default: undefined },
        formatY: { type: Function, default: undefined },
        formatSize: { type: Function, default: undefined },
        maxLabels: { type: Number, default: 10 },
        showLabels: { type: Boolean, default: true },
        selectedKey: { type: String, default: null },
        selectionMode: { type: String, default: null },
        filterable: { type: Boolean, default: true },
        includeLabel: { type: String, default: '仅看' },
        excludeLabel: { type: String, default: '排除' },
        clearFilterLabel: { type: String, default: '恢复' },
        detailPlaceholder: { type: String, default: '点击气泡查看明细' },
        ariaLabel: { type: String, default: '气泡分布图' },
        loading: { type: Boolean, default: false },
        loadingText: { type: String, default: '加载中...' },
        error: { type: String, default: undefined },
        emptyText: { type: String, default: '暂无数据' },
        teleportTo: { type: [String, Boolean], default: 'body' },
    },
    emits: {
        focus: (_key, _item) => true,
        filter: (_payload) => true,
        'update:selectedKey': (_key) => true,
        'update:selectionMode': (_mode) => true,
    },
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        const hostRef = ref(null);
        const tipRef = ref(null);
        const setHostRef = (el) => { hostRef.value = resolveElement(el); };
        const setTipRef = (el) => { tipRef.value = resolveElement(el); };
        const focusedKey = ref(null);
        const hoveredItem = ref(null);
        const tooltip = useChartTooltip({
            hostRef,
            panelRef: tipRef,
            placement: () => 'top-start',
            offset: 10,
            padding: 8,
            onDismiss: () => { hoveredItem.value = null; },
        });
        const focusState = computed(() => createBubbleFocusState({
            focusedKey: focusedKey.value,
            filterKey: props.selectedKey ?? null,
            filterMode: props.selectionMode ?? null,
        }));
        const itemByKey = computed(() => {
            const map = new Map();
            for (const item of props.items)
                map.set(item.key, item);
            return map;
        });
        // Reconcile inspection target if it leaves the dataset (never while loading).
        watch([() => props.loading, () => props.items.map((item) => item.key)], ([loading, keys]) => {
            if (loading)
                return;
            const next = reconcileBubbleFocus(focusState.value, keys);
            if (next.focusedKey !== focusedKey.value) {
                focusedKey.value = next.focusedKey;
                emit('focus', next.focusedKey, next.focusedKey ? (itemByKey.value.get(next.focusedKey) ?? null) : null);
            }
        });
        const plot = computed(() => ({
            left: DEFAULT_PLOT_PADDING.left,
            top: DEFAULT_PLOT_PADDING.top,
            width: Math.max(0, props.width - DEFAULT_PLOT_PADDING.left - DEFAULT_PLOT_PADDING.right),
            height: Math.max(0, props.height - DEFAULT_PLOT_PADDING.top - DEFAULT_PLOT_PADDING.bottom),
        }));
        const validItems = computed(() => props.items.filter((item) => typeof item.x === 'number' && Number.isFinite(item.x)
            && typeof item.y === 'number' && Number.isFinite(item.y)));
        const scales = computed(() => {
            const pts = validItems.value.map((item) => ({ x: item.x, y: item.y, size: item.size }));
            const xOpts = {
                ...props.xScaleOptions,
                ...(props.xScaleMode ? { mode: props.xScaleMode } : {}),
                ...(props.xReference !== undefined ? { reference: props.xReference } : {}),
            };
            const yOpts = {
                ...props.yScaleOptions,
                ...(props.yScaleMode ? { mode: props.yScaleMode } : {}),
                ...(props.yReference !== undefined ? { reference: props.yReference } : {}),
            };
            if (props.mode === 'quadrant') {
                return buildQuadrantScales(pts, plot.value, {
                    x: xOpts,
                    y: yOpts,
                    xThreshold: props.xReference,
                    yThreshold: props.yReference,
                    includeMedian: props.showMedianLines,
                });
            }
            return buildBubbleScales(pts, plot.value, {
                x: xOpts,
                y: yOpts,
                includeMedian: props.showMedianLines,
            });
        });
        const bubbles = computed(() => {
            const sc = scales.value;
            return [...validItems.value]
                .sort((a, b) => (b.size ?? 0) - (a.size ?? 0) || a.key.localeCompare(b.key))
                .map((item) => {
                const cx = sc.x.at(item.x);
                const cy = sc.y.at(item.y);
                const r = sc.radius.at(item.size);
                const tone = item.tone ?? 'neutral';
                const defaults = toneColors(tone);
                const visual = getBubbleVisualState(focusState.value, item.key);
                return {
                    item,
                    key: item.key,
                    label: item.label,
                    cx,
                    cy,
                    r,
                    tone,
                    stroke: item.color ?? defaults.stroke,
                    fill: item.fill ?? defaults.fill,
                    visual,
                };
            });
        });
        const labels = computed(() => {
            if (!props.showLabels)
                return [];
            const nodes = bubbles.value.map((b) => ({
                key: b.key,
                label: b.label,
                cx: b.cx,
                cy: b.cy,
                r: b.r,
                weight: b.item.size ?? 0,
                priority: b.item.priority ?? 0,
                tone: b.tone,
                emphasized: b.visual.isFocused || b.visual.isFiltered,
            }));
            const placer = props.mode === 'quadrant' ? placeQuadrantLabels : placeBubbleLabels;
            return placer(nodes, plot.value, { maxLabels: props.maxLabels });
        });
        const detailItem = computed(() => {
            if (focusedKey.value && itemByKey.value.has(focusedKey.value)) {
                return itemByKey.value.get(focusedKey.value) ?? null;
            }
            if (props.selectedKey && itemByKey.value.has(props.selectedKey)) {
                return itemByKey.value.get(props.selectedKey) ?? null;
            }
            return null;
        });
        const actionLabels = computed(() => ({
            include: props.includeLabel,
            exclude: props.excludeLabel,
            clear: props.clearFilterLabel,
        }));
        const filterActions = computed(() => getBubbleFilterActions(focusState.value.filter, detailItem.value?.key ?? null, actionLabels.value));
        const fmtX = (value) => (props.formatX ? props.formatX(value) : defaultFormatNumber(value));
        const fmtY = (value) => (props.formatY ? props.formatY(value) : defaultFormatNumber(value));
        const fmtSize = (value) => (props.formatSize ? props.formatSize(value) : defaultFormatNumber(value));
        // Strict interaction redline: clicking/activating a bubble ONLY toggles detail inspection.
        const handleBubbleInspect = (key) => {
            const next = toggleBubbleFocus(focusState.value, key);
            focusedKey.value = next.focusedKey;
            emit('focus', next.focusedKey, next.focusedKey ? (itemByKey.value.get(next.focusedKey) ?? null) : null);
        };
        const focusBubbleNode = (key) => {
            if (!hostRef.value)
                return;
            const nodes = hostRef.value.querySelectorAll('[data-test="lk-bubble-node"]');
            for (const node of Array.from(nodes)) {
                if (node.getAttribute('data-key') === key) {
                    const el = node;
                    if (typeof el.focus === 'function') {
                        try {
                            el.focus({ preventScroll: true });
                        }
                        catch {
                            el.focus();
                        }
                    }
                    break;
                }
            }
        };
        const onBubbleClick = (key) => {
            handleBubbleInspect(key);
            focusBubbleNode(key);
        };
        const handleClearFocus = () => {
            if (focusedKey.value === null)
                return;
            const next = clearBubbleFocus(focusState.value);
            focusedKey.value = next.focusedKey;
            emit('focus', null, null);
        };
        // Separate explicit filter buttons emit filter intent (include / exclude / clear).
        const handleFilterAction = (action) => {
            const targetKey = detailItem.value?.key ?? null;
            const next = applyBubbleFilterAction(focusState.value, action, targetKey);
            const nextKey = next.filter.key;
            const nextMode = next.filter.mode;
            emit('filter', {
                action,
                key: nextKey,
                item: nextKey ? (itemByKey.value.get(nextKey) ?? null) : null,
            });
            emit('update:selectedKey', nextKey);
            emit('update:selectionMode', nextMode);
        };
        const onNodeKeydown = (key, e) => {
            if (isImeComposing(e))
                return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                handleBubbleInspect(key);
            }
            else if (e.key === 'Escape' && focusedKey.value !== null) {
                e.preventDefault();
                e.stopPropagation();
                handleClearFocus();
            }
        };
        const onGlobalEscape = (e) => {
            const ke = e;
            if (isImeComposing(ke) || ke.defaultPrevented || ke.key !== 'Escape')
                return;
            if (hoveredItem.value) {
                ke.preventDefault();
                ke.stopPropagation();
                tooltip.close();
                return;
            }
            if (focusedKey.value !== null && hostRef.value && typeof document !== 'undefined') {
                const active = document.activeElement;
                if (active && hostRef.value.contains(active)) {
                    ke.preventDefault();
                    ke.stopPropagation();
                    handleClearFocus();
                }
            }
        };
        const onBubblePointerMove = (item, e) => {
            if (!canUseHoverPointer(e))
                return;
            hoveredItem.value = item;
            tooltip.showAt({ top: e.clientY, left: e.clientX, width: 0, height: 0 }, false);
        };
        const onBubblePointerLeave = () => {
            if (hoveredItem.value)
                tooltip.close();
        };
        let escListening = false;
        const syncEscListener = (active) => {
            if (typeof window === 'undefined')
                return;
            if (active && !escListening) {
                escListening = true;
                window.addEventListener('keydown', onGlobalEscape, true);
            }
            else if (!active && escListening) {
                escListening = false;
                window.removeEventListener('keydown', onGlobalEscape, true);
            }
        };
        watch(() => focusedKey.value !== null || hoveredItem.value !== null, syncEscListener, { flush: 'sync' });
        watch(() => ({
            disabled: Boolean(props.error) || (props.loading && validItems.value.length === 0),
            hoveredKey: hoveredItem.value?.key ?? null,
            validKeys: validItems.value.map((item) => item.key),
        }), ({ disabled, hoveredKey, validKeys }) => {
            if (!tooltip.open.value && hoveredKey === null)
                return;
            if (disabled || validKeys.length === 0 || (hoveredKey !== null && !validKeys.includes(hoveredKey))) {
                tooltip.close();
            }
        }, { flush: 'sync' });
        onBeforeUnmount(() => syncEscListener(false));
        return () => {
            const sc = scales.value;
            const p = plot.value;
            const hasData = bubbles.value.length > 0;
            let body;
            if (props.error) {
                body = slots.error
                    ? slots.error({ message: props.error })
                    : h('p', { class: 'lk-chart__state lk-chart__state--error', role: 'alert', 'data-test': 'lk-bubble-error' }, props.error);
            }
            else if (props.loading && !hasData) {
                body = slots.loading
                    ? slots.loading()
                    : h('p', { class: 'lk-chart__state lk-chart__state--loading', 'data-test': 'lk-bubble-loading' }, props.loadingText);
            }
            else if (!hasData) {
                body = slots.empty
                    ? slots.empty()
                    : h('p', { class: 'lk-chart__state lk-chart__state--empty', 'data-test': 'lk-bubble-empty' }, props.emptyText);
            }
            else {
                const activeDetail = detailItem.value;
                const detailBar = h('div', { class: 'lk-chart-bubble__detail', 'data-test': 'lk-bubble-detail' }, [
                    activeDetail
                        ? (slots.detail
                            ? slots.detail({
                                item: activeDetail,
                                isFocused: focusedKey.value === activeDetail.key,
                                isFiltered: focusState.value.filter.key === activeDetail.key,
                                filterMode: focusState.value.filter.key === activeDetail.key ? focusState.value.filter.mode : null,
                                actions: filterActions.value,
                                applyFilter: handleFilterAction,
                                clearFocus: handleClearFocus,
                            })
                            : h('p', { class: 'lk-chart-bubble__detail-body' }, [
                                h('span', { class: 'lk-chart-bubble__detail-title' }, activeDetail.label),
                                ' ',
                                h('span', { class: 'lk-chart-bubble__detail-metrics' }, [
                                    activeDetail.x !== null ? `${props.xLabel ?? 'X'}: ${fmtX(activeDetail.x)}` : '',
                                    activeDetail.y !== null ? `  ${props.yLabel ?? 'Y'}: ${fmtY(activeDetail.y)}` : '',
                                    typeof activeDetail.size === 'number' && Number.isFinite(activeDetail.size)
                                        ? `  ${fmtSize(activeDetail.size)}`
                                        : '',
                                ].filter(Boolean).join(' · ')),
                            ]))
                        : h('p', { class: 'lk-chart-bubble__detail-placeholder', 'data-test': 'lk-bubble-placeholder' }, props.detailPlaceholder),
                    props.filterable && (activeDetail || focusState.value.filter.key !== null)
                        ? h('div', { class: 'lk-chart-bubble__detail-actions', role: 'group', 'aria-label': '气泡筛选操作' }, filterActions.value.map((act) => h('button', {
                            key: act.action,
                            type: 'button',
                            disabled: act.disabled,
                            class: ['lk-chart-bubble__action', act.active ? 'lk-chart-bubble__action--active' : ''],
                            'data-test': `lk-bubble-action-${act.action}`,
                            'aria-pressed': act.action === 'clear' ? undefined : String(act.active),
                            onClick: (e) => {
                                e.stopPropagation();
                                handleFilterAction(act.action);
                            },
                        }, act.label)))
                        : null,
                ]);
                const svgChildren = [
                    h('rect', {
                        x: p.left,
                        y: p.top,
                        width: p.width,
                        height: p.height,
                        rx: 4,
                        fill: 'var(--lk-canvas)',
                        stroke: 'var(--lk-border)',
                        'stroke-width': 1,
                    }),
                ];
                // Optional quadrant highlight regions
                if (props.mode === 'quadrant' && sc.x.referenceCoord !== null && sc.y.referenceCoord !== null) {
                    const rx = sc.x.referenceCoord;
                    const ry = sc.y.referenceCoord;
                    svgChildren.push(h('rect', {
                        x: rx,
                        y: p.top,
                        width: Math.max(0, p.left + p.width - rx),
                        height: Math.max(0, ry - p.top),
                        fill: 'rgba(220, 38, 38, 0.04)',
                        'pointer-events': 'none',
                    }), h('rect', {
                        x: p.left,
                        y: ry,
                        width: Math.max(0, rx - p.left),
                        height: Math.max(0, p.top + p.height - ry),
                        fill: 'rgba(21, 128, 61, 0.03)',
                        'pointer-events': 'none',
                    }));
                }
                // Grid & ticks
                for (const tick of sc.x.ticks) {
                    const xPos = sc.x.at(tick);
                    svgChildren.push(h('line', { x1: xPos, y1: p.top, x2: xPos, y2: p.top + p.height, class: 'lk-chart-grid', 'stroke-width': 1 }), h('text', {
                        x: xPos,
                        y: p.top + p.height + 15,
                        'text-anchor': 'middle',
                        'font-size': 10.5,
                        class: 'lk-chart-tick',
                    }, fmtX(tick)));
                }
                for (const tick of sc.y.ticks) {
                    const yPos = sc.y.at(tick);
                    svgChildren.push(h('line', { x1: p.left, y1: yPos, x2: p.left + p.width, y2: yPos, class: 'lk-chart-grid', 'stroke-width': 1 }), h('text', {
                        x: p.left - 8,
                        y: yPos + 3.5,
                        'text-anchor': 'end',
                        'font-size': 10.5,
                        class: 'lk-chart-tick',
                    }, fmtY(tick)));
                }
                // Reference / median lines
                if (sc.x.referenceCoord !== null && sc.x.reference !== null) {
                    svgChildren.push(h('line', {
                        'data-test': 'lk-bubble-ref-x',
                        x1: sc.x.referenceCoord,
                        y1: p.top,
                        x2: sc.x.referenceCoord,
                        y2: p.top + p.height,
                        class: 'lk-chart-ref',
                        'stroke-width': 1.1,
                    }));
                    if (props.xReferenceLabel) {
                        svgChildren.push(h('text', {
                            x: sc.x.referenceCoord,
                            y: p.top - 7,
                            'text-anchor': 'middle',
                            'font-size': 10,
                            class: 'lk-chart-tick',
                        }, props.xReferenceLabel));
                    }
                }
                if (sc.y.referenceCoord !== null && sc.y.reference !== null) {
                    svgChildren.push(h('line', {
                        'data-test': 'lk-bubble-ref-y',
                        x1: p.left,
                        y1: sc.y.referenceCoord,
                        x2: p.left + p.width,
                        y2: sc.y.referenceCoord,
                        class: 'lk-chart-ref',
                        'stroke-width': 1.1,
                    }));
                    if (props.yReferenceLabel) {
                        svgChildren.push(h('text', {
                            x: p.left + p.width - 4,
                            y: sc.y.referenceCoord - 5,
                            'text-anchor': 'end',
                            'font-size': 10,
                            class: 'lk-chart-tick',
                        }, props.yReferenceLabel));
                    }
                }
                // Quadrant corner labels
                if (props.quadrantLabels) {
                    if (props.quadrantLabels.topRight) {
                        svgChildren.push(h('text', { x: p.left + p.width - 8, y: p.top + 14, 'text-anchor': 'end', 'font-size': 10, fill: 'var(--lk-err)' }, props.quadrantLabels.topRight));
                    }
                    if (props.quadrantLabels.topLeft) {
                        svgChildren.push(h('text', { x: p.left + 8, y: p.top + 14, 'text-anchor': 'start', 'font-size': 10, fill: 'var(--lk-warn)' }, props.quadrantLabels.topLeft));
                    }
                    if (props.quadrantLabels.bottomLeft) {
                        svgChildren.push(h('text', { x: p.left + 8, y: p.top + p.height - 8, 'text-anchor': 'start', 'font-size': 10, fill: 'var(--lk-ok)' }, props.quadrantLabels.bottomLeft));
                    }
                    if (props.quadrantLabels.bottomRight) {
                        svgChildren.push(h('text', { x: p.left + p.width - 8, y: p.top + p.height - 8, 'text-anchor': 'end', 'font-size': 10, class: 'lk-chart-tick' }, props.quadrantLabels.bottomRight));
                    }
                }
                // Axis titles
                if (props.xLabel) {
                    svgChildren.push(h('text', {
                        x: p.left + p.width / 2,
                        y: p.top + p.height + 34,
                        'text-anchor': 'middle',
                        'font-size': 11,
                        class: 'lk-chart-tick',
                    }, props.xLabel));
                }
                if (props.yLabel) {
                    svgChildren.push(h('text', {
                        x: p.left,
                        y: p.top - 8,
                        'text-anchor': 'start',
                        'font-size': 10.5,
                        class: 'lk-chart-tick',
                    }, props.yLabel));
                }
                // Enlarged transparent touch/click hit targets underneath bubbles
                for (const b of bubbles.value) {
                    svgChildren.push(h('circle', {
                        key: `hit-${b.key}`,
                        cx: b.cx.toFixed(1),
                        cy: b.cy.toFixed(1),
                        r: (b.r + 12).toFixed(1),
                        fill: 'transparent',
                        class: 'lk-chart-bubble__hit',
                        onClick: () => onBubbleClick(b.key),
                    }));
                }
                // Interactive bubbles (all remain visible even when one is included/excluded)
                for (const b of bubbles.value) {
                    svgChildren.push(h('g', {
                        key: `node-${b.key}`,
                        role: 'button',
                        tabindex: 0,
                        'data-test': 'lk-bubble-node',
                        'data-key': b.key,
                        'aria-label': b.label,
                        'aria-pressed': String(b.visual.isFocused),
                        class: ['lk-chart-bubble__node', b.visual.isDimmed ? 'lk-chart-bubble__node--dimmed' : ''],
                        onClick: () => onBubbleClick(b.key),
                        onKeydown: (e) => onNodeKeydown(b.key, e),
                        onPointerenter: (e) => onBubblePointerMove(b.item, e),
                        onPointermove: (e) => onBubblePointerMove(b.item, e),
                        onPointerleave: onBubblePointerLeave,
                    }, [
                        h('circle', {
                            cx: b.cx.toFixed(1),
                            cy: b.cy.toFixed(1),
                            r: b.r.toFixed(1),
                            fill: b.fill,
                            stroke: b.stroke,
                            'stroke-width': b.visual.isFocused || b.visual.isFiltered ? 2.5 : 1.5,
                            'stroke-dasharray': b.visual.strokeDashed ? '3 2' : undefined,
                        }),
                        props.mode === 'quadrant'
                            ? h('circle', { cx: b.cx.toFixed(1), cy: b.cy.toFixed(1), r: 2.2, fill: b.stroke, 'pointer-events': 'none' })
                            : null,
                    ]));
                }
                // Collision-avoided labels
                if (labels.value.length > 0) {
                    svgChildren.push(h('g', { 'pointer-events': 'none' }, labels.value.map((lbl) => h('text', {
                        key: `lbl-${lbl.key}`,
                        'data-test': 'lk-bubble-label',
                        x: lbl.x.toFixed(1),
                        y: lbl.y.toFixed(1),
                        'text-anchor': lbl.anchor,
                        'font-size': 10.5,
                        'font-weight': lbl.emphasized || lbl.tone === 'danger' ? 600 : 500,
                        class: 'lk-chart-bubble__label',
                        fill: lbl.tone === 'danger' ? 'var(--lk-err)' : undefined,
                    }, lbl.text))));
                }
                body = [
                    detailBar,
                    h('div', {
                        class: 'lk-chart__scroll',
                        onPointerleave: onBubblePointerLeave,
                    }, [
                        h('div', { style: { minWidth: `${props.minWidth}px` } }, [
                            h('svg', {
                                role: 'group',
                                'aria-label': props.ariaLabel,
                                'data-test': 'lk-bubble-svg',
                                viewBox: `0 0 ${props.width} ${props.height}`,
                                class: 'lk-chart__svg',
                            }, svgChildren),
                        ]),
                    ]),
                    slots.legend ? h('div', { class: 'lk-chart-legend' }, [slots.legend()]) : null,
                ];
            }
            const tip = hoveredItem.value && tooltip.open.value
                ? maybeTeleport(props.teleportTo, h('div', {
                    ref: setTipRef,
                    role: 'tooltip',
                    'data-test': 'lk-bubble-tooltip',
                    class: 'lk-chart-tooltip',
                    style: tooltip.panelStyle.value,
                }, slots.tooltip
                    ? [slots.tooltip({ item: hoveredItem.value })]
                    : [
                        h('div', { class: 'lk-chart-tooltip__header' }, [
                            h('span', { class: 'lk-chart-tooltip__title' }, hoveredItem.value.label),
                        ]),
                        h('div', { class: 'lk-chart-tooltip__rows' }, [
                            hoveredItem.value.x !== null
                                ? h('div', { class: 'lk-chart-tooltip__row' }, [
                                    h('span', { class: 'lk-chart-tooltip__name' }, props.xLabel ?? 'X'),
                                    h('span', { class: 'lk-chart-tooltip__val' }, fmtX(hoveredItem.value.x)),
                                ])
                                : null,
                            hoveredItem.value.y !== null
                                ? h('div', { class: 'lk-chart-tooltip__row' }, [
                                    h('span', { class: 'lk-chart-tooltip__name' }, props.yLabel ?? 'Y'),
                                    h('span', { class: 'lk-chart-tooltip__val' }, fmtY(hoveredItem.value.y)),
                                ])
                                : null,
                            typeof hoveredItem.value.size === 'number' && Number.isFinite(hoveredItem.value.size)
                                ? h('div', { class: 'lk-chart-tooltip__row' }, [
                                    h('span', { class: 'lk-chart-tooltip__name' }, '规模'),
                                    h('span', { class: 'lk-chart-tooltip__val' }, fmtSize(hoveredItem.value.size)),
                                ])
                                : null,
                        ]),
                    ]))
                : null;
            return h('div', mergeProps(attrs, {
                ref: setHostRef,
                class: ['lk-chart', 'lk-chart-bubble'],
                'data-test': 'lk-bubble-chart',
            }), [body, tip]);
        };
    },
});
