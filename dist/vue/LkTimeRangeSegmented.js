import { defineComponent, h, } from 'vue';
import { LkSegmented } from './LkSegmented.js';
const _LkTimeRangeSegmented = defineComponent({
    name: 'LkTimeRangeSegmented',
    props: {
        modelValue: { type: [String, Number], required: true },
        options: { type: Array, required: true },
        mobileFill: { type: Boolean, default: false },
        plain: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        asTabs: { type: Boolean, default: false },
        ariaLabel: { type: String, default: '时间范围' },
    },
    emits: { 'update:modelValue': (_value) => true },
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
            'onUpdate:modelValue': (value) => emit('update:modelValue', value),
        }, slots.option ? { option: slots.option } : undefined);
    },
});
export const LkTimeRangeSegmented = _LkTimeRangeSegmented;
