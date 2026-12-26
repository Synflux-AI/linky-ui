import { computed, defineComponent, h, mergeProps, ref, watch, } from 'vue';
import { computeAvailabilityLayout, } from '../core/charts/mini.js';
import { isImeComposing } from '../core/overlayStack.js';
import { useChartTooltip } from './_chartTooltip.js';
import { maybeTeleport } from './_overlay.js';
import { resolveElement } from './_popover.js';
export const LkAvailabilityBars = defineComponent({
    name: 'LkAvailabilityBars',
    inheritAttrs: false,
    props: {
        items: { type: Array, required: true },
        width: { type: Number, default: 160 },
        height: { type: Number, default: undefined },
        size: { type: String, default: 'md' },
        gap: { type: Number, default: 1.5 },
        radius: { type: Number, default: 1.5 },
        pendingFrom: { type: Number, default: undefined },
        activeIndex: { type: Number, default: null },
        showSummary: { type: Boolean, default: true },
        summaryLabel: { type: String, default: undefined },
        emptyText: { type: String, default: '—' },
        ariaLabel: { type: String, default: '可用性状态条' },
        teleportTo: { type: [String, Boolean], default: 'body' },
    },
    emits: {
        hover: (_index) => true,
        select: (_index, _segment) => true,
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
        const localIdx = ref(null);
        const tooltip = useChartTooltip({
            hostRef,
            panelRef: tipRef,
            placement: () => 'top-start',
            offset: 6,
            padding: 8,
            onDismiss: () => {
                localIdx.value = null;
                emit('hover', null);
            },
        });
        const barHeight = computed(() => props.height ?? (props.size === 'sm' ? 12 : 16));
        const layout = computed(() => computeAvailabilityLayout(props.items, {
            width: props.width,
            height: barHeight.value,
            gap: props.gap,
            radius: props.radius,
            pendingFrom: props.pendingFrom,
        }));
        const displayIdx = computed(() => (props.activeIndex !== null && props.activeIndex !== undefined ? props.activeIndex : localIdx.value));
        const activeSegment = computed(() => (displayIdx.value !== null ? (layout.value.segments[displayIdx.value] ?? null) : null));
        // Close stale tooltip & clear localIdx when items shrink out of range or become empty.
        watch([() => layout.value.segments.length, activeSegment], ([len, seg]) => {
            if (localIdx.value !== null && localIdx.value >= len) {
                localIdx.value = null;
                if (!tooltip.open.value)
                    emit('hover', null);
            }
            if (tooltip.open.value && (!seg || len === 0)) {
                tooltip.close();
            }
        }, { flush: 'sync' });
        const showTooltipFor = (seg) => {
            localIdx.value = seg.index;
            emit('hover', seg.index);
            const svgEl = svgRef.value;
            const rect = svgEl?.getBoundingClientRect();
            if (!rect || rect.width <= 0 || rect.height <= 0) {
                tooltip.showAt({ top: 0, left: seg.x + seg.width / 2, width: seg.width, height: seg.height }, false);
                return;
            }
            const scaleX = rect.width / layout.value.width;
            tooltip.showAt({
                top: rect.top,
                left: rect.left + (seg.x + seg.width / 2) * scaleX,
                width: 1,
                height: rect.height,
            }, false);
        };
        const onLeave = () => {
            localIdx.value = null;
            tooltip.close();
        };
        const onBarKeydown = (seg, e) => {
            if (isImeComposing(e))
                return;
            const segs = layout.value.segments;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                emit('select', seg.index, seg);
                showTooltipFor(seg);
            }
            else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                const nextIdx = seg.index + (e.key === 'ArrowRight' ? 1 : -1);
                const nextSeg = segs[nextIdx];
                if (nextSeg) {
                    e.preventDefault();
                    showTooltipFor(nextSeg);
                    const el = hostRef.value?.querySelector(`[data-test="lk-avail-bar"][data-index="${nextIdx}"]`);
                    if (el && typeof el.focus === 'function')
                        el.focus();
                }
            }
        };
        const statusText = (seg) => {
            if (seg.future)
                return '待探测';
            if (seg.rate === null)
                return '无数据';
            const base = `可用率 ${seg.rate.toFixed(1)}%`;
            return seg.pending ? `${base}（进行中）` : base;
        };
        return () => {
            const l = layout.value;
            if (l.segments.length === 0) {
                return h('span', mergeProps(attrs, {
                    class: ['lk-chart-avail', 'lk-chart-avail__empty'],
                    'data-test': 'lk-avail-empty',
                }), props.emptyText);
            }
            const summary = l.summary;
            const summaryEl = props.showSummary
                ? (slots.summary
                    ? slots.summary({ summary })
                    : h('span', { class: 'lk-chart-avail__summary', 'data-test': 'lk-avail-summary' }, [
                        props.summaryLabel ? h('span', { class: 'lk-chart-avail__counts' }, props.summaryLabel) : null,
                        h('span', { class: 'lk-chart-avail__rate' }, summary.rate !== null ? `${summary.rate.toFixed(1)}%` : props.emptyText),
                        summary.hasCounts && summary.ok !== null && summary.total !== null
                            ? h('span', { class: 'lk-chart-avail__counts', 'data-test': 'lk-avail-counts' }, `(${summary.ok}/${summary.total})`)
                            : null,
                    ]))
                : null;
            const seg = activeSegment.value;
            const tip = tooltip.open.value && seg
                ? maybeTeleport(props.teleportTo, h('div', {
                    ref: setTipRef,
                    role: 'tooltip',
                    'data-test': 'lk-avail-tooltip',
                    class: 'lk-chart-tooltip',
                    style: tooltip.panelStyle.value,
                }, slots.tooltip
                    ? [slots.tooltip({ segment: seg })]
                    : [
                        seg.label
                            ? h('div', { class: 'lk-chart-tooltip__header' }, [
                                h('span', { class: 'lk-chart-tooltip__title' }, seg.label),
                            ])
                            : null,
                        h('div', { class: 'lk-chart-tooltip__row' }, [
                            h('span', { class: 'lk-chart-tooltip__swatch', style: { backgroundColor: seg.color } }),
                            h('span', { class: 'lk-chart-tooltip__val' }, statusText(seg)),
                            seg.ok !== null && seg.total !== null
                                ? h('span', { class: 'lk-chart-tooltip__note', 'data-test': 'lk-avail-tip-counts' }, `${seg.ok}/${seg.total}`)
                                : null,
                        ]),
                    ]))
                : null;
            return h('span', mergeProps(attrs, {
                ref: setHostRef,
                class: 'lk-chart-avail',
                'data-test': 'lk-availability-bars',
                onMouseleave: onLeave,
            }), [
                h('span', { class: 'lk-chart-avail__strip' }, [
                    h('svg', {
                        ref: setSvgRef,
                        role: 'group',
                        'aria-label': props.ariaLabel,
                        'data-test': 'lk-avail-svg',
                        width: l.width,
                        height: l.height,
                        viewBox: `0 0 ${l.width} ${l.height}`,
                        class: 'lk-chart-timeline__svg',
                    }, l.segments.map((s) => h('rect', {
                        key: s.key,
                        role: 'button',
                        tabindex: 0,
                        'data-test': 'lk-avail-bar',
                        'data-index': s.index,
                        'data-level': s.level,
                        'aria-label': `${s.label ? `${s.label} ` : ''}${statusText(s)}${s.ok !== null && s.total !== null ? ` (${s.ok}/${s.total})` : ''}`,
                        x: s.x.toFixed(2),
                        y: s.y,
                        width: Math.max(0.5, s.width).toFixed(2),
                        height: s.height,
                        rx: s.radius,
                        fill: s.color,
                        'fill-opacity': s.fillOpacity,
                        stroke: s.stroke,
                        'stroke-width': s.pending ? 1 : 0,
                        'stroke-dasharray': s.strokeStyle === 'dashed' ? '2 1.5' : undefined,
                        class: 'lk-chart-avail__bar',
                        onMouseenter: () => showTooltipFor(s),
                        onFocus: () => showTooltipFor(s),
                        onBlur: onLeave,
                        onClick: () => emit('select', s.index, s),
                        onKeydown: (e) => onBarKeydown(s, e),
                    }))),
                ]),
                summaryEl,
                tip,
            ]);
        };
    },
});
