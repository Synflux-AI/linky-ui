import { defineComponent, h, type PropType } from 'vue'

export type LkBadgeTone = 'brand' | 'neutral' | 'outline' | 'ok' | 'warn' | 'err'
export interface LkBadgeProps { tone?: LkBadgeTone }

export const LkBadge = defineComponent({
  name: 'LkBadge',
  props: { tone: { type: String as PropType<LkBadgeTone>, default: 'neutral' } },
  setup(props, { slots }) {
    return () => h('span', { class: ['lk-badge', `lk-badge--${props.tone}`] }, slots.default?.())
  },
})
