import { draftVerdict, swapImpact } from './draft'
import {
  completedRounds,
  dnfs,
  finalOrder,
  placesGained,
  roundTotals,
  standingsByRound,
  teamTotals,
} from './stats'
import type { WrappedInput } from './types'

export type AwardId =
  | 'champion'
  | 'grid-climber'
  | 'big-weekend'
  | 'late-charger'
  | 'draft-genius'
  | 'mr-consistent'
  | 'boom-or-bust'
  | 'wheeler-dealer'
  | 'iron-man'
  | 'comeback'
  | 'vibes'

export interface Shoutout {
  teamId: number
  award: AwardId
  title: string
  stat: string
}

// 1 decimal place, with a trailing ".0" dropped.
const fmt = (n: number): string => String(Number(n.toFixed(1)))

interface AwardDef {
  id: Exclude<AwardId, 'vibes'>
  title: string
  direction: 'high' | 'low'
  // null means the team does not qualify.
  metric: (teamId: number) => number | null
  stat: (teamId: number, value: number) => string
}

const populationSd = (values: number[]): number => {
  if (values.length === 0) return 0
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance =
    values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length
  return Math.sqrt(variance)
}

const buildAwards = (input: WrappedInput): AwardDef[] => {
  const totals = teamTotals(input)
  const rounds = completedRounds(input)
  const byRound = roundTotals(input)
  const standings = standingsByRound(input)
  const position = new Map(finalOrder(input).map((o) => [o.teamId, o.position]))
  const roundPoints = (teamId: number): number[] =>
    rounds.map((round) => byRound[round][teamId])
  const lastThird = rounds.slice(-Math.ceil(rounds.length / 3))
  const midIndex = Math.floor((rounds.length - 1) / 2)

  return [
    {
      id: 'champion',
      title: 'Champion',
      direction: 'high',
      metric: (id) => totals[id],
      stat: (_, v) => `${fmt(v)} PTS`,
    },
    {
      id: 'grid-climber',
      title: 'Grid climber',
      direction: 'high',
      metric: (id) => placesGained(input, id),
      stat: (_, v) => `+${fmt(v)}`,
    },
    {
      id: 'big-weekend',
      title: 'Big weekend',
      direction: 'high',
      metric: (id) => Math.max(...roundPoints(id)),
      stat: (_, v) => `+${fmt(v)}`,
    },
    {
      id: 'late-charger',
      title: 'Late charger',
      direction: 'high',
      metric: (id) => lastThird.reduce((a, r) => a + byRound[r][id], 0),
      stat: (_, v) => `${fmt(v)} PTS`,
    },
    {
      id: 'draft-genius',
      title: 'Draft genius',
      direction: 'high',
      metric: (id) => {
        const { steal } = draftVerdict(input, id)
        return steal === null ? null : steal.pickNumber - steal.pointsRank
      },
      stat: (id) => `PICK ${draftVerdict(input, id).steal?.pickNumber}`,
    },
    {
      id: 'mr-consistent',
      title: 'Mr. Consistent',
      direction: 'low',
      metric: (id) => populationSd(roundPoints(id)),
      stat: (_, v) => `±${fmt(v)}`,
    },
    {
      id: 'boom-or-bust',
      title: 'Boom or bust',
      direction: 'high',
      metric: (id) => populationSd(roundPoints(id)),
      stat: (_, v) => `±${fmt(v)}`,
    },
    {
      id: 'wheeler-dealer',
      title: 'Wheeler-dealer',
      direction: 'high',
      metric: (id) => {
        const swaps = swapImpact(input, id).length
        return swaps > 0 ? swaps : null
      },
      stat: (_, v) => `${v} ${v === 1 ? 'SWAP' : 'SWAPS'}`,
    },
    {
      id: 'iron-man',
      title: 'Iron man',
      direction: 'low',
      metric: (id) => dnfs(input, id).count,
      stat: (_, v) => `${v} ${v === 1 ? 'DNF' : 'DNFS'}`,
    },
    {
      id: 'comeback',
      title: 'Comeback',
      direction: 'high',
      metric: (id) => {
        if (rounds.length === 0) return null
        const gain = standings[id][midIndex] - (position.get(id) as number)
        return gain > 0 ? gain : null
      },
      stat: (_, v) => `+${v} ${v === 1 ? 'PLACE' : 'PLACES'}`,
    },
  ]
}

// An award is only given to a team ranked in the top few on its metric among
// ALL teams (ties share a rank), so the copy never claims a mid-table feat.
const TOP_RANKS = 3

const rankOf = (
  value: number,
  all: number[],
  direction: 'high' | 'low'
): number =>
  1 + all.filter((v) => (direction === 'high' ? v > value : v < value)).length

export const assignShoutouts = (input: WrappedInput): Shoutout[] => {
  const order = finalOrder(input) // best final position first
  const assigned = new Map<number, Shoutout>()

  for (const award of buildAwards(input)) {
    const values = new Map<number, number | null>(
      order.map((o) => [o.teamId, award.metric(o.teamId)])
    )
    // Every team tied on this metric: nothing to award.
    if (new Set(values.values()).size <= 1) continue

    const ranked = [...values.values()].filter((v): v is number => v !== null)

    // `order` is by final position, so strict comparison keeps the better
    // final position on ties.
    let winner: { teamId: number; value: number } | null = null
    for (const o of order) {
      const value = values.get(o.teamId)
      if (assigned.has(o.teamId) || value === null || value === undefined) {
        continue
      }
      if (rankOf(value, ranked, award.direction) > TOP_RANKS) continue
      const better =
        winner === null ||
        (award.direction === 'high'
          ? value > winner.value
          : value < winner.value)
      if (better) winner = { teamId: o.teamId, value }
    }
    if (winner === null) continue
    assigned.set(winner.teamId, {
      teamId: winner.teamId,
      award: award.id,
      title: award.title,
      stat: award.stat(winner.teamId, winner.value),
    })
  }

  return order.map(
    (o) =>
      assigned.get(o.teamId) ?? {
        teamId: o.teamId,
        award: 'vibes' as const,
        title: 'Here for the vibes',
        stat: `${fmt(o.points)} PTS`,
      }
  )
}
