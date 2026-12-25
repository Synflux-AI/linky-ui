import { defineComponent, h, ref, } from 'vue';
const _LkTabs = defineComponent({
    name: 'LkTabs',
    props: {
        modelValue: { type: [String, Number], required: true },
        items: { type: Array, required: true },
        ariaLabel: { type: String, default: undefined },
    },
    emits: { 'update:modelValue': (_value) => true },
    setup(props, { emit }) {
        const listRef = ref(null);
        const onKeydown = (e, index) => {
            const enabledIndices = [];
            for (let i = 0; i < props.items.length; i += 1) {
                if (!props.items[i]?.disabled)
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
            const btn = listRef.value?.querySelectorAll('[role="tab"]')[targetIndex];
            btn?.focus();
            const targetItem = props.items[targetIndex];
            if (targetItem && targetItem.value !== props.modelValue) {
                emit('update:modelValue', targetItem.value);
            }
        };
        return () => {
            const activeIdx = props.items.findIndex((it) => it.value === props.modelValue && !it.disabled);
            const tabbableIdx = activeIdx !== -1 ? activeIdx : props.items.findIndex((it) => !it.disabled);
            return h('div', {
                ref: listRef,
                role: 'tablist',
                'aria-label': props.ariaLabel,
                class: 'lk-tabs',
            }, props.items.map((item, idx) => {
                const active = item.value === props.modelValue;
                return h('button', {
                    key: String(item.value),
                    type: 'button',
                    role: 'tab',
                    'aria-selected': String(active),
                    tabindex: idx === tabbableIdx ? 0 : -1,
                    disabled: item.disabled,
                    class: ['lk-tabs__item', active && 'is-active'],
                    onClick: () => { if (!item.disabled && !active)
                        emit('update:modelValue', item.value); },
                    onKeydown: (e) => onKeydown(e, idx),
                }, [
                    item.label,
                    item.count !== undefined && item.count !== null
                        ? h('span', { class: 'lk-tabs__count' }, String(item.count))
                        : null,
                ]);
            }));
        };
    },
});
export const LkTabs = _LkTabs;
