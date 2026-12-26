import { defineComponent, h, mergeProps, type PropType, type SlotsType, type VNodeChild } from 'vue'
import type { SortDirection } from '../core/sort.js'
import { renderSortIcon } from './_icons.js'

export type LkTableSortAlign = 'left' | 'center' | 'right'
export type LkTableSortIconPosition = 'end' | 'start' | 'auto'

export interface LkTableSortButtonProps {
  label?: string
  direction: SortDirection
  align?: LkTableSortAlign
  pill?: boolean
  disabled?: boolean
  iconPosition?: LkTableSortIconPosition
  block?: boolean
}

export const LkTableSortButton = defineComponent({
  name: 'LkTableSortButton',
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    direction: { type: null as unknown as PropType<SortDirection>, default: null },
    align: { type: String as PropType<LkTableSortAlign>, default: 'left' },
    pill: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    iconPosition: { type: String as PropType<LkTableSortIconPosition>, default: 'end' },
    block: { type: Boolean, default: false },
  },
  emits: { click: (_event: MouseEvent) => true },
  slots: Object as SlotsType<{
    default?: () => VNodeChild
    icon?: (props: { direction: SortDirection }) => VNodeChild
  }>,
  setup(props, { attrs, emit, slots }) {
    return () => {
      const stateText = props.direction === 'asc'
        ? '当前升序'
        : props.direction === 'desc'
          ? '当前降序'
          : '未排序'
      const computedAriaLabel = attrs['aria-label'] != null
        ? undefined
        : props.label
          ? `${props.label}，${stateText}`
          : !slots.default
            ? `排序，${stateText}`
            : undefined

      const iconFirst = props.iconPosition === 'start' || (props.iconPosition === 'auto' && props.align === 'right')
      const labelNode = slots.default ? slots.default() : (props.label ?? null)
      const iconNode = slots.icon ? slots.icon({ direction: props.direction }) : renderSortIcon(props.direction, 12)

      return h('button', mergeProps(attrs, {
        type: 'button',
        disabled: props.disabled,
        ...(computedAriaLabel ? { 'aria-label': computedAriaLabel } : {}),
        class: [
          'lk-sort-btn',
          props.direction !== null && 'lk-sort-btn--active',
          props.align === 'center' && 'lk-sort-btn--center',
          props.align === 'right' && 'lk-sort-btn--right',
          props.block && 'lk-sort-btn--block',
          props.pill && 'lk-sort-btn--pill',
        ],
        onClick: (e: MouseEvent) => { if (!props.disabled) emit('click', e) },
      }), iconFirst ? [iconNode, labelNode] : [labelNode, iconNode])
    }
  },
})
