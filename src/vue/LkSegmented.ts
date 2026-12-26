import {
  defineComponent,
  h,
  mergeProps,
  ref,
  type AllowedComponentProps,
  type ComponentCustomProps,
  type HTMLAttributes,
  type PropType,
  type VNode,
  type VNodeProps,
} from 'vue'
import { isImeComposing } from '../core/overlayStack.js'

export type LkSegmentedSize = 'md' | 'lg'
export type LkSegmentedOptionTone = 'default' | 'danger'

export type LkSegmentedOption<T = string | number> = {
  value: T
  label: string
  disabled?: boolean
  dividerBefore?: boolean
  testId?: string
  tone?: LkSegmentedOptionTone
  attrs?: Record<string, string>
}

export interface LkSegmentedProps<T = string | number> {
  modelValue: T
  options: readonly LkSegmentedOption<T>[]
  plain?: boolean
  size?: LkSegmentedSize
  ariaLabel?: string
  asTabs?: boolean
  mobileFill?: boolean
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
    slots: {
      option?: (props: { option: LkSegmentedOption<T>; active: boolean }) => any
    }
    emit: (event: 'update:modelValue', value: T) => void
  },
) => VNode & {
  __ctx?: {
    props: LkSegmentedCallProps<T>
    slots: {
      option?: (props: { option: LkSegmentedOption<T>; active: boolean }) => any
    }
    emit: (event: 'update:modelValue', value: T) => void
  }
}

function sanitizeOptionAttrs(attrs?: Record<string, string>): Record<string, string> {
  if (!attrs) return {}
  const clean: Record<string, string> = {}
  for (const key of Object.keys(attrs)) {
    if (/^on[a-z]/i.test(key)) continue
    clean[key] = attrs[key]!
  }
  return clean
}

const _LkSegmented = defineComponent({
  name: 'LkSegmented',
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, required: true },
    options: { type: Array as PropType<readonly LkSegmentedOption[]>, required: true },
    plain: { type: Boolean, default: false },
    size: { type: String as PropType<LkSegmentedSize>, default: 'md' },
    ariaLabel: { type: String, default: undefined },
    asTabs: { type: Boolean, default: false },
    mobileFill: { type: Boolean, default: false },
  },
  emits: { 'update:modelValue': (_value: string | number) => true },
  setup(props, { emit, slots }) {
    const groupRef = ref<HTMLElement | null>(null)

    const onKeydown = (e: KeyboardEvent, index: number) => {
      if (!props.asTabs || isImeComposing(e)) return
      const enabledIndices: number[] = []
      for (let i = 0; i < props.options.length; i += 1) {
        if (!props.options[i]?.disabled) enabledIndices.push(i)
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
      const btn = groupRef.value?.querySelectorAll('[role="tab"]')[targetIndex] as HTMLElement | undefined
      btn?.focus()
      const targetOpt = props.options[targetIndex]
      if (targetOpt && targetOpt.value !== props.modelValue) {
        emit('update:modelValue', targetOpt.value)
      }
    }

    return () => {
      const activeIdx = props.options.findIndex((it) => it.value === props.modelValue && !it.disabled)
      const tabbableIdx = activeIdx !== -1 ? activeIdx : props.options.findIndex((it) => !it.disabled)

      const nodes: VNode[] = []
      props.options.forEach((opt, idx) => {
        if (opt.dividerBefore && idx > 0) {
          nodes.push(h('span', {
            key: `divider-${String(opt.value)}`,
            class: 'lk-segmented__divider',
            'aria-hidden': 'true',
          }))
        }
        const active = opt.value === props.modelValue
        nodes.push(h('button', mergeProps(sanitizeOptionAttrs(opt.attrs), {
          key: String(opt.value),
          type: 'button',
          disabled: opt.disabled,
          ...(opt.testId !== undefined ? { 'data-test': opt.testId } : {}),
          role: props.asTabs ? 'tab' : undefined,
          'aria-selected': props.asTabs ? String(active) : undefined,
          'aria-pressed': props.asTabs ? undefined : String(active),
          tabindex: props.asTabs ? (idx === tabbableIdx ? 0 : -1) : undefined,
          class: [
            'lk-segmented__item',
            active && 'is-active',
            opt.tone === 'danger' && 'lk-segmented__item--danger',
          ],
          onClick: () => { if (!opt.disabled && !active) emit('update:modelValue', opt.value) },
          onKeydown: props.asTabs ? (e: KeyboardEvent) => onKeydown(e, idx) : undefined,
        }), slots.option ? slots.option({ option: opt, active }) : opt.label))
      })

      return h('div', {
        ref: groupRef,
        role: props.asTabs ? 'tablist' : 'group',
        'aria-label': props.ariaLabel,
        class: [
          'lk-segmented',
          props.plain && 'lk-segmented--plain',
          props.size === 'lg' && 'lk-segmented--lg',
          props.mobileFill && 'lk-segmented--mobile-fill',
        ],
      }, nodes)
    }
  },
})

export const LkSegmented = _LkSegmented as unknown as LkSegmentedComponent
