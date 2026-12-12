import { describe, expect, it } from 'vitest'
import { makeFixture } from '../__fixtures__/season'
import { draftVerdict, swapImpact } from '../draft'
import type { ResultRow } from '../types'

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
      startRound: 2,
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
        startRound: 2,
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

  it('covers only each stint when a driver is swapped in twice', () => {
    const date = (round: number) =>
      new Date(Date.UTC(2026, 2, 1 + (round - 1) * 14))
        .toISOString()
        .slice(0, 10)
    const races = [1, 2, 3, 4, 5, 6].map((round) => ({
      id: round,
      round,
      name: `Race ${round}`,
      country: 'X',
      location: 'X',
      startDate: date(round),
    }))
    // Driver 2 scores round * 10 points every round. He is on team 1 except
    // in round 4, when his row has no constructor.
    const results: ResultRow[] = races.map(({ round }) => ({
      raceId: round,
      round,
      constructorId: round === 4 ? null : 1,
      driverId: 2,
      driverName: 'Isack Hadjar',
      finishPosition: 1,
      finishPoints: round * 10,
      gridPoints: 0,
      gridDifference: 0,
      isDnf: false,
      driverNumber: 2,
      imageUrl: null,
    }))
    const input = makeFixture({
      races,
      results,
      swaps: [
        // Given out of order on purpose. Back in before round 5.
        {
          constructorId: 1,
          outDriverId: 7,
          outDriverName: 'George Russell',
          inDriverId: 2,
          inDriverName: 'Isack Hadjar',
          createdAt: '2026-04-19T12:00:00.000Z',
        },
        // Out before round 4 (replaced by driver 7).
        {
          constructorId: 1,
          outDriverId: 2,
          outDriverName: 'Isack Hadjar',
          inDriverId: 7,
          inDriverName: 'George Russell',
          createdAt: '2026-04-05T12:00:00.000Z',
        },
        // In before round 2.
        {
          constructorId: 1,
          outDriverId: 1,
          outDriverName: 'Max Verstappen',
          inDriverId: 2,
          inDriverName: 'Isack Hadjar',
          createdAt: '2026-03-08T12:00:00.000Z',
        },
      ],
    })
    expect(swapImpact(input, 1)).toEqual([
      {
        outDriverName: 'Max Verstappen',
        inDriverName: 'Isack Hadjar',
        startRound: 2,
        firstRound: 2,
        pointsSince: 50, // rounds 2 and 3
      },
      {
        outDriverName: 'Isack Hadjar',
        inDriverName: 'George Russell',
        startRound: 4,
        firstRound: null,
        pointsSince: 0,
      },
      {
        outDriverName: 'George Russell',
        inDriverName: 'Isack Hadjar',
        startRound: 5,
        firstRound: 5,
        pointsSince: 110, // rounds 5 and 6
      },
    ])
  })

  it('gives a swap with no race on or after it an empty stint', () => {
    // Albon scored for team 2 in round 2, but a swap made after the final
    // race (or with no date) must not be credited with those points.
    for (const createdAt of ['2027-01-01T00:00:00.000Z', '']) {
      const input = makeFixture({
        swaps: [
          {
            constructorId: 2,
            outDriverId: 4,
            outDriverName: 'Lance Stroll',
            inDriverId: 9,
            inDriverName: 'Alex Albon',
            createdAt,
          },
        ],
      })
      expect(swapImpact(input, 2)).toEqual([
        {
          outDriverName: 'Lance Stroll',
          inDriverName: 'Alex Albon',
          startRound: null,
          firstRound: null,
          pointsSince: 0,
        },
      ])
    }
  })

  it('reports the start round even when that race was cancelled', () => {
    // Round 3 has no results (cancelled). A swap before it starts at round 3
    // while the driver first scores in round 4.
    const races = [1, 2, 3, 4].map((round) => ({
      id: round,
      round,
      name: `Race ${round}`,
      country: 'X',
      location: 'X',
      startDate: `2026-03-${String(round * 7).padStart(2, '0')}`,
    }))
    const results: ResultRow[] = [1, 2, 4].map((round) => ({
      raceId: round,
      round,
      constructorId: 1,
      driverId: 2,
      driverName: 'Isack Hadjar',
      finishPosition: 1,
      finishPoints: 10,
      gridPoints: 0,
      gridDifference: 0,
      isDnf: false,
      driverNumber: 2,
      imageUrl: null,
    }))
    const input = makeFixture({
      races,
      results,
      swaps: [
        {
          constructorId: 1,
          outDriverId: 1,
          outDriverName: 'Max Verstappen',
          inDriverId: 2,
          inDriverName: 'Isack Hadjar',
          createdAt: '2026-03-15T12:00:00.000Z',
        },
      ],
    })
    expect(swapImpact(input, 1)[0]).toMatchObject({
      startRound: 3,
      firstRound: 4,
    })
  })
})
