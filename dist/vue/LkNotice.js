import { defineComponent, h } from 'vue';
export const LkNotice = defineComponent({
    name: 'LkNotice',
    props: {
        tone: { type: String, default: 'info' },
        title: { type: String, default: undefined },
    },
    setup(props, { slots }) {
        return () => h('div', {
            role: props.tone === 'err' ? 'alert' : 'status',
            class: ['lk-notice', `lk-notice--${props.tone}`],
        }, [
            props.title ? h('p', { class: 'lk-notice__title' }, props.title) : null,
            slots.default ? h('div', { class: 'lk-notice__body' }, slots.default()) : null,
        ]);
    },
});
