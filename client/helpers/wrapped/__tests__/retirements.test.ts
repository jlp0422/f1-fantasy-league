import { describe, expect, it } from 'vitest'
import { formatRounds, summariseRetirements } from '../retirements'
import type { DnfEntry } from '../stats'

const e = (round: number, driverName: string): DnfEntry => ({
  round,
  raceName: `Race ${round}`,
  location: `Place ${round}`,
  driverName,
})

describe('summariseRetirements', () => {
  it('has no rows for no DNFs', () => {
    expect(summariseRetirements([], null)).toEqual({ rows: [], hiddenDnfs: 0 })
  })

  it('lists one row per DNF, in round order, when they fit', () => {
    const list = [e(3, 'A B'), e(8, 'C D'), e(11, 'A B')]
    const { rows, hiddenDnfs } = summariseRetirements(list, {
      round: 8,
      driverName: 'C D',
    })
    expect(hiddenDnfs).toBe(0)
    expect(
      rows.map((r) => [r.kind, r.rounds, r.location, r.costliest])
    ).toEqual([
      ['single', [3], 'Place 3', false],
      ['single', [8], 'Place 8', true],
      ['single', [11], 'Place 11', false],
    ])
  })

  it('shows exactly six DNFs as six rows', () => {
    const list = [1, 2, 3, 4, 5, 6].map((r) => e(r, `D${r}`))
    expect(summariseRetirements(list, null).rows).toHaveLength(6)
  })

  it('groups by driver when there are more than six', () => {
    const list = [
      e(2, 'Lance Stroll'),
      e(4, 'Alex Albon'),
      e(6, 'Lance Stroll'),
      e(9, 'Alex Albon'),
      e(12, 'Isack Hadjar'),
      e(15, 'Alex Albon'),
      e(18, 'Lance Stroll'),
    ]
    const { rows, hiddenDnfs } = summariseRetirements(list, {
      round: 9,
      driverName: 'Alex Albon',
    })
    expect(hiddenDnfs).toBe(0)
    expect(rows.map((r) => [r.driverName, r.rounds, r.costliest])).toEqual([
      ['Lance Stroll', [2, 6, 18], false],
      ['Alex Albon', [4, 9, 15], true],
      ['Isack Hadjar', [12], false],
    ])
    expect(rows.every((r) => r.kind === 'driver')).toBe(true)
  })

  it('keeps the top drivers and counts the rest when grouping is still too long', () => {
    const list = [
      e(1, 'A'),
      e(2, 'A'),
      e(3, 'B'),
      e(4, 'B'),
      e(5, 'C'),
      e(6, 'D'),
      e(7, 'E'),
      e(8, 'F'),
      e(9, 'G'),
    ]
    const { rows, hiddenDnfs } = summariseRetirements(list, null, 5)
    expect(rows).toHaveLength(4)
    expect(rows.map((r) => r.driverName)).toEqual(['A', 'B', 'C', 'D'])
    expect(hiddenDnfs).toBe(3)
  })

  it('keeps the costliest driver visible when it would be cut', () => {
    const list = [
      e(1, 'A'),
      e(2, 'A'),
      e(3, 'B'),
      e(4, 'B'),
      e(5, 'C'),
      e(6, 'D'),
      e(7, 'E'),
      e(8, 'F'),
    ]
    const { rows } = summariseRetirements(
      list,
      { round: 8, driverName: 'F' },
      5
    )
    expect(rows.some((r) => r.driverName === 'F' && r.costliest)).toBe(true)
    expect(rows).toHaveLength(4)
  })
})

describe('formatRounds', () => {
  it('lists a few rounds in full', () => {
    expect(formatRounds([4, 9, 15])).toBe('R4 R9 R15')
  })
  it('cuts a long list to four rounds and a count', () => {
    expect(formatRounds([1, 2, 7, 9, 15, 17, 20, 22, 23])).toBe(
      'R1 R2 R7 R9 +5'
    )
  })
})
