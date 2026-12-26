import { defineComponent, h, mergeProps } from 'vue';
import { renderSortIcon } from './_icons.js';
export const LkTableSortButton = defineComponent({
    name: 'LkTableSortButton',
    inheritAttrs: false,
    props: {
        label: { type: String, default: undefined },
        direction: { type: null, default: null },
        align: { type: String, default: 'left' },
        pill: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        iconPosition: { type: String, default: 'end' },
        block: { type: Boolean, default: false },
    },
    emits: { click: (_event) => true },
    slots: Object,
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
            const iconFirst = props.iconPosition === 'start' || (props.iconPosition === 'auto' && props.align === 'right');
            const labelNode = slots.default ? slots.default() : (props.label ?? null);
            const iconNode = slots.icon ? slots.icon({ direction: props.direction }) : renderSortIcon(props.direction, 12);
            return h('button', mergeProps(attrs, {
                type: 'button',
                disabled: props.disabled,
                ...(computedAriaLabel ? { 'aria-label': computedAriaLabel } : {}),
                class: [
                    'lk-sort-btn',
                    props.direction !== null && 'lk-sort-btn--active',
                    props.align === 'center' && 'lk-sort-btn--center',
                    props.align === 'right' && 'lk-sort-btn--right',
                    props.block && 'lk-sort-btn--block',
                    props.pill && 'lk-sort-btn--pill',
                ],
                onClick: (e) => { if (!props.disabled)
                    emit('click', e); },
            }), iconFirst ? [iconNode, labelNode] : [labelNode, iconNode]);
        };
    },
});
