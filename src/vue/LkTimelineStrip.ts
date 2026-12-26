import {
  computed,
  defineComponent,
  h,
  mergeProps,
  onBeforeUnmount,
  ref,
  type PropType,
} from 'vue'
import {
  computeTimelineLayout,
  type TimelineSegmentInput,
  type TimelineSegmentLayout,
} from '../core/charts/mini.js'
import { isImeComposing } from '../core/overlayStack.js'
import { resolveElement } from './_popover.js'

export interface LkTimelineStripProps {
  items: readonly TimelineSegmentInput[]
  width?: number | string
  height?: number
  gap?: number
  radius?: number
  maxValue?: number
  domainStart?: number
  domainEnd?: number
  activeIndex?: number | null
  ariaLabel?: string
  emptyText?: string
}

export const LkTimelineStrip = defineComponent({
  name: 'LkTimelineStrip',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly TimelineSegmentInput[]>, required: true },
    width: { type: [Number, String] as PropType<number | string>, default: '100%' },
    height: { type: Number, default: 16 },
    gap: { type: Number, default: 1.5 },
    radius: { type: Number, default: 1.5 },
    maxValue: { type: Number as PropType<number | undefined>, default: undefined },
    domainStart: { type: Number as PropType<number | undefined>, default: undefined },
    domainEnd: { type: Number as PropType<number | undefined>, default: undefined },
    activeIndex: { type: Number as PropType<number | null | undefined>, default: null },
    ariaLabel: { type: String, default: '时间轴' },
    emptyText: { type: String, default: '—' },
  },
  emits: {
    hover: (_index: number | null) => true,
    select: (_index: number, _segment: TimelineSegmentLayout) => true,
  },
  setup(props, { attrs, emit }) {
    const hostRef = ref<HTMLElement | null>(null)
    const setHostRef = (el: unknown) => { hostRef.value = resolveElement(el) }
    let touchTimer: ReturnType<typeof setTimeout> | null = null

    const clearTouchTimer = () => {
      if (touchTimer !== null) {
        globalThis.clearTimeout(touchTimer)
        touchTimer = null
      }
    }

    const numericWidth = computed(() => {
      if (typeof props.width === 'number' && Number.isFinite(props.width) && props.width > 0) return props.width
      return Math.max(120, props.items.length * 8)
    })

    const layout = computed(() => computeTimelineLayout(props.items, {
      width: numericWidth.value,
      height: props.height,
      gap: props.gap,
      radius: props.radius,
      maxValue: props.maxValue,
      domainStart: props.domainStart,
      domainEnd: props.domainEnd,
    }))

    const onPointerDown = (seg: TimelineSegmentLayout, e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
      clearTouchTimer()
      emit('hover', seg.index)
      touchTimer = globalThis.setTimeout(() => {
        touchTimer = null
        emit('hover', null)
      }, 2400)
    }

    const onKeydown = (renderIdx: number, seg: TimelineSegmentLayout, e: KeyboardEvent) => {
      if (isImeComposing(e)) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        emit('select', seg.index, seg)
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const nextRenderIdx = renderIdx + (e.key === 'ArrowRight' ? 1 : -1)
        const nextSeg = layout.value.segments[nextRenderIdx]
        if (nextSeg) {
          e.preventDefault()
          emit('hover', nextSeg.index)
          const el = hostRef.value?.querySelector(`[data-test="lk-timeline-segment"][data-index="${nextSeg.index}"]`) as HTMLElement | null
          if (el && typeof el.focus === 'function') el.focus()
        }
      }
    }

    onBeforeUnmount(clearTouchTimer)

    return () => {
      const l = layout.value
      if (l.segments.length === 0) {
        return h('span', mergeProps(attrs, {
          class: ['lk-chart-timeline', 'lk-chart-timeline__empty'],
          'data-test': 'lk-timeline-empty',
        }), props.emptyText)
      }

      const styleWidth = typeof props.width === 'number' ? `${props.width}px` : props.width
      return h('span', mergeProps(attrs, {
        ref: setHostRef,
        class: 'lk-chart-timeline',
        style: { width: styleWidth },
        onMouseleave: () => {
          clearTouchTimer()
          emit('hover', null)
        },
      }), [
        h('svg', {
          role: 'group',
          'aria-label': props.ariaLabel,
          'data-test': 'lk-timeline-strip',
          'data-mode': l.mode,
          width: typeof props.width === 'number' ? props.width : '100%',
          height: l.height,
          viewBox: `0 0 ${l.width} ${l.height}`,
          preserveAspectRatio: typeof props.width === 'number' ? undefined : 'none',
          class: 'lk-chart-timeline__svg',
        }, l.segments.map((seg, renderIdx) => h('rect', {
          key: seg.key,
          tabindex: 0,
          'data-test': 'lk-timeline-segment',
          'data-index': seg.index,
          'data-tone': seg.tone,
          'aria-label': seg.label || `分段 ${seg.index + 1}`,
          x: seg.x.toFixed(2),
          y: seg.y.toFixed(2),
          width: seg.width.toFixed(2),
          height: Math.max(1, seg.height).toFixed(2),
          rx: seg.radius,
          fill: seg.color,
          'fill-opacity': props.activeIndex !== null && props.activeIndex !== undefined && props.activeIndex !== seg.index
            ? seg.opacity * 0.45
            : seg.opacity,
          stroke: seg.borderColor,
          'stroke-width': seg.borderColor !== 'transparent' ? 1 : 0,
          'stroke-dasharray': seg.borderStyle === 'dashed' ? '2 1.5' : undefined,
          class: 'lk-chart-timeline__seg',
          onMouseenter: () => emit('hover', seg.index),
          onFocus: () => emit('hover', seg.index),
          onBlur: () => emit('hover', null),
          onPointerdown: (e: PointerEvent) => onPointerDown(seg, e),
          onClick: () => emit('select', seg.index, seg),
          onKeydown: (e: KeyboardEvent) => onKeydown(renderIdx, seg, e),
        }))),
      ])
    }
  },
})
