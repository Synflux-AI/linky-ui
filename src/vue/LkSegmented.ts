import {
  defineComponent,
  h,
  type AllowedComponentProps,
  type ComponentCustomProps,
  type HTMLAttributes,
  type PropType,
  type VNode,
  type VNodeProps,
} from 'vue'

export type LkSegmentedOption<T = string | number> = { value: T; label: string; disabled?: boolean }
export interface LkSegmentedProps<T = string | number> {
  modelValue: T
  options: readonly LkSegmentedOption<T>[]
  plain?: boolean
  ariaLabel?: string
}

type LkSegmentedCallProps<T extends string | number> = LkSegmentedProps<T> & {
  'onUpdate:modelValue'?: (value: T) => void
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkSegmentedProps | 'onUpdate:modelValue'> & {
  [key: `data-${string}`]: unknown
}

export type LkSegmentedComponent = <T extends string | number = string | number>(
  props: LkSegmentedCallProps<T>,
  ctx?: {
    attrs: Record<string, any>
    slots: Record<string, any>
    emit: (event: 'update:modelValue', value: T) => void
  },
) => VNode & {
  __ctx?: {
    props: LkSegmentedCallProps<T>
    slots: Record<string, never>
    emit: (event: 'update:modelValue', value: T) => void
  }
}

const _LkSegmented = defineComponent({
  name: 'LkSegmented',
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, required: true },
    options: { type: Array as PropType<readonly LkSegmentedOption[]>, required: true },
    plain: { type: Boolean, default: false },
    ariaLabel: { type: String, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string | number) => true },
  setup(props, { emit }) {
    return () => h('div', {
      role: 'group', 'aria-label': props.ariaLabel,
      class: ['lk-segmented', props.plain && 'lk-segmented--plain'],
    }, props.options.map((opt) => {
      const active = opt.value === props.modelValue
      return h('button', {
        key: String(opt.value), type: 'button', disabled: opt.disabled,
        'aria-pressed': String(active), class: ['lk-segmented__item', active && 'is-active'],
        onClick: () => { if (!opt.disabled && !active) emit('update:modelValue', opt.value) },
      }, opt.label)
    }))
  },
})

export const LkSegmented = _LkSegmented as unknown as LkSegmentedComponent
