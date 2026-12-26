import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType, type SlotsType, type VNodeChild } from 'vue'
import { formatBusinessDateTime, parseBusinessDateTime, type DateInput } from '../core/businessTime.js'
import { DEFAULT_RELATIVE_CLOCK_INTERVAL_MS, getRelativeClockNow, subscribeRelativeClock } from '../core/clock.js'
import { LkRefreshButton } from './LkRefreshButton.js'

export interface LkLastUpdatedProps {
  value?: DateInput | null
  label?: string
  emptyText?: string
  withSeconds?: boolean
  relative?: boolean
  nowMs?: number
  refreshMs?: number
  block?: boolean
  showRefresh?: boolean
  loading?: boolean
  refreshLabel?: string
  nativeTitle?: boolean
}

const MAX_TIMER_DELAY_MS = 2_147_483_647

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
    refreshMs: { type: Number as PropType<number | undefined>, default: undefined },
    block: { type: Boolean, default: false },
    showRefresh: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    refreshLabel: { type: String, default: '刷新' },
    nativeTitle: { type: Boolean, default: true },
  },
  emits: {
    refresh: () => true,
  },
  slots: Object as SlotsType<{
    default?: (props: { empty: boolean; formatted: string; full: string; iso: string }) => VNodeChild
    value?: (props: { formatted: string; full: string; iso: string }) => VNodeChild
    refresh?: () => VNodeChild
  }>,
  setup(props, { emit, slots }) {
    const tickNowMs = ref<number | null>(null)
    let intervalId: ReturnType<typeof setInterval> | null = null
    let unsubClock: (() => void) | null = null

    const stopTimer = () => {
      if (unsubClock !== null) {
        unsubClock()
        unsubClock = null
      }
      if (intervalId !== null) {
        globalThis.clearInterval(intervalId)
        intervalId = null
      }
      tickNowMs.value = null
    }

    const syncTimer = () => {
      stopTimer()
      if (
        typeof window === 'undefined' ||
        !props.relative ||
        props.nowMs !== undefined ||
        props.refreshMs === undefined ||
        !Number.isFinite(props.refreshMs) ||
        props.refreshMs <= 0
      ) {
        return
      }
      if (props.refreshMs === DEFAULT_RELATIVE_CLOCK_INTERVAL_MS) {
        tickNowMs.value = getRelativeClockNow()
        unsubClock = subscribeRelativeClock((ms) => {
          tickNowMs.value = ms
        })
        return
      }
      tickNowMs.value = Date.now()
      intervalId = globalThis.setInterval(() => {
        tickNowMs.value = Date.now()
      }, Math.min(props.refreshMs, MAX_TIMER_DELAY_MS))
    }

    onMounted(syncTimer)
    watch(() => [props.relative, props.refreshMs, props.nowMs], syncTimer)
    onBeforeUnmount(stopTimer)

    const formattedPair = computed(() => {
      const raw = props.value
      if (raw === null || raw === undefined || raw === '') {
        return { empty: true, full: '', display: props.emptyText, iso: '' }
      }
      const ms = toTimestampMs(raw)
      if (!Number.isFinite(ms)) {
        return { empty: true, full: '', display: props.emptyText, iso: '' }
      }
      const iso = new Date(ms).toISOString()
      const full = formatBusinessDateTime(ms, props.withSeconds)
      const display = props.relative
        ? formatRelativeAge(ms, props.nowMs ?? tickNowMs.value ?? Date.now(), props.withSeconds)
        : full
      return { empty: false, full, display, iso }
    })

    return () => {
      const info = formattedPair.value
      return h('p', { class: ['lk-last-updated', props.block && 'lk-last-updated--block'] }, [
        props.label ? h('span', { class: 'lk-last-updated__label' }, props.label) : null,
        info.empty
          ? h('span', { class: 'lk-last-updated__empty' }, props.emptyText)
          : h('time', {
              class: 'lk-last-updated__value',
              datetime: info.iso,
              title: props.nativeTitle ? info.full : undefined,
            }, slots.value ? [slots.value({ formatted: info.display, full: info.full, iso: info.iso })] : info.display),
        slots.default ? slots.default({ empty: info.empty, formatted: info.display, full: info.full, iso: info.iso }) : null,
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
