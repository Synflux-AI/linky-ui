import { describe, expect, it } from 'bun:test'
import { WEEKDAY_LABELS, buildMonthGrid, pickRangeDate } from '../src/core/calendar.js'

describe('calendar', () => {
  it('builds Monday-first 6x7 grids for both Sunday-start and Monday-start months', () => {
    expect(WEEKDAY_LABELS).toEqual(['一', '二', '三', '四', '五', '六', '日'])

    // 2026-03-01 is Sunday, so 6 leading days from February precede it.
    const march = buildMonthGrid(2026, 3, {
      today: '2026-03-10',
      minDate: '2026-03-05',
      maxDate: '2026-03-20',
      rangeStart: '2026-03-08',
      rangeEnd: '2026-03-12',
    })
    expect(march).toHaveLength(42)
    expect(march[0]).toMatchObject({ date: '2026-02-23', inMonth: false, disabled: true })
    expect(march[6]).toMatchObject({ date: '2026-03-01', day: 1, inMonth: true, disabled: true })

    const startCell = march.find((cell) => cell.date === '2026-03-08')
    const midCell = march.find((cell) => cell.date === '2026-03-10')
    const endCell = march.find((cell) => cell.date === '2026-03-12')
    const afterCell = march.find((cell) => cell.date === '2026-03-21')

    expect(startCell).toMatchObject({ isStart: true, isEnd: false, inRange: true, disabled: false })
    expect(midCell).toMatchObject({ isToday: true, isStart: false, isEnd: false, inRange: true })
    expect(endCell).toMatchObject({ isStart: false, isEnd: true, inRange: true, disabled: false })
    expect(afterCell).toMatchObject({ disabled: true, inRange: false })

    // 2026-06-01 is Monday, so index 0 is the 1st of the month.
    const june = buildMonthGrid(2026, 6, { today: '2026-06-01' })
    expect(june).toHaveLength(42)
    expect(june[0]).toMatchObject({ date: '2026-06-01', day: 1, inMonth: true, isToday: true })
    expect(june[30]).toMatchObject({ date: '2026-07-01', day: 1, inMonth: false })
  })

  it('handles two-click range selection and swaps dates while preserving time suffixes', () => {
    const initial = { start: '2026-03-01T09:00:00', end: '2026-03-05T18:30:00' }

    const firstClick = pickRangeDate(initial, '2026-03-10', 'start')
    expect(firstClick).toEqual({
      start: '2026-03-10T09:00:00',
      end: '2026-03-05T18:30:00',
      nextSlot: 'end',
      swapped: false,
    })

    const secondInOrder = pickRangeDate(firstClick, '2026-03-15', firstClick.nextSlot)
    expect(secondInOrder).toEqual({
      start: '2026-03-10T09:00:00',
      end: '2026-03-15T18:30:00',
      nextSlot: 'start',
      swapped: false,
    })

    const secondEarlier = pickRangeDate(firstClick, '2026-03-04', firstClick.nextSlot)
    expect(secondEarlier).toEqual({
      start: '2026-03-04T09:00:00',
      end: '2026-03-10T18:30:00',
      nextSlot: 'start',
      swapped: true,
    })
  })
})
