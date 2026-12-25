import { defineComponent, h, type PropType } from 'vue'

export type LkNoticeTone = 'info' | 'ok' | 'warn' | 'alert' | 'err'
export interface LkNoticeProps { tone?: LkNoticeTone; title?: string }

export const LkNotice = defineComponent({
  name: 'LkNotice',
  props: {
    tone: { type: String as PropType<LkNoticeTone>, default: 'info' },
    title: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () => h('div', {
      role: props.tone === 'err' ? 'alert' : 'status',
      class: ['lk-notice', `lk-notice--${props.tone}`],
    }, [
      props.title ? h('p', { class: 'lk-notice__title' }, props.title) : null,
      slots.default ? h('div', { class: 'lk-notice__body' }, slots.default()) : null,
    ])
  },
})
