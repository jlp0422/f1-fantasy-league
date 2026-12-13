import { describe, expect, it } from 'vitest'
import { buildWrapped } from '@/helpers/wrapped'
import type { CardKind } from '@/helpers/wrapped'
import { makeLeague } from '@/helpers/wrapped/__fixtures__/season'
import { buildSequence, buildLeagueSequence } from '@/helpers/wrapped/story'
import {
  ArcCard,
  CouplesCard,
  IntroCard,
  LeagueBiggestCard,
  OutroCard,
  ShoutoutCard,
  cardFor,
  cardInk,
} from '../index'
import { fitSize, ordinal, raceLabel, surname } from '../shared'

const data = buildWrapped(makeLeague(8, 6))
const team = data.teams[1]

describe('cardFor', () => {
  it('maps every kind in the team story to an element', () => {
    for (const card of buildSequence(team, data)) {
      const el = cardFor(card.kind, {
        team,
        data,
        shoutoutIndex: card.shoutoutIndex,
      })
      expect(el, card.kind).not.toBeNull()
    }
  })

  it('maps every kind in the league story to an element', () => {
    for (const card of buildLeagueSequence(data)) {
      const el = cardFor(card.kind, {
        team: null,
        data,
        shoutoutIndex: card.shoutoutIndex,
      })
      expect(el, card.kind).not.toBeNull()
    }
  })

  it('picks the matching component', () => {
    expect(cardFor('intro', { team, data })?.type).toBe(IntroCard)
    expect(cardFor('arc', { team, data })?.type).toBe(ArcCard)
    expect(cardFor('outro', { team, data })?.type).toBe(OutroCard)
    expect(cardFor('league-biggest', { team: null, data })?.type).toBe(
      LeagueBiggestCard
    )
  })

  it('maps the couples card', () => {
    const paired = buildWrapped({
      ...makeLeague(8, 6),
      teams: makeLeague(8, 6).teams.map((t, i) => ({
        ...t,
        principal: `Pat ${i < 4 ? 'Smith' : 'Jones'}`,
      })),
    })
    expect(cardFor('couples', { team: null, data: paired })?.type).toBe(
      CouplesCard
    )
    expect(cardInk('couples', { team: null, data: paired })).toBe('light')
    expect(paired.couples.map((c) => c.name).sort()).toEqual([
      'The Joneses',
      'The Smiths',
    ])
    expect(
      cardFor('couples', { team: paired.teams[0], data: paired })?.type
    ).toBe(CouplesCard)
  })

  it('passes the shoutout index and restart handler through', () => {
    const onRestart = () => undefined
    const shout = cardFor('shoutout', { team, data, shoutoutIndex: 2 })
    expect(shout?.type).toBe(ShoutoutCard)
    expect(shout?.props.shoutoutIndex).toBe(2)
    expect(cardFor('outro', { team, data, onRestart })?.props.onRestart).toBe(
      onRestart
    )
  })

  it('returns null for a per-team kind without a team', () => {
    const kinds: CardKind[] = ['intro', 'finish', 'best', 'mvp', 'arc']
    for (const kind of kinds) {
      expect(cardFor(kind, { team: null, data })).toBeNull()
    }
  })
})

describe('cardInk', () => {
  it('uses light ink on the dark league and outro cards', () => {
    for (const kind of ['league-intro', 'league-order', 'outro'] as const) {
      expect(cardInk(kind, { team, data })).toBe('light')
    }
  })

  it('follows the shoutout team livery for shoutouts', () => {
    const owner = data.teams.find((t) => t.team.id === data.shoutouts[0].teamId)
    expect(owner).toBeDefined()
    expect(cardInk('shoutout', { team, data, shoutoutIndex: 0 })).toBe(
      cardInk('intro', { team: owner ?? team, data })
    )
  })
})

describe('shared helpers', () => {
  it('takes the surname and skips suffixes', () => {
    expect(surname('Alex Albon')).toBe('Albon')
    expect(surname('Carlos Sainz Jr.')).toBe('Sainz')
    expect(surname('Madonna')).toBe('Madonna')
  })

  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
    ])
  })

  it('labels a race by location, then full name, then round', () => {
    const race = { location: 'Shanghai', raceName: 'Chinese Grand Prix' }
    expect(raceLabel(race, 2)).toBe('Shanghai')
    expect(raceLabel({ ...race, location: '  ' }, 2)).toBe('Chinese Grand Prix')
    expect(raceLabel({ location: '', raceName: '' }, 2)).toBe('Round 2')
  })

  it('shrinks board text to fit and never grows past the max', () => {
    expect(fitSize('P2', 200)).toBe(200)
    expect(fitSize('P12', 200)).toBe(197)
    expect(fitSize('P2', 100)).toBe(100)
    expect(fitSize('A VERY LONG TEAM NAME HERE', 84)).toBeLessThan(30)
  })
})
