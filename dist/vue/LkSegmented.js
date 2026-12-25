import { defineComponent, h, } from 'vue';
const _LkSegmented = defineComponent({
    name: 'LkSegmented',
    props: {
        modelValue: { type: [String, Number], required: true },
        options: { type: Array, required: true },
        plain: { type: Boolean, default: false },
        ariaLabel: { type: String, default: undefined },
    },
    emits: { 'update:modelValue': (_value) => true },
    setup(props, { emit }) {
        return () => h('div', {
            role: 'group', 'aria-label': props.ariaLabel,
            class: ['lk-segmented', props.plain && 'lk-segmented--plain'],
        }, props.options.map((opt) => {
            const active = opt.value === props.modelValue;
            return h('button', {
                key: String(opt.value), type: 'button', disabled: opt.disabled,
                'aria-pressed': String(active), class: ['lk-segmented__item', active && 'is-active'],
                onClick: () => { if (!opt.disabled && !active)
                    emit('update:modelValue', opt.value); },
            }, opt.label);
        }));
    },
});
export const LkSegmented = _LkSegmented;
