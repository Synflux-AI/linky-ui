import { defineComponent, h } from 'vue'

export interface LkEmptyProps {
  title?: string
  description?: string
  dashed?: boolean
}

export const LkEmpty = defineComponent({
  name: 'LkEmpty',
  props: {
    title: { type: String, default: undefined },
    description: { type: String, default: undefined },
    dashed: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => h('div', {
      class: ['lk-empty', props.dashed && 'lk-empty--dashed'],
    }, [
      slots.icon ? h('div', { class: 'lk-empty__icon', 'aria-hidden': 'true' }, slots.icon()) : null,
      props.title ? h('p', { class: 'lk-empty__title' }, props.title) : null,
      props.description ? h('p', { class: 'lk-empty__desc' }, props.description) : null,
      slots.default ? slots.default() : null,
      slots.action ? h('div', { class: 'lk-empty__action' }, slots.action()) : null,
    ])
  },
})
