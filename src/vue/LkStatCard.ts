import { defineComponent, h, type PropType, type SlotsType, type VNodeChild } from 'vue'

export type LkStatTone = 'neutral' | 'ok' | 'warn' | 'err'
export type LkStatSize = 'md' | 'lg'
export type LkStatSurface = 'default' | 'danger-active'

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
  compact?: boolean
  embedded?: boolean
  wrapValue?: boolean
  inlineMeta?: boolean
  dot?: string
  reserveMeta?: boolean
  surface?: LkStatSurface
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
    compact: { type: Boolean, default: false },
    embedded: { type: Boolean, default: false },
    wrapValue: { type: Boolean, default: false },
    inlineMeta: { type: Boolean, default: false },
    dot: { type: String, default: undefined },
    reserveMeta: { type: Boolean, default: false },
    surface: { type: String as PropType<LkStatSurface>, default: 'default' },
  },
  slots: Object as SlotsType<{
    label?: () => VNodeChild
    tooltip?: () => VNodeChild
    action?: () => VNodeChild
    value?: () => VNodeChild
    'value-extra'?: () => VNodeChild
    'value-tip'?: () => VNodeChild
    delta?: () => VNodeChild
    subtext?: () => VNodeChild
    meta?: () => VNodeChild
  }>,
  setup(props, { slots }) {
    return () => h('div', {
      class: [
        'lk-stat-card',
        props.dense && 'lk-stat-card--dense',
        props.compact && 'lk-stat-card--compact',
        props.embedded && 'lk-stat-card--embedded',
        props.surface === 'danger-active' && 'lk-stat-card--danger-active',
      ],
    }, [
      h('div', { class: 'lk-stat-card__header' }, [
        h('div', { class: 'lk-stat-card__label-row' }, [
          h('span', { class: 'lk-stat-card__label' }, slots.label ? [slots.label()] : props.label),
          slots.tooltip ? slots.tooltip() : null,
        ]),
        slots.action ? slots.action() : null,
      ]),
      h('div', {
        class: [
          'lk-stat-card__value-row',
          props.wrapValue && 'lk-stat-card__value-row--wrap',
        ],
      }, [
        props.dot
          ? h('span', { class: 'lk-stat-card__dot', style: { background: props.dot }, 'aria-hidden': 'true' })
          : null,
        h('span', {
          class: [
            'lk-stat-card__value',
            props.size === 'md' && 'lk-stat-card__value--md',
            props.wrapValue && 'lk-stat-card__value--wrap',
            `lk-stat-card__tone--${props.tone}`,
          ],
        }, slots.value ? [slots.value()] : String(props.value)),
        slots['value-extra']
          ? h('span', { class: 'lk-stat-card__value-extra' }, [slots['value-extra']()])
          : null,
        slots['value-tip']
          ? h('span', { class: 'lk-stat-card__value-tip' }, [slots['value-tip']()])
          : null,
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
      slots.meta || props.reserveMeta
        ? h('div', {
            class: [
              'lk-stat-card__meta',
              props.inlineMeta && 'lk-stat-card__meta--inline',
              props.reserveMeta && 'lk-stat-card__meta--reserve',
            ],
            'aria-hidden': !slots.meta ? 'true' : undefined,
          }, slots.meta ? [slots.meta()] : undefined)
        : null,
    ])
  },
})
