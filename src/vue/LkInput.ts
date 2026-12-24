import { defineComponent, h, type PropType } from 'vue'

export interface LkInputProps {
  modelValue?: string | number | null
  type?: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  autocomplete?: string
}

const ANTI_AUTOFILL_ATTRS = {
  'data-1p-ignore': 'true', 'data-lpignore': 'true', 'data-bwignore': 'true', 'data-form-type': 'other',
}

export const LkInput = defineComponent({
  name: 'LkInput',
  props: {
    modelValue: { type: null as unknown as PropType<string | number | null>, default: '' },
    type: { type: String, default: 'text' },
    placeholder: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    autocomplete: { type: String, default: 'off' },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { emit }) {
    return () => h('input', {
      type: props.type,
      value: props.modelValue == null ? '' : String(props.modelValue),
      placeholder: props.placeholder,
      disabled: props.disabled,
      autocomplete: props.autocomplete,
      class: ['lk-input', props.invalid && 'lk-input--invalid'],
      'aria-invalid': props.invalid ? 'true' : undefined,
      ...(props.autocomplete === 'off' ? ANTI_AUTOFILL_ATTRS : {}),
      onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value),
    })
  },
})
