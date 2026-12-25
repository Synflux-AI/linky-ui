import { describe, expect, it } from 'bun:test'
import {
  cycleSortState,
  getSortDirection,
  type SortState,
} from '../src/core/sort.js'
import * as core from '../src/core/index.js'

type Col = 'cost' | 'tokens'

describe('core/sort', () => {
  it('re-exports sort helpers from src/core/index', () => {
    expect(core.cycleSortState).toBe(cycleSortState)
    expect(core.getSortDirection).toBe(getSortDirection)
  })

  it('cycles desc -> asc -> none and resets on column switch without mutating input', () => {
    const initial: SortState<Col> = { key: null, dir: 'desc' }
    const s1 = cycleSortState(initial, 'cost')
    expect(s1).toEqual({ key: 'cost', dir: 'desc' })
    expect(initial).toEqual({ key: null, dir: 'desc' })

    const s2 = cycleSortState(s1, 'cost')
    expect(s2).toEqual({ key: 'cost', dir: 'asc' })

    const s3 = cycleSortState(s2, 'cost')
    expect(s3).toEqual({ key: null, dir: 'desc' })

    const s4 = cycleSortState(s2, 'tokens')
    expect(s4).toEqual({ key: 'tokens', dir: 'desc' })
  })

  it('supports custom defaultDir = asc (asc -> desc -> none)', () => {
    const s1 = cycleSortState<Col>({ key: null, dir: 'asc' }, 'cost', 'asc')
    expect(s1).toEqual({ key: 'cost', dir: 'asc' })
    const s2 = cycleSortState(s1, 'cost', 'asc')
    expect(s2).toEqual({ key: 'cost', dir: 'desc' })
    const s3 = cycleSortState(s2, 'cost', 'asc')
    expect(s3).toEqual({ key: null, dir: 'asc' })
  })

  it('returns active direction or null via getSortDirection', () => {
    expect(getSortDirection<Col>({ key: null, dir: 'desc' }, 'cost')).toBeNull()
    expect(getSortDirection<Col>({ key: 'cost', dir: 'desc' }, 'cost')).toBe('desc')
    expect(getSortDirection<Col>({ key: 'cost', dir: 'asc' }, 'cost')).toBe('asc')
    expect(getSortDirection<Col>({ key: 'cost', dir: 'desc' }, 'tokens')).toBeNull()
  })
})
