import { computed, defineComponent, h, mergeProps, } from 'vue';
import { computeWaterfallLayout, } from '../core/charts/mini.js';
function defaultDurationText(ms) {
    if (ms === null || !Number.isFinite(ms))
        return '—';
    if (ms === 0)
        return '<1ms';
    if (ms < 1000)
        return `${Math.round(ms)}ms`;
    return ms < 60_000 ? `${Math.round(ms / 100) / 10}s` : `${Math.round(ms / 1000)}s`;
}
function formatTickText(ms) {
    if (ms === 0)
        return '0';
    if (ms < 1)
        return '<1ms';
    if (ms < 1000)
        return `${ms < 10 ? Math.round(ms * 10) / 10 : Math.round(ms)}ms`;
    return ms < 60_000 ? `${Math.round(ms / 100) / 10}s` : `${Math.round(ms / 1000)}s`;
}
function tickAlignStyle(position) {
    return {
        left: `${position * 100}%`,
        transform: position === 0 ? 'none' : position === 1 ? 'translateX(-100%)' : 'translateX(-50%)',
    };
}
export const LkLatencyWaterfall = defineComponent({
    name: 'LkLatencyWaterfall',
    inheritAttrs: false,
    props: {
        segments: { type: Array, required: true },
        markers: { type: Array, default: undefined },
        variant: { type: String, default: 'rows' },
        showAxis: { type: Boolean, default: true },
        showTotal: { type: Boolean, default: true },
        totalLabel: { type: String, default: '合计' },
        emptyText: { type: String, default: '暂无阶段耗时数据' },
        formatDuration: { type: Function, default: undefined },
        height: { type: Number, default: 12 },
        ariaLabel: { type: String, default: '阶段耗时瀑布图' },
    },
    setup(props, { attrs }) {
        const layout = computed(() => computeWaterfallLayout(props.segments, {
            markers: props.markers,
        }));
        const fmtDuration = (ms) => (props.formatDuration ? props.formatDuration(ms) : defaultDurationText(ms));
        return () => {
            const l = layout.value;
            if (!l.hasData) {
                return h('p', mergeProps(attrs, {
                    class: ['lk-chart-waterfall__empty'],
                    'data-test': 'lk-waterfall-empty',
                }), props.emptyText);
            }
            if (props.variant === 'compact') {
                const trackH = Math.max(6, props.height);
                const children = [
                    h('rect', { x: 0, y: 0, width: 100, height: trackH, rx: 2, fill: 'var(--lk-canvas)', stroke: 'var(--lk-border)', 'stroke-width': 0.5 }),
                ];
                for (const seg of l.segments) {
                    if (!seg.present || seg.widthPct <= 0)
                        continue;
                    children.push(h('rect', {
                        key: `c-${seg.key}`,
                        'data-test': 'lk-waterfall-segment',
                        'data-waterfall-phase': seg.key,
                        x: seg.offsetPct.toFixed(2),
                        y: 1,
                        width: seg.widthPct.toFixed(2),
                        height: Math.max(1, trackH - 2),
                        rx: 1,
                        fill: seg.color,
                    }));
                }
                for (const marker of l.markers) {
                    if (marker.markerPct === null)
                        continue;
                    children.push(h('line', {
                        key: `cm-${marker.key}`,
                        'data-test': 'lk-waterfall-marker',
                        x1: marker.markerPct.toFixed(2),
                        x2: marker.markerPct.toFixed(2),
                        y1: 0,
                        y2: trackH,
                        stroke: marker.color,
                        'stroke-width': 1.2,
                    }));
                }
                return h('div', mergeProps(attrs, {
                    class: ['lk-chart-waterfall', 'lk-chart-waterfall--compact'],
                    'data-test': 'lk-waterfall-compact',
                }), [
                    h('svg', {
                        role: 'img',
                        'aria-label': props.ariaLabel,
                        viewBox: `0 0 100 ${trackH}`,
                        preserveAspectRatio: 'none',
                        height: trackH,
                        class: 'lk-chart-waterfall__svg',
                    }, children),
                ]);
            }
            const gridTicks = l.ticks.filter((t) => t.position > 0 && t.position < 1);
            const renderGridLines = () => gridTicks.map((t) => h('line', {
                key: `g-${t.position}`,
                x1: (t.position * 100).toFixed(2),
                x2: (t.position * 100).toFixed(2),
                y1: 0,
                y2: 12,
                stroke: 'var(--lk-border)',
                'stroke-width': 0.5,
            }));
            const rows = [];
            for (const seg of l.segments) {
                rows.push(h('div', {
                    key: `seg-${seg.key}`,
                    class: 'lk-chart-waterfall__row',
                    'data-waterfall-phase': seg.key,
                }, [
                    h('dt', { class: 'lk-chart-waterfall__label' }, [
                        h('span', { class: 'lk-chart-waterfall__swatch', style: { backgroundColor: seg.color } }),
                        h('span', seg.label),
                    ]),
                    h('dd', { class: 'lk-chart-waterfall__track' }, [
                        h('svg', {
                            viewBox: '0 0 100 12',
                            preserveAspectRatio: 'none',
                            class: 'lk-chart-waterfall__svg',
                            'aria-hidden': 'true',
                        }, [
                            ...renderGridLines(),
                            seg.present && seg.widthPct > 0
                                ? h('rect', {
                                    'data-test': 'lk-waterfall-segment',
                                    x: seg.offsetPct.toFixed(2),
                                    y: 1.5,
                                    width: seg.widthPct.toFixed(2),
                                    height: 9,
                                    rx: 1,
                                    fill: seg.color,
                                })
                                : null,
                        ]),
                    ]),
                    h('dd', { class: 'lk-chart-waterfall__value' }, fmtDuration(seg.durationMs)),
                ]));
            }
            for (const marker of l.markers) {
                rows.push(h('div', {
                    key: `mk-${marker.key}`,
                    class: 'lk-chart-waterfall__row',
                    'data-waterfall-phase': marker.key,
                }, [
                    h('dt', { class: 'lk-chart-waterfall__label' }, [
                        h('span', { class: 'lk-chart-waterfall__marker-swatch', style: { backgroundColor: marker.color } }),
                        h('span', marker.label),
                    ]),
                    h('dd', { class: 'lk-chart-waterfall__track' }, [
                        h('svg', {
                            viewBox: '0 0 100 12',
                            preserveAspectRatio: 'none',
                            class: 'lk-chart-waterfall__svg',
                            'aria-hidden': 'true',
                        }, [
                            ...renderGridLines(),
                            marker.markerPct !== null && marker.leadWidthPct > 0
                                ? h('rect', {
                                    'data-test': 'lk-waterfall-marker-lead',
                                    x: marker.leadOffsetPct.toFixed(2),
                                    y: 1.5,
                                    width: marker.leadWidthPct.toFixed(2),
                                    height: 9,
                                    rx: 1,
                                    fill: marker.color,
                                    'fill-opacity': 0.35,
                                })
                                : null,
                            marker.markerPct !== null
                                ? h('line', {
                                    'data-test': 'lk-waterfall-marker',
                                    x1: marker.markerPct.toFixed(2),
                                    x2: marker.markerPct.toFixed(2),
                                    y1: 0,
                                    y2: 12,
                                    stroke: marker.color,
                                    'stroke-width': 1.5,
                                })
                                : null,
                        ]),
                    ]),
                    h('dd', {
                        'data-test': `lk-waterfall-marker-value-${marker.key}`,
                        class: ['lk-chart-waterfall__value', marker.notApplicable ? 'lk-chart-waterfall__value--muted' : ''],
                    }, marker.notApplicable ? '不适用' : fmtDuration(marker.offsetMs)),
                ]));
            }
            return h('div', mergeProps(attrs, {
                class: 'lk-chart-waterfall',
                role: 'region',
                'aria-label': props.ariaLabel,
                'data-test': 'lk-latency-waterfall',
            }), [
                props.showAxis
                    ? h('div', { class: 'lk-chart-waterfall__axis-row', 'data-test': 'lk-waterfall-axis' }, [
                        h('span', { class: 'lk-chart-waterfall__axis-label' }, '阶段'),
                        h('div', { class: 'lk-chart-waterfall__axis' }, l.ticks.map((tick) => h('span', {
                            key: tick.position,
                            class: 'lk-chart-waterfall__tick',
                            style: tickAlignStyle(tick.position),
                        }, formatTickText(tick.valueMs)))),
                        h('span', { class: 'lk-chart-waterfall__axis-label lk-chart-waterfall__axis-label--right' }, '耗时'),
                    ])
                    : null,
                h('dl', { class: 'lk-chart-waterfall__list' }, rows),
                props.showTotal && l.hasPhaseData
                    ? h('p', { class: 'lk-chart-waterfall__total', 'data-test': 'lk-waterfall-total' }, [
                        h('span', props.totalLabel),
                        h('span', fmtDuration(l.totalMs)),
                    ])
                    : null,
            ]);
        };
    },
});
