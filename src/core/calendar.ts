import { formatBusinessDate } from './businessTime.js'

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'] as const

export interface CalendarCell {
  date: string
  day: number
  inMonth: boolean
  isToday: boolean
  disabled: boolean
  isStart: boolean
  isEnd: boolean
  inRange: boolean
}

export interface MonthGridOptions {
  today?: string
  minDate?: string
  maxDate?: string
  rangeStart?: string
  rangeEnd?: string
}

export interface DateRangeValue {
  start: string
  end: string
}

export type RangeSlot = 'start' | 'end'

export interface PickRangeResult extends DateRangeValue {
  nextSlot: RangeSlot
  swapped: boolean
}

const DATE_PREFIX_RE = /^\d{4}-\d{2}-\d{2}/

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function datePart(value?: string): string {
  if (!value) return ''
  const match = DATE_PREFIX_RE.exec(value)
  return match ? match[0] : ''
}

function formatUtcDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/**
 * Builds a Monday-first 6x7 (42-cell) calendar grid for the given year and 1-based month.
 */
export function buildMonthGrid(
  year: number,
  month: number,
  options: MonthGridOptions = {},
): CalendarCell[] {
  const firstUtc = new Date(Date.UTC(year, month - 1, 1))
  const targetYear = firstUtc.getUTCFullYear()
  const targetMonth = firstUtc.getUTCMonth() + 1
  const leadDays = (firstUtc.getUTCDay() + 6) % 7
  const today = datePart(options.today) || formatBusinessDate(Date.now())
  const minDate = datePart(options.minDate)
  const maxDate = datePart(options.maxDate)
  const start = datePart(options.rangeStart)
  const end = datePart(options.rangeEnd)
  const hasRange = Boolean(start && end)
  const lo = hasRange ? (start <= end ? start : end) : ''
  const hi = hasRange ? (start <= end ? end : start) : ''

  const cells: CalendarCell[] = []
  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1 - leadDays + i))
    const date = formatUtcDate(cellDate)
    const inMonth =
      cellDate.getUTCFullYear() === targetYear && cellDate.getUTCMonth() + 1 === targetMonth
    const disabled = Boolean((minDate && date < minDate) || (maxDate && date > maxDate))
    cells.push({
      date,
      day: cellDate.getUTCDate(),
      inMonth,
      isToday: date === today,
      disabled,
      isStart: Boolean(start && date === start),
      isEnd: Boolean(end && date === end),
      inRange: hasRange && date >= lo && date <= hi,
    })
  }
  return cells
}

/**
 * Pure two-click range picker transition. Updates only the YYYY-MM-DD prefix so
 * attached time suffixes remain untouched, and swaps dates when the second click
 * falls earlier than the start date.
 */
export function pickRangeDate(
  current: DateRangeValue,
  clickedDate: string,
  activeSlot: RangeSlot,
): PickRangeResult {
  const startSuffix = current.start.slice(10)
  const endSuffix = current.end.slice(10)
  const startDate = datePart(current.start)

  if (activeSlot === 'end' && startDate && clickedDate < startDate) {
    return {
      start: `${clickedDate}${startSuffix}`,
      end: `${startDate}${endSuffix}`,
      nextSlot: 'start',
      swapped: true,
    }
  }

  if (activeSlot === 'start') {
    return {
      start: `${clickedDate}${startSuffix}`,
      end: current.end,
      nextSlot: 'end',
      swapped: false,
    }
  }

  return {
    start: current.start,
    end: `${clickedDate}${endSuffix}`,
    nextSlot: 'start',
    swapped: false,
  }
}
