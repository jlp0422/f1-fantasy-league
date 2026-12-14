import { describe, expect, it } from 'vitest'
import { makeFixture } from '../__fixtures__/season'
import {
  completedRounds,
  dnfs,
  finalOrder,
  form,
  headToHead,
  mvp,
  placesGained,
  racePoints,
  roundTotals,
  standingsByRound,
  teamTotals,
  weekends,
} from '../stats'
import type { ResultRow } from '../types'

// Builds a result row worth exactly `points` (all of it finish points).
const row = (
  round: number,
  constructorId: number | null,
  driverId: number,
  points: number,
  extra: Partial<ResultRow> = {}
): ResultRow => ({
  raceId: round,
  round,
  constructorId,
  driverId,
  driverName: `Driver ${driverId}`,
  finishPosition: 5,
  finishPoints: points,
  gridPoints: 0,
  gridDifference: 0,
  isDnf: false,
  driverNumber: driverId,
  imageUrl: null,
  ...extra,
})

// Hand-computed from the fixture (points = finishPoints + gridPoints):
// Round 1: team 1 = 19.5 + 21 = 40.5, team 2 = 17 + 18 = 35,
//          team 3 = 16.5 + 0 (DNF) = 16.5, team 4 = 16 + 16 = 32
// Round 2: team 1 = 20.5 + 18 = 38.5, team 2 = 20 + 14 = 34 (Stroll's null row ignored),
//          team 3 = 17.5 + 15.5 = 33, team 4 = 15 + 12 = 27
// Totals: 1 = 79, 2 = 69, 3 = 49.5, 4 = 59

describe('racePoints', () => {
  it('adds finish and grid points', () => {
    expect(racePoints(row(1, 1, 1, 18, { gridPoints: 1.5 }))).toBe(19.5)
  })
})

describe('completedRounds', () => {
  it('returns rounds with results, ascending', () => {
    expect(completedRounds(makeFixture())).toEqual([1, 2])
  })

  it('ignores races without results and sorts ascending', () => {
    const f = makeFixture({ results: [row(2, 1, 1, 5), row(1, 1, 1, 5)] })
    expect(completedRounds(f)).toEqual([1, 2])
  })
})

describe('teamTotals', () => {
  it('sums points per team and ignores the null-constructor row', () => {
    expect(teamTotals(makeFixture())).toEqual({ 1: 79, 2: 69, 3: 49.5, 4: 59 })
  })

  it('includes teams with no results as zero', () => {
    const f = makeFixture({ results: [row(1, 1, 1, 5)] })
    expect(teamTotals(f)).toEqual({ 1: 5, 2: 0, 3: 0, 4: 0 })
  })
})

describe('roundTotals', () => {
  it('maps round to team to points', () => {
    expect(roundTotals(makeFixture())).toEqual({
      1: { 1: 40.5, 2: 35, 3: 16.5, 4: 32 },
      2: { 1: 38.5, 2: 34, 3: 33, 4: 27 },
    })
  })
})

describe('finalOrder', () => {
  it('orders by points descending with positions from 1', () => {
    expect(finalOrder(makeFixture())).toEqual([
      { teamId: 1, points: 79, position: 1 },
      { teamId: 2, points: 69, position: 2 },
      { teamId: 4, points: 59, position: 3 },
      { teamId: 3, points: 49.5, position: 4 },
    ])
  })

  it('breaks ties by team name ascending', () => {
    // Team 3 (McLaren) gains 9.5 to tie team 4 (Mercedes) on 59.
    const f = makeFixture()
    f.results.push(row(1, 3, 99, 9.5))
    const order = finalOrder(f)
    expect(order.map((o) => o.teamId)).toEqual([1, 2, 3, 4])
    expect(order[2].points).toBe(59)
    expect(order[3].points).toBe(59)
    expect(order.map((o) => o.position)).toEqual([1, 2, 3, 4])
  })
})

describe('standingsByRound', () => {
  it('has a position per completed round for each team', () => {
    const s = standingsByRound(makeFixture())
    // 4 teams, 2 completed rounds (round 3 has no results).
    expect(Object.keys(s)).toHaveLength(4)
    expect(s[1]).toHaveLength(2)
    // Cumulative order after both rounds is 1, 2, 4, 3.
    expect(s[1]).toEqual([1, 1])
    expect(s[2]).toEqual([2, 2])
    expect(s[4]).toEqual([3, 3])
    expect(s[3]).toEqual([4, 4])
  })

  it('is cumulative and uses the name tie-break', () => {
    // Round 1: teams 3 and 4 tie on 10, round 2 pushes team 4 ahead.
    const f = makeFixture({
      results: [row(1, 3, 1, 10), row(1, 4, 2, 10), row(2, 4, 2, 5)],
    })
    const s = standingsByRound(f)
    expect(s[3]).toEqual([1, 2])
    expect(s[4]).toEqual([2, 1])
    // Teams 1 and 2 stay on zero: Ferrari (2) sorts before Red Bull (1).
    expect(s[2]).toEqual([3, 3])
    expect(s[1]).toEqual([4, 4])
  })
})

describe('weekends', () => {
  it('finds the best and worst weekends', () => {
    const w = weekends(makeFixture(), 1)
    expect(w.best.round).toBe(1)
    expect(w.best.points).toBe(40.5)
    expect(w.best.raceName).toBe('Australian Grand Prix')
    expect(w.best.country).toBe('Australia')
    expect(w.best.location).toBe('Melbourne')
    expect(w.worst.round).toBe(2)
    expect(w.worst.points).toBe(38.5)
    expect(w.worst.raceName).toBe('Chinese Grand Prix')
  })

  it('lists drivers with finish and grid', () => {
    const w = weekends(makeFixture(), 1)
    expect(w.best.drivers).toEqual([
      { name: 'Max Verstappen', points: 19.5, finish: 2, grid: 3 },
      { name: 'Isack Hadjar', points: 21, finish: 1, grid: 3 },
    ])
    // Negative or zero gridDifference gives a null grid.
    expect(w.worst.drivers[1]).toEqual({
      name: 'Isack Hadjar',
      points: 18,
      finish: 3,
      grid: null,
    })
  })

  it('has null finish and grid for a DNF', () => {
    const w = weekends(makeFixture(), 3)
    expect(w.worst.round).toBe(1)
    expect(w.worst.drivers).toContainEqual({
      name: 'Oscar Piastri',
      points: 0,
      finish: null,
      grid: null,
    })
  })

  it('ignores the null-constructor row', () => {
    const w = weekends(makeFixture(), 2)
    expect(w.worst.round).toBe(2)
    expect(w.worst.drivers.map((d) => d.name)).toEqual([
      'Charles Leclerc',
      'Alex Albon',
    ])
  })

  it('on a tie, best takes the earliest round and worst the latest', () => {
    const f = makeFixture({
      results: [row(1, 1, 1, 10), row(2, 1, 1, 10), row(3, 1, 1, 10)],
    })
    const w = weekends(f, 1)
    expect(w.best.round).toBe(1)
    expect(w.worst.round).toBe(3)
  })
})

describe('mvp', () => {
  it('returns the top scoring driver and their share', () => {
    // Team 2: Leclerc 17 + 20 = 37, Stroll 18, Albon 14, total 69.
    const m = mvp(makeFixture(), 2)
    expect(m.driverName).toBe('Charles Leclerc')
    expect(m.points).toBe(37)
    expect(m.share).toBeCloseTo(0.54, 2)
  })

  it('carries the top driver number', () => {
    const f = makeFixture()
    const top = f.results.find((r) => r.driverName === 'Charles Leclerc')
    expect(mvp(f, 2).driverNumber).toBe(top?.driverNumber)
  })

  it('reports the top driver best single-round points for the team', () => {
    // Leclerc scored 17 in round 1 and 20 in round 2.
    expect(mvp(makeFixture(), 2).bestRoundPoints).toBe(20)
    // Only the team's own rows count: Stroll's 16 with no constructor is out.
    const f = makeFixture({
      results: [
        row(1, 1, 5, 8),
        row(2, 1, 5, 12),
        row(3, 1, 5, 30, { constructorId: null }),
        row(1, 1, 6, 3),
      ],
    })
    const m = mvp(f, 1)
    expect(m.driverName).toBe('Driver 5')
    expect(m.points).toBe(20)
    expect(m.bestRoundPoints).toBe(12)
  })

  it('breaks an MVP tie on the lower driverId, whatever the row order', () => {
    const rows = [row(1, 1, 9, 10), row(1, 1, 4, 10), row(2, 1, 7, 10)]
    for (const results of [rows, [...rows].reverse()]) {
      const m = mvp(makeFixture({ results }), 1)
      expect(m.driverName).toBe('Driver 4')
    }
  })

  it('does not count the null-constructor row for the team', () => {
    // Team 2 total is 69, so Stroll's round 2 points are excluded.
    const m = mvp(makeFixture(), 2)
    expect(m.points / m.share).toBeCloseTo(69, 5)
  })
})

describe('placesGained', () => {
  it('sums positive grid differences only', () => {
    // Team 4: +4 in round 1, -2 and -3 not counted.
    expect(placesGained(makeFixture(), 4)).toBe(4)
    // Team 1: +1 +2 in round 1, +1 in round 2, -1 not counted.
    expect(placesGained(makeFixture(), 1)).toBe(4)
    // Team 3: +3 +0 in round 1, +1 +3 in round 2.
    expect(placesGained(makeFixture(), 3)).toBe(7)
  })
})

describe('form', () => {
  it('counts round wins, podium rounds and the top-three streak', () => {
    expect(form(makeFixture(), 1)).toEqual({
      roundWins: 2,
      podiumRounds: 2,
      longestTopThreeStreak: { length: 2, fromRound: 1, toRound: 2 },
    })
    // Team 4: P3 in round 1, P4 in round 2.
    expect(form(makeFixture(), 4)).toEqual({
      roundWins: 0,
      podiumRounds: 1,
      longestTopThreeStreak: { length: 1, fromRound: 1, toRound: 1 },
    })
    // Team 3: P4 in round 1, P3 in round 2.
    expect(form(makeFixture(), 3).longestTopThreeStreak).toEqual({
      length: 1,
      fromRound: 2,
      toRound: 2,
    })
  })

  it('counts a tied round as a win for both teams', () => {
    const f = makeFixture({
      results: [
        row(1, 1, 1, 10),
        row(1, 2, 2, 10),
        row(1, 3, 3, 5),
        row(1, 4, 4, 1),
      ],
    })
    expect(form(f, 1).roundWins).toBe(1)
    expect(form(f, 2).roundWins).toBe(1)
    expect(form(f, 3).roundWins).toBe(0)
  })

  it('returns a zero streak when the team never reaches the top three', () => {
    const f = makeFixture({
      results: [
        row(1, 1, 1, 10),
        row(1, 2, 2, 8),
        row(1, 3, 3, 5),
        row(1, 4, 4, 1),
      ],
    })
    expect(form(f, 4)).toEqual({
      roundWins: 0,
      podiumRounds: 0,
      longestTopThreeStreak: { length: 0, fromRound: 0, toRound: 0 },
    })
  })
})

describe('headToHead', () => {
  it('compares round by round on team totals', () => {
    const h = headToHead(makeFixture(), 1, 2)
    expect(h.wins + h.losses + h.ties).toBe(2)
    expect(h).toEqual({
      wins: 2,
      losses: 0,
      ties: 0,
      bestMargin: { round: 1, margin: 5.5 },
    })
  })

  it('mirrors for the other team', () => {
    const h = headToHead(makeFixture(), 2, 1)
    expect(h.wins + h.losses + h.ties).toBe(2)
    expect(h).toEqual({ wins: 0, losses: 2, ties: 0, bestMargin: null })
  })

  it('counts ties', () => {
    const f = makeFixture({ results: [row(1, 1, 1, 10), row(1, 2, 2, 10)] })
    expect(headToHead(f, 1, 2)).toEqual({
      wins: 0,
      losses: 0,
      ties: 1,
      bestMargin: null,
    })
  })
})

describe('dnfs', () => {
  it('counts DNFs and names the costliest', () => {
    expect(dnfs(makeFixture(), 3)).toEqual({
      count: 1,
      costliest: {
        raceName: 'Australian Grand Prix',
        driverName: 'Oscar Piastri',
        round: 1,
      },
      list: [
        {
          round: 1,
          raceName: 'Australian Grand Prix',
          location: expect.any(String),
          driverName: 'Oscar Piastri',
        },
      ],
    })
  })

  it('has a zero count and null costliest when there are none', () => {
    expect(dnfs(makeFixture(), 1)).toEqual({
      count: 0,
      costliest: null,
      list: [],
    })
  })

  it('treats a finish position of 0 or null as a DNF', () => {
    const f = makeFixture({
      results: [
        row(1, 1, 1, 0, { finishPosition: 0 }),
        row(2, 1, 2, 0, { finishPosition: null }),
      ],
    })
    expect(dnfs(f, 1).count).toBe(2)
  })

  it('picks the DNF in the team lowest-scoring round, lowest driverId on a tie', () => {
    const f = makeFixture({
      results: [
        row(1, 1, 1, 20),
        row(1, 1, 2, 0, { isDnf: true }),
        row(2, 1, 3, 4),
        row(2, 1, 4, 0, { isDnf: true }),
        row(2, 1, 5, 0, { isDnf: true }),
      ],
    })
    const d = dnfs(f, 1)
    expect(d.count).toBe(3)
    expect(d.costliest).toEqual({
      raceName: 'Chinese Grand Prix',
      driverName: 'Driver 4',
      round: 2,
    })
  })

  it('breaks a costliest-DNF tie on the lower driverId, whatever the row order', () => {
    const rows = [
      row(1, 1, 8, 0, { isDnf: true }),
      row(1, 1, 3, 0, { isDnf: true }),
      row(2, 1, 5, 9),
    ]
    for (const results of [rows, [...rows].reverse()]) {
      const d = dnfs(makeFixture({ results }), 1)
      expect(d.costliest?.driverName).toBe('Driver 3')
    }
  })
})

describe('dnfs list', () => {
  it('lists every DNF by round with race, location and driver', () => {
    const f = makeFixture({
      results: [
        row(2, 1, 4, 0, { isDnf: true }),
        row(1, 1, 2, 0, { isDnf: true }),
        row(1, 1, 1, 20),
        row(2, 1, 3, 0, { isDnf: true }),
      ],
    })
    const d = dnfs(f, 1)
    expect(d.count).toBe(3)
    expect(d.list.map((e) => [e.round, e.driverName])).toEqual([
      [1, 'Driver 2'],
      [2, 'Driver 3'],
      [2, 'Driver 4'],
    ])
    expect(d.list[0].raceName).toBe('Australian Grand Prix')
    expect(d.list[0]).toHaveProperty('location')
    expect(d.list).toHaveLength(d.count)
  })
})
