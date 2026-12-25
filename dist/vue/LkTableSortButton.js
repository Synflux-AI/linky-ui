import { defineComponent, h, mergeProps } from 'vue';
import { renderSortIcon } from './_icons.js';
export const LkTableSortButton = defineComponent({
    name: 'LkTableSortButton',
    inheritAttrs: false,
    props: {
        label: { type: String, default: undefined },
        direction: { type: null, default: null },
        align: { type: String, default: 'left' },
        disabled: { type: Boolean, default: false },
    },
    emits: { click: (_event) => true },
    setup(props, { attrs, emit, slots }) {
        return () => {
            const stateText = props.direction === 'asc'
                ? '当前升序'
                : props.direction === 'desc'
                    ? '当前降序'
                    : '未排序';
            const computedAriaLabel = attrs['aria-label'] != null
                ? undefined
                : props.label
                    ? `${props.label}，${stateText}`
                    : !slots.default
                        ? `排序，${stateText}`
                        : undefined;
            return h('button', mergeProps(attrs, {
                type: 'button',
                disabled: props.disabled,
                ...(computedAriaLabel ? { 'aria-label': computedAriaLabel } : {}),
                class: [
                    'lk-sort-btn',
                    props.direction !== null && 'lk-sort-btn--active',
                    props.align === 'right' && 'lk-sort-btn--right',
                ],
                onClick: (e) => { if (!props.disabled)
                    emit('click', e); },
            }), [
                slots.default ? slots.default() : (props.label ?? null),
                renderSortIcon(props.direction, 12),
            ]);
        };
    },
});
