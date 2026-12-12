import { describe, expect, it } from 'vitest'
import { makeFixture } from '../__fixtures__/season'
import { draftVerdict, swapImpact } from '../draft'

// Season points per drafted driver in the fixture (all rows, any team):
// d1 40, d2 39, d3 37, d4 34, d5 34, d6 15.5, d7 31, d8 28.
// d4 and d5 tie, so the lower pickNumber (d4) ranks first.
// Ranks: d1 1, d2 2, d3 3, d4 4, d5 5, d7 6, d8 7, d6 8.

describe('draftVerdict', () => {
  it('has no steal or bust when every pick matches its rank', () => {
    expect(draftVerdict(makeFixture(), 1)).toEqual({ steal: null, bust: null })
    expect(draftVerdict(makeFixture(), 2)).toEqual({ steal: null, bust: null })
  })

  it('finds the bust with exact pickNumber and pointsRank', () => {
    expect(draftVerdict(makeFixture(), 3)).toEqual({
      steal: null,
      bust: { driverName: 'Oscar Piastri', pickNumber: 6, pointsRank: 8 },
    })
  })

  it('finds the steal, breaking ties on the lower pickNumber', () => {
    // George Russell (pick 7, rank 6) and Kimi Antonelli (pick 8, rank 7) both
    // have value +1.
    expect(draftVerdict(makeFixture(), 4)).toEqual({
      steal: { driverName: 'George Russell', pickNumber: 7, pointsRank: 6 },
      bust: null,
    })
  })

  it('returns null for both when there are no picks', () => {
    expect(draftVerdict(makeFixture({ picks: [] }), 1)).toEqual({
      steal: null,
      bust: null,
    })
  })

  it('breaks steal and bust ties on the lower pickNumber', () => {
    // Season points: d1 40, d2 39, d6 15.5, d9 14 -> ranks 1, 2, 3, 4.
    // Values: d6 -2 (pick 1), d9 -2 (pick 2), d1 +2 (pick 3), d2 +2 (pick 4).
    const input = makeFixture({
      picks: [
        {
          constructorId: 3,
          driverId: 6,
          driverName: 'Oscar Piastri',
          pickNumber: 1,
        },
        {
          constructorId: 3,
          driverId: 9,
          driverName: 'Alex Albon',
          pickNumber: 2,
        },
        {
          constructorId: 3,
          driverId: 1,
          driverName: 'Max Verstappen',
          pickNumber: 3,
        },
        {
          constructorId: 3,
          driverId: 2,
          driverName: 'Isack Hadjar',
          pickNumber: 4,
        },
      ],
    })
    expect(draftVerdict(input, 3)).toEqual({
      steal: { driverName: 'Max Verstappen', pickNumber: 3, pointsRank: 1 },
      bust: { driverName: 'Oscar Piastri', pickNumber: 1, pointsRank: 3 },
    })
  })

  it('counts rows with a null constructorId when ranking', () => {
    // Lance Stroll (pick 4) scored 18 for team 2 plus 16 with a null
    // constructor. Ignoring the null row would drop him to rank 7 and make
    // him team 2's bust; counting it keeps him at rank 4 (value 0).
    expect(draftVerdict(makeFixture(), 2).bust).toBeNull()
  })
})

describe('swapImpact', () => {
  it('reports the incoming driver points for the team', () => {
    const impact = swapImpact(makeFixture(), 2)
    expect(impact).toHaveLength(1)
    // Alex Albon scored 14 for team 2 in round 2.
    expect(impact[0]).toEqual({
      outDriverName: 'Lance Stroll',
      inDriverName: 'Alex Albon',
      firstRound: 2,
      pointsSince: 14,
    })
  })

  it('is empty for a team with no swaps', () => {
    expect(swapImpact(makeFixture(), 1)).toEqual([])
  })

  it('uses "an empty seat" and a null firstRound when appropriate', () => {
    const input = makeFixture({
      swaps: [
        {
          constructorId: 1,
          outDriverId: null,
          outDriverName: null,
          inDriverId: 99,
          inDriverName: 'Nobody Yet',
          createdAt: '2026-03-08T12:00:00.000Z',
        },
      ],
    })
    expect(swapImpact(input, 1)).toEqual([
      {
        outDriverName: 'an empty seat',
        inDriverName: 'Nobody Yet',
        firstRound: null,
        pointsSince: 0,
      },
    ])
  })

  it('orders swaps by createdAt ascending', () => {
    const input = makeFixture({
      swaps: [
        {
          constructorId: 2,
          outDriverId: 9,
          outDriverName: 'Alex Albon',
          inDriverId: 3,
          inDriverName: 'Charles Leclerc',
          createdAt: '2026-04-01T00:00:00.000Z',
        },
        {
          constructorId: 2,
          outDriverId: 4,
          outDriverName: 'Lance Stroll',
          inDriverId: 9,
          inDriverName: 'Alex Albon',
          createdAt: '2026-03-08T12:00:00.000Z',
        },
      ],
    })
    expect(swapImpact(input, 2).map((s) => s.inDriverName)).toEqual([
      'Alex Albon',
      'Charles Leclerc',
    ])
  })
})
