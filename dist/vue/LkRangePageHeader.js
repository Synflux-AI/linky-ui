import { defineComponent, h } from 'vue';
export const LkRangePageHeader = defineComponent({
    name: 'LkRangePageHeader',
    props: {
        title: { type: String, required: true },
        subtitle: { type: String, default: undefined },
        timezone: { type: String, default: undefined },
        headingTag: { type: String, default: 'h1' },
    },
    slots: Object,
    setup(props, { slots }) {
        return () => {
            const controlsContent = slots.controls ? slots.controls() : slots.default?.();
            return h('header', { class: 'lk-range-header' }, [
                h('div', { class: 'lk-range-header__heading' }, [
                    h('div', { class: 'lk-range-header__title-row' }, [
                        h(props.headingTag, { class: 'lk-range-header__title' }, slots.title ? [slots.title()] : props.title),
                        props.timezone ? h('span', { class: 'lk-range-header__tz' }, props.timezone) : null,
                    ]),
                    slots.subtitle || props.subtitle
                        ? h('p', { class: 'lk-range-header__subtitle' }, slots.subtitle ? [slots.subtitle()] : props.subtitle)
                        : null,
                ]),
                controlsContent
                    ? h('div', { class: 'lk-range-header__controls' }, [controlsContent])
                    : null,
            ]);
        };
    },
});
