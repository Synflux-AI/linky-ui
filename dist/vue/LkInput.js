import { defineComponent, h } from 'vue';
const ANTI_AUTOFILL_ATTRS = {
    'data-1p-ignore': 'true', 'data-lpignore': 'true', 'data-bwignore': 'true', 'data-form-type': 'other',
};
export const LkInput = defineComponent({
    name: 'LkInput',
    props: {
        modelValue: { type: null, default: '' },
        type: { type: String, default: 'text' },
        placeholder: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        autocomplete: { type: String, default: 'off' },
    },
    emits: { 'update:modelValue': (_value) => true },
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
            onInput: (e) => emit('update:modelValue', e.target.value),
        });
    },
});
