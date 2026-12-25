import { defineComponent, h, type PropType, type SlotsType, type VNodeChild } from 'vue'

export type LkStatTone = 'neutral' | 'ok' | 'warn' | 'err'
export type LkStatSize = 'md' | 'lg'

export interface LkStatCardProps {
  label: string
  value: string | number
  delta?: string
  subtext?: string
  tone?: LkStatTone
  deltaTone?: LkStatTone
  subtextTone?: LkStatTone
  size?: LkStatSize
  dense?: boolean
  embedded?: boolean
}

export const LkStatCard = defineComponent({
  name: 'LkStatCard',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number] as PropType<string | number>, required: true },
    delta: { type: String, default: undefined },
    subtext: { type: String, default: undefined },
    tone: { type: String as PropType<LkStatTone>, default: 'neutral' },
    deltaTone: { type: String as PropType<LkStatTone>, default: 'neutral' },
    subtextTone: { type: String as PropType<LkStatTone | undefined>, default: undefined },
    size: { type: String as PropType<LkStatSize>, default: 'lg' },
    dense: { type: Boolean, default: false },
    embedded: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{
    label?: () => VNodeChild
    tooltip?: () => VNodeChild
    action?: () => VNodeChild
    value?: () => VNodeChild
    delta?: () => VNodeChild
    subtext?: () => VNodeChild
  }>,
  setup(props, { slots }) {
    return () => h('div', {
      class: [
        'lk-stat-card',
        props.dense && 'lk-stat-card--dense',
        props.embedded && 'lk-stat-card--embedded',
      ],
    }, [
      h('div', { class: 'lk-stat-card__header' }, [
        h('div', { class: 'lk-stat-card__label-row' }, [
          h('span', { class: 'lk-stat-card__label' }, slots.label ? [slots.label()] : props.label),
          slots.tooltip ? slots.tooltip() : null,
        ]),
        slots.action ? slots.action() : null,
      ]),
      h('div', { class: 'lk-stat-card__value-row' }, [
        h('span', {
          class: [
            'lk-stat-card__value',
            props.size === 'md' && 'lk-stat-card__value--md',
            `lk-stat-card__tone--${props.tone}`,
          ],
        }, slots.value ? [slots.value()] : String(props.value)),
        slots.delta || props.delta !== undefined
          ? h('span', {
              class: ['lk-stat-card__delta', `lk-stat-card__tone--${props.deltaTone}`],
            }, slots.delta ? [slots.delta()] : props.delta)
          : null,
      ]),
      slots.subtext || props.subtext !== undefined
        ? h('div', {
            class: [
              'lk-stat-card__subtext',
              props.subtextTone ? `lk-stat-card__tone--${props.subtextTone}` : undefined,
            ],
          }, slots.subtext ? [slots.subtext()] : props.subtext)
        : null,
    ])
  },
})
