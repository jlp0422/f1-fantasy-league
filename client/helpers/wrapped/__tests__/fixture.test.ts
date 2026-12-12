import { describe, expect, it } from 'vitest'
import { makeFixture, makeLeague } from '../__fixtures__/season'

describe('makeFixture', () => {
  it('builds 4 teams', () => {
    expect(makeFixture().teams.length).toBe(4)
  })

  it('only has results for rounds 1-2', () => {
    expect(makeFixture().results.every((r) => r.round <= 2)).toBe(true)
  })

  it('allows overriding swaps', () => {
    expect(makeFixture({ swaps: [] }).swaps).toEqual([])
  })
})

describe('makeFixture contents', () => {
  const fixture = makeFixture()

  it('has 3 races, 2 drivers per team and picks 1-8', () => {
    expect(fixture.races.length).toBe(3)
    expect(fixture.picks.map((p) => p.pickNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ])
    for (const team of fixture.teams) {
      expect(
        fixture.picks.filter((p) => p.constructorId === team.id).length
      ).toBe(2)
    }
  })

  it('has one swap for team 2 and one orphaned Stroll row in round 2', () => {
    expect(fixture.swaps.length).toBe(1)
    expect(fixture.swaps[0].constructorId).toBe(2)
    const orphans = fixture.results.filter((r) => r.constructorId === null)
    expect(orphans.length).toBe(1)
    expect(orphans[0].driverName).toBe('Lance Stroll')
    expect(orphans[0].round).toBe(2)
  })

  it('has a DNF row with zeroed points and both positive and negative grid gains', () => {
    const dnfs = fixture.results.filter((r) => r.isDnf)
    expect(dnfs.length).toBeGreaterThanOrEqual(1)
    for (const r of dnfs) {
      expect([
        r.finishPosition,
        r.finishPoints,
        r.gridPoints,
        r.gridDifference,
      ]).toEqual([0, 0, 0, 0])
    }
    expect(fixture.results.some((r) => r.gridDifference > 0)).toBe(true)
    expect(fixture.results.some((r) => r.gridDifference < 0)).toBe(true)
  })

  it('gives teams 3 and 4 different totals', () => {
    const total = (id: number) =>
      fixture.results
        .filter((r) => r.constructorId === id)
        .reduce((sum, r) => sum + r.finishPoints + r.gridPoints, 0)
    expect(total(3)).not.toBe(total(4))
  })
})

describe('makeLeague', () => {
  it('builds n teams with 2 picks each, numbered 1..2n, and one swap for team 1', () => {
    const league = makeLeague(8)
    expect(league.teams.length).toBe(8)
    expect(league.picks.map((p) => p.pickNumber)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1)
    )
    expect(league.swaps.length).toBe(1)
    expect(league.swaps[0].constructorId).toBe(1)
    expect(league.races.length).toBe(6)
  })

  it('is deterministic and varies DNFs across teams by default', () => {
    expect(makeLeague(8)).toEqual(makeLeague(8))
    const dnfsByTeam = new Map<number, number>()
    for (const r of makeLeague(8).results) {
      if (r.isDnf && r.constructorId !== null) {
        dnfsByTeam.set(
          r.constructorId,
          (dnfsByTeam.get(r.constructorId) ?? 0) + 1
        )
      }
    }
    expect(new Set(dnfsByTeam.values()).size).toBeGreaterThan(1)
  })

  it('has no DNFs with noDnfs', () => {
    expect(
      makeLeague(8, 6, { noDnfs: true }).results.some((r) => r.isDnf)
    ).toBe(false)
  })
})
