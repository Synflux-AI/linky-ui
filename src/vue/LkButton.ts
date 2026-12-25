import { defineComponent, h, type PropType } from 'vue'

export type LkButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'danger-quiet'
export type LkButtonSize = 'md' | 'sm'
export type LkButtonType = 'button' | 'submit' | 'reset'
export interface LkButtonProps {
  variant?: LkButtonVariant
  size?: LkButtonSize
  icon?: boolean
  loading?: boolean
  disabled?: boolean
  type?: LkButtonType
}

export const LkButton = defineComponent({
  name: 'LkButton',
  props: {
    variant: { type: String as PropType<LkButtonVariant>, default: undefined },
    size: { type: String as PropType<LkButtonSize>, default: 'md' },
    icon: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    type: { type: String as PropType<LkButtonType>, default: 'button' },
  },
  setup(props, { slots }) {
    return () => {
      const effectiveVariant: LkButtonVariant = props.variant ?? (props.icon ? 'ghost' : 'secondary')
      const spinner = props.loading ? h('span', { class: 'lk-spinner', 'aria-hidden': 'true' }) : null
      return h('button', {
        type: props.type,
        disabled: props.disabled || props.loading,
        'aria-busy': props.loading ? 'true' : undefined,
        class: ['lk-btn', `lk-btn--${effectiveVariant}`, props.size === 'sm' && 'lk-btn--sm', props.icon && 'lk-btn--icon'],
      }, props.loading && props.icon ? [spinner] : [spinner, slots.default?.()])
    }
  },
})
