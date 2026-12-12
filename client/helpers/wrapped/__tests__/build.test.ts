import { describe, expect, it } from 'vitest'
import { makeFixture, makeLeague } from '../__fixtures__/season'
import { buildWrapped } from '../index'
import { finalOrder, headToHead, racePoints, roundTotals } from '../stats'
import type { ResultRow } from '../types'

describe('buildWrapped', () => {
  it('flags an unfinished season', () => {
    const data = buildWrapped(makeFixture())
    expect(data.isComplete).toBe(false)
    expect(data.roundsCompleted).toBe(2)
    expect(data.totalRounds).toBe(3)
    expect(data.season).toBe('2026')
  })

  it('flags a finished season', () => {
    const data = buildWrapped(makeLeague(6, 5))
    expect(data.isComplete).toBe(true)
    expect(data.roundsCompleted).toBe(5)
    expect(data.totalRounds).toBe(5)
  })

  it('does not let a cancelled middle race block completion', () => {
    const input = makeLeague(6, 5)
    const cancelledRound = 3
    input.results = input.results.filter((r) => r.round !== cancelledRound)
    const data = buildWrapped(input)
    expect(data.isComplete).toBe(true)
    expect(data.roundsCompleted).toBe(4)
    expect(data.arcRounds).toEqual([1, 2, 4, 5])
    expect(data.teams[0].arc).toHaveLength(data.arcRounds.length)
    expect(data.totalRounds).toBe(4)
  })

  it('keeps a season incomplete when the latest race has no results', () => {
    const input = makeFixture()
    expect(input.races.map((r) => r.round)).toEqual([1, 2, 3])
    const data = buildWrapped(input)
    expect(data.isComplete).toBe(false)
    expect(data.roundsCompleted).toBe(2)
    expect(data.totalRounds).toBe(3)
  })

  it('gives every team an arc with one entry per completed round', () => {
    const data = buildWrapped(makeFixture())
    for (const team of data.teams) expect(team.arc).toHaveLength(2)
  })

  it('orders teams by final position with gaps to their neighbours', () => {
    const input = makeLeague(8)
    const data = buildWrapped(input)
    const order = finalOrder(input)
    expect(data.teams.map((t) => t.team.id)).toEqual(order.map((o) => o.teamId))
    expect(data.teams[0].gapAhead).toBeNull()
    expect(data.teams[data.teams.length - 1].gapBehind).toBeNull()
    data.teams.forEach((t, i) => {
      expect(t.position).toBe(i + 1)
      if (i > 0) expect(t.gapAhead).toBe(order[i - 1].points - order[i].points)
      if (i < order.length - 1)
        expect(t.gapBehind).toBe(order[i].points - order[i + 1].points)
    })
  })

  it('survives a JSON round trip unchanged', () => {
    for (const input of [makeFixture(), makeLeague(8), makeLeague(3, 2)]) {
      const data = buildWrapped(input)
      expect(JSON.parse(JSON.stringify(data))).toEqual(data)
    }
  })

  it('gives unknown teams the fallback colours', () => {
    const input = makeFixture()
    input.teams[0] = { ...input.teams[0], name: 'Nobody' }
    const data = buildWrapped(input)
    const nobody = data.teams.find((t) => t.team.name === 'Nobody')
    expect(nobody?.colors).toEqual({
      primary: '#2E3135',
      secondary: '#F2F3F5',
      tertiary: '#FFCC00',
      numberBackground: '#1F2225',
    })
  })

  it('looks up the colours of known teams', () => {
    const input = makeLeague(3, 2)
    input.teams[0] = { ...input.teams[0], name: 'Tanking for 2027' }
    const data = buildWrapped(input)
    const tanking = data.teams.find((t) => t.team.name === 'Tanking for 2027')
    expect(tanking?.colors.primary).not.toBe('#2E3135')
    expect(tanking?.colors.numberBackground).toBe('#06d6a0')
  })

  it('has no rival ahead of the leader or behind the last team', () => {
    const data = buildWrapped(makeLeague(8))
    expect(data.teams[0].rivals.ahead).toBeNull()
    expect(data.teams[0].rivals.behind?.team.id).toBe(data.teams[1].team.id)
    const last = data.teams[data.teams.length - 1]
    expect(last.rivals.behind).toBeNull()
    expect(last.rivals.ahead?.team.id).toBe(
      data.teams[data.teams.length - 2].team.id
    )
  })

  it('computes head-to-head against the neighbouring teams', () => {
    const input = makeLeague(8)
    const data = buildWrapped(input)
    const t = data.teams[3]
    expect(t.rivals.ahead?.h2h).toEqual(
      headToHead(input, t.team.id, data.teams[2].team.id)
    )
    expect(t.rivals.behind?.h2h).toEqual(
      headToHead(input, t.team.id, data.teams[4].team.id)
    )
  })

  it('finds the biggest weekend across every round and team', () => {
    const input = makeLeague(8)
    const data = buildWrapped(input)
    const totals = roundTotals(input)
    const max = Math.max(
      ...Object.values(totals).flatMap((round) => Object.values(round))
    )
    expect(data.league.biggestWeekend.points).toBe(max)
    const { teamId, round } = data.league.biggestWeekend
    expect(totals[round][teamId]).toBe(max)
    const race = input.races.find((r) => r.round === round)
    expect(data.league.biggestWeekend.raceName).toBe(race?.name)
    expect(data.league.biggestWeekend.location).toBe(race?.location)
  })

  it('breaks biggest weekend ties by earliest round', () => {
    const input = makeLeague(4, 3)
    const totals = roundTotals(input)
    const max = Math.max(
      ...Object.values(totals).flatMap((round) => Object.values(round))
    )
    const firstRound = Math.min(
      ...Object.keys(totals)
        .map(Number)
        .filter((r) => Object.values(totals[r]).includes(max))
    )
    expect(buildWrapped(input).league.biggestWeekend.round).toBe(firstRound)
  })

  it('reports total points and shares that sum to one', () => {
    const input = makeLeague(8)
    const data = buildWrapped(input)
    const total = input.results
      .filter((r) => r.constructorId !== null)
      .reduce((a, r) => a + racePoints(r), 0)
    expect(data.league.totalPoints).toBe(total)
    const shares = data.teams.reduce((a, t) => a + t.leagueShare, 0)
    expect(shares).toBeCloseTo(1, 2)
  })

  it('uses a share of 0 when nobody scored', () => {
    const input = makeLeague(3, 2)
    input.results = input.results.map((r) => ({
      ...r,
      finishPoints: 0,
      gridPoints: 0,
    }))
    const data = buildWrapped(input)
    for (const t of data.teams) expect(t.leagueShare).toBe(0)
  })

  it('sets bestClimb to the row with the largest positive grid difference', () => {
    const input = makeLeague(8)
    const data = buildWrapped(input)
    for (const t of data.teams) {
      const rows = input.results.filter(
        (r: ResultRow) => r.constructorId === t.team.id && r.gridDifference > 0
      )
      if (rows.length === 0) {
        expect(t.bestClimb).toBeNull()
        continue
      }
      const maxDiff = Math.max(...rows.map((r) => r.gridDifference))
      const expected = rows
        .filter((r) => r.gridDifference === maxDiff)
        .sort((a, b) => a.round - b.round)[0]
      expect(t.bestClimb).toEqual({
        driverName: expected.driverName,
        round: expected.round,
        from: (expected.finishPosition as number) + expected.gridDifference,
        to: expected.finishPosition,
      })
    }
  })

  it('sets bestClimb to null when nobody gained a place', () => {
    const input = makeLeague(3, 2)
    input.results = input.results.map((r) => ({
      ...r,
      gridDifference: 0,
      gridPoints: 0,
    }))
    for (const t of buildWrapped(input).teams) expect(t.bestClimb).toBeNull()
  })

  it('fills copy for every card kind that applies', () => {
    const data = buildWrapped(makeLeague(8))
    for (const t of data.teams) {
      for (const kind of [
        'intro',
        'finish',
        'best',
        'worst',
        'form',
        'mvp',
        'places',
        'dnfs',
        'arc',
        'outro',
      ] as const) {
        expect(t.copy[kind], `${t.team.name} ${kind}`).toBeTruthy()
      }
      expect(Boolean(t.copy.rivalry)).toBe(
        t.rivals.ahead !== null || t.rivals.behind !== null
      )
      expect(Boolean(t.copy.swaps)).toBe(t.swaps.length > 0)
      expect(Boolean(t.copy.draft)).toBe(
        t.draft.steal !== null || t.draft.bust !== null
      )
    }
    for (const kind of [
      'league-intro',
      'league-order',
      'league-biggest',
      'outro',
    ] as const) {
      expect(data.league.copy[kind], kind).toBeTruthy()
    }
    expect(data.shoutouts).toHaveLength(8)
    for (const s of data.shoutouts) expect(s.copy).toBeTruthy()
  })

  it('never prints undefined, NaN or a raw placeholder in any copy', () => {
    const bad = /undefined|NaN|\{|\}|null|Infinity/
    for (const input of [
      makeFixture(),
      makeLeague(2, 1),
      makeLeague(3, 4),
      makeLeague(8),
      makeLeague(12, 10),
      makeLeague(8, 6, { noDnfs: true }),
    ]) {
      const data = buildWrapped(input)
      for (const t of data.teams) {
        for (const text of Object.values(t.copy)) expect(text).not.toMatch(bad)
      }
      for (const text of Object.values(data.league.copy))
        expect(text).not.toMatch(bad)
      for (const s of data.shoutouts) expect(s.copy).not.toMatch(bad)
    }
  })

  it('is deterministic', () => {
    expect(buildWrapped(makeLeague(8))).toEqual(buildWrapped(makeLeague(8)))
  })

  it('returns an empty shape when no round has results', () => {
    const data = buildWrapped(makeFixture({ results: [] }))
    expect(data.roundsCompleted).toBe(0)
    // Teams and races but no results: not complete, so the page shows the gate.
    expect(data.isComplete).toBe(false)
    expect(data.teams).toEqual([])
    expect(JSON.parse(JSON.stringify(data))).toEqual(data)
  })

  it('never writes broken copy when principals and race names are blank', () => {
    const input = makeLeague(6, 5)
    input.teams = input.teams.map((t) => ({ ...t, principal: '' }))
    input.races = input.races.map((r) => ({
      ...r,
      name: '',
      location: '',
    }))
    const data = buildWrapped(input)
    const texts: string[] = [
      ...data.teams.flatMap((t) => Object.values(t.copy)),
      ...data.shoutouts.map((s) => s.copy),
      ...Object.values(data.league.copy),
    ].filter((t): t is string => typeof t === 'string')
    expect(texts.length).toBeGreaterThan(20)
    for (const text of texts) {
      expect(text).not.toMatch(/ {2}| ,|undefined/)
      expect(text).toBe(text.trim())
    }
    expect(data.teams[0].copy.intro).not.toContain('Principal')
  })

  it('does not return a gate-blocking empty shape for a season with no races', () => {
    const data = buildWrapped(makeFixture({ races: [], results: [] }))
    expect(data.isComplete).toBe(false)
  })
})
