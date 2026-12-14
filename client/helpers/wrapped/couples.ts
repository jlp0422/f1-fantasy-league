import { teamTotals } from './stats'
import type { TeamRef, WrappedInput } from './types'

export interface Couple {
  // The shared principal last name, as first written ("Philipson").
  lastName: string
  // "The Philipsons".
  name: string
  teams: TeamRef[]
  points: number
  // 1 = the top couple.
  position: number
}

// The last word of a principal's name, or '' when there is none.
export const principalLastName = (principal: string): string => {
  const words = principal.trim().split(/\s+/).filter(Boolean)
  return words[words.length - 1] ?? ''
}

// "Philipson" -> "The Philipsons"; "Collins" -> "The Collinses".
export const coupleName = (lastName: string): string =>
  `The ${lastName}${/(s|x|z|sh|tch)$/i.test(lastName) ? 'es' : 's'}`

// Teams grouped by principal last name (case-insensitive). Principals with no
// name and groups of a single team are dropped. Sorted by combined points
// descending, then last name ascending.
export const couples = (input: WrappedInput): Couple[] => {
  const totals = teamTotals(input)
  const groups = new Map<string, { lastName: string; teams: TeamRef[] }>()
  for (const team of input.teams) {
    const lastName = principalLastName(team.principal)
    if (lastName === '') continue
    const key = lastName.toLowerCase()
    const group = groups.get(key) ?? { lastName, teams: [] }
    group.teams.push(team)
    groups.set(key, group)
  }
  return [...groups.values()]
    .filter((g) => g.teams.length >= 2)
    .map((g) => ({
      lastName: g.lastName,
      name: coupleName(g.lastName),
      teams: g.teams,
      points: g.teams.reduce((sum, t) => sum + (totals[t.id] ?? 0), 0),
    }))
    .sort((a, b) => b.points - a.points || a.lastName.localeCompare(b.lastName))
    .map((c, i) => ({ ...c, position: i + 1 }))
}
