import { describe, expect, it } from 'vitest'
import { makeFixture, makeLeague } from '../__fixtures__/season'
import { finalOrder } from '../stats'
import { assignShoutouts } from '../shoutouts'

describe('assignShoutouts', () => {
  it('gives every team exactly one shoutout, ordered by final position', () => {
    const input = makeLeague(8)
    const shoutouts = assignShoutouts(input)
    expect(shoutouts.length).toBe(input.teams.length)
    expect(new Set(shoutouts.map((s) => s.teamId)).size).toBe(
      input.teams.length
    )
    expect(shoutouts.map((s) => s.teamId)).toEqual(
      finalOrder(input).map((o) => o.teamId)
    )
  })

  it('gives the top team champion', () => {
    const input = makeLeague(8)
    const order = finalOrder(input)
    const first = assignShoutouts(input)[0]
    expect(first.teamId).toBe(order[0].teamId)
    expect(first.award).toBe('champion')
    expect(first.title).toBe('Champion')
    expect(first.stat).toBe(`${order[0].points} PTS`.replace(/\.0 /, ' '))
  })

  it('skips wheeler-dealer when nobody swapped and still covers every team', () => {
    const input = makeLeague(8)
    input.swaps = []
    const shoutouts = assignShoutouts(input)
    expect(shoutouts.length).toBe(8)
    expect(shoutouts.some((s) => s.award === 'wheeler-dealer')).toBe(false)
  })

  it('gives the last 2 of 12 teams vibes', () => {
    const input = makeLeague(12)
    const shoutouts = assignShoutouts(input)
    expect(shoutouts.length).toBe(12)
    const tail = shoutouts.slice(-2)
    expect(tail.map((s) => s.award)).toEqual(['vibes', 'vibes'])
    expect(tail[0].title).toBe('Here for the vibes')
    expect(tail[0].stat).toMatch(/ PTS$/)
    expect(shoutouts.slice(0, 10).some((s) => s.award === 'vibes')).toBe(false)
  })

  it('gives 8 unique award ids with makeLeague(8)', () => {
    const awards = assignShoutouts(makeLeague(8)).map((s) => s.award)
    expect(new Set(awards).size).toBe(8)
  })

  it('skips iron-man when no team has a DNF', () => {
    const awards = assignShoutouts(makeLeague(8, 6, { noDnfs: true })).map(
      (s) => s.award
    )
    expect(awards).not.toContain('iron-man')
    expect(awards.length).toBe(8)
  })

  it('gives iron-man to a team when DNF counts differ', () => {
    const awards = assignShoutouts(makeLeague(12)).map((s) => s.award)
    expect(awards).toContain('iron-man')
  })

  it('formats stats per award', () => {
    const shoutouts = assignShoutouts(makeLeague(12))
    const byAward = new Map(shoutouts.map((s) => [s.award, s.stat]))
    expect(byAward.get('grid-climber')).toMatch(/^\+\d+(\.\d)?$/)
    expect(byAward.get('big-weekend')).toMatch(/^\+\d+(\.\d)?$/)
    expect(byAward.get('late-charger')).toMatch(/^\d+(\.\d)? PTS$/)
    expect(byAward.get('draft-genius')).toMatch(/^PICK \d+$/)
    expect(byAward.get('mr-consistent')).toMatch(/^±\d+(\.\d)?$/)
    expect(byAward.get('boom-or-bust')).toMatch(/^±\d+(\.\d)?$/)
    expect(byAward.get('wheeler-dealer')).toBe('1 SWAP')
    expect(byAward.get('iron-man')).toMatch(/^\d+ DNFS?$/)
    expect(byAward.get('comeback')).toMatch(/^\+\d+ PLACES?$/)
  })

  it('gives wheeler-dealer to the only team that swapped', () => {
    const shoutouts = assignShoutouts(makeLeague(12))
    const wd = shoutouts.find((s) => s.award === 'wheeler-dealer')
    expect(wd?.teamId).toBe(1)
  })

  it('works on the small fixture', () => {
    const shoutouts = assignShoutouts(makeFixture())
    expect(shoutouts.length).toBe(4)
    expect(shoutouts[0].award).toBe('champion')
    expect(new Set(shoutouts.map((s) => s.teamId)).size).toBe(4)
  })

  it('gives everyone vibes when every team ties on every metric', () => {
    const input = makeLeague(4)
    input.results = []
    input.swaps = []
    const awards = assignShoutouts(input).map((s) => s.award)
    expect(awards).toEqual(['vibes', 'vibes', 'vibes', 'vibes'])
  })

  describe('top-3 rule for iron-man', () => {
    // Marks the first `count` result rows of each team as DNFs. isDnf only
    // feeds the DNF count, so every other award stays as in the baseline.
    const withDnfs = (counts: Record<number, number>) => {
      const input = makeLeague(12, 6, { noDnfs: true })
      for (const [teamId, count] of Object.entries(counts)) {
        input.results
          .filter((r) => r.constructorId === Number(teamId))
          .slice(0, count)
          .forEach((r) => {
            r.isDnf = true
          })
      }
      return input
    }
    const baseline = assignShoutouts(makeLeague(12, 6, { noDnfs: true }))
    const holders = baseline.filter((s) => s.award !== 'vibes')
    const free = baseline.filter((s) => s.award === 'vibes')
    const everyoneElse = (except: number[], count: number) =>
      Object.fromEntries(
        baseline
          .map((s) => s.teamId)
          .filter((id) => !except.includes(id))
          .map((id) => [id, count])
      )

    it('has free teams to test with', () => {
      expect(holders.length).toBeGreaterThanOrEqual(3)
      expect(free.length).toBeGreaterThanOrEqual(1)
    })

    it('skips iron-man when the remaining candidate is 4th on DNFs', () => {
      // The two best DNF teams and a third already hold other awards.
      const [a, b, c] = holders.map((s) => s.teamId)
      const input = withDnfs({
        [a]: 0,
        [b]: 1,
        [c]: 2,
        ...everyoneElse([a, b, c], 3),
      })
      const awards = assignShoutouts(input)
      expect(awards.map((s) => s.award)).not.toContain('iron-man')
      expect(awards.filter((s) => s.award === 'vibes').length).toBe(free.length)
    })

    it('awards iron-man to a free team that is 3rd on DNFs', () => {
      const [a, b] = holders.map((s) => s.teamId)
      const candidate = free[0].teamId
      const input = withDnfs({
        [a]: 0,
        [b]: 1,
        [candidate]: 2,
        ...everyoneElse([a, b, candidate], 3),
      })
      const iron = assignShoutouts(input).find((s) => s.award === 'iron-man')
      expect(iron?.teamId).toBe(candidate)
      expect(iron?.stat).toBe('2 DNFS')
    })

    it('awards a free team tied for 3rd on DNFs', () => {
      const [a, b, c] = holders.map((s) => s.teamId)
      const candidate = free[0].teamId
      // c and the candidate both have 2 DNFs: tied for 3rd, so both qualify.
      const input = withDnfs({
        [a]: 0,
        [b]: 1,
        [c]: 2,
        [candidate]: 2,
        ...everyoneElse([a, b, c, candidate], 3),
      })
      const iron = assignShoutouts(input).find((s) => s.award === 'iron-man')
      expect(iron?.teamId).toBe(candidate)
    })

    it('skips a free team tied for 4th on DNFs', () => {
      const [a, b, c] = holders.map((s) => s.teamId)
      const candidate = free[0].teamId
      // a and b tie for 1st, c is 3rd, so the candidate on 2 is 4th.
      const input = withDnfs({
        [a]: 0,
        [b]: 0,
        [c]: 1,
        [candidate]: 2,
        ...everyoneElse([a, b, c, candidate], 2),
      })
      const awards = assignShoutouts(input).map((s) => s.award)
      expect(awards).not.toContain('iron-man')
    })
  })
})
