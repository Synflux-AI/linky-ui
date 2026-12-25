import {
  computed,
  defineComponent,
  h,
  type AllowedComponentProps,
  type ButtonHTMLAttributes,
  type ComponentCustomProps,
  type PropType,
  type VNode,
  type VNodeProps,
} from 'vue'
import {
  computeComparisonGeometry,
  isElementHoverExpanded,
  nextComparisonValue,
  resolveComparisonClick,
  type ComparisonOption,
} from '../core/compareSwitch.js'

export interface LkComparisonSwitchProps<T extends string = string> {
  modelValue: T
  options: readonly ComparisonOption<T>[]
  ariaLabel?: string
  disabled?: boolean
  baseWidthRem?: number
  wideWidthRem?: number
  peekRem?: number
}

type LkComparisonSwitchCallProps<T extends string> = LkComparisonSwitchProps<T> & {
  'onUpdate:modelValue'?: (value: T) => void
} & VNodeProps & AllowedComponentProps & ComponentCustomProps & Omit<ButtonHTMLAttributes, keyof LkComparisonSwitchProps | 'onUpdate:modelValue'> & {
  [key: `data-${string}`]: unknown
}

export type LkComparisonSwitchComponent = <T extends string = string>(
  props: LkComparisonSwitchCallProps<T>,
  ctx?: {
    attrs: Record<string, any>
    slots: Record<string, any>
    emit: (event: 'update:modelValue', value: T) => void
  },
) => VNode & {
  __ctx?: {
    props: LkComparisonSwitchCallProps<T>
    slots: Record<string, never>
    emit: (event: 'update:modelValue', value: T) => void
  }
}

const _LkComparisonSwitch = defineComponent({
  name: 'LkComparisonSwitch',
  props: {
    modelValue: { type: String as PropType<string>, required: true },
    options: { type: Array as PropType<readonly ComparisonOption<string>[]>, required: true },
    ariaLabel: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    baseWidthRem: { type: Number, default: undefined },
    wideWidthRem: { type: Number, default: undefined },
    peekRem: { type: Number, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { emit }) {
    const geometry = computed(() => computeComparisonGeometry(props.options, props.modelValue, {
      baseWidthRem: props.baseWidthRem,
      wideWidthRem: props.wideWidthRem,
      peekRem: props.peekRem,
    }))

    const effectiveValue = computed(() => props.options[geometry.value.activeIndex]?.value ?? props.modelValue)

    const computedAriaLabel = computed(() => {
      if (props.ariaLabel) return props.ariaLabel
      const current = props.options[geometry.value.activeIndex]
      const nextValue = nextComparisonValue(props.options, effectiveValue.value)
      const next = props.options.find((option) => option.value === nextValue)
      if (current && next && props.options.length > 1) {
        return `趋势对比：${current.label}，切换为${next.label}`
      }
      return current?.label
    })

    const onClick = (event: MouseEvent) => {
      if (props.disabled || props.options.length === 0) return
      const el = event.currentTarget as HTMLElement | null
      const target = event.target instanceof HTMLElement ? event.target : null
      const clickedValue = target?.closest<HTMLElement>('[data-value]')?.dataset.value ?? null
      const isHoverExpanded = isElementHoverExpanded(el)
      const nextValue = resolveComparisonClick({
        options: props.options,
        currentValue: effectiveValue.value,
        clickedValue,
        isHoverExpanded,
      })
      if (nextValue !== props.modelValue) {
        emit('update:modelValue', nextValue)
      }
    }

    return () => {
      const geo = geometry.value
      return h('button', {
        type: 'button',
        disabled: props.disabled,
        'aria-label': computedAriaLabel.value,
        style: geo.cssVars,
        class: 'lk-compare-switch',
        onClick,
      }, [
        h('span', {
          class: [
            'lk-compare-switch__viewport',
            props.options.length > 1 && (geo.peekSide === 'left'
              ? 'lk-compare-switch__viewport--peek-left'
              : 'lk-compare-switch__viewport--peek-right'),
          ],
        }, [
          h('span', { class: 'lk-compare-switch__track' }, props.options.map((option, idx) => {
            const isActive = idx === geo.activeIndex
            const widthRem = geo.optionWidthsRem[idx] ?? 3.9
            return h('span', {
              key: option.value,
              'data-value': option.value,
              style: { width: `${widthRem}rem` },
              class: [
                'lk-compare-switch__option',
                isActive
                  ? 'is-active'
                  : (idx < geo.activeIndex ? 'lk-compare-switch__option--before' : 'lk-compare-switch__option--after'),
              ],
            }, option.label)
          })),
        ]),
      ])
    }
  },
})

export const LkComparisonSwitch = _LkComparisonSwitch as unknown as LkComparisonSwitchComponent
