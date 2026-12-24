import { defineComponent, h } from 'vue';
export const LkSwitch = defineComponent({
    name: 'LkSwitch',
    props: {
        modelValue: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        label: { type: String, default: undefined },
    },
    emits: { 'update:modelValue': (_value) => true },
    setup(props, { emit }) {
        return () => {
            const checked = Boolean(props.modelValue);
            return h('button', {
                type: 'button', role: 'switch', 'aria-checked': String(checked),
                'aria-label': props.label, disabled: props.disabled,
                class: ['lk-switch', checked && 'is-checked'],
                onClick: () => { if (!props.disabled)
                    emit('update:modelValue', !checked); },
            }, [h('span', { class: 'lk-switch__thumb', 'aria-hidden': 'true' })]);
        };
    },
});
