import { computed, defineComponent, h, type PropType, type SlotsType, type VNodeChild } from 'vue'
import { formatBusinessDateTime, parseBusinessDateTime, type DateInput } from '../core/businessTime.js'
import { LkRefreshButton } from './LkRefreshButton.js'

export interface LkLastUpdatedProps {
  value?: DateInput | null
  label?: string
  emptyText?: string
  withSeconds?: boolean
  relative?: boolean
  nowMs?: number
  showRefresh?: boolean
  loading?: boolean
  refreshLabel?: string
}

function toTimestampMs(value: DateInput): number {
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'string') return parseBusinessDateTime(value).getTime()
  return new Date(value).getTime()
}

function formatRelativeAge(valueMs: number, nowMs: number, withSeconds: boolean): string {
  const diffMs = Math.max(0, nowMs - valueMs)
  const diffSec = Math.floor(diffMs / 1000)
  if (diffSec < 60) return '刚刚'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours} 小时前`
  return formatBusinessDateTime(valueMs, withSeconds)
}

export const LkLastUpdated = defineComponent({
  name: 'LkLastUpdated',
  props: {
    value: { type: [String, Number, Date] as PropType<DateInput | null | undefined>, default: undefined },
    label: { type: String, default: '最后更新' },
    emptyText: { type: String, default: '尚未采集' },
    withSeconds: { type: Boolean, default: false },
    relative: { type: Boolean, default: false },
    nowMs: { type: Number, default: undefined },
    showRefresh: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    refreshLabel: { type: String, default: '刷新' },
  },
  emits: {
    refresh: () => true,
  },
  slots: Object as SlotsType<{
    value?: (props: { formatted: string; full: string }) => VNodeChild
    refresh?: () => VNodeChild
  }>,
  setup(props, { emit, slots }) {
    const formattedPair = computed(() => {
      const raw = props.value
      if (raw === null || raw === undefined || raw === '') {
        return { empty: true, full: '', display: props.emptyText }
      }
      const ms = toTimestampMs(raw)
      if (!Number.isFinite(ms)) {
        return { empty: true, full: '', display: props.emptyText }
      }
      const full = formatBusinessDateTime(ms, props.withSeconds)
      const display = props.relative
        ? formatRelativeAge(ms, props.nowMs ?? Date.now(), props.withSeconds)
        : full
      return { empty: false, full, display }
    })

    return () => {
      const info = formattedPair.value
      return h('p', { class: 'lk-last-updated' }, [
        props.label ? h('span', { class: 'lk-last-updated__label' }, props.label) : null,
        info.empty
          ? h('span', { class: 'lk-last-updated__empty' }, props.emptyText)
          : h('span', {
              class: 'lk-last-updated__value',
              title: info.full,
            }, slots.value ? [slots.value({ formatted: info.display, full: info.full })] : info.display),
        slots.refresh
          ? slots.refresh()
          : props.showRefresh
            ? h(LkRefreshButton, {
                size: 'sm',
                variant: 'ghost',
                iconOnly: true,
                label: props.refreshLabel,
                loading: props.loading,
                onRefresh: () => emit('refresh'),
              })
            : null,
      ])
    }
  },
})
