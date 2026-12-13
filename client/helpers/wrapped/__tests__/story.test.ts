import { describe, expect, it } from 'vitest'
import { makeFixture, makeLeague } from '../__fixtures__/season'
import { buildWrapped } from '../index'
import {
  buildLeagueSequence,
  buildSequence,
  resolveInitialTeam,
  storyReducer,
  teamCodes,
  towerRows,
} from '../story'

describe('teamCodes', () => {
  it('uses the first three letters of the first word, dropping "The"', () => {
    expect(
      teamCodes(['The Villains', 'Turbo Team Racing', 'Tanking for 2027'])
    ).toEqual({
      'The Villains': 'VIL',
      'Turbo Team Racing': 'TUR',
      'Tanking for 2027': 'TAN',
    })
  })

  it('falls back to initials when codes collide', () => {
    expect(teamCodes(['Team A', 'Team B'])).toEqual({
      'Team A': 'TA',
      'Team B': 'TB',
    })
  })

  it('appends an index when initials still collide', () => {
    const c = teamCodes([
      'Red Bull Racing',
      'Red Bandits Rule',
      'Red Barons Run',
    ])
    expect(new Set(Object.values(c)).size).toBe(3)
    expect(c['Red Bull Racing']).toBe('RBR1')
    expect(c['Red Bandits Rule']).toBe('RBR2')
    expect(c['Red Barons Run']).toBe('RBR3')
  })
})

describe('buildSequence', () => {
  it('lays out every card in order for a full team', () => {
    const data = buildWrapped(makeLeague(6))
    const base = data.teams[1]
    const team = {
      ...base,
      draft: { steal: {}, bust: null },
      swaps: [{}],
    } as unknown as typeof base
    const kinds = buildSequence(team, data).map((c) => c.kind)
    expect(kinds.slice(0, 12)).toEqual([
      'intro',
      'finish',
      'rivalry',
      'best',
      'worst',
      'form',
      'mvp',
      'draft',
      'places',
      'dnfs',
      'swaps',
      'arc',
    ])
    expect(kinds[kinds.length - 1]).toBe('outro')
    expect(kinds).toHaveLength(12 + data.teams.length + 1)
  })

  it('omits swaps when the team has none', () => {
    const data = buildWrapped(makeLeague(6))
    const team = { ...data.teams[0], swaps: [] }
    const kinds = buildSequence(team, data).map((c) => c.kind)
    expect(kinds).not.toContain('swaps')
  })

  it('omits draft when there is no steal or bust', () => {
    const data = buildWrapped(makeLeague(6))
    const team = {
      ...data.teams[0],
      draft: { steal: null, bust: null },
    } as (typeof data.teams)[number]
    const kinds = buildSequence(team, data).map((c) => c.kind)
    expect(kinds).not.toContain('draft')
  })

  it('omits rivalry only when there are no rivals', () => {
    const data = buildWrapped(makeLeague(6))
    const lone = {
      ...data.teams[0],
      rivals: { ahead: null, behind: null },
    }
    expect(buildSequence(lone, data).map((c) => c.kind)).not.toContain(
      'rivalry'
    )
    expect(buildSequence(data.teams[0], data).map((c) => c.kind)).toContain(
      'rivalry'
    )
  })

  it('has one shoutout per team, indexed 0..n-1', () => {
    const data = buildWrapped(makeLeague(6))
    const seq = buildSequence(data.teams[0], data)
    const shouts = seq.filter((c) => c.kind === 'shoutout')
    expect(shouts).toHaveLength(data.teams.length)
    expect(shouts.map((c) => c.shoutoutIndex)).toEqual(
      data.teams.map((_, i) => i)
    )
    expect(
      seq
        .filter((c) => c.kind !== 'shoutout')
        .every((c) => !('shoutoutIndex' in c))
    ).toBe(true)
  })
})

describe('buildLeagueSequence', () => {
  it('starts with league-intro and has teams + 4 cards', () => {
    const data = buildWrapped(makeLeague(6))
    const seq = buildLeagueSequence(data)
    expect(seq[0].kind).toBe('league-intro')
    expect(seq.map((c) => c.kind).slice(0, 3)).toEqual([
      'league-intro',
      'league-order',
      'league-biggest',
    ])
    expect(seq[seq.length - 1].kind).toBe('outro')
    expect(seq).toHaveLength(data.teams.length + 4)
    expect(
      seq.filter((c) => c.kind === 'shoutout').map((c) => c.shoutoutIndex)
    ).toEqual(data.teams.map((_, i) => i))
  })
})

describe('storyReducer', () => {
  const s = { index: 0, direction: 'forward' } as const
  const at = (index: number) => ({ index, direction: 'forward' } as const)
  it('next at the last card stays put', () => {
    expect(storyReducer(at(4), { type: 'next' }, 5).index).toBe(4)
  })
  it('prev at 0 stays at 0', () => {
    expect(storyReducer(s, { type: 'prev' }, 5).index).toBe(0)
  })
  it('moves forward and back', () => {
    expect(storyReducer(s, { type: 'next' }, 5).index).toBe(1)
    expect(storyReducer(at(3), { type: 'prev' }, 5).index).toBe(2)
  })
  it('clamps goto', () => {
    expect(storyReducer(s, { type: 'goto', index: 99 }, 5).index).toBe(4)
    expect(storyReducer(s, { type: 'goto', index: -3 }, 5).index).toBe(0)
    expect(storyReducer(s, { type: 'goto', index: 2 }, 5).index).toBe(2)
  })
  it('records the direction of each move', () => {
    expect(storyReducer(at(2), { type: 'next' }, 5).direction).toBe('forward')
    expect(storyReducer(at(2), { type: 'prev' }, 5).direction).toBe('back')
    expect(storyReducer(at(2), { type: 'goto', index: 0 }, 5).direction).toBe(
      'back'
    )
    expect(storyReducer(at(2), { type: 'goto', index: 4 }, 5).direction).toBe(
      'forward'
    )
  })
  it('keeps the last direction when a move changes nothing', () => {
    const back = { index: 0, direction: 'back' } as const
    expect(storyReducer(back, { type: 'prev' }, 5)).toBe(back)
    expect(storyReducer(at(4), { type: 'next' }, 5)).toEqual(at(4))
  })
})

describe('resolveInitialTeam', () => {
  it('returns null for invalid JSON', () => {
    expect(resolveInitialTeam('not json', '2026', [1])).toBeNull()
  })
  it('returns null for null or a missing season', () => {
    expect(resolveInitialTeam(null, '2026', [1])).toBeNull()
    expect(resolveInitialTeam('{"2025":{"id":1}}', '2026', [1])).toBeNull()
  })
  it('returns null when the id is not a number', () => {
    expect(resolveInitialTeam('{"2026":{"id":"1"}}', '2026', [1])).toBeNull()
    expect(resolveInitialTeam('{"2026":null}', '2026', [1])).toBeNull()
  })
  it('returns null for an unknown team', () => {
    expect(resolveInitialTeam('{"2026":{"id":7}}', '2026', [1, 2])).toBeNull()
  })
  it('returns the team id when known', () => {
    expect(
      resolveInitialTeam('{"2026":{"id":2,"normalized":"x"}}', '2026', [1, 2])
    ).toBe(2)
  })
})

describe('towerRows', () => {
  it('shows three rows around the P2 team', () => {
    const data = buildWrapped(makeLeague(6))
    const p2 = data.teams[1]
    const rows = towerRows(data, p2.team.id)
    expect(rows).toHaveLength(3)
    expect(rows[0].gap).toBe('LEADER')
    expect(rows[1].isSelf).toBe(true)
    expect(rows[1].pos).toBe(2)
    expect(rows[1].gap).toBe(`+${data.teams[0].points - p2.points}`)
    expect(rows[1].color).toBe(p2.colors.primary)
    expect(rows.map((r) => r.pos)).toEqual([1, 2, 3])
  })
  it('shows two rows for the last team', () => {
    const data = buildWrapped(makeLeague(6))
    const last = data.teams[data.teams.length - 1]
    const rows = towerRows(data, last.team.id)
    expect(rows).toHaveLength(2)
    expect(rows[1].isSelf).toBe(true)
  })
  it('shows two rows for the leader', () => {
    const data = buildWrapped(makeLeague(6))
    const rows = towerRows(data, data.teams[0].team.id)
    expect(rows).toHaveLength(2)
    expect(rows[0].isSelf).toBe(true)
    expect(rows[0].gap).toBe('LEADER')
  })
  it('falls back to the top three for an unknown id', () => {
    const data = buildWrapped(makeLeague(6))
    const rows = towerRows(data, -1)
    expect(rows).toHaveLength(3)
    expect(rows.every((r) => !r.isSelf)).toBe(true)
    expect(rows.map((r) => r.pos)).toEqual([1, 2, 3])
  })
  it('works on the small fixture', () => {
    const data = buildWrapped(makeFixture())
    expect(towerRows(data, data.teams[0].team.id).length).toBeGreaterThan(0)
  })
})
