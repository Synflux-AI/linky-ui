import { defineComponent, h, type PropType } from 'vue'
import type { SortDirection } from '../core/sort.js'
import { renderSortIcon } from './_icons.js'

export type LkTableSortAlign = 'left' | 'right'

export interface LkTableSortButtonProps {
  label?: string
  direction: SortDirection
  align?: LkTableSortAlign
  disabled?: boolean
}

export const LkTableSortButton = defineComponent({
  name: 'LkTableSortButton',
  props: {
    label: { type: String, default: undefined },
    direction: { type: null as unknown as PropType<SortDirection>, default: null },
    align: { type: String as PropType<LkTableSortAlign>, default: 'left' },
    disabled: { type: Boolean, default: false },
  },
  emits: { click: (_event: MouseEvent) => true },
  setup(props, { emit, slots }) {
    return () => {
      const stateText = props.direction === 'asc'
        ? '当前升序'
        : props.direction === 'desc'
          ? '当前降序'
          : '未排序'
      const ariaLabel = props.label ? `${props.label}，${stateText}` : `排序，${stateText}`

      return h('button', {
        type: 'button',
        disabled: props.disabled,
        'aria-label': ariaLabel,
        class: [
          'lk-sort-btn',
          props.direction !== null && 'lk-sort-btn--active',
          props.align === 'right' && 'lk-sort-btn--right',
        ],
        onClick: (e: MouseEvent) => { if (!props.disabled) emit('click', e) },
      }, [
        slots.default ? slots.default() : (props.label ?? null),
        renderSortIcon(props.direction, 12),
      ])
    }
  },
})
