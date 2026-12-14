import { describe, expect, it } from 'vitest'
import { makeLeague } from '../__fixtures__/season'
import { buildWrapped } from '../build'
import { coupleName, couples, principalLastName } from '../couples'
import { buildLeagueSequence, buildSequence } from '../story'
import { teamTotals } from '../stats'
import type { WrappedInput } from '../types'

// Eight teams: 1+2 are the Smiths, 3+4 the Joneses, 5 a Smith in spelling only
// (a different case), 6 has no principal, 7 and 8 are on their own.
const withPrincipals = (
  principals: string[],
  input: WrappedInput = makeLeague(principals.length)
): WrappedInput => ({
  ...input,
  teams: input.teams.map((t, i) => ({ ...t, principal: principals[i] })),
})

describe('principalLastName', () => {
  it('takes the last word and ignores blanks', () => {
    expect(principalLastName('Jeremy Philipson')).toBe('Philipson')
    expect(principalLastName('  Cher ')).toBe('Cher')
    expect(principalLastName('')).toBe('')
    expect(principalLastName('   ')).toBe('')
  })
})

describe('coupleName', () => {
  it('pluralises the last name', () => {
    expect(coupleName('Philipson')).toBe('The Philipsons')
    expect(coupleName('Collins')).toBe('The Collinses')
    expect(coupleName('Marsh')).toBe('The Marshes')
    expect(coupleName('Fox')).toBe('The Foxes')
    expect(coupleName('Ehrlich')).toBe('The Ehrlichs')
    expect(coupleName('Hatch')).toBe('The Hatches')
  })
})

describe('couples', () => {
  const input = withPrincipals([
    'Ann Smith',
    'Bob Smith',
    'Cat Jones',
    'Dan Jones',
    'Eve Brown',
    '',
    'Gus Green',
    '',
  ])

  it('pairs teams by principal last name', () => {
    const result = couples(input)
    expect(result.map((c) => c.lastName).sort()).toEqual(['Jones', 'Smith'])
    for (const c of result) expect(c.teams).toHaveLength(2)
    const smiths = result.find((c) => c.lastName === 'Smith')
    expect(smiths?.name).toBe('The Smiths')
    expect(smiths?.teams.map((t) => t.id)).toEqual([1, 2])
  })

  it('matches last names regardless of case', () => {
    const mixed = withPrincipals(['Ann SMITH', 'Bob smith', 'Cat Jones'])
    const result = couples(mixed)
    expect(result).toHaveLength(1)
    expect(result[0].lastName).toBe('SMITH')
  })

  it('sums the combined points and ranks best first', () => {
    const totals = teamTotals(input)
    const result = couples(input)
    for (const c of result) {
      expect(c.points).toBe(c.teams.reduce((n, t) => n + totals[t.id], 0))
    }
    expect(result[0].points).toBeGreaterThanOrEqual(result[1].points)
    expect(result.map((c) => c.position)).toEqual([1, 2])
  })

  it('leaves out solo teams and blank principals', () => {
    const result = couples(input)
    const ids = result.flatMap((c) => c.teams.map((t) => t.id))
    expect(ids).not.toContain(5)
    expect(ids).not.toContain(6)
    expect(ids).not.toContain(7)
    expect(ids).not.toContain(8)
  })

  it('breaks a points tie by last name ascending', () => {
    const tied = withPrincipals(
      ['A Zed', 'B Zed', 'C Abel', 'D Abel', 'E Mid', 'F Mid'],
      { ...makeLeague(6), results: [] }
    )
    expect(couples(tied).map((c) => c.lastName)).toEqual(['Abel', 'Mid', 'Zed'])
  })

  it('is empty when nobody shares a last name', () => {
    expect(couples(makeLeague(8))).toEqual([])
    expect(couples(withPrincipals(['', '', '']))).toEqual([])
  })
})

describe('couples in the story', () => {
  const paired = withPrincipals([
    'Ann Smith',
    'Bob Smith',
    'Cat Jones',
    'Dan Jones',
    'Eve Brown',
    'Fay Green',
    'Gus Hill',
    'Hal Park',
  ])

  it('adds the card after arc in a team story and writes its copy', () => {
    const data = buildWrapped(paired)
    expect(data.couples).toHaveLength(2)
    expect(data.league.copy.couples).toContain('took the household title')
    const kinds = buildSequence(data.teams[0], data).map((c) => c.kind)
    const at = kinds.indexOf('couples')
    expect(kinds[at - 1]).toBe('arc')
    expect(kinds[at + 1]).toBe('shoutout')
  })

  it('adds the card after league-biggest in the league story', () => {
    const data = buildWrapped(paired)
    const kinds = buildLeagueSequence(data).map((c) => c.kind)
    expect(kinds.slice(0, 5)).toEqual([
      'league-intro',
      'league-order',
      'league-biggest',
      'couples',
      'shoutout',
    ])
  })

  it('omits the card when nobody is paired', () => {
    const data = buildWrapped(makeLeague(8))
    expect(data.couples).toEqual([])
    expect(data.league.copy.couples).toBeUndefined()
    expect(buildSequence(data.teams[0], data).map((c) => c.kind)).not.toContain(
      'couples'
    )
    expect(buildLeagueSequence(data).map((c) => c.kind)).not.toContain(
      'couples'
    )
  })
})
