import { computed, defineComponent, h, mergeProps } from 'vue';
import { computeSparklinePath } from '../core/charts/mini.js';
export const LkSparkline = defineComponent({
    name: 'LkSparkline',
    inheritAttrs: false,
    props: {
        values: { type: Array, required: true },
        width: { type: Number, default: 64 },
        height: { type: Number, default: 20 },
        padding: { type: Number, default: 2 },
        color: { type: String, default: 'var(--lk-ink-4)' },
        strokeWidth: { type: Number, default: 1.5 },
        showArea: { type: Boolean, default: false },
        areaOpacity: { type: Number, default: 0.14 },
        showEndDot: { type: Boolean, default: false },
        min: { type: Number, default: undefined },
        max: { type: Number, default: undefined },
        nullMode: { type: String, default: 'break' },
        emptyText: { type: String, default: '—' },
        ariaLabel: { type: String, default: '趋势折线' },
    },
    setup(props, { attrs }) {
        const geom = computed(() => computeSparklinePath(props.values, {
            width: props.width,
            height: props.height,
            padding: props.padding,
            min: props.min,
            max: props.max,
            nullMode: props.nullMode,
        }));
        return () => {
            const g = geom.value;
            if (g.isEmpty) {
                return h('span', mergeProps(attrs, {
                    class: ['lk-chart-sparkline', 'lk-chart-sparkline__empty'],
                    'data-test': 'lk-sparkline-empty',
                }), props.emptyText);
            }
            const children = [];
            if (props.showArea && g.areaPath) {
                children.push(h('path', {
                    'data-test': 'lk-sparkline-area',
                    d: g.areaPath,
                    fill: props.color,
                    'fill-opacity': props.areaOpacity,
                    stroke: 'none',
                }));
            }
            if (g.linePath) {
                children.push(h('path', {
                    'data-test': 'lk-sparkline-line',
                    d: g.linePath,
                    fill: 'none',
                    stroke: props.color,
                    'stroke-width': props.strokeWidth,
                    'stroke-linejoin': 'round',
                    'stroke-linecap': 'round',
                }));
            }
            const dotRadius = Math.max(1.5, props.strokeWidth + 0.5);
            const renderedDotIndices = new Set();
            for (const dot of g.isolatedPoints) {
                renderedDotIndices.add(dot.index);
                children.push(h('circle', {
                    key: `iso-${dot.index}`,
                    'data-test': 'lk-sparkline-dot',
                    cx: dot.x.toFixed(1),
                    cy: dot.y.toFixed(1),
                    r: dotRadius,
                    fill: props.color,
                }));
            }
            if (props.showEndDot) {
                const endDot = g.points[g.points.length - 1];
                if (endDot && !renderedDotIndices.has(endDot.index)) {
                    children.push(h('circle', {
                        key: `end-${endDot.index}`,
                        'data-test': 'lk-sparkline-dot',
                        cx: endDot.x.toFixed(1),
                        cy: endDot.y.toFixed(1),
                        r: dotRadius,
                        fill: props.color,
                    }));
                }
            }
            return h('span', mergeProps(attrs, { class: 'lk-chart-sparkline' }), [
                h('svg', {
                    role: 'img',
                    'aria-label': props.ariaLabel,
                    'data-test': 'lk-sparkline',
                    width: g.width,
                    height: g.height,
                    viewBox: `0 0 ${g.width} ${g.height}`,
                    preserveAspectRatio: 'none',
                    class: 'lk-chart-sparkline__svg',
                }, children),
            ]);
        };
    },
});
