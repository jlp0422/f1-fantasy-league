import { sum } from '@/helpers/utils'
import type { ResultRow, WrappedInput } from './types'

export interface WeekendStat {
  round: number
  raceName: string
  country: string
  location: string
  points: number
  drivers: {
    name: string
    points: number
    finish: number | null
    grid: number | null
  }[]
}

export const racePoints = (r: ResultRow): number =>
  r.finishPoints + r.gridPoints

const isDnfRow = (r: ResultRow): boolean =>
  r.isDnf || r.finishPosition === 0 || r.finishPosition === null

const teamRows = (input: WrappedInput, teamId: number): ResultRow[] =>
  input.results.filter((r) => r.constructorId === teamId)

export const completedRounds = (input: WrappedInput): number[] =>
  Array.from(new Set(input.results.map((r) => r.round))).sort((a, b) => a - b)

// round -> teamId -> points. Every team appears in every completed round.
export const roundTotals = (
  input: WrappedInput
): Record<number, Record<number, number>> => {
  const totals: Record<number, Record<number, number>> = {}
  for (const round of completedRounds(input)) {
    totals[round] = {}
    for (const team of input.teams) totals[round][team.id] = 0
  }
  for (const r of input.results) {
    if (r.constructorId === null) continue
    const roundTeams = totals[r.round]
    if (roundTeams[r.constructorId] === undefined) continue
    roundTeams[r.constructorId] += racePoints(r)
  }
  return totals
}

export const teamTotals = (input: WrappedInput): Record<number, number> => {
  const byRound = roundTotals(input)
  const totals: Record<number, number> = {}
  for (const team of input.teams) {
    totals[team.id] = sum(Object.values(byRound).map((round) => round[team.id]))
  }
  return totals
}

// Points descending, then team name ascending.
const rank = (
  input: WrappedInput,
  points: Record<number, number>
): { teamId: number; points: number; position: number }[] =>
  [...input.teams]
    .sort((a, b) => points[b.id] - points[a.id] || a.name.localeCompare(b.name))
    .map((team, i) => ({
      teamId: team.id,
      points: points[team.id],
      position: i + 1,
    }))

export const finalOrder = (
  input: WrappedInput
): { teamId: number; points: number; position: number }[] =>
  rank(input, teamTotals(input))

// teamId -> that team's 1-based position after each completed round
// (cumulative points), in ascending round order.
export const standingsByRound = (
  input: WrappedInput
): Record<number, number[]> => {
  const byRound = roundTotals(input)
  const cumulative: Record<number, number> = {}
  const standings: Record<number, number[]> = {}
  for (const team of input.teams) {
    cumulative[team.id] = 0
    standings[team.id] = []
  }
  for (const round of completedRounds(input)) {
    for (const team of input.teams)
      cumulative[team.id] += byRound[round][team.id]
    for (const o of rank(input, cumulative))
      standings[o.teamId].push(o.position)
  }
  return standings
}

const weekendStat = (
  input: WrappedInput,
  rows: ResultRow[],
  round: number
): WeekendStat => {
  const race = input.races.find((r) => r.round === round)
  const roundRows = rows.filter((r) => r.round === round)
  return {
    round,
    raceName: race?.name ?? '',
    country: race?.country ?? '',
    location: race?.location ?? '',
    points: sum(roundRows.map(racePoints)),
    drivers: roundRows.map((r) => {
      const dnf = isDnfRow(r)
      const finish = dnf ? null : r.finishPosition
      return {
        name: r.driverName,
        points: racePoints(r),
        finish,
        grid:
          finish !== null && r.gridDifference > 0
            ? finish + r.gridDifference
            : null,
      }
    }),
  }
}

// On a tie, best takes the earliest round and worst takes the latest.
export const weekends = (
  input: WrappedInput,
  teamId: number
): { best: WeekendStat; worst: WeekendStat } => {
  const rows = teamRows(input, teamId)
  const stats = completedRounds(input).map((round) =>
    weekendStat(input, rows, round)
  )
  let best = stats[0]
  let worst = stats[0]
  for (const s of stats) {
    if (s.points > best.points) best = s
    if (s.points <= worst.points) worst = s
  }
  return { best, worst }
}

// The top scorer for the team. On equal points the lower driverId wins, so
// the result never depends on row order.
export const mvp = (
  input: WrappedInput,
  teamId: number
): {
  driverName: string
  points: number
  share: number
  driverNumber: number | null
  // The most this driver scored for the team in a single round.
  bestRoundPoints: number
} => {
  interface Entry {
    driverId: number
    driverName: string
    points: number
    driverNumber: number | null
    byRound: Map<number, number>
  }
  const byDriver = new Map<number, Entry>()
  for (const r of teamRows(input, teamId)) {
    const entry = byDriver.get(r.driverId) ?? {
      driverId: r.driverId,
      driverName: r.driverName,
      points: 0,
      driverNumber: null,
      byRound: new Map<number, number>(),
    }
    entry.points += racePoints(r)
    entry.byRound.set(
      r.round,
      (entry.byRound.get(r.round) ?? 0) + racePoints(r)
    )
    entry.driverNumber = entry.driverNumber ?? r.driverNumber
    byDriver.set(r.driverId, entry)
  }
  const entries = Array.from(byDriver.values())
  const total = sum(entries.map((e) => e.points))
  if (entries.length === 0) {
    return {
      driverName: '',
      points: 0,
      share: 0,
      driverNumber: null,
      bestRoundPoints: 0,
    }
  }
  const top = entries.reduce((best, e) =>
    e.points > best.points ||
    (e.points === best.points && e.driverId < best.driverId)
      ? e
      : best
  )
  return {
    driverName: top.driverName,
    points: top.points,
    share: total > 0 ? top.points / total : 0,
    driverNumber: top.driverNumber,
    bestRoundPoints: Math.max(...Array.from(top.byRound.values())),
  }
}

export const placesGained = (input: WrappedInput, teamId: number): number =>
  sum(teamRows(input, teamId).map((r) => Math.max(0, r.gridDifference)))

export const form = (
  input: WrappedInput,
  teamId: number
): {
  roundWins: number
  podiumRounds: number
  longestTopThreeStreak: { length: number; fromRound: number; toRound: number }
} => {
  const byRound = roundTotals(input)
  let roundWins = 0
  let podiumRounds = 0
  let longest = { length: 0, fromRound: 0, toRound: 0 }
  let current = { length: 0, fromRound: 0, toRound: 0 }
  for (const round of completedRounds(input)) {
    const totals = byRound[round]
    const mine = totals[teamId]
    const ahead = Object.values(totals).filter((p) => p > mine).length
    if (ahead === 0) roundWins += 1
    if (ahead < 3) {
      podiumRounds += 1
      current =
        current.length === 0
          ? { length: 1, fromRound: round, toRound: round }
          : { ...current, length: current.length + 1, toRound: round }
      if (current.length > longest.length) longest = current
    } else {
      current = { length: 0, fromRound: 0, toRound: 0 }
    }
  }
  return { roundWins, podiumRounds, longestTopThreeStreak: longest }
}

export const headToHead = (
  input: WrappedInput,
  teamId: number,
  otherId: number
): {
  wins: number
  losses: number
  ties: number
  bestMargin: { round: number; margin: number } | null
} => {
  const byRound = roundTotals(input)
  let wins = 0
  let losses = 0
  let ties = 0
  let bestMargin: { round: number; margin: number } | null = null
  for (const round of completedRounds(input)) {
    const margin = byRound[round][teamId] - byRound[round][otherId]
    if (margin > 0) {
      wins += 1
      if (bestMargin === null || margin > bestMargin.margin) {
        bestMargin = { round, margin }
      }
    } else if (margin < 0) {
      losses += 1
    } else {
      ties += 1
    }
  }
  return { wins, losses, ties, bestMargin }
}

export interface DnfEntry {
  round: number
  raceName: string
  location: string
  driverName: string
}

// Every DNF, ordered by round (then driverId), and the costliest one: the DNF
// in the round where the team scored fewest points (earliest round on a tie,
// lowest driverId if there are several).
export const dnfs = (
  input: WrappedInput,
  teamId: number
): {
  count: number
  costliest: { raceName: string; driverName: string; round: number } | null
  list: DnfEntry[]
} => {
  const dnfRows = teamRows(input, teamId)
    .filter(isDnfRow)
    .sort((a, b) => a.round - b.round || a.driverId - b.driverId)
  if (dnfRows.length === 0) return { count: 0, costliest: null, list: [] }
  const byRound = roundTotals(input)
  const dnfRounds = Array.from(new Set(dnfRows.map((r) => r.round)))
  const worstRound = dnfRounds.reduce((best, round) =>
    byRound[round][teamId] < byRound[best][teamId] ? round : best
  )
  const row = dnfRows.find((r) => r.round === worstRound) as ResultRow
  const raceOf = (round: number) => input.races.find((r) => r.round === round)
  return {
    count: dnfRows.length,
    costliest: {
      raceName: raceOf(worstRound)?.name ?? '',
      driverName: row.driverName,
      round: worstRound,
    },
    list: dnfRows.map((r) => ({
      round: r.round,
      raceName: raceOf(r.round)?.name ?? '',
      location: raceOf(r.round)?.location ?? '',
      driverName: r.driverName,
    })),
  }
}
