import { COLORS_BY_CONSTRUCTOR } from '@/constants/index'
import { normalizeConstructorName } from '@/helpers/cars'
import { sum } from '@/helpers/utils'
import {
  copyFor,
  type CopyContext,
  type LeagueContext,
  type ShoutoutContext,
} from './copy'
import { couples } from './couples'
import { draftVerdict, swapImpact } from './draft'
import { assignShoutouts } from './shoutouts'
import {
  completedRounds,
  dnfs,
  finalOrder,
  form,
  headToHead,
  mvp,
  placesGained,
  roundTotals,
  standingsByRound,
  weekends,
} from './stats'
import type {
  CardKind,
  TeamColors,
  TeamRef,
  TeamWrapped,
  WrappedData,
  WrappedInput,
} from './types'

const FALLBACK_COLORS: TeamColors = {
  primary: '#2E3135',
  secondary: '#F2F3F5',
  tertiary: '#FFCC00',
  numberBackground: '#1F2225',
}

const colorsFor = (season: string, team: TeamRef): TeamColors => {
  const found =
    COLORS_BY_CONSTRUCTOR[season]?.[normalizeConstructorName(team.name)]
  if (!found) return { ...FALLBACK_COLORS }
  return {
    primary: found.primary,
    secondary: found.secondary,
    tertiary: found.tertiary,
    numberBackground: found.numberBackground,
  }
}

// The row with the largest positive gridDifference (earliest round on a tie).
const bestClimbFor = (
  input: WrappedInput,
  teamId: number
): TeamWrapped['bestClimb'] => {
  const rows = input.results
    .filter(
      (r) =>
        r.constructorId === teamId &&
        r.gridDifference > 0 &&
        r.finishPosition !== null
    )
    .sort((a, b) => a.round - b.round)
  let best: (typeof rows)[number] | null = null
  for (const r of rows) {
    if (best === null || r.gridDifference > best.gridDifference) best = r
  }
  if (best === null) return null
  const to = best.finishPosition as number
  return {
    driverName: best.driverName,
    round: best.round,
    from: to + best.gridDifference,
    to,
  }
}

// A race with no results that starts before the latest race with results was
// cancelled. It counts toward neither totalRounds nor completion.
const cancelledRaceCount = (input: WrappedInput, rounds: number[]): number => {
  const withResults = input.races.filter((r) => rounds.includes(r.round))
  if (withResults.length === 0) return 0
  const latest = Math.max(...withResults.map((r) => Date.parse(r.startDate)))
  return input.races.filter(
    (r) => !rounds.includes(r.round) && Date.parse(r.startDate) < latest
  ).length
}

const emptyData = (
  input: WrappedInput,
  isComplete: boolean,
  totalRounds: number
): WrappedData => ({
  season: input.season,
  isComplete,
  roundsCompleted: 0,
  arcRounds: [],
  totalRounds,
  teams: [],
  couples: [],
  shoutouts: [],
  league: {
    biggestWeekend: {
      teamId: 0,
      round: 0,
      raceName: '',
      location: '',
      points: 0,
    },
    totalPoints: 0,
    copy: {},
  },
})

export const buildWrapped = (input: WrappedInput): WrappedData => {
  const rounds = completedRounds(input)
  const cancelled = cancelledRaceCount(input, rounds)
  const totalRounds = input.races.length - cancelled
  const isComplete = input.races.length > 0 && rounds.length === totalRounds
  if (rounds.length === 0 || input.teams.length === 0) {
    return emptyData(input, isComplete, totalRounds)
  }

  const order = finalOrder(input)
  const byRound = roundTotals(input)
  const standings = standingsByRound(input)
  const teamById = new Map(input.teams.map((t) => [t.id, t]))
  const pointsById = new Map(order.map((o) => [o.teamId, o.points]))
  const totalPoints = sum(order.map((o) => o.points))

  // Max over roundTotals; earliest round, then better final position, on ties.
  let biggest = { teamId: order[0].teamId, round: rounds[0], points: -Infinity }
  for (const round of rounds) {
    for (const o of order) {
      const p = byRound[round][o.teamId]
      if (p > biggest.points) biggest = { teamId: o.teamId, round, points: p }
    }
  }
  const biggestRace = input.races.find((r) => r.round === biggest.round)
  const biggestWeekend = {
    teamId: biggest.teamId,
    round: biggest.round,
    raceName: biggestRace?.name ?? '',
    location: biggestRace?.location ?? '',
    points: biggest.points,
  }

  const teamFor = (id: number): TeamRef => teamById.get(id) as TeamRef

  const teams: { wrapped: TeamWrapped; ctx: CopyContext }[] = order.map(
    (o, i) => {
      const team = teamFor(o.teamId)
      const aheadOrder = i > 0 ? order[i - 1] : null
      const behindOrder = i < order.length - 1 ? order[i + 1] : null
      const { best, worst } = weekends(input, o.teamId)
      const rivalFor = (other: { teamId: number } | null) =>
        other === null
          ? null
          : {
              team: teamFor(other.teamId),
              h2h: headToHead(input, o.teamId, other.teamId),
            }

      const base: Omit<TeamWrapped, 'copy'> = {
        team,
        colors: colorsFor(input.season, team),
        position: o.position,
        points: o.points,
        gapAhead: aheadOrder === null ? null : aheadOrder.points - o.points,
        gapBehind: behindOrder === null ? null : o.points - behindOrder.points,
        best,
        worst,
        mvp: mvp(input, o.teamId),
        draft: draftVerdict(input, o.teamId),
        placesGained: placesGained(input, o.teamId),
        dnfs: dnfs(input, o.teamId),
        swaps: swapImpact(input, o.teamId),
        arc: standings[o.teamId],
        form: form(input, o.teamId),
        leagueShare: totalPoints > 0 ? o.points / totalPoints : 0,
        bestClimb: bestClimbFor(input, o.teamId),
        rivals: { ahead: rivalFor(aheadOrder), behind: rivalFor(behindOrder) },
      }
      const ctx: CopyContext = {
        ...base,
        isComplete,
        arcRounds: rounds,
        teamAhead: aheadOrder === null ? null : teamFor(aheadOrder.teamId),
        teamBehind: behindOrder === null ? null : teamFor(behindOrder.teamId),
        teamCount: order.length,
        leagueBestRoundPoints: biggestWeekend.points,
      }

      const seed = (kind: CardKind) => `${team.id}-${input.season}-${kind}`
      const copy: TeamWrapped['copy'] = {
        intro: copyFor('intro', ctx, seed('intro')),
        finish: copyFor('finish', ctx, seed('finish')),
        best: copyFor('best', ctx, seed('best')),
        worst: copyFor('worst', ctx, seed('worst')),
        form: copyFor('form', ctx, seed('form')),
        mvp: copyFor('mvp', ctx, seed('mvp')),
        places: copyFor('places', ctx, seed('places')),
        dnfs: copyFor('dnfs', ctx, seed('dnfs')),
        arc: copyFor('arc', ctx, seed('arc')),
        outro: copyFor('outro', ctx, seed('outro')),
      }
      if (base.rivals.ahead !== null || base.rivals.behind !== null) {
        copy.rivalry = copyFor('rivalry', ctx, seed('rivalry'))
      }
      if (base.draft.steal !== null || base.draft.bust !== null) {
        copy.draft = copyFor('draft', ctx, seed('draft'))
      }
      if (base.swaps.length > 0) {
        copy.swaps = copyFor('swaps', ctx, seed('swaps'))
      }
      return { wrapped: { ...base, copy }, ctx }
    }
  )

  const ctxByTeam = new Map(teams.map((t) => [t.wrapped.team.id, t.ctx]))
  const shoutouts = assignShoutouts(input).map((s) => {
    const ctx: ShoutoutContext = {
      ...(ctxByTeam.get(s.teamId) as CopyContext),
      shoutout: s,
    }
    return {
      ...s,
      copy: copyFor('shoutout', ctx, `${s.teamId}-${input.season}-shoutout`),
    }
  })

  const couplesList = couples(input)
  const first = order[0]
  const last = order[order.length - 1]
  const leagueCtx: LeagueContext = {
    scope: 'league',
    season: input.season,
    isComplete,
    teamCount: order.length,
    rounds: rounds.length,
    totalPoints,
    spread: first.points - last.points,
    first: { team: teamFor(first.teamId), points: first.points },
    last: { team: teamFor(last.teamId), points: last.points },
    biggestWeekend: {
      team: teamFor(biggestWeekend.teamId),
      position: order.find((o) => o.teamId === biggestWeekend.teamId)
        ?.position as number,
      round: biggestWeekend.round,
      raceName: biggestWeekend.raceName,
      location: biggestWeekend.location,
      points: biggestWeekend.points,
    },
    leagueBestRoundPoints: biggestWeekend.points,
    couples: couplesList,
  }
  const leagueSeed = (kind: string) => `league-${input.season}-${kind}`

  return {
    season: input.season,
    isComplete,
    roundsCompleted: rounds.length,
    arcRounds: rounds,
    totalRounds,
    teams: teams.map((t) => t.wrapped),
    couples: couplesList,
    shoutouts,
    league: {
      biggestWeekend,
      totalPoints,
      copy: {
        'league-intro': copyFor(
          'league-intro',
          leagueCtx,
          leagueSeed('league-intro')
        ),
        'league-order': copyFor(
          'league-order',
          leagueCtx,
          leagueSeed('league-order')
        ),
        'league-biggest': copyFor(
          'league-biggest',
          leagueCtx,
          leagueSeed('league-biggest')
        ),
        outro: copyFor('outro', leagueCtx, leagueSeed('outro')),
        ...(couplesList.length > 0
          ? {
              couples: copyFor('couples', leagueCtx, leagueSeed('couples')),
            }
          : {}),
      },
    },
  }
}
