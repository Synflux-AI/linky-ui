import { defineComponent, h } from 'vue';
export const LkButton = defineComponent({
    name: 'LkButton',
    props: {
        variant: { type: String, default: 'secondary' },
        size: { type: String, default: 'md' },
        icon: { type: Boolean, default: false },
        loading: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        type: { type: String, default: 'button' },
    },
    setup(props, { slots }) {
        return () => {
            const spinner = props.loading ? h('span', { class: 'lk-spinner', 'aria-hidden': 'true' }) : null;
            return h('button', {
                type: props.type,
                disabled: props.disabled || props.loading,
                'aria-busy': props.loading ? 'true' : undefined,
                class: ['lk-btn', `lk-btn--${props.variant}`, props.size === 'sm' && 'lk-btn--sm', props.icon && 'lk-btn--icon'],
            }, props.loading && props.icon ? [spinner] : [spinner, slots.default?.()]);
        };
    },
});
