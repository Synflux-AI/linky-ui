import { defineComponent, h, type PropType, type SlotsType, type VNodeChild } from 'vue'

export interface LkRangePageHeaderProps {
  title: string
  subtitle?: string
  timezone?: string
  headingTag?: 'h1' | 'h2' | 'h3'
}

export const LkRangePageHeader = defineComponent({
  name: 'LkRangePageHeader',
  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: undefined },
    timezone: { type: String, default: undefined },
    headingTag: { type: String as PropType<'h1' | 'h2' | 'h3'>, default: 'h1' },
  },
  slots: Object as SlotsType<{
    title?: () => VNodeChild
    subtitle?: () => VNodeChild
    controls?: () => VNodeChild
    default?: () => VNodeChild
  }>,
  setup(props, { slots }) {
    return () => {
      const controlsContent = slots.controls ? slots.controls() : slots.default?.()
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
      ])
    }
  },
})
