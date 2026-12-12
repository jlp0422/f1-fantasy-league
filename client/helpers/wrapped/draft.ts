import { racePoints } from './stats'
import type { PickRow, WrappedInput } from './types'

export interface Verdict {
  driverName: string
  pickNumber: number
  pointsRank: number
}

export interface SwapImpact {
  outDriverName: string
  inDriverName: string
  // The round of the first race on or after the swap (it may have been
  // cancelled), or null if there is none.
  startRound: number | null
  // The first round the incoming driver scored for the team in this stint.
  firstRound: number | null
  pointsSince: number
}

// driverId -> rank (1 = most season points) among all drafted drivers. Every
// result row counts, whichever team (or none) it was scored for. Equal points
// rank the lower pickNumber first.
const pointsRanks = (input: WrappedInput): Map<number, number> => {
  const points = new Map<number, number>()
  for (const r of input.results) {
    points.set(r.driverId, (points.get(r.driverId) ?? 0) + racePoints(r))
  }
  const pickNumbers = new Map<number, number>()
  for (const p of input.picks) {
    const existing = pickNumbers.get(p.driverId)
    if (existing === undefined || p.pickNumber < existing) {
      pickNumbers.set(p.driverId, p.pickNumber)
    }
  }
  const drafted = Array.from(pickNumbers.keys()).sort(
    (a, b) =>
      (points.get(b) ?? 0) - (points.get(a) ?? 0) ||
      (pickNumbers.get(a) as number) - (pickNumbers.get(b) as number)
  )
  return new Map(drafted.map((driverId, i) => [driverId, i + 1]))
}

export const draftVerdict = (
  input: WrappedInput,
  teamId: number
): { steal: Verdict | null; bust: Verdict | null } => {
  const ranks = pointsRanks(input)
  const picks: PickRow[] = input.picks
    .filter((p) => p.constructorId === teamId)
    .sort((a, b) => a.pickNumber - b.pickNumber)

  let steal: { pick: PickRow; value: number } | null = null
  let bust: { pick: PickRow; value: number } | null = null
  for (const pick of picks) {
    const value = pick.pickNumber - (ranks.get(pick.driverId) as number)
    // Strict comparisons keep the earlier (lower pickNumber) pick on a tie.
    if (steal === null || value > steal.value) steal = { pick, value }
    if (bust === null || value < bust.value) bust = { pick, value }
  }

  const toVerdict = (pick: PickRow): Verdict => ({
    driverName: pick.driverName,
    pickNumber: pick.pickNumber,
    pointsRank: ranks.get(pick.driverId) as number,
  })
  return {
    steal: steal !== null && steal.value > 0 ? toVerdict(steal.pick) : null,
    bust: bust !== null && bust.value < 0 ? toVerdict(bust.pick) : null,
  }
}

// The round of the first race starting on or after `createdAt`, or null if
// there isn't one.
const roundAtOrAfter = (
  input: WrappedInput,
  createdAt: string
): number | null => {
  const at = Date.parse(createdAt)
  const rounds = input.races
    .filter((race) => Date.parse(race.startDate) >= at)
    .map((race) => race.round)
  return rounds.length > 0 ? Math.min(...rounds) : null
}

// Each entry covers only its own stint: from the first race on or after the
// swap, up to (not including) the round of the next swap that takes the same
// driver back out of the team. A swap with no race on or after it (after the
// final race, or with no valid date) has an empty stint.
export const swapImpact = (
  input: WrappedInput,
  teamId: number
): SwapImpact[] => {
  // Swaps with an unreadable date sort last, so the order stays consistent.
  const time = (createdAt: string): number => {
    const t = Date.parse(createdAt)
    return Number.isNaN(t) ? Infinity : t
  }
  const swaps = input.swaps
    .filter((s) => s.constructorId === teamId)
    .sort((a, b) => {
      const ta = time(a.createdAt)
      const tb = time(b.createdAt)
      return ta === tb ? 0 : ta < tb ? -1 : 1
    })
  return swaps.map((swap, i) => {
    const startRound = roundAtOrAfter(input, swap.createdAt)
    const start = startRound ?? Infinity
    const out = swaps
      .slice(i + 1)
      .find((later) => later.outDriverId === swap.inDriverId)
    const end = out
      ? roundAtOrAfter(input, out.createdAt) ?? Infinity
      : Infinity
    const rows = input.results.filter(
      (r) =>
        r.constructorId === teamId &&
        r.driverId === swap.inDriverId &&
        r.round >= start &&
        r.round < end
    )
    return {
      outDriverName: swap.outDriverName ?? 'an empty seat',
      inDriverName: swap.inDriverName,
      startRound,
      firstRound:
        rows.length > 0 ? Math.min(...rows.map((r) => r.round)) : null,
      pointsSince: rows.reduce((total, r) => total + racePoints(r), 0),
    }
  })
}
