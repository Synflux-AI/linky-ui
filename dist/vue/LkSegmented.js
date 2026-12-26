import { defineComponent, h, mergeProps, ref, } from 'vue';
import { isImeComposing } from '../core/overlayStack.js';
function sanitizeOptionAttrs(attrs) {
    if (!attrs)
        return {};
    const clean = {};
    for (const key of Object.keys(attrs)) {
        if (/^on[a-z]/i.test(key))
            continue;
        clean[key] = attrs[key];
    }
    return clean;
}
const _LkSegmented = defineComponent({
    name: 'LkSegmented',
    props: {
        modelValue: { type: [String, Number], required: true },
        options: { type: Array, required: true },
        plain: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        ariaLabel: { type: String, default: undefined },
        asTabs: { type: Boolean, default: false },
        mobileFill: { type: Boolean, default: false },
    },
    emits: { 'update:modelValue': (_value) => true },
    setup(props, { emit, slots }) {
        const groupRef = ref(null);
        const onKeydown = (e, index) => {
            if (!props.asTabs || isImeComposing(e))
                return;
            const enabledIndices = [];
            for (let i = 0; i < props.options.length; i += 1) {
                if (!props.options[i]?.disabled)
                    enabledIndices.push(i);
            }
            if (enabledIndices.length === 0)
                return;
            const pos = enabledIndices.indexOf(index);
            let targetIndex;
            if (e.key === 'ArrowRight') {
                targetIndex = pos === -1 ? enabledIndices[0] : enabledIndices[(pos + 1) % enabledIndices.length];
            }
            else if (e.key === 'ArrowLeft') {
                targetIndex = pos === -1
                    ? enabledIndices[enabledIndices.length - 1]
                    : enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
            }
            else if (e.key === 'Home') {
                targetIndex = enabledIndices[0];
            }
            else if (e.key === 'End') {
                targetIndex = enabledIndices[enabledIndices.length - 1];
            }
            else {
                return;
            }
            if (targetIndex === undefined)
                return;
            e.preventDefault();
            const btn = groupRef.value?.querySelectorAll('[role="tab"]')[targetIndex];
            btn?.focus();
            const targetOpt = props.options[targetIndex];
            if (targetOpt && targetOpt.value !== props.modelValue) {
                emit('update:modelValue', targetOpt.value);
            }
        };
        return () => {
            const activeIdx = props.options.findIndex((it) => it.value === props.modelValue && !it.disabled);
            const tabbableIdx = activeIdx !== -1 ? activeIdx : props.options.findIndex((it) => !it.disabled);
            const nodes = [];
            props.options.forEach((opt, idx) => {
                if (opt.dividerBefore && idx > 0) {
                    nodes.push(h('span', {
                        key: `divider-${String(opt.value)}`,
                        class: 'lk-segmented__divider',
                        'aria-hidden': 'true',
                    }));
                }
                const active = opt.value === props.modelValue;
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
                    onClick: () => { if (!opt.disabled && !active)
                        emit('update:modelValue', opt.value); },
                    onKeydown: props.asTabs ? (e) => onKeydown(e, idx) : undefined,
                }), slots.option ? slots.option({ option: opt, active }) : opt.label));
            });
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
            }, nodes);
        };
    },
});
export const LkSegmented = _LkSegmented;
