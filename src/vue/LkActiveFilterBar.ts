import { Fragment, defineComponent, h, type PropType, type SlotsType, type VNodeChild } from 'vue'
import { renderCloseIcon } from './_icons.js'

export type LkActiveFilterTone = 'neutral' | 'brand' | 'danger'

export interface LkActiveFilterItem {
  key: string
  label: string
  value: string | readonly string[]
  code?: string
  negated?: boolean
  note?: string
  tone?: LkActiveFilterTone
}

export interface LkActiveFilterBarProps {
  items: readonly LkActiveFilterItem[]
  prefixLabel?: string
  clearLabel?: string
  showClear?: boolean
}

function formatValue(value: string | readonly string[]): string {
  return typeof value === 'string' ? value : value.join('、')
}

export const LkActiveFilterBar = defineComponent({
  name: 'LkActiveFilterBar',
  props: {
    items: { type: Array as PropType<readonly LkActiveFilterItem[]>, required: true },
    prefixLabel: { type: String, default: '筛选' },
    clearLabel: { type: String, default: '清空' },
    showClear: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  emits: {
    remove: (_key: string) => true,
    clear: () => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNodeChild
    chip?: (props: {
      item: LkActiveFilterItem
      displayLabel: string
      valueText: string
      tone: LkActiveFilterTone
      remove: () => void
    }) => VNodeChild
    value?: (props: { item: LkActiveFilterItem; text: string }) => VNodeChild
  }>,
  setup(props, { emit, slots }) {
    return () => {
      if (props.items.length === 0) return null
      const shouldShowClear = props.showClear ?? props.items.length > 1

      return h('div', { class: 'lk-filter-bar', 'data-test': 'active-filters' }, [
        props.prefixLabel
          ? h('span', { class: 'lk-filter-bar__prefix' }, props.prefixLabel)
          : null,
        ...props.items.map((item) => {
          const displayLabel = item.negated ? `排除${item.label}` : item.label
          const effectiveTone: LkActiveFilterTone = item.tone ?? (item.negated ? 'danger' : 'neutral')
          const valueText = formatValue(item.value)
          const remove = () => emit('remove', item.key)
          if (slots.chip) {
            return h(Fragment, { key: item.key }, [slots.chip({ item, displayLabel, valueText, tone: effectiveTone, remove })])
          }
          return h('span', {
            key: item.key,
            'data-test': 'active-filter-chip',
            class: [
              'lk-filter-bar__chip',
              effectiveTone === 'brand' && 'lk-filter-bar__chip--brand',
              effectiveTone === 'danger' && 'lk-filter-bar__chip--danger',
            ],
          }, [
            h('span', {
              class: ['lk-filter-bar__chip-label', item.negated && 'is-negated'],
            }, displayLabel),
            slots.value || valueText || !item.code
              ? h('span', { class: 'lk-filter-bar__chip-value' }, slots.value ? [slots.value({ item, text: valueText })] : valueText)
              : null,
            item.code
              ? h('code', { class: 'lk-filter-bar__chip-code' }, item.code)
              : null,
            item.note ? h('span', { class: 'lk-filter-bar__chip-note' }, item.note) : null,
            h('button', {
              type: 'button',
              class: 'lk-filter-bar__chip-remove',
              'aria-label': `移除${displayLabel}筛选`,
              onClick: remove,
            }, [renderCloseIcon(12)]),
          ])
        }),
        shouldShowClear
          ? h('button', {
              type: 'button',
              class: 'lk-filter-bar__clear',
              'data-test': 'active-filters-clear',
              onClick: () => emit('clear'),
            }, props.clearLabel)
          : null,
        slots.default
          ? h('span', { class: 'lk-filter-bar__footnote' }, [slots.default()])
          : null,
      ])
    }
  },
})
