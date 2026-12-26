import { computed, defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch, } from 'vue';
import { computeStackedBarLayout, } from '../core/charts/stackedBar.js';
import { isImeComposing } from '../core/overlayStack.js';
import { useChartTooltip } from './_chartTooltip.js';
import { renderCloseIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { resolveElement } from './_popover.js';
function defaultFormatVal(value) {
    if (!Number.isFinite(value))
        return '0';
    if (Number.isInteger(value))
        return value.toLocaleString('en-US');
    return value.toFixed(Math.abs(value) < 1 ? 3 : 2).replace(/\.?0+$/, '');
}
function defaultFormatPct(value) {
    return `${Number((value * 100).toFixed(1))}%`;
}
export const LkStackedBarChart = defineComponent({
    name: 'LkStackedBarChart',
    inheritAttrs: false,
    props: {
        buckets: { type: Array, required: true },
        height: { type: Number, default: 200 },
        width: { type: Number, default: undefined },
        overlayLines: { type: Array, default: undefined },
        rightAxisAutoScale: { type: Boolean, default: false },
        palette: { type: Array, default: undefined },
        colorMap: { type: Object, default: undefined },
        barColor: { type: String, default: undefined },
        seriesLabels: { type: Object, default: undefined },
        seriesOrder: { type: Array, default: undefined },
        aggregateKeys: { type: Array, default: undefined },
        maxLegend: { type: Number, default: 8 },
        showLegend: { type: Boolean, default: true },
        integerTicks: { type: Boolean, default: false },
        highlightWeekends: { type: Boolean, default: true },
        formatValue: { type: Function, default: undefined },
        formatAxisValue: { type: Function, default: undefined },
        formatRightAxisValue: { type: Function, default: undefined },
        formatTooltipTitle: { type: Function, default: undefined },
        emptyText: { type: String, default: '暂无数据' },
        loading: { type: Boolean, default: false },
        loadingText: { type: String, default: '加载中...' },
        error: { type: String, default: undefined },
        floatingTooltip: { type: Boolean, default: true },
        teleportTo: { type: [String, Boolean], default: 'body' },
        ariaLabel: { type: String, default: '堆叠柱状图' },
    },
    emits: {
        'select-bucket': (_key, _index) => true,
        'hover-bucket': (_key, _index) => true,
        'legend-toggle': (_key, _hidden) => true,
    },
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        const hostRef = ref(null);
        const svgRef = ref(null);
        const tipRef = ref(null);
        const setHostRef = (el) => { hostRef.value = resolveElement(el); };
        const setSvgRef = (el) => {
            svgRef.value = typeof SVGElement !== 'undefined' && el instanceof SVGElement ? el : null;
        };
        const setTipRef = (el) => { tipRef.value = resolveElement(el); };
        // Default finite width guarantees complete <svg viewBox> output during DOM-less SSR.
        const measuredWidth = ref(props.width ?? 640);
        const mutedKeys = ref([]);
        const highlightedSeries = ref(null);
        const activeIndex = ref(null);
        let ro = null;
        const tooltip = useChartTooltip({
            hostRef,
            panelRef: tipRef,
            placement: () => 'top-start',
            offset: 8,
            padding: 8,
            onDismiss: () => {
                if (activeIndex.value !== null) {
                    activeIndex.value = null;
                    emit('hover-bucket', null, null);
                }
            },
        });
        onMounted(() => {
            if (props.width !== undefined || !hostRef.value)
                return;
            const update = () => {
                const w = hostRef.value?.getBoundingClientRect().width ?? 0;
                if (w > 0)
                    measuredWidth.value = Math.max(120, Math.round(w));
            };
            update();
            if (typeof ResizeObserver !== 'undefined' && hostRef.value) {
                ro = new ResizeObserver(update);
                ro.observe(hostRef.value);
            }
        });
        onBeforeUnmount(() => {
            ro?.disconnect();
            ro = null;
        });
        const effectiveWidth = computed(() => props.width ?? measuredWidth.value);
        const layout = computed(() => computeStackedBarLayout(props.buckets, {
            width: effectiveWidth.value,
            height: props.height,
            overlayLines: props.overlayLines,
            rightAxisAutoScale: props.rightAxisAutoScale,
            palette: props.palette,
            colorMap: props.colorMap,
            barColor: props.barColor,
            seriesOrder: props.seriesOrder,
            aggregateKeys: props.aggregateKeys,
            hiddenKeys: mutedKeys.value,
            maxLegend: props.maxLegend,
            integerTicks: props.integerTicks,
            highlightWeekends: props.highlightWeekends,
        }));
        const labelOf = (key) => props.seriesLabels?.[key] ?? key;
        const fmtVal = (v) => (props.formatValue ? props.formatValue(v) : defaultFormatVal(v));
        const fmtAxis = (v) => (props.formatAxisValue ? props.formatAxisValue(v) : fmtVal(v));
        const fmtRightAxis = (v) => (props.formatRightAxisValue ? props.formatRightAxisValue(v) : defaultFormatPct(v));
        const toggleMute = (key) => {
            const exists = mutedKeys.value.includes(key);
            const next = exists ? mutedKeys.value.filter((k) => k !== key) : [...mutedKeys.value, key];
            const allKeys = layout.value.legend.map((entry) => entry.key);
            if (allKeys.length > 0 && allKeys.every((k) => next.includes(k))) {
                mutedKeys.value = [];
                highlightedSeries.value = null;
                emit('legend-toggle', key, false);
                return;
            }
            mutedKeys.value = next;
            if (!exists && highlightedSeries.value === key) {
                highlightedSeries.value = null;
            }
            emit('legend-toggle', key, !exists);
        };
        const resetMuted = () => {
            mutedKeys.value = [];
            highlightedSeries.value = null;
        };
        const anchorForColumn = (col) => {
            const svgEl = svgRef.value;
            const rect = svgEl?.getBoundingClientRect();
            if (!rect || rect.width <= 0 || rect.height <= 0) {
                return { top: col.slotCx, left: col.slotCx, width: layout.value.slotWidth, height: 1 };
            }
            const scaleX = rect.width / layout.value.width;
            const scaleY = rect.height / layout.value.height;
            const topSegY = col.segments.length > 0
                ? Math.min(...col.segments.map((s) => s.y))
                : layout.value.plot.top + layout.value.plot.height;
            return {
                top: rect.top + topSegY * scaleY,
                left: rect.left + col.slotCx * scaleX,
                width: 1,
                height: 1,
            };
        };
        const activateColumn = (index, pin) => {
            const col = layout.value.columns[index];
            if (!col || col.future)
                return;
            activeIndex.value = index;
            emit('hover-bucket', col.key, index);
            if (props.floatingTooltip) {
                tooltip.showAt(anchorForColumn(col), pin);
            }
        };
        const clearHover = () => {
            if (tooltip.pinned.value)
                return;
            if (tooltip.open.value) {
                tooltip.close();
            }
            else if (activeIndex.value !== null) {
                activeIndex.value = null;
                emit('hover-bucket', null, null);
            }
        };
        const onColumnClick = (index) => {
            const col = layout.value.columns[index];
            if (!col || col.future)
                return;
            emit('select-bucket', col.key, index);
            if (props.floatingTooltip) {
                if (tooltip.pinned.value && activeIndex.value === index) {
                    tooltip.close();
                }
                else {
                    activateColumn(index, true);
                }
            }
        };
        const onColumnKeydown = (index, e) => {
            if (isImeComposing(e))
                return;
            const cols = layout.value.columns;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onColumnClick(index);
            }
            else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                const dir = e.key === 'ArrowRight' ? 1 : -1;
                let target = index + dir;
                while (target >= 0 && target < cols.length && cols[target]?.future)
                    target += dir;
                if (target >= 0 && target < cols.length) {
                    e.preventDefault();
                    activateColumn(target, false);
                    const el = hostRef.value?.querySelector(`[data-test="lk-bar-column"][data-index="${target}"]`);
                    if (el && typeof el.focus === 'function')
                        el.focus();
                }
            }
        };
        const activeColumn = computed(() => (activeIndex.value !== null ? (layout.value.columns[activeIndex.value] ?? null) : null));
        const activeBucket = computed(() => (activeIndex.value !== null ? (props.buckets[activeIndex.value] ?? null) : null));
        const activeOverlayValues = computed(() => {
            if (activeIndex.value === null)
                return [];
            const idx = activeIndex.value;
            return layout.value.overlayLines
                .map((line) => {
                const node = line.nodes[idx];
                if (!node)
                    return null;
                return { key: line.key, label: line.label, value: node.value, color: line.color, axis: line.axis };
            })
                .filter((item) => item !== null);
        });
        // Close stale tooltip & clear activeIndex when unavailable or out of range;
        // toggling floatingTooltip off closes the tooltip silently without clearing activeIndex.
        watch(() => ({
            floating: props.floatingTooltip,
            unavailable: Boolean(props.error) || (props.loading && props.buckets.length === 0),
            col: activeColumn.value,
            bkt: activeBucket.value,
        }), ({ floating, unavailable, col, bkt }) => {
            if (activeIndex.value === null && !tooltip.open.value)
                return;
            if (unavailable || !col || !bkt || col.future) {
                if (tooltip.open.value) {
                    tooltip.close();
                }
                else if (activeIndex.value !== null) {
                    activeIndex.value = null;
                    emit('hover-bucket', null, null);
                }
                return;
            }
            if (!floating && tooltip.open.value) {
                tooltip.closeSilent();
            }
        }, { flush: 'sync' });
        return () => {
            const l = layout.value;
            const hasBuckets = props.buckets.length > 0;
            let body;
            if (props.error) {
                body = slots.error
                    ? slots.error({ message: props.error })
                    : h('p', { class: 'lk-chart__state lk-chart__state--error', role: 'alert', 'data-test': 'lk-bar-error' }, props.error);
            }
            else if (props.loading && !hasBuckets) {
                body = slots.loading
                    ? slots.loading()
                    : h('p', { class: 'lk-chart__state lk-chart__state--loading', 'data-test': 'lk-bar-loading' }, props.loadingText);
            }
            else if (!hasBuckets) {
                body = slots.empty
                    ? slots.empty()
                    : h('p', { class: 'lk-chart__state lk-chart__state--empty', 'data-test': 'lk-bar-empty' }, props.emptyText);
            }
            else {
                const svgChildren = [];
                // Weekend shading bands
                for (const col of l.columns) {
                    if (!col.weekend)
                        continue;
                    svgChildren.push(h('rect', {
                        key: `wk-${col.index}`,
                        'data-test': 'lk-bar-weekend',
                        x: col.slotX,
                        y: l.plot.top,
                        width: l.slotWidth,
                        height: l.plot.height,
                        class: 'lk-chart-bar__weekend',
                    }));
                }
                // Left Y grid and ticks
                for (let i = 0; i < l.yTicks.length; i += 1) {
                    const tick = l.yTicks[i];
                    svgChildren.push(h('line', {
                        key: `yg-${i}`,
                        x1: l.plot.left,
                        x2: l.plot.left + l.plot.width,
                        y1: tick.y,
                        y2: tick.y,
                        class: 'lk-chart-grid',
                        'stroke-dasharray': i === 0 ? undefined : '3 3',
                        'stroke-width': 1,
                    }), h('text', {
                        key: `yt-${i}`,
                        x: l.plot.left - 8,
                        y: tick.y + 3.5,
                        'text-anchor': 'end',
                        'font-size': 10,
                        class: 'lk-chart-tick',
                    }, fmtAxis(tick.value)));
                }
                // Right Y percentage axis ticks
                if (l.hasRightAxis) {
                    for (let i = 0; i < l.rightAxisTicks.length; i += 1) {
                        const tick = l.rightAxisTicks[i];
                        svgChildren.push(h('text', {
                            key: `rt-${i}`,
                            x: l.plot.left + l.plot.width + 6,
                            y: tick.y + 3.5,
                            'text-anchor': 'start',
                            'font-size': 9.5,
                            class: 'lk-chart-tick',
                        }, fmtRightAxis(tick.value)));
                    }
                }
                // Columns & stacked bar segments
                const effectiveHighlight = highlightedSeries.value !== null
                    && l.legend.some((entry) => entry.key === highlightedSeries.value && !entry.hidden)
                    ? highlightedSeries.value
                    : null;
                for (const col of l.columns) {
                    const isFocusedCol = activeIndex.value === col.index;
                    const colChildren = [
                        h('rect', {
                            x: col.slotX,
                            y: l.plot.top,
                            width: l.slotWidth,
                            height: l.plot.height,
                            fill: 'transparent',
                        }),
                    ];
                    if (isFocusedCol) {
                        colChildren.push(h('rect', {
                            x: col.slotX + 1,
                            y: l.plot.top,
                            width: Math.max(0, l.slotWidth - 2),
                            height: l.plot.height,
                            rx: 3,
                            class: 'lk-chart-bar__focus',
                        }));
                    }
                    if (col.empty && !col.future) {
                        colChildren.push(h('rect', {
                            x: col.barX,
                            y: l.plot.top + l.plot.height - 1,
                            width: col.barWidth,
                            height: 1,
                            fill: 'var(--lk-border-strong)',
                        }));
                    }
                    for (const seg of col.segments) {
                        const isDimmedByLegend = effectiveHighlight !== null && effectiveHighlight !== seg.key;
                        const isDimmedByHover = activeIndex.value !== null && activeIndex.value !== col.index;
                        colChildren.push(h('path', {
                            key: `seg-${col.index}-${seg.key}`,
                            'data-test': 'lk-bar-segment',
                            'data-series': seg.key,
                            d: seg.path,
                            fill: seg.color,
                            class: ['lk-chart-bar__segment', isDimmedByLegend || isDimmedByHover ? 'lk-chart-bar__segment--dimmed' : ''],
                        }));
                    }
                    if (col.showLabel) {
                        colChildren.push(h('text', {
                            x: col.slotCx,
                            y: l.height - 8,
                            'text-anchor': 'middle',
                            'font-size': 10,
                            class: 'lk-chart-tick',
                            fill: col.future ? 'var(--lk-ink-4)' : undefined,
                        }, col.label));
                    }
                    svgChildren.push(h('g', {
                        key: `col-${col.index}`,
                        role: col.future ? undefined : 'button',
                        tabindex: col.future ? undefined : 0,
                        'data-test': 'lk-bar-column',
                        'data-index': col.index,
                        'data-key': col.key,
                        'aria-label': col.future ? undefined : `${col.label}: ${fmtVal(col.total)}`,
                        class: 'lk-chart-bar__column',
                        onMouseenter: () => { if (!tooltip.pinned.value)
                            activateColumn(col.index, false); },
                        onFocus: () => { if (!tooltip.pinned.value)
                            activateColumn(col.index, false); },
                        onBlur: () => { if (!tooltip.pinned.value && activeIndex.value === col.index)
                            clearHover(); },
                        onClick: () => onColumnClick(col.index),
                        onKeydown: (e) => onColumnKeydown(col.index, e),
                    }, colChildren));
                }
                // Overlay trend lines
                for (const line of l.overlayLines) {
                    if (!line.path)
                        continue;
                    svgChildren.push(h('path', {
                        key: `ol-${line.key}`,
                        'data-test': 'lk-bar-overlay-line',
                        'data-line': line.key,
                        d: line.path,
                        fill: 'none',
                        stroke: line.color,
                        'stroke-opacity': line.opacity,
                        'stroke-width': line.strokeWidth,
                        'stroke-dasharray': line.dash,
                        'stroke-linejoin': 'round',
                        'pointer-events': 'none',
                    }));
                    for (const node of line.nodes) {
                        if (!node || (!node.showDot && node.index !== activeIndex.value))
                            continue;
                        svgChildren.push(h('circle', {
                            key: `od-${line.key}-${node.index}`,
                            cx: node.x.toFixed(1),
                            cy: node.y.toFixed(1),
                            r: node.index === activeIndex.value ? 3 : 2,
                            fill: line.color,
                            'fill-opacity': line.opacity,
                            stroke: node.index === activeIndex.value ? 'var(--lk-surface)' : 'none',
                            'stroke-width': node.index === activeIndex.value ? 1.5 : 0,
                            'pointer-events': 'none',
                        }));
                    }
                }
                const hasLegendContent = props.showLegend && (l.legend.length > 0 || l.overlayLines.length > 0 || Boolean(slots['legend-extra']));
                const legendEl = hasLegendContent
                    ? h('div', { class: 'lk-chart-legend', 'data-test': 'lk-bar-legend' }, [
                        ...l.legend.map((entry) => h('button', {
                            key: entry.key,
                            type: 'button',
                            'data-test': 'lk-bar-legend-item',
                            'data-series': entry.key,
                            'aria-pressed': String(!entry.hidden),
                            class: ['lk-chart-legend__item', entry.hidden ? 'lk-chart-legend__item--muted' : ''],
                            onMouseenter: () => { if (!entry.hidden)
                                highlightedSeries.value = entry.key; },
                            onMouseleave: () => { if (highlightedSeries.value === entry.key)
                                highlightedSeries.value = null; },
                            onFocus: () => { if (!entry.hidden)
                                highlightedSeries.value = entry.key; },
                            onBlur: () => { if (highlightedSeries.value === entry.key)
                                highlightedSeries.value = null; },
                            onClick: () => toggleMute(entry.key),
                        }, [
                            h('span', { class: 'lk-chart-legend__swatch', style: { backgroundColor: entry.color } }),
                            h('span', labelOf(entry.key)),
                        ])),
                        ...l.overlayLines.map((line) => h('span', {
                            key: `lg-line-${line.key}`,
                            class: 'lk-chart-legend__line',
                        }, [
                            h('svg', { width: 16, height: 6, 'aria-hidden': 'true' }, [
                                h('line', {
                                    x1: 0,
                                    y1: 3,
                                    x2: 16,
                                    y2: 3,
                                    stroke: line.color,
                                    'stroke-opacity': line.opacity,
                                    'stroke-width': line.strokeWidth,
                                    'stroke-dasharray': line.dash,
                                }),
                            ]),
                            h('span', line.label),
                        ])),
                        slots['legend-extra'] ? slots['legend-extra']() : null,
                        mutedKeys.value.length > 0
                            ? h('button', {
                                type: 'button',
                                'data-test': 'lk-bar-legend-reset',
                                class: 'lk-chart-legend__reset',
                                onClick: resetMuted,
                            }, '恢复全部')
                            : null,
                    ])
                    : null;
                body = [
                    h('svg', {
                        ref: setSvgRef,
                        role: 'group',
                        'aria-label': props.ariaLabel,
                        'data-test': 'lk-bar-svg',
                        viewBox: `0 0 ${l.width} ${l.height}`,
                        class: 'lk-chart__svg',
                        onMouseleave: clearHover,
                    }, svgChildren),
                    legendEl,
                ];
            }
            const col = activeColumn.value;
            const bkt = activeBucket.value;
            const tip = props.floatingTooltip && !props.error && !(props.loading && !hasBuckets) && hasBuckets && tooltip.open.value && col && bkt && !col.future
                ? maybeTeleport(props.teleportTo, h('div', {
                    ref: setTipRef,
                    role: tooltip.pinned.value ? 'dialog' : 'tooltip',
                    'data-test': 'lk-bar-tooltip',
                    class: 'lk-chart-tooltip',
                    style: tooltip.panelStyle.value,
                }, slots.tooltip
                    ? [slots.tooltip({
                            column: col,
                            bucket: bkt,
                            overlayValues: activeOverlayValues.value,
                            close: () => tooltip.close(),
                        })]
                    : [
                        h('div', { class: 'lk-chart-tooltip__header' }, [
                            h('span', { class: 'lk-chart-tooltip__title' }, props.formatTooltipTitle ? props.formatTooltipTitle(bkt) : bkt.key),
                            h('span', { class: 'lk-chart-tooltip__total' }, fmtVal(col.total)),
                            tooltip.pinned.value
                                ? h('button', {
                                    type: 'button',
                                    class: 'lk-chart-tooltip__close',
                                    'aria-label': '关闭提示',
                                    'data-test': 'lk-bar-tooltip-close',
                                    onClick: () => tooltip.close(),
                                }, [renderCloseIcon(12)])
                                : null,
                        ]),
                        col.segments.length > 0 || activeOverlayValues.value.length > 0
                            ? h('div', { class: 'lk-chart-tooltip__rows' }, [
                                ...[...col.segments].reverse().map((seg) => h('div', {
                                    key: `t-seg-${seg.key}`,
                                    class: 'lk-chart-tooltip__row',
                                }, [
                                    h('span', { class: 'lk-chart-tooltip__swatch', style: { backgroundColor: seg.color } }),
                                    h('span', { class: 'lk-chart-tooltip__name' }, seg.key === '__single__' ? col.label : labelOf(seg.key)),
                                    h('span', { class: 'lk-chart-tooltip__val' }, fmtVal(seg.value)),
                                ])),
                                ...activeOverlayValues.value.map((ov) => h('div', {
                                    key: `t-ov-${ov.key}`,
                                    class: 'lk-chart-tooltip__row',
                                }, [
                                    h('span', { class: 'lk-chart-tooltip__swatch', style: { backgroundColor: ov.color } }),
                                    h('span', { class: 'lk-chart-tooltip__name' }, ov.label),
                                    h('span', { class: 'lk-chart-tooltip__val' }, ov.axis === 'right' ? fmtRightAxis(ov.value) : fmtVal(ov.value)),
                                ])),
                            ])
                            : null,
                    ]))
                : null;
            return h('div', mergeProps(attrs, {
                ref: setHostRef,
                class: ['lk-chart', 'lk-chart-bar'],
                'data-test': 'lk-stacked-bar-chart',
            }), [body, tip]);
        };
    },
});
