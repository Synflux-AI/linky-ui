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
import { LkSegmented, type LkSegmentedOption, type LkSegmentedSize } from './LkSegmented.js'

export interface LkTimeRangeSegmentedProps<T = string | number> {
  modelValue: T
  options: readonly LkSegmentedOption<T>[]
  mobileFill?: boolean
  plain?: boolean
  size?: LkSegmentedSize
  asTabs?: boolean
  ariaLabel?: string
}

type LkTimeRangeSegmentedCallProps<T extends string | number> = LkTimeRangeSegmentedProps<T> & {
  'onUpdate:modelValue'?: (value: T) => void
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<HTMLAttributes, keyof LkTimeRangeSegmentedProps | 'onUpdate:modelValue'> & {
  [key: `data-${string}`]: unknown
}

export type LkTimeRangeSegmentedComponent = <T extends string | number = string>(
  props: LkTimeRangeSegmentedCallProps<T>,
  ctx?: {
    attrs: Record<string, any>
    slots: {
      option?: (props: { option: LkSegmentedOption<T>; active: boolean }) => any
    }
    emit: (event: 'update:modelValue', value: T) => void
  },
) => VNode & {
  __ctx?: {
    props: LkTimeRangeSegmentedCallProps<T>
    slots: {
      option?: (props: { option: LkSegmentedOption<T>; active: boolean }) => any
    }
    emit: (event: 'update:modelValue', value: T) => void
  }
}

const _LkTimeRangeSegmented = defineComponent({
  name: 'LkTimeRangeSegmented',
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, required: true },
    options: { type: Array as PropType<readonly LkSegmentedOption[]>, required: true },
    mobileFill: { type: Boolean, default: false },
    plain: { type: Boolean, default: false },
    size: { type: String as PropType<LkSegmentedSize>, default: 'md' },
    asTabs: { type: Boolean, default: false },
    ariaLabel: { type: String, default: '时间范围' },
  },
  emits: { 'update:modelValue': (_value: string | number) => true },
  setup(props, { emit, slots }) {
    return () => h(LkSegmented, {
      modelValue: props.modelValue,
      options: props.options,
      plain: props.plain,
      size: props.size,
      asTabs: props.asTabs,
      mobileFill: props.mobileFill,
      ariaLabel: props.ariaLabel,
      class: 'lk-time-range',
      'onUpdate:modelValue': (value: string | number) => emit('update:modelValue', value),
    }, slots.option ? { option: slots.option } : undefined)
  },
})

export const LkTimeRangeSegmented = _LkTimeRangeSegmented as unknown as LkTimeRangeSegmentedComponent
