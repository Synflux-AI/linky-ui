import { defineComponent, h } from 'vue';
export const LkBadge = defineComponent({
    name: 'LkBadge',
    props: { tone: { type: String, default: 'neutral' } },
    setup(props, { slots }) {
        return () => h('span', { class: ['lk-badge', `lk-badge--${props.tone}`] }, slots.default?.());
    },
});
