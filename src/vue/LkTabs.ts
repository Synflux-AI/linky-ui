import {
  defineComponent,
  h,
  ref,
  type AllowedComponentProps,
  type ComponentCustomProps,
  type HTMLAttributes,
  type PropType,
  type VNode,
  type VNodeProps,
} from 'vue'

export type LkTabItem<T = string | number> = {
  value: T
  label: string
  count?: number | string
  disabled?: boolean
}

export interface LkTabsProps<T = string | number> {
  modelValue: T
  items: readonly LkTabItem<T>[]
  ariaLabel?: string
}

type LkTabsCallProps<T extends string | number> = LkTabsProps<T> & {
  'onUpdate:modelValue'?: (value: T) => void
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkTabsProps | 'onUpdate:modelValue'> & {
  [key: `data-${string}`]: unknown
}

export type LkTabsComponent = <T extends string | number = string | number>(
  props: LkTabsCallProps<T>,
  ctx?: {
    attrs: Record<string, any>
    slots: Record<string, any>
    emit: (event: 'update:modelValue', value: T) => void
  },
) => VNode & {
  __ctx?: {
    props: LkTabsCallProps<T>
    slots: Record<string, never>
    emit: (event: 'update:modelValue', value: T) => void
  }
}

const _LkTabs = defineComponent({
  name: 'LkTabs',
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, required: true },
    items: { type: Array as PropType<readonly LkTabItem[]>, required: true },
    ariaLabel: { type: String, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string | number) => true },
  setup(props, { emit }) {
    const listRef = ref<HTMLElement | null>(null)

    const onKeydown = (e: KeyboardEvent, index: number) => {
      const enabledIndices: number[] = []
      for (let i = 0; i < props.items.length; i += 1) {
        if (!props.items[i]?.disabled) enabledIndices.push(i)
      }
      if (enabledIndices.length === 0) return

      const pos = enabledIndices.indexOf(index)
      let targetIndex: number | undefined
      if (e.key === 'ArrowRight') {
        targetIndex = pos === -1 ? enabledIndices[0] : enabledIndices[(pos + 1) % enabledIndices.length]
      } else if (e.key === 'ArrowLeft') {
        targetIndex = pos === -1
          ? enabledIndices[enabledIndices.length - 1]
          : enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]
      } else if (e.key === 'Home') {
        targetIndex = enabledIndices[0]
      } else if (e.key === 'End') {
        targetIndex = enabledIndices[enabledIndices.length - 1]
      } else {
        return
      }

      if (targetIndex === undefined) return
      e.preventDefault()
      const btn = listRef.value?.querySelectorAll('[role="tab"]')[targetIndex] as HTMLElement | undefined
      btn?.focus()
      const targetItem = props.items[targetIndex]
      if (targetItem && targetItem.value !== props.modelValue) {
        emit('update:modelValue', targetItem.value)
      }
    }

    return () => {
      const activeIdx = props.items.findIndex((it) => it.value === props.modelValue && !it.disabled)
      const tabbableIdx = activeIdx !== -1 ? activeIdx : props.items.findIndex((it) => !it.disabled)

      return h('div', {
        ref: listRef,
        role: 'tablist',
        'aria-label': props.ariaLabel,
        class: 'lk-tabs',
      }, props.items.map((item, idx) => {
        const active = item.value === props.modelValue
        return h('button', {
          key: String(item.value),
          type: 'button',
          role: 'tab',
          'aria-selected': String(active),
          tabindex: idx === tabbableIdx ? 0 : -1,
          disabled: item.disabled,
          class: ['lk-tabs__item', active && 'is-active'],
          onClick: () => { if (!item.disabled && !active) emit('update:modelValue', item.value) },
          onKeydown: (e: KeyboardEvent) => onKeydown(e, idx),
        }, [
          item.label,
          item.count !== undefined && item.count !== null
            ? h('span', { class: 'lk-tabs__count' }, String(item.count))
            : null,
        ])
      }))
    }
  },
})

export const LkTabs = _LkTabs as unknown as LkTabsComponent
